import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import { Pool } from 'pg';
import { listAudit } from './audit';
import { createClass, createStudent, deleteStudent } from './master';
import { saveWorkSchedule } from './teacher-records';

describe.skipIf(process.env.LESSON_TEST_DATABASE !== '1')('audit access on an isolated database', () => {
  const db = new Pool({ connectionString: process.env.DATABASE_URL });
  afterAll(() => db.end());
  it('allows only admins to see audit events and excludes credential secrets', async () => {
    const id = randomUUID(), admin = `${id}-admin`, teacher = `${id}-guru`;
    for (const [user, role] of [[admin, 'admin'], [teacher, 'guru']]) {
      await db.query('insert into "user" (id,name,email,"emailVerified") values ($1,$1,$2,false)', [user, `${user}@example.test`]);
      await db.query('insert into user_role (user_id, role) values ($1,$2)', [user, role]);
    }
    await db.query('insert into credential_audit (id,actor_id,target_user_id,action) values ($1,$2,$3,$4)', [randomUUID(), admin, teacher, 'password_reset']);
    await expect(listAudit(db, teacher, 0)).rejects.toMatchObject({ status: 403 });
    const pages = [];
    for (let offset = 0; offset < 250; offset += 25) { const page = await listAudit(db, admin, offset); pages.push(page); if (!page.hasMore) break; }
    expect(pages.some(page => page.items.some(item => item.actor_id === admin && item.action === 'password_reset'))).toBe(true);
    expect(JSON.stringify(pages)).not.toContain('Synthetic-password');
    await expect(listAudit(db, admin, -1)).rejects.toMatchObject({ status: 400 });
    const filtered = await listAudit(db, admin, 0, { category: 'akun', actor: admin });
    expect(filtered.items.length).toBeGreaterThan(0);
    expect(filtered.items.every(item => item.category === 'akun' && item.actor_id === admin)).toBe(true);
    expect((await listAudit(db, admin, 0, { category: 'rapor', actor: admin })).items).toEqual([]);
    await expect(listAudit(db, admin, 0, { category: 'bukan-modul' })).rejects.toMatchObject({ status: 400 });
  });
  it('lists a new santri and a jam amal change, and a new santri stays deletable', async () => {
    const id = randomUUID(), admin = `${id}-admin`, teacher = `${id}-guru`;
    for (const [user, role] of [[admin, 'admin'], [teacher, 'guru']]) {
      await db.query('insert into "user" (id,name,email,"emailVerified") values ($1,$1,$2,false)', [user, `${user}@example.test`]);
      await db.query('insert into user_role (user_id, role) values ($1,$2)', [user, role]);
    }
    const cls = await createClass(db, admin, { name: `${id}-class` });
    const student = await createStudent(db, admin, { name: `Santri ${id}`, classId: cls.id, startsOn: '2026-01-01', nis: '' });
    await saveWorkSchedule(db, admin, { teacherId: teacher, entries: [{ weekday: 1, arrival: '15:00', departure: '17:00' }] });
    const santri = await listAudit(db, admin, 0, { category: 'santri', actor: admin });
    expect(santri.items).toEqual([expect.objectContaining({ action: 'student_created', target: `Santri ${id}` })]);
    const guru = await listAudit(db, admin, 0, { category: 'presensi guru', actor: admin });
    expect(guru.items).toEqual([expect.objectContaining({ action: 'work_schedule_updated', target: `${teacher} - jam amal` })]);
    await deleteStudent(db, admin, student.id);
    const after = await listAudit(db, admin, 0, { category: 'santri', actor: admin });
    expect(after.items.map(item => [item.action, item.target])).toEqual([['student_deleted', `Santri ${id}`], ['student_created', `Santri ${id}`]]);
  });
});

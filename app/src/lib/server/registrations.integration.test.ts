import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import { Pool } from 'pg';
import { profileFields } from '../student-profile-fields';
import { createClass, createStudent } from './master';
import { insertAccount } from './accounts';
import { listAudit } from './audit';
import { writeProfile } from './student-profile';
import { createRegistration, decideRegistration, listRegistrations, updateRegistration } from './registrations';

describe.skipIf(process.env.MASTER_TEST_DATABASE !== '1')('pendaftaran santri baru on an isolated database', () => {
  const db = new Pool({ connectionString: process.env.DATABASE_URL });
  afterAll(() => db.end());

  it('records applicants, warns about duplicates, rejects with a reason and accepts all-or-nothing', async () => {
    const id = randomUUID(), admin = `${id}-admin`, guru = `${id}-guru`, wali = `${id}-wali`;
    for (const [user, role] of [[admin, 'admin'], [guru, 'guru'], [wali, 'wali']]) {
      await db.query('insert into "user" (id,name,email,"emailVerified") values ($1,$1,$2,false)', [user, `${user}@example.test`]);
      await db.query('insert into user_role (user_id,role) values ($1,$2)', [user, role]);
    }
    const blank = Object.fromEntries(profileFields.map(f => [f.key, '']));
    const profile = { ...blank, gender: 'L', birthDate: '2019-03-04', birthPlace: 'Purworejo', fatherName: 'Pak Ahmad', initialJilid: '1' };
    const cls = await createClass(db, admin, { name: `${id} 1A` }), closed = await createClass(db, admin, { name: `${id} Tutup` });
    await db.query('update school_class set active = false where id = $1', [closed.id]);
    // An enrolled santri with the same name and birth date, and an existing wali account (an older sibling's guardian).
    const twin = await createStudent(db, admin, { name: `Hasan ${id}`, nis: '', classId: cls.id, startsOn: '2026-07-01' });
    const client = await db.connect();
    try { await client.query('begin'); await writeProfile(client, admin, twin.id, { ...Object.fromEntries(profileFields.map(f => [f.key, null])), birthDate: '2019-03-04' }, []); await client.query('commit'); } finally { client.release(); }
    const sibling = await (async () => { const c = await db.connect(); try { await c.query('begin'); const a = await insertAccount(c, admin, { name: 'Bu Siti', email: `siti-${id}@example.test`, role: 'wali', password: 'sementara-123' }); await c.query('commit'); return a; } finally { c.release(); } })();

    const base = { studentName: `Hasan ${id}`, guardianName: 'Pak Ahmad', guardianPhone: '081234567890', guardianEmail: `ahmad-${id}@example.test`, note: 'Datang bersama ayah', profile };
    for (const user of [guru, wali]) {
      await expect(listRegistrations(db, user)).rejects.toMatchObject({ status: 403 });
      await expect(createRegistration(db, user, base)).rejects.toMatchObject({ status: 403 });
    }
    await expect(createRegistration(db, admin, { ...base, studentName: ' ' })).rejects.toMatchObject({ status: 400 });
    await expect(createRegistration(db, admin, { ...base, guardianPhone: 'abc' })).rejects.toMatchObject({ status: 400 });
    await expect(createRegistration(db, admin, { ...base, profile: { gender: 'L' } })).rejects.toMatchObject({ status: 400 });

    const hasan = await createRegistration(db, admin, base);
    expect(hasan).toMatchObject({ state: 'baru', version: 1, studentName: `Hasan ${id}`, guardianEmail: `ahmad-${id}@example.test` });
    await expect(updateRegistration(db, admin, hasan.id, { ...base, version: 7 })).rejects.toMatchObject({ status: 409 });
    const edited = await updateRegistration(db, admin, hasan.id, { ...base, version: 1, note: 'Sudah membawa akta' });
    expect(edited).toMatchObject({ version: 2, note: 'Sudah membawa akta' });
    const husain = await createRegistration(db, admin, { ...base, studentName: `Husain ${id}`, guardianName: 'Bu Siti', guardianEmail: `siti-${id}@example.test`, profile: { ...profile, birthDate: '2020-01-01' } });
    const tolak = await createRegistration(db, admin, { ...base, studentName: `Tolak ${id}`, guardianEmail: '' });
    const batal = await createRegistration(db, admin, { ...base, studentName: `Batal ${id}`, guardianEmail: '' });

    const mine = (rows: { id: string }[]) => rows.filter(r => [hasan.id, husain.id, tolak.id, batal.id].includes(r.id));
    const listed = mine(await listRegistrations(db, admin));
    expect(listed.find(r => r.id === hasan.id)).toMatchObject({ duplicates: [{ studentId: twin.id, name: `Hasan ${id}`, className: cls.name }], guardianAccount: null });
    expect(listed.find(r => r.id === husain.id)).toMatchObject({ duplicates: [], guardianAccount: { id: sibling.id, name: 'Bu Siti' } });

    // Ditolak needs a reason; a decided applicant cannot be edited or decided again.
    await expect(decideRegistration(db, admin, tolak.id, { version: 1, action: 'tolak' })).rejects.toMatchObject({ status: 400 });
    expect(await decideRegistration(db, admin, tolak.id, { version: 1, action: 'tolak', reason: 'Kuota kelas penuh' })).toMatchObject({ state: 'ditolak', decisionReason: 'Kuota kelas penuh' });
    await expect(updateRegistration(db, admin, tolak.id, { ...base, version: 2 })).rejects.toMatchObject({ status: 409 });
    await expect(decideRegistration(db, admin, tolak.id, { version: 2, action: 'batal' })).rejects.toMatchObject({ status: 409 });
    expect(await decideRegistration(db, admin, batal.id, { version: 1, action: 'batal' })).toMatchObject({ state: 'dibatalkan' });

    // Diterima: refused as a whole for an inactive class or a too-short password; nothing is created.
    const accept = { version: 2, action: 'terima', classId: cls.id, startsOn: '2026-07-15', nis: '', guardian: { mode: 'baru', password: 'sementara-456' } };
    await expect(decideRegistration(db, admin, hasan.id, { ...accept, classId: closed.id })).rejects.toMatchObject({ status: 409 });
    await expect(decideRegistration(db, admin, hasan.id, { ...accept, guardian: { mode: 'baru', password: 'pendek' } })).rejects.toMatchObject({ status: 400 });
    await expect(decideRegistration(db, admin, hasan.id, { ...accept, guardian: { mode: 'tautkan', userId: guru } })).rejects.toMatchObject({ status: 400 });
    expect((await db.query('select count(*)::int as n from student where name = $1', [`Hasan ${id}`])).rows[0].n).toBe(1);

    const accepted = await decideRegistration(db, admin, hasan.id, accept);
    expect(accepted).toMatchObject({ state: 'diterima', version: 3, classId: cls.id, startsOn: '2026-07-15' });
    const student = (await db.query(`select s.name, s.nis_temporary, e.class_id, e.starts_on::text, p.birth_date::text, p.father_name, p.initial_jilid
      from student s join class_enrollment e on e.student_id = s.id join student_profile p on p.student_id = s.id where s.id = $1`, [accepted.studentId])).rows;
    expect(student).toEqual([{ name: `Hasan ${id}`, nis_temporary: true, class_id: cls.id, starts_on: '2026-07-15', birth_date: '2019-03-04', father_name: 'Pak Ahmad', initial_jilid: '1' }]);
    const account = (await db.query(`select u.name, u.email, r.role, r.must_change_password, exists (select 1 from guardian_student g where g.user_id = u.id and g.student_id = $2) as linked
      from "user" u join user_role r on r.user_id = u.id where u.id = $1`, [accepted.guardianUserId, accepted.studentId])).rows;
    expect(account).toEqual([{ name: 'Pak Ahmad', email: `ahmad-${id}@example.test`, role: 'wali', must_change_password: true, linked: true }]);
    await expect(decideRegistration(db, admin, hasan.id, { ...accept, version: 3 })).rejects.toMatchObject({ status: 409 });

    // A sibling links to the existing wali account and gets an official NIS.
    const second = await decideRegistration(db, admin, husain.id, { version: 1, action: 'terima', classId: cls.id, startsOn: '2026-07-15', nis: `NIS-${id}`, guardian: { mode: 'tautkan', userId: sibling.id } });
    expect(second).toMatchObject({ state: 'diterima', guardianUserId: sibling.id });
    expect((await db.query('select nis from student where id = $1', [second.studentId])).rows[0].nis).toBe(`NIS-${id}`);
    expect((await db.query('select count(*)::int as n from guardian_student where user_id = $1', [sibling.id])).rows[0].n).toBe(1);

    expect((await db.query(`select action from student_registration_audit where registration_id = $1 order by created_at, action`, [hasan.id])).rows.map(r => r.action)).toEqual(['created', 'updated', 'accepted']);
    const events = (await listAudit(db, admin, 0, { category: 'santri', actor: admin })).items;
    expect(events).toEqual(expect.arrayContaining([expect.objectContaining({ category: 'santri', action: 'registration_rejected', target: `Pendaftaran: Tolak ${id}` })]));
  }, 30000);
});

import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import { Pool } from 'pg';
import { createClass, createStudent, deleteStudent } from './master';
import { linkAccess } from './accounts';
import { listAudit } from './audit';
import { deletePhoto, getProfile, readPhoto, savePhoto, updateProfile } from './student-profile';
import { profileFields } from '../student-profile-fields';

const blank = Object.fromEntries(profileFields.map(f => [f.key, '']));
const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);

describe.skipIf(process.env.MASTER_TEST_DATABASE !== '1')('student biodata and photo on an isolated database', () => {
  const db = new Pool({ connectionString: process.env.DATABASE_URL });
  afterAll(() => db.end());
  async function setup() {
    const id = randomUUID(), users = { admin: `${id}-admin`, teacher: `${id}-teacher`, other: `${id}-other`, guardian: `${id}-wali`, stranger: `${id}-wali2` };
    for (const [key, user] of Object.entries(users)) {
      await db.query('insert into "user" (id, name, email, "emailVerified") values ($1,$1,$2,false)', [user, `${user}@example.test`]);
      await db.query('insert into user_role (user_id, role) values ($1,$2)', [user, key === 'admin' ? 'admin' : key === 'teacher' || key === 'other' ? 'guru' : 'wali']);
    }
    const cls = await createClass(db, users.admin, { name: `${id}-A` }), otherCls = await createClass(db, users.admin, { name: `${id}-B` });
    const student = await createStudent(db, users.admin, { name: 'Santri Biodata', classId: cls.id, startsOn: '2026-01-01', nis: `${id}-1` });
    await linkAccess(db, users.admin, { role: 'guru', userId: users.teacher, targetId: cls.id });
    await linkAccess(db, users.admin, { role: 'guru', userId: users.other, targetId: otherCls.id });
    await linkAccess(db, users.admin, { role: 'wali', userId: users.guardian, targetId: student.id });
    return { id, users, cls, student };
  }

  it('lets admin and the assigned guru edit, with version checks and field-name-only audit', async () => {
    const { users, student } = await setup();
    const empty = await getProfile(db, users.admin, student.id);
    expect(empty).toMatchObject({ version: 0, canEdit: true, photo: null });
    expect(Object.values(empty.values).every(v => v === null)).toBe(true);

    const saved = await updateProfile(db, users.admin, student.id, { ...blank, version: 0, nickname: '  Rara ', gender: 'P', birthDate: '2017-07-10', childOrder: '1', siblingCount: 2, address: 'Jl. Uji 1', parentPhone: '0812-3456-7890' });
    expect(saved.version).toBe(1);
    expect(saved.values).toMatchObject({ nickname: 'Rara', gender: 'P', birthDate: '2017-07-10', childOrder: 1, siblingCount: 2, parentPhone: '0812-3456-7890', schoolName: null });

    const byTeacher = await updateProfile(db, users.teacher, student.id, { ...saved.values, version: 1, schoolName: 'SD Uji' });
    expect(byTeacher.version).toBe(2);
    await expect(updateProfile(db, users.admin, student.id, { ...saved.values, version: 1 })).rejects.toMatchObject({ status: 409 });
    // Saving identical values is not a change and leaves no audit entry.
    expect((await updateProfile(db, users.admin, student.id, { ...byTeacher.values, version: 2 })).version).toBe(2);

    const audit = await db.query('select actor_id, action, fields from student_profile_audit where student_id=$1 order by created_at', [student.id]);
    expect(audit.rows).toEqual([
      { actor_id: users.admin, action: 'profile_updated', fields: ['Nama panggilan', 'Jenis kelamin', 'Tanggal lahir', 'Anak ke-', 'Dari bersaudara', 'Alamat', 'No. HP orang tua'] },
      { actor_id: users.teacher, action: 'profile_updated', fields: ['Nama sekolah'] }
    ]);
    expect(JSON.stringify(audit.rows)).not.toContain('Jl. Uji');
    const listed = (await listAudit(db, users.admin, 0)).items.filter(item => item.action === 'profile_updated' && item.actor_id === users.teacher);
    expect(listed.map(item => [item.category, item.target])).toEqual([['santri', 'Santri Biodata (Nama sekolah)']]);
  });

  it('limits guardians to read-only basic fields and hides students outside each scope', async () => {
    const { users, student } = await setup();
    await updateProfile(db, users.admin, student.id, { ...blank, version: 0, nickname: 'Rara', birthPlace: 'Bantul', address: 'Jl. Rahasia', fatherName: 'Ayah Uji' });
    const forGuardian = await getProfile(db, users.guardian, student.id);
    expect(forGuardian.canEdit).toBe(false);
    expect(Object.keys(forGuardian.values).sort()).toEqual(['acceptedOn', 'birthDate', 'birthPlace', 'gender', 'nickname']);
    expect(JSON.stringify(forGuardian)).not.toContain('Rahasia');
    await expect(updateProfile(db, users.guardian, student.id, { ...blank, version: 1 })).rejects.toMatchObject({ status: 403 });
    await expect(savePhoto(db, users.guardian, student.id, jpeg, 'image/jpeg')).rejects.toMatchObject({ status: 403 });
    for (const outsider of [users.other, users.stranger]) {
      await expect(getProfile(db, outsider, student.id)).rejects.toMatchObject({ status: 404 });
      await expect(readPhoto(db, outsider, student.id)).rejects.toMatchObject({ status: 404 });
    }
    await expect(getProfile(db, users.admin, 'missing-student')).rejects.toMatchObject({ status: 404 });
  });

  it('rejects invalid or partial biodata', async () => {
    const { users, student } = await setup();
    const { nickname: _, ...partial } = blank;
    await expect(updateProfile(db, users.admin, student.id, { ...partial, version: 0 })).rejects.toMatchObject({ status: 400 });
    for (const bad of [{ gender: 'X' }, { birthDate: '2999-01-01' }, { birthDate: '2017-02-30' }, { childOrder: 3, siblingCount: 2 }, { childOrder: '0' }, { parentPhone: 'telepon' }, { address: 'x'.repeat(301) }])
      await expect(updateProfile(db, users.admin, student.id, { ...blank, version: 0, ...bad })).rejects.toMatchObject({ status: 400 });
    expect((await getProfile(db, users.admin, student.id)).version).toBe(0);
  });

  it('stores, serves and removes a validated photo, and cleans up with the student', async () => {
    const { id, users, cls } = await setup();
    const student = await createStudent(db, users.admin, { name: 'Santri Foto', classId: cls.id, startsOn: '2026-01-01', nis: `${id}-2` });
    await expect(savePhoto(db, users.admin, student.id, new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3, 4]), 'image/jpeg')).rejects.toMatchObject({ status: 400 });
    await expect(savePhoto(db, users.admin, student.id, jpeg, 'image/webp')).rejects.toMatchObject({ status: 400 });
    await expect(savePhoto(db, users.admin, student.id, new Uint8Array(300 * 1024 + 1).fill(0xff), 'image/jpeg')).rejects.toMatchObject({ status: 413 });
    const saved = await savePhoto(db, users.teacher, student.id, jpeg, 'image/jpeg');
    expect(saved.photo).toEqual(expect.any(Number));
    const photo = await readPhoto(db, users.admin, student.id);
    expect(photo.mimeType).toBe('image/jpeg');
    expect(new Uint8Array(photo.content)).toEqual(jpeg);
    expect((await deletePhoto(db, users.admin, student.id)).photo).toBeNull();
    await expect(deletePhoto(db, users.admin, student.id)).rejects.toMatchObject({ status: 404 });

    await updateProfile(db, users.admin, student.id, { ...blank, version: 0, nickname: 'Foto' });
    await savePhoto(db, users.admin, student.id, jpeg, 'image/jpeg');
    expect(await deleteStudent(db, users.admin, student.id)).toEqual({ id: student.id, deleted: true });
    expect((await db.query('select 1 from student_profile where student_id=$1 union all select 1 from student_photo where student_id=$1', [student.id])).rowCount).toBe(0);
    expect((await db.query('select action from student_profile_audit where student_id=$1 order by created_at', [student.id])).rows.map(r => r.action))
      .toEqual(['photo_updated', 'photo_deleted', 'profile_updated', 'photo_updated']);
  });
});

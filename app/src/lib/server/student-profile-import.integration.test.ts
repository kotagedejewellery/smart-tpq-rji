import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import { Pool } from 'pg';
import { createClass, createStudent } from './master';
import { linkAccess } from './accounts';
import { getProfile, updateProfile } from './student-profile';
import { importProfiles } from './student-profile-import';
import { profileFields } from '../student-profile-fields';

const blank = Object.fromEntries(profileFields.map(f => [f.key, '']));

describe.skipIf(process.env.MASTER_TEST_DATABASE !== '1')('student biodata CSV import on an isolated database', () => {
  const db = new Pool({ connectionString: process.env.DATABASE_URL });
  afterAll(() => db.end());
  async function setup() {
    const id = randomUUID(), admin = `${id}-admin`, teacher = `${id}-teacher`;
    for (const [user, role] of [[admin, 'admin'], [teacher, 'guru']]) {
      await db.query('insert into "user" (id, name, email, "emailVerified") values ($1,$1,$2,false)', [user, `${user}@example.test`]);
      await db.query('insert into user_role (user_id, role) values ($1,$2)', [user, role]);
    }
    const cls = await createClass(db, admin, { name: `${id}-A` });
    const first = await createStudent(db, admin, { name: 'Santri Satu', classId: cls.id, startsOn: '2026-01-01', nis: `${id}-1` });
    const second = await createStudent(db, admin, { name: 'Santri Dua', classId: cls.id, startsOn: '2026-01-01', nis: `${id}-2` });
    await linkAccess(db, admin, { role: 'guru', userId: teacher, targetId: cls.id });
    return { id, admin, teacher, first, second };
  }

  it('previews without writing, then fills only empty fields and audits field names', async () => {
    const { id, admin, first, second } = await setup();
    await updateProfile(db, admin, first.id, { ...blank, version: 0, nickname: 'Tersimpan', fatherName: 'Ayah Lama' });
    const csv = '﻿NIS,Nama panggilan,Jenis kelamin,Tanggal lahir,Anak ke-,Dari bersaudara,Nama ayah,Cita-cita\r\n'
      + `${id}-1,Berkas,Laki-Laki,2017-05-16,2,3,Ayah Lama,-\r\n`
      + `${id}-2,Dua,perempuan,2018-01-02,1,1,"Ayah, Dua",Guru\r\n`;

    const preview = await importProfiles(db, admin, { csv });
    expect(preview).toMatchObject({ issues: [], students: 2, fields: 11, conflicts: 1 });
    expect(preview.rows).toEqual([
      { nis: `${id}-1`, name: 'Santri Satu', fill: ['Jenis kelamin', 'Tanggal lahir', 'Anak ke-', 'Dari bersaudara'], conflicts: ['Nama panggilan'] },
      { nis: `${id}-2`, name: 'Santri Dua', fill: ['Nama panggilan', 'Jenis kelamin', 'Tanggal lahir', 'Anak ke-', 'Dari bersaudara', 'Cita-cita', 'Nama ayah'], conflicts: [] }
    ]);
    expect((await getProfile(db, admin, second.id)).version).toBe(0);

    expect(await importProfiles(db, admin, { csv, confirmed: true })).toEqual({ updated: 2, fields: 11 });
    const one = await getProfile(db, admin, first.id);
    expect(one).toMatchObject({ version: 2, values: { nickname: 'Tersimpan', gender: 'L', birthDate: '2017-05-16', childOrder: 2, siblingCount: 3, fatherName: 'Ayah Lama', aspiration: null } });
    expect((await getProfile(db, admin, second.id)).values).toMatchObject({ nickname: 'Dua', gender: 'P', fatherName: 'Ayah, Dua', aspiration: 'Guru' });
    const audit = await db.query('select fields from student_profile_audit where student_id=$1 order by created_at', [second.id]);
    expect(audit.rows).toEqual([{ fields: ['Nama panggilan', 'Jenis kelamin', 'Tanggal lahir', 'Anak ke-', 'Dari bersaudara', 'Cita-cita', 'Nama ayah'] }]);

    // Running the same file again changes nothing.
    await expect(importProfiles(db, admin, { csv, confirmed: true })).rejects.toMatchObject({ status: 409 });
    // An open edit form with the old version cannot silently overwrite imported values.
    await expect(updateProfile(db, admin, second.id, { ...blank, version: 0 })).rejects.toMatchObject({ status: 409 });
  });

  it('reports every issue in the preview and refuses to save any row while one remains', async () => {
    const { id, admin, second } = await setup();
    const csv = 'NIS,Jenis kelamin,Tanggal lahir,Anak ke-,Dari bersaudara\n'
      + `${id}-2,X,2017-02-30,3,2\n`
      + `${id}-9,L,,,\n`
      + `${id}-2,L,,,\n`
      + `,P,,,\n`;
    const preview = await importProfiles(db, admin, { csv });
    expect(preview.issues).toEqual([
      'Baris 2 (NIS ' + `${id}-2): Jenis kelamin tidak valid.`,
      'Baris 2 (NIS ' + `${id}-2): Tanggal lahir tidak valid.`,
      `Baris 4: NIS ${id}-2 duplikat dalam berkas.`,
      'Baris 5: NIS kosong.',
      `Baris 2 (NIS ${id}-2): Anak ke- tidak boleh lebih besar dari jumlah bersaudara.`,
      `Baris 3: NIS ${id}-9 tidak ditemukan.`
    ]);
    await expect(importProfiles(db, admin, { csv, confirmed: true })).rejects.toMatchObject({ status: 400 });
    expect((await getProfile(db, admin, second.id)).version).toBe(0);
  });

  it('refuses unknown columns, non-admins and oversized files', async () => {
    const { id, admin, teacher } = await setup();
    await expect(importProfiles(db, admin, { csv: `NIS,NIK,Nama panggilan\n${id}-1,3401,Satu\n` })).rejects.toMatchObject({ status: 400, message: expect.stringContaining('NIK') });
    await expect(importProfiles(db, admin, { csv: 'Nama panggilan\nSatu\n' })).rejects.toMatchObject({ status: 400 });
    await expect(importProfiles(db, teacher, { csv: `NIS,Nama panggilan\n${id}-1,Satu\n` })).rejects.toMatchObject({ status: 403 });
    await expect(importProfiles(db, admin, { csv: 'x'.repeat(300_001) })).rejects.toMatchObject({ status: 400 });
  });
});

import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import ExcelJS from 'exceljs';
import { Pool } from 'pg';
import { afterAll, describe, expect, it } from 'vitest';
import { teacherHistoryImport } from './teacher-history-import';
import { teacherAttendance, saveTeacherAttendance } from './teacher-records';

describe.skipIf(process.env.LESSON_TEST_DATABASE !== '1')('teacher history import', () => {
  const db = new Pool({ connectionString: process.env.DATABASE_URL });
  afterAll(() => db.end());
  it('preserves nullable flags, notes, and schedules separately; rejects conflicting imports', async () => {
    const id = randomUUID(), admin = `${id}-admin`, teacher = `${id}-teacher`, other = `${id}-other`;
    for (const [user, role] of [[admin, 'admin'], [teacher, 'guru'], [other, 'guru']]) {
      await db.query('insert into "user"(id,name,email,"emailVerified") values($1,$1,$2,false)', [user, `${user}@example.test`]);
      await db.query('insert into user_role(user_id,role) values($1,$2)', [user, role]);
    }
    const w = new ExcelJS.Workbook(), monthly = w.addWorksheet('NOV.26'), schedule = w.addWorksheet('JAM AMAL');
    monthly.getCell('A5').value = 'Nama'; monthly.getCell('B5').value = ': Nama Sumber';
    monthly.getCell('B9').value = 2; monthly.getCell('C9').value = true; monthly.getCell('D9').value = false; monthly.getCell('I9').value = 'Catatan uji';
    schedule.getCell('B3').value = 'Jadwal Sumber'; schedule.getCell('B4').value = 'Hari'; schedule.getCell('C4').value = 'Datang'; schedule.getCell('D4').value = 'Pulang';
    for (const [i, day] of ['Senin','Selasa','Rabu','Kamis',"Jum'at",'Sabtu'].entries()) { schedule.getCell(i + 5, 2).value = day; schedule.getCell(i + 5, 3).value = i ? '-' : '15:30'; schedule.getCell(i + 5, 4).value = i ? '-' : '20:00'; }
    const file = Buffer.from(await w.xlsx.writeBuffer()).toString('base64');
    const attendance = { file, teacherId: teacher, kind: 'attendance', sheet: 'NOV.26', row: 5 };
    await expect(teacherHistoryImport(db, teacher, attendance)).rejects.toMatchObject({ status: 403 });
    expect(await teacherHistoryImport(db, admin, attendance)).toMatchObject({ sourceName: 'Nama Sumber', issues: [], entries: [{ date: '2026-11-02', h: true, session1: false, session2: null, note: 'Catatan uji' }] });
    expect((await teacherAttendance(db, teacher, teacher, '2026-11-02')).current).toBeNull();
    monthly.getCell('A9').value = 'Senin'; monthly.getCell('B9').value = null;
    const missingDate = { ...attendance, file: Buffer.from(await w.xlsx.writeBuffer()).toString('base64') };
    expect(await teacherHistoryImport(db, admin, missingDate)).toMatchObject({ issues: ['Baris 9: tanggal tidak tersedia atau tidak valid.'] });
    await expect(teacherHistoryImport(db, admin, { ...missingDate, confirmed: true })).rejects.toMatchObject({ status: 409 });
    expect(await teacherHistoryImport(db, admin, { ...attendance, confirmed: true })).toMatchObject({ imported: 1 });
    await expect(teacherHistoryImport(db, admin, { ...attendance, confirmed: true })).rejects.toMatchObject({ status: 409 });
    let report = await teacherAttendance(db, teacher, teacher, '2026-11-02');
    expect(report.current).toMatchObject({ h: true, session1: false, session2: null, note: 'Catatan uji', arrival: null, departure: null });
    await saveTeacherAttendance(db, admin, { teacherId: teacher, ...report.current });
    expect((await teacherAttendance(db, teacher, teacher, '2026-11-02')).current.session2).toBeNull();
    const scheduled = { file, teacherId: teacher, kind: 'schedule', row: 4, column: 2 };
    schedule.getCell('D5').value = '15:30';
    const equalTimes = { ...scheduled, file: Buffer.from(await w.xlsx.writeBuffer()).toString('base64') };
    expect(await teacherHistoryImport(db, admin, equalTimes)).toMatchObject({ issues: ['Baris 5: jam tidak valid atau sama.'] });
    await expect(teacherHistoryImport(db, admin, { ...equalTimes, confirmed: true })).rejects.toMatchObject({ status: 409 });
    expect(await teacherHistoryImport(db, admin, scheduled)).toMatchObject({ sourceName: 'Jadwal Sumber', issues: [], entries: expect.arrayContaining([{ weekday: 'Senin', arrival: '15:30', departure: '20:00' }]) });
    expect(await teacherHistoryImport(db, admin, { ...scheduled, confirmed: true })).toMatchObject({ imported: 6 });
    await expect(teacherHistoryImport(db, admin, { ...scheduled, confirmed: true })).rejects.toMatchObject({ status: 409 });
    report = await teacherAttendance(db, teacher, teacher, '2026-11-02');
    expect(report.weeklyMinutes).toBeNull();
    expect(report.schedules).toMatchObject([{ sourceLabel: 'Jadwal Sumber', entries: expect.arrayContaining([{ weekday: 'Senin', arrival: '15:30', departure: '20:00' }]) }]);
    await expect(teacherAttendance(db, other, teacher, '2026-11-02')).rejects.toMatchObject({ status: 403 });
  }, 30000);
  it.skipIf(!process.env.TPQ_TEACHER_SOURCE)('reads the provided workbook without importing its data', async () => {
    const id = randomUUID(), admin = `${id}-admin`, teacher = `${id}-teacher`;
    for (const [user, role] of [[admin, 'admin'], [teacher, 'guru']]) {
      await db.query('insert into "user"(id,name,email,"emailVerified") values($1,$1,$2,false)', [user, `${user}@example.test`]);
      await db.query('insert into user_role(user_id,role) values($1,$2)', [user, role]);
    }
    const file = (await readFile(process.env.TPQ_TEACHER_SOURCE!)).toString('base64');
    for (const input of [{ file, teacherId: teacher, kind: 'attendance', sheet: 'NOV.26', row: 5 }, { file, teacherId: teacher, kind: 'schedule', row: 4, column: 2 }]) {
      const preview = await teacherHistoryImport(db, admin, input);
      expect(preview.entries?.length).toBeGreaterThan(0);
      if (input.kind === 'attendance') expect(preview.issues?.length).toBeGreaterThan(0);
      else expect(preview.issues?.length).toBe(0);
    }
    const source = new ExcelJS.Workbook();
    await source.xlsx.load(Buffer.from(file, 'base64') as unknown as ExcelJS.Buffer);
    const original = source.getWorksheet('DES.26')!, anonymized = new ExcelJS.Workbook(), december = anonymized.addWorksheet('DES.26');
    for (let row = 5; row <= Math.min(original.rowCount, 65); row++) {
      if (row > 5 && original.getCell(row, 1).text.trim().toLowerCase() === 'nama') break;
      for (let col = 1; col <= 9; col++) {
        if (row === 5 && col === 2) december.getCell(row, col).value = ': Guru Uji';
        else december.getCell(row, col).value = original.getCell(row, col).value;
      }
    }
    const decemberInput = { file: Buffer.from(await anonymized.xlsx.writeBuffer()).toString('base64'), teacherId: teacher, kind: 'attendance', sheet: 'DES.26', row: 5 };
    const decemberPreview = await teacherHistoryImport(db, admin, decemberInput);
    expect(decemberPreview.sourceName).toBe('Guru Uji');
    expect(decemberPreview.entries?.some(entry => 'h' in entry && entry.h === false)).toBe(true);
    expect(decemberPreview.issues?.some(issue => issue.includes('tanggal tidak tersedia atau tidak valid'))).toBe(true);
    await expect(teacherHistoryImport(db, admin, { ...decemberInput, confirmed: true })).rejects.toMatchObject({ status: 409 });
    expect((await db.query('select count(*)::int as n from teacher_attendance where user_id=$1', [teacher])).rows[0].n).toBe(0);
  }, 30000);
});

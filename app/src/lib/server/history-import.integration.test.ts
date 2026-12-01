import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import ExcelJS from 'exceljs';
import { Pool } from 'pg';
import { afterAll, describe, expect, it } from 'vitest';
import { createClass, createStudent } from './master';
import { classReport, getLesson, saveLesson } from './lessons';
import { studentHistoryImport } from './history-import';

describe.skipIf(process.env.LESSON_TEST_DATABASE !== '1')('student history import', () => {
  const db = new Pool({ connectionString: process.env.DATABASE_URL });
  afterAll(() => db.end());
  it.skipIf(!process.env.TPQ_STUDENT_SOURCE)('matches anonymized source attendance to test classes without saving it', async () => {
    const id = randomUUID(), admin = `${id}-admin`;
    await db.query('insert into "user" (id,name,email,"emailVerified") values ($1,$1,$2,false)', [admin, `${admin}@example.test`]);
    await db.query('insert into user_role (user_id,role) values ($1,$2)', [admin, 'admin']);
    const source = new ExcelJS.Workbook();
    await source.xlsx.load(await readFile(process.env.TPQ_STUDENT_SOURCE!) as unknown as ExcelJS.Buffer);
    for (const sheetName of ['Angk. 1', 'Angk. 2', 'Angk. 3', 'Angk. 4', 'Angk.5', 'Angk.6']) {
    const from = source.getWorksheet(sheetName)!;
    const groups = new Set<string>();
    for (let row = 11; row <= 100; row++) if (/^\d+$/.test(from.getCell(row, 1).text.trim()) && from.getCell(row, 2).text.trim() && from.getCell(row, 3).text.trim()) groups.add(from.getCell(row, 3).text.trim());
    expect(groups.size).toBeGreaterThan(0);
    for (const [groupIndex, group] of [...groups].entries()) {
    const cls = await createClass(db, admin, { name: `Kelas Uji ${sheetName} ${groupIndex} ${id}` });
    const workbook = new ExcelJS.Workbook(), sheet = workbook.addWorksheet(sheetName);
    for (let row = 8; row <= 10; row++) for (let col = 1; col <= from.columnCount; col++) {
      const value = from.getCell(row, col).text.trim();
      if (value) sheet.getCell(row, col).value = value;
    }
    let expected = 0, students = 0;
    const expectedStatus: Record<string, number> = { '.': 0, A: 0, I: 0, S: 0 }, marks = new Map<string, string>();
    for (let row = 11; row <= 100; row++) {
      const number = from.getCell(row, 1).text.trim();
      if (!/^\d+$/.test(number) || !from.getCell(row, 2).text.trim() || from.getCell(row, 3).text.trim() !== group) continue;
      const name = `Santri Uji ${row}`;
      await createStudent(db, admin, { name, nis: `${id}-${sheetName}-${row}`, classId: cls.id, startsOn: '2026-01-01' });
      students++;
      sheet.getCell(row, 1).value = number; sheet.getCell(row, 2).value = name; sheet.getCell(row, 3).value = cls.name;
      for (let col = 4; col <= from.columnCount; col++) {
        const heading = from.getCell(8, col).text.trim(), mark = from.getCell(row, col).text.trim().toUpperCase();
        if ((heading === '.' || /^\d{1,2}$/.test(heading)) && Object.hasOwn(expectedStatus, mark)) { const cell = sheet.getCell(row, col); cell.value = mark; marks.set(cell.address, mark); expected++; expectedStatus[mark]++; }
      }
    }
    expect(students).toBeGreaterThan(0);
    if (!expected) continue;
    const input = { file: Buffer.from(await workbook.xlsx.writeBuffer()).toString('base64'), classId: cls.id, sheet: sheetName, year: 2026 };
    const preview = await studentHistoryImport(db, admin, input);
    const invalidDates = preview.issues?.filter(issue => /^Sel [A-Z]+\d+: tanggal tidak tersedia atau tidak valid\.$/.test(issue)).length ?? 0;
    expect((preview.entries?.length ?? 0) + invalidDates).toBe(expected);
    for (const issue of preview.issues ?? []) {
      const address = /^Sel ([A-Z]+\d+): tanggal tidak tersedia atau tidak valid\.$/.exec(issue)?.[1];
      if (address) { const code = marks.get(address); expect(code).toBeDefined(); expectedStatus[code!]--; }
    }
    for (const [code, attendance] of Object.entries({ '.': 'Hadir', A: 'Alpa', I: 'Izin', S: 'Sakit' })) {
      expect(preview.entries?.filter(entry => entry.attendance === attendance)).toHaveLength(expectedStatus[code]);
    }
    console.log(`Sumber ${sheetName}, kelompok ${groupIndex + 1}: ${students} santri sintetis, ${expected} tanda, ${preview.entries?.length ?? 0} entri dan ${preview.issues?.length ?? 0} masalah.`);
    expect((await classReport(db, admin, cls.id, '2026-07-01', 'Bulanan', 0)).summary.records).toBe(0);
    }
    }
  }, 240000);
  it('previews without writes, imports atomically, rejects duplicates and supports corrections', async () => {
    const id = randomUUID(), admin = `${id}-admin`, guardian = `${id}-guardian`;
    for (const [user, role] of [[admin, 'admin'], [guardian, 'wali']]) {
      await db.query('insert into "user" (id,name,email,"emailVerified") values ($1,$1,$2,false)', [user, `${user}@example.test`]);
      await db.query('insert into user_role (user_id,role) values ($1,$2)', [user, role]);
    }
    const cls = await createClass(db, admin, { name: `Kelas ${id}` });
    const child = await createStudent(db, admin, { name: 'Santri Uji', nis: id, classId: cls.id, startsOn: '2026-01-01' });
    const workbook = new ExcelJS.Workbook(), sheet = workbook.addWorksheet('Angk. 1');
    sheet.getCell('C8').value = 'KLS'; sheet.getCell('D8').value = 1; sheet.getCell('E8').value = 2;
    sheet.mergeCells('D9:E9'); sheet.getCell('D9').value = 'JULI'; sheet.getCell('D10').value = 6; sheet.getCell('E10').value = 7;
    sheet.getCell('A11').value = 1; sheet.getCell('B11').value = 'Santri Uji'; sheet.getCell('C11').value = cls.name;
    sheet.getCell('D11').value = '.'; sheet.getCell('E11').value = 'I';
    const file = Buffer.from(await workbook.xlsx.writeBuffer()).toString('base64');
    const input = { file, classId: cls.id, sheet: 'Angk. 1', year: 2026 };
    await expect(studentHistoryImport(db, guardian, input)).rejects.toMatchObject({ status: 403 });
    const preview = await studentHistoryImport(db, admin, input);
    expect(preview).toMatchObject({ issues: [], entries: [{ date: '2026-07-06', attendance: 'Hadir' }, { date: '2026-07-07', attendance: 'Izin' }] });
    sheet.unMergeCells('D9:E9');
    sheet.getCell('D9').value = 'AGUSTUS'; sheet.getCell('E9').value = 'SEPTEEMBER';
    sheet.getCell('F8').value = 3; sheet.getCell('F10').value = 8; sheet.getCell('F11').value = '.';
    const unknownMonth = { ...input, file: Buffer.from(await workbook.xlsx.writeBuffer()).toString('base64') };
    const unknownPreview = await studentHistoryImport(db, admin, unknownMonth);
    expect(unknownPreview.entries).toEqual([{ date: '2026-08-06', studentId: child.id, name: 'Santri Uji', nis: id, attendance: 'Hadir' }]);
    expect(unknownPreview.issues).toEqual(expect.arrayContaining(['Sel E11: tanggal tidak tersedia atau tidak valid.', 'Sel F11: tanggal tidak tersedia atau tidak valid.']));
    await expect(studentHistoryImport(db, admin, { ...unknownMonth, confirmed: true })).rejects.toMatchObject({ status: 409 });
    sheet.getCell('F8').value = null; sheet.getCell('F10').value = null; sheet.getCell('F11').value = null;
    sheet.getCell('D9').value = 'JULI'; sheet.getCell('E9').value = null; sheet.mergeCells('D9:E9');
    expect((await classReport(db, admin, cls.id, '2026-07-01', 'Bulanan', 0)).summary.records).toBe(0);
    sheet.getCell('E10').value = 6;
    const repeated = { ...input, file: Buffer.from(await workbook.xlsx.writeBuffer()).toString('base64') };
    expect(await studentHistoryImport(db, admin, repeated)).toMatchObject({ issues: expect.arrayContaining(['Tanggal 2026-07-06 muncul pada lebih dari satu kolom; periksa nomor pertemuan.']) });
    sheet.getCell('E10').value = null;
    const invalid = { ...input, file: Buffer.from(await workbook.xlsx.writeBuffer()).toString('base64') };
    expect(await studentHistoryImport(db, admin, invalid)).toMatchObject({ issues: ['Sel E11: tanggal tidak tersedia atau tidak valid.'] });
    await expect(studentHistoryImport(db, admin, { ...invalid, confirmed: true })).rejects.toMatchObject({ status: 409 });
    expect((await classReport(db, admin, cls.id, '2026-07-01', 'Bulanan', 0)).summary.records).toBe(0);
    expect(await studentHistoryImport(db, admin, { ...input, confirmed: true })).toMatchObject({ imported: 2, sessions: 2 });
    const report = await classReport(db, admin, cls.id, '2026-07-01', 'Bulanan', 0);
    expect(report.summary).toMatchObject({ records: 2, hadir: 1, izin: 1, fluencyPercent: null });
    await expect(studentHistoryImport(db, admin, { ...input, confirmed: true })).rejects.toMatchObject({ status: 409 });
    const session = (await db.query('select id from lesson_session where class_id=$1 and session_date=$2', [cls.id, '2026-07-06'])).rows[0];
    const lesson = await getLesson(db, admin, session.id);
    await saveLesson(db, admin, session.id, { version: lesson.version, state: 'submitted', reason: 'Koreksi presensi', entries: [{ studentId: child.id, attendance: 'Sakit' }] });
    expect((await classReport(db, admin, cls.id, '2026-07-01', 'Bulanan', 0)).summary).toMatchObject({ sakit: 1, izin: 1 });
  }, 30000);
});

import { createHash, randomUUID } from 'node:crypto';
import type { Pool } from 'pg';
import { adminTransaction, MasterError, requiredText, validDate } from './master';
import { readHistoryWorkbook } from './history-import';
import { teacherWorkMinutes } from '../teacher-attendance';

const monthNumbers: Record<string, number> = { JAN: 1, FEB: 2, MAR: 3, APRIL: 4, MEI: 5, JUNI: 6, JULI: 7, AGT: 8, SEP: 9, OKT: 10, NOV: 11, DES: 12 };
const days = ["Senin", "Selasa", "Rabu", "Kamis", "Jum'at", "Sabtu"];

function time(value: unknown): string | null | undefined {
  if (value === null || value === undefined || value === '' || value === '-') return null;
  if (value instanceof Date && Number.isFinite(value.getTime()) && value.getUTCSeconds() === 0 && value.getUTCMilliseconds() === 0) return `${String(value.getUTCHours()).padStart(2, '0')}:${String(value.getUTCMinutes()).padStart(2, '0')}`;
  if (typeof value === 'number' && value >= 0 && value < 1 && Math.abs(value * 1440 - Math.round(value * 1440)) < 0.00001) return `${String(Math.floor(Math.round(value * 1440) / 60)).padStart(2, '0')}:${String(Math.round(value * 1440) % 60).padStart(2, '0')}`;
  if (typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return value;
  return undefined;
}

export async function teacherHistoryImport(db: Pool, actorId: string, input: Record<string, unknown>) {
  return adminTransaction(db, actorId, async client => {
    const teacherId = requiredText(input.teacherId, 'Guru', 100);
    const kind = input.kind;
    if (kind !== 'attendance' && kind !== 'schedule') throw new MasterError(400, 'Jenis impor tidak valid.');
    const row = input.row;
    if (typeof row !== 'number' || !Number.isInteger(row) || row < 2 || row > 2000) throw new MasterError(400, 'Baris blok sumber tidak valid.');
    const teacher = await client.query('select u.name from "user" u join user_role r on r.user_id=u.id where u.id=$1 and r.role=$2 for update of u', [teacherId, 'guru']);
    if (!teacher.rowCount) throw new MasterError(404, 'Akun guru tidak ditemukan.');
    const workbook = await readHistoryWorkbook(input.file);
    const issues: string[] = [];
    if (kind === 'attendance') {
      const name = requiredText(input.sheet, 'Tab', 30);
      const parts = /^([A-Z]+)\.26$/i.exec(name.toUpperCase());
      const month = parts && monthNumbers[parts[1]];
      const sheet = workbook.getWorksheet(name);
      if (!month || !sheet || sheet.rowCount > 2000 || sheet.columnCount > 30 || sheet.getCell(row, 1).text.trim().toLowerCase() !== 'nama') throw new MasterError(400, 'Tab atau baris nama guru tidak sesuai sumber.');
      const sourceName = requiredText(sheet.getCell(row, 2).text.replace(/^\s*:\s*/, ''), 'Nama guru sumber', 200);
      const entries: { date: string; h: boolean | null; session1: boolean | null; session2: boolean | null; session3: boolean | null; ev: boolean | null; tb: boolean | null; note: string | null }[] = [];
      for (let r = row + 1; r <= Math.min(sheet.rowCount, row + 60); r++) {
        if (sheet.getCell(r, 1).text.trim().toLowerCase() === 'nama') break;
        const dayValue = sheet.getCell(r, 2).value;
        if (typeof dayValue !== 'number' || !Number.isInteger(dayValue)) {
          const dayName = sheet.getCell(r, 1).text.trim().toLowerCase();
          if ([...days, 'Minggu'].some(day => day.toLowerCase() === dayName) && Array.from({ length: 7 }, (_, i) => sheet.getCell(r, i + 3).value).some(value => value !== null && value !== '')) issues.push(`Baris ${r}: tanggal tidak tersedia atau tidak valid.`);
          continue;
        }
        let date: string;
        try { date = validDate(`2026-${String(month).padStart(2, '0')}-${String(dayValue).padStart(2, '0')}`); } catch { issues.push(`Baris ${r}: tanggal tidak valid.`); continue; }
        const flags = Array.from({ length: 6 }, (_, i) => sheet.getCell(r, i + 3).value);
        const noteCell = sheet.getCell(r, 9).value;
        if (flags.some(v => v !== null && typeof v !== 'boolean') || (noteCell !== null && typeof noteCell !== 'string') || (typeof noteCell === 'string' && noteCell.length > 1000)) { issues.push(`Baris ${r}: centang atau keterangan tidak valid.`); continue; }
        if (flags.every(v => v === null) && !noteCell) continue;
        const [h, session1, session2, session3, ev, tb] = flags as (boolean | null)[];
        entries.push({ date, h, session1, session2, session3, ev, tb, note: typeof noteCell === 'string' ? noteCell.trim() || null : null });
      }
      if (new Set(entries.map(e => e.date)).size !== entries.length) issues.push('Tanggal tercatat lebih dari sekali pada blok ini.');
      const existing = await client.query('select attendance_date::text as date from teacher_attendance where user_id=$1 and attendance_date=any($2::date[])', [teacherId, entries.map(e => e.date)]);
      for (const found of existing.rows) issues.push(`Tanggal ${found.date}: presensi sudah tersedia.`);
      if (!entries.length && !issues.length) issues.push('Tidak ada catatan yang dapat diimpor.');
      if (input.confirmed !== true) return { kind, sourceName, teacherName: teacher.rows[0].name, entries, issues };
      if (issues.length) throw new MasterError(409, 'Pratinjau mengandung masalah; tidak ada data yang diimpor.');
      for (const e of entries) {
        await client.query('insert into teacher_attendance(user_id,attendance_date,h,session1,session2,session3,ev,tb,note) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)', [teacherId, e.date, e.h, e.session1, e.session2, e.session3, e.ev, e.tb, e.note]);
        await client.query('insert into teacher_attendance_audit(id,actor_id,teacher_id,attendance_date,after_data) values ($1,$2,$3,$4,$5)', [randomUUID(), actorId, teacherId, e.date, JSON.stringify({ ...e, arrival: null, departure: null, version: 1 })]);
      }
      return { imported: entries.length };
    }
    const column = input.column;
    if (typeof column !== 'number' || !Number.isInteger(column) || column < 1 || column > 23) throw new MasterError(400, 'Kolom blok jadwal tidak valid.');
    const sheet = workbook.getWorksheet('JAM AMAL');
    if (!sheet || sheet.rowCount > 2000 || sheet.columnCount > 40 || sheet.getCell(row, column).text.trim().toLowerCase() !== 'hari' || sheet.getCell(row, column + 1).text.trim().toLowerCase() !== 'datang' || sheet.getCell(row, column + 2).text.trim().toLowerCase() !== 'pulang') throw new MasterError(400, 'Blok jadwal tidak sesuai sumber.');
    const sourceName = requiredText(sheet.getCell(row - 1, column).text, 'Identitas sumber jadwal', 200);
    const entries: { weekday: string; arrival: string | null; departure: string | null }[] = [];
    for (let i = 0; i < days.length; i++) {
      const r = row + i + 1, weekday = sheet.getCell(r, column).text.trim();
      if (weekday.toLowerCase() !== days[i].toLowerCase()) { issues.push(`Baris ${r}: hari tidak sesuai.`); continue; }
      const arrival = time(sheet.getCell(r, column + 1).value), departure = time(sheet.getCell(r, column + 2).value);
      if (arrival === undefined || departure === undefined || (arrival === null) !== (departure === null) || (arrival && departure && teacherWorkMinutes(arrival, departure) === null)) { issues.push(`Baris ${r}: jam tidak valid atau sama.`); continue; }
      entries.push({ weekday, arrival, departure });
    }
    const sourceKey = createHash('sha256').update(String(input.file)).update(`:${row}:${column}`).digest('hex');
    if ((await client.query('select id from teacher_schedule_snapshot where teacher_id=$1 and source_key=$2', [teacherId, sourceKey])).rowCount) issues.push('Blok jadwal ini sudah diimpor.');
    if (input.confirmed !== true) return { kind, sourceName, teacherName: teacher.rows[0].name, entries, issues };
    if (issues.length) throw new MasterError(409, 'Pratinjau mengandung masalah; tidak ada data yang diimpor.');
    const id = randomUUID();
    await client.query('insert into teacher_schedule_snapshot(id,teacher_id,source_label,source_key,created_by) values ($1,$2,$3,$4,$5)', [id, teacherId, sourceName, sourceKey, actorId]);
    for (const e of entries) await client.query('insert into teacher_schedule_entry(snapshot_id,weekday,arrival,departure) values ($1,$2,$3,$4)', [id, e.weekday, e.arrival, e.departure]);
    return { imported: entries.length };
  });
}

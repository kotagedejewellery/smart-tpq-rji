import ExcelJS from 'exceljs';
import { randomUUID } from 'node:crypto';
import { promisify } from 'node:util';
import { inflateRaw } from 'node:zlib';
import type { Pool } from 'pg';
import { adminTransaction, MasterError, requiredText, validDate } from './master';

const months: Record<string, number> = { JANUARI: 1, FEBRUARI: 2, MARET: 3, APRIL: 4, MEI: 5, JUNI: 6, JULI: 7, AGUSTUS: 8, SEPTEMBER: 9, OKTOBER: 10, NOVEMBER: 11, DESEMBER: 12 };
const statuses: Record<string, string> = { '.': 'Hadir', A: 'Alpa', I: 'Izin', S: 'Sakit' };

const inflate = promisify(inflateRaw);

async function checkArchive(buffer: Buffer) {
  const start = Math.max(0, buffer.length - 65557);
  let end = -1;
  for (let i = buffer.length - 22; i >= start; i--) if (buffer.readUInt32LE(i) === 0x06054b50) { end = i; break; }
  if (end < 0 || end + 22 + buffer.readUInt16LE(end + 20) !== buffer.length) throw new MasterError(400, 'Arsip XLSX tidak valid.');
  const count = buffer.readUInt16LE(end + 10), size = buffer.readUInt32LE(end + 12), offset = buffer.readUInt32LE(end + 16);
  if (!count || count > 1000 || offset + size !== end || buffer.readUInt16LE(end + 4) || buffer.readUInt16LE(end + 6) || buffer.readUInt16LE(end + 8) !== count) throw new MasterError(400, 'Arsip XLSX tidak didukung.');
  let cursor = offset, total = 0;
  const names = new Set<string>();
  for (let i = 0; i < count; i++) {
    if (cursor + 46 > end || buffer.readUInt32LE(cursor) !== 0x02014b50) throw new MasterError(400, 'Arsip XLSX tidak valid.');
    const flags = buffer.readUInt16LE(cursor + 8), method = buffer.readUInt16LE(cursor + 10);
    const compressed = buffer.readUInt32LE(cursor + 20), expanded = buffer.readUInt32LE(cursor + 24);
    const nameLength = buffer.readUInt16LE(cursor + 28), extraLength = buffer.readUInt16LE(cursor + 30), commentLength = buffer.readUInt16LE(cursor + 32);
    const local = buffer.readUInt32LE(cursor + 42), next = cursor + 46 + nameLength + extraLength + commentLength;
    if (next > end || !nameLength || local + 30 > offset || buffer.readUInt32LE(local) !== 0x04034b50 || (flags & 0x41) || ![0, 8].includes(method)) throw new MasterError(400, 'Arsip XLSX tidak didukung.');
    const nameBytes = buffer.subarray(cursor + 46, cursor + 46 + nameLength);
    const name = nameBytes.toString('utf8');
    if (names.has(name) || name.includes('\\') || name.startsWith('/') || name.includes('\0') || name.split('/').includes('..')) throw new MasterError(400, 'Nama berkas dalam XLSX tidak valid.');
    names.add(name);
    const localNameLength = buffer.readUInt16LE(local + 26), localExtraLength = buffer.readUInt16LE(local + 28);
    const dataStart = local + 30 + localNameLength + localExtraLength;
    if (buffer.readUInt16LE(local + 6) !== flags || buffer.readUInt16LE(local + 8) !== method || localNameLength !== nameLength || dataStart > offset || compressed > offset - dataStart || !buffer.subarray(local + 30, local + 30 + localNameLength).equals(nameBytes)) throw new MasterError(400, 'Arsip XLSX tidak valid.');
    total += expanded;
    if (total > 20_000_000) throw new MasterError(413, 'Isi XLSX terlalu besar.');
    const data = buffer.subarray(dataStart, dataStart + compressed);
    if (method === 0) {
      if (compressed !== expanded) throw new MasterError(400, 'Ukuran isi XLSX tidak sesuai.');
    } else {
      let result: Buffer;
      try { result = await inflate(data, { maxOutputLength: Math.max(1, expanded) }); }
      catch (err) {
        if (err instanceof Error && 'code' in err && err.code === 'ERR_BUFFER_TOO_LARGE') throw new MasterError(413, 'Isi XLSX melebihi ukuran yang dinyatakan.');
        throw new MasterError(400, 'Arsip XLSX tidak valid.');
      }
      if (result.length !== expanded) throw new MasterError(400, 'Ukuran isi XLSX tidak sesuai.');
    }
    cursor = next;
  }
  if (cursor !== end) throw new MasterError(400, 'Arsip XLSX tidak valid.');
}

export async function readHistoryWorkbook(value: unknown) {
  if (typeof value !== 'string' || value.length > 2_800_000 || !/^[A-Za-z0-9+/]*={0,2}$/.test(value)) throw new MasterError(400, 'Berkas tidak valid atau terlalu besar.');
  const bytes = Buffer.from(value, 'base64');
  await checkArchive(bytes);
  const workbook = new ExcelJS.Workbook();
  try { await workbook.xlsx.load(bytes as unknown as ExcelJS.Buffer); }
  catch { throw new MasterError(400, 'Berkas XLSX tidak dapat dibaca.'); }
  return workbook;
}

export async function studentHistoryImport(db: Pool, actorId: string, input: Record<string, unknown>) {
  return adminTransaction(db, actorId, async client => {
    const classId = requiredText(input.classId, 'Kelas', 100);
    const sheetName = requiredText(input.sheet, 'Nama tab', 100);
    if (input.year !== 2026) throw new MasterError(400, 'Tahun sumber harus 2026.');
    const cls = await client.query('select id, name from school_class where id=$1 for share', [classId]);
    if (!cls.rowCount) throw new MasterError(404, 'Kelas tidak ditemukan.');
    const workbook = await readHistoryWorkbook(input.file);
    const sheet = workbook.getWorksheet(sheetName);
    if (!sheet || !/^(Angk\.?\s*[1-6]|SDN\.[1-3])$/i.test(sheet.name)) throw new MasterError(400, 'Tab presensi tidak ditemukan.');
    if (sheet.columnCount > 100 || sheet.rowCount > 2000) throw new MasterError(413, 'Ukuran tab melebihi batas pemeriksaan.');
    const hasClass = sheet.getCell('C8').text.trim().toUpperCase() === 'KLS';
    const startColumn = hasClass ? 4 : 3;
    const enrollments = await client.query(`select s.id, s.name, s.nis, e.starts_on::text as start, e.ends_on::text as "end" from student s join class_enrollment e on e.student_id=s.id where e.class_id=$1 for share of s,e`, [classId]);
    const entries: { date: string; studentId: string; name: string; nis: string; attendance: string }[] = [];
    const issues: string[] = [];
    const dateColumns = new Map<string, number>();
    let month = 0;
    const endColumn = sheet.columnCount;
    for (let col = startColumn; col <= endColumn; col++) {
      const heading = sheet.getRow(8).getCell(col).text.trim();
      if (heading !== '.' && !/^\d{1,2}$/.test(heading)) continue;
      const monthText = sheet.getRow(9).getCell(col).text.trim().toUpperCase();
      if (monthText) month = months[monthText] ?? 0;
      const dayText = sheet.getRow(10).getCell(col).text.trim();
      const day = /^\d{1,2}$/.test(dayText) ? Number(dayText) : 0;
      let date = '';
      if (month && day) { try { date = validDate(`2026-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`); } catch { date = ''; } }
      for (let row = 11; row <= sheet.rowCount; row++) {
        const n = sheet.getRow(row).getCell(1).text.trim(), name = sheet.getRow(row).getCell(2).text.trim();
        if (!/^\d+$/.test(n) || !name) continue;
        const sourceClass = hasClass ? sheet.getRow(row).getCell(3).text.trim() : '';
        if (sourceClass && sourceClass !== cls.rows[0].name) continue;
        const cell = sheet.getRow(row).getCell(col);
        const raw = cell.text.trim().toUpperCase();
        if (!raw) continue;
        if (!statuses[raw]) { issues.push(`Sel ${cell.address}: kode presensi tidak dikenal.`); continue; }
        if (!date) { issues.push(`Sel ${cell.address}: tanggal tidak tersedia atau tidak valid.`); continue; }
        if (dateColumns.has(date) && dateColumns.get(date) !== col) {
          const issue = `Tanggal ${date} muncul pada lebih dari satu kolom; periksa nomor pertemuan.`;
          if (!issues.includes(issue)) issues.push(issue);
        } else dateColumns.set(date, col);
        const matches = enrollments.rows.filter(item => item.name === name && item.start <= date && (!item.end || item.end >= date));
        if (matches.length !== 1) { issues.push(`Baris ${row}, tanggal ${date}: nama tidak cocok dengan satu penempatan kelas.`); continue; }
        entries.push({ date, studentId: matches[0].id, name: matches[0].name, nis: matches[0].nis, attendance: statuses[raw] });
      }
    }
    if (entries.length > 10000 || issues.length > 1000) throw new MasterError(413, 'Data terlalu banyak; pecah sumber menjadi bagian lebih kecil.');
    const dates = [...new Set(entries.map(row => row.date))].sort();
    if (input.confirmed === true) for (const date of dates) await client.query('select pg_advisory_xact_lock(hashtext($1), hashtext($2))', [classId, date]);
    if (new Set(entries.map(row => `${row.date}/${row.studentId}`)).size !== entries.length) issues.push('Ada santri dengan lebih dari satu catatan pada tanggal yang sama.');
    const existing = await client.query('select session_date::text as date from lesson_session where class_id=$1 and session_date = any($2::date[])', [classId, dates]);
    for (const row of existing.rows) issues.push(`Tanggal ${row.date}: sudah ada pertemuan pada kelas ini.`);
    if (!entries.length && !issues.length) issues.push('Tidak ada catatan yang dapat diimpor.');
    if (input.confirmed !== true) return { className: cls.rows[0].name, sheet: sheet.name, entries, issues };
    if (issues.length) throw new MasterError(409, 'Pratinjau mengandung masalah; tidak ada data yang diimpor.');
    for (const date of dates) {
      const id = randomUUID();
      await client.query("insert into lesson_session (id,class_id,session_date,number,state,created_by,source) values ($1,$2,$3,1,'submitted',$4,'history')", [id, classId, date, actorId]);
      const rows = entries.filter(row => row.date === date);
      for (const row of rows) await client.query('insert into lesson_entry(session_id,student_id,student_name,student_nis,attendance) values ($1,$2,$3,$4,$5)', [id, row.studentId, row.name, row.nis, row.attendance]);
      await client.query("insert into lesson_audit(id,session_id,actor_id,action,after_data) values ($1,$2,$3,'submitted',$4)", [randomUUID(), id, actorId, JSON.stringify(rows)]);
    }
    return { imported: entries.length, sessions: dates.length };
  });
}

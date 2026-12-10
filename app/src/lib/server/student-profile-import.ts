import type { Pool } from 'pg';
import { adminTransaction, MasterError } from './master';
import { parseField, selectList, writeProfile } from './student-profile';
import { parseCsvRows } from '../operations';
import { profileFields, type ProfileField, type ProfileValues } from '../student-profile-fields';

export const MAX_PROFILE_CSV = 300_000;
const MAX_ROWS = 500;
const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');
const genders: Record<string, string> = { l: 'L', 'laki-laki': 'L', 'laki laki': 'L', p: 'P', perempuan: 'P' };

type Row = { line: number; nis: string; values: ProfileValues };

// Header: NIS plus any biodata labels (e.g. "Nama panggilan"). Unknown columns are refused so
// unapproved data such as NIK can never slip in through a spreadsheet export.
function parseRows(csv: string, issues: string[]): Row[] {
  const parsed = parseCsvRows(csv);
  if ('error' in parsed) throw new MasterError(400, parsed.error);
  const [header = [], ...body] = parsed.rows;
  const columns = header.map(norm);
  const nisAt = columns.indexOf('nis');
  const fieldAt = columns.map(c => profileFields.find(f => norm(f.label) === c));
  const unknown = header.filter((h, i) => i !== nisAt && !fieldAt[i]).map(h => h.trim() || '(kosong)');
  if (nisAt < 0 || unknown.length || new Set(columns).size !== columns.length || !fieldAt.some(Boolean))
    throw new MasterError(400, `Header harus berisi NIS dan judul kolom biodata yang dikenal${unknown.length ? `; kolom tidak dikenal: ${unknown.join(', ')}` : ''}.`);
  const rows: Row[] = [];
  const seen = new Set<string>();
  body.forEach((cells, index) => {
    const line = index + 2;
    if (cells.every(c => !c.trim())) return;
    if (cells.length !== header.length) { issues.push(`Baris ${line}: jumlah kolom tidak sesuai header.`); return; }
    const nis = cells[nisAt].trim();
    if (!nis) { issues.push(`Baris ${line}: NIS kosong.`); return; }
    if (seen.has(nis.toLowerCase())) { issues.push(`Baris ${line}: NIS ${nis} duplikat dalam berkas.`); return; }
    seen.add(nis.toLowerCase());
    const values: ProfileValues = {};
    fieldAt.forEach((field, i) => {
      if (!field) return;
      let raw = cells[i].trim();
      if (raw === '-') raw = '';
      if (field.type === 'gender' && raw) raw = genders[norm(raw)] ?? raw;
      try { const value = parseField(field, raw); if (value !== null) values[field.key] = value; }
      catch (err) { if (err instanceof MasterError) issues.push(`Baris ${line} (NIS ${nis}): ${err.message}`); else throw err; }
    });
    rows.push({ line, nis, values });
  });
  return rows;
}

// Fills only fields that are still empty; stored values are never overwritten, differences are reported.
// Preview (confirmed !== true) writes nothing. Saving is all-or-nothing and refused while any issue remains.
export async function importProfiles(db: Pool, userId: string, input: Record<string, unknown>) {
  return adminTransaction(db, userId, async client => {
    if (typeof input.csv !== 'string' || !input.csv.trim() || input.csv.length > MAX_PROFILE_CSV) throw new MasterError(400, 'Berkas CSV tidak valid atau terlalu besar.');
    const apply = input.confirmed === true;
    const issues: string[] = [];
    const rows = parseRows(input.csv, issues);
    if (!rows.length && !issues.length) throw new MasterError(400, 'Berkas tidak berisi data santri.');
    if (rows.length > MAX_ROWS) throw new MasterError(400, 'Berkas maksimal 500 santri.');
    // Locking the student rows serialises with biodata edits, which lock the same row.
    const stored = (await client.query(`select s.id, lower(s.nis) as key, s.name, ${selectList}, p.version
      from student s left join student_profile p on p.student_id = s.id
      where not s.nis_temporary and lower(s.nis) = any($1::text[]) ${apply ? 'for update of s' : ''}`, [rows.map(r => r.nis.toLowerCase())])).rows;
    const byNis = new Map(stored.map(s => [s.key as string, s]));
    const plan: { id: string; nis: string; name: string; merged: ProfileValues; fill: ProfileField[]; conflicts: ProfileField[] }[] = [];
    for (const row of rows) {
      const current = byNis.get(row.nis.toLowerCase());
      if (!current) { issues.push(`Baris ${row.line}: NIS ${row.nis} tidak ditemukan.`); continue; }
      const merged: ProfileValues = {}, fill: ProfileField[] = [], conflicts: ProfileField[] = [];
      for (const f of profileFields) {
        const before = current[f.key] ?? null, incoming = row.values[f.key] ?? null;
        merged[f.key] = before ?? incoming;
        if (incoming === null) continue;
        if (before === null) fill.push(f); else if (before !== incoming) conflicts.push(f);
      }
      if (merged.childOrder !== null && merged.siblingCount !== null && Number(merged.childOrder) > Number(merged.siblingCount))
        issues.push(`Baris ${row.line} (NIS ${row.nis}): Anak ke- tidak boleh lebih besar dari jumlah bersaudara.`);
      plan.push({ id: current.id, nis: row.nis, name: current.name, merged, fill, conflicts });
    }
    const fields = plan.reduce((n, p) => n + p.fill.length, 0);
    if (!apply) return {
      issues, fields,
      students: plan.length,
      conflicts: plan.reduce((n, p) => n + p.conflicts.length, 0),
      rows: plan.map(p => ({ nis: p.nis, name: p.name, fill: p.fill.map(f => f.label), conflicts: p.conflicts.map(f => f.label) }))
    };
    if (issues.length) throw new MasterError(400, `${issues[0]}${issues.length > 1 ? ` (dan ${issues.length - 1} masalah lain)` : ''} Tidak ada biodata yang disimpan.`);
    if (!fields) throw new MasterError(409, 'Tidak ada isian kosong yang dapat diisi.');
    const changed = plan.filter(p => p.fill.length);
    for (const p of changed) await writeProfile(client, userId, p.id, p.merged, p.fill);
    return { updated: changed.length, fields };
  });
}

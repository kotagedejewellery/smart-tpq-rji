export function summarizeAttendance(records: { attendance: string; fluency: string; adab?: string | null }[]) {
  const recorded = records.filter((record) => ['Hadir', 'Izin', 'Sakit', 'Alpa'].includes(record.attendance));
  const present = recorded.filter((record) => record.attendance === 'Hadir').length;
  const fluent = records.filter((record) => record.attendance === 'Hadir' && record.fluency === 'Lancar').length;
  const assessed = records.filter((record) => record.attendance === 'Hadir' && ['Lancar', 'Belum lancar'].includes(record.fluency)).length;
  // Adab baik among present students who were rated; lessons from before adab existed are not counted.
  const good = records.filter((record) => record.attendance === 'Hadir' && record.adab === 'Baik').length;
  const rated = records.filter((record) => record.attendance === 'Hadir' && (record.adab === 'Baik' || record.adab === 'Tidak baik')).length;
  return { present, fluent, attendancePercent: recorded.length ? Math.round(100 * present / recorded.length) : null, fluencyPercent: assessed ? Math.round(100 * fluent / assessed) : null,
    adabPercent: rated ? Math.round(100 * good / rated) : null };
}

export function parseStudentCsv(text: string): { valid: { id: string; name: string; className: string }[]; errors: string[] } {
  const parsed = parseCsvRows(text);
  if ('error' in parsed) return { valid: [], errors: [parsed.error] };
  const { rows } = parsed;
  const header = rows.shift()?.map((s) => s.trim().toLowerCase());
  if (!header || header.length !== 3 || header.join(',') !== 'nis,nama,kelas') return { valid: [], errors: ['Header harus: NIS,Nama,Kelas.'] };
  const valid: { id: string; name: string; className: string }[] = [];
  const errors: string[] = [];
  const ids = new Set<string>();
  rows.forEach((values, index) => {
    if (values.every((v) => !v.trim())) return;
    const [id, name, className] = values.map((v) => v.trim());
    if (values.length !== 3 || !name || !className) errors.push(`Baris ${index + 2}: isi nama dan kelas.`);
    else if (/^[=+@\-\t\r]/.test(id) || /^[=+@\-\t\r]/.test(name) || /^[=+@\-\t\r]/.test(className)) errors.push(`Baris ${index + 2}: karakter awal tidak didukung.`);
    else if (id && ids.has(id.toLowerCase())) errors.push(`Baris ${index + 2}: NIS duplikat dalam berkas.`);
    else { if (id) ids.add(id.toLowerCase()); valid.push({ id, name, className }); }
  });
  return { valid, errors };
}

// RFC 4180 style rows (quoted fields, "" escapes, CRLF or LF); a leading BOM is ignored.
export function parseCsvRows(text: string): { rows: string[][] } | { error: string } {
  const rows: string[][] = [];
  let row: string[] = [], field = '', quoted = false, closed = false;
  text = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') { quoted = false; closed = true; }
      else field += ch;
    } else if (ch === '"' && !field && !closed) quoted = true;
    else if (ch === ',') { row.push(field); field = ''; closed = false; }
    else if (ch === '\n' || ch === '\r') {
      row.push(field); rows.push(row); row = []; field = ''; closed = false;
      if (ch === '\r' && text[i + 1] === '\n') i++;
    } else if (closed || ch === '"') return { error: 'Format CSV tidak valid.' };
    else field += ch;
  }
  if (quoted) return { error: 'Tanda kutip CSV tidak lengkap.' };
  if (field || row.length || closed) { row.push(field); rows.push(row); }
  return { rows };
}

export function toCsv(rows: readonly (readonly string[])[]): string {
  return '\uFEFF' + rows.map((row) => row.map((value) => {
    const safe = /^[\s]*[=+@\-\t\r]/.test(value) ? `'${value}` : value;
    return `"${safe.replaceAll('"', '""')}"`;
  }).join(',')).join('\r\n');
}

export function matchesReportPeriod(date: string, anchor: string, period: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{4}-\d{2}-\d{2}$/.test(anchor)) return false;
  const day = new Date(`${date}T00:00:00Z`);
  const base = new Date(`${anchor}T00:00:00Z`);
  if (!Number.isFinite(day.getTime()) || !Number.isFinite(base.getTime()) || day.toISOString().slice(0, 10) !== date || base.toISOString().slice(0, 10) !== anchor) return false;
  if (period === 'Harian') return date === anchor;
  if (period === 'Bulanan') return date.slice(0, 7) === anchor.slice(0, 7);
  if (period === 'Tahunan') return date.slice(0, 4) === anchor.slice(0, 4);
  if (period === 'Pekanan') {
    const start = base.getTime() - ((base.getUTCDay() + 6) % 7) * 86400000;
    return day.getTime() >= start && day.getTime() < start + 7 * 86400000;
  }
  return false;
}


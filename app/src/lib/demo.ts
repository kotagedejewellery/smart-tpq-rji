export type Student = { id: string; name: string; className: string; jilid: string; page: string; attendance: string; fluency: string };
export const students: Student[] = [
  { id: 'S-001', name: 'Alya Rahma', className: 'Kelas 1A', jilid: '2', page: '18', attendance: 'Hadir', fluency: 'Lancar' },
  { id: 'S-002', name: 'Faris Hakim', className: 'Kelas 1A', jilid: '2', page: '16', attendance: 'Hadir', fluency: 'Belum lancar' },
  { id: 'S-003', name: 'Naila Azzahra', className: 'Kelas 1A', jilid: '3', page: '5', attendance: 'Hadir', fluency: 'Lancar' },
  { id: 'S-004', name: 'Rafi Ibrahim', className: 'Kelas 1A', jilid: '2', page: '12', attendance: 'Izin', fluency: 'Lancar' },
  { id: 'S-005', name: 'Zahra Salma', className: 'Kelas 1B', jilid: '1', page: '24', attendance: 'Hadir', fluency: 'Lancar' },
  { id: 'S-006', name: 'Ammar Yusuf', className: 'Kelas 1B', jilid: '2', page: '8', attendance: 'Hadir', fluency: 'Lancar' }
];
export const scoreGroups = [
  { title: 'Materi pokok', items: ['Kelancaran', 'Fashohah', 'Tajwid', 'Suara & lagu'] },
  { title: 'Materi penunjang', items: ['Aqidah Islamiyah', 'Persholatan', 'Sirah Nabawiyah', 'Hafalan doa harian', 'Ayat pilihan', 'Menulis huruf Al-Qur’an', 'Hafalan surat pendek', 'Angka'] },
  { title: 'Akhlak', items: ['Kebersihan & kerapian', 'Kedisiplinan', 'Adab kepada ustadz/ustadzah', 'Adab kepada teman', 'Adab belajar'] }
];

export function summarizeAttendance(records: Pick<Student, 'attendance' | 'fluency'>[]) {
  const recorded = records.filter((record) => ['Hadir', 'Izin', 'Sakit', 'Alpa'].includes(record.attendance));
  const present = recorded.filter((record) => record.attendance === 'Hadir').length;
  const fluent = records.filter((record) => record.attendance === 'Hadir' && record.fluency === 'Lancar').length;
  const assessed = records.filter((record) => record.attendance === 'Hadir' && ['Lancar', 'Belum lancar'].includes(record.fluency)).length;
  return { present, fluent, attendancePercent: recorded.length ? Math.round(100 * present / recorded.length) : null, fluencyPercent: assessed ? Math.round(100 * fluent / assessed) : null };
}

export function parseStudentCsv(text: string): { valid: { id: string; name: string; className: string }[]; errors: string[] } {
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
    } else if (closed || ch === '"') return { valid: [], errors: ['Format CSV tidak valid.'] };
    else field += ch;
  }
  if (quoted) return { valid: [], errors: ['Tanda kutip CSV tidak lengkap.'] };
  if (field || row.length || closed) { row.push(field); rows.push(row); }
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

export function toCsv(rows: readonly (readonly string[])[]): string {
  return '\uFEFF' + rows.map((row) => row.map((value) => {
    const safe = /^[\s]*[=+@\-\t\r]/.test(value) ? `'${value}` : value;
    return `"${safe.replaceAll('"', '""')}"`;
  }).join(',')).join('\r\n');
}

export function validateLesson(records: Student[]): string | null {
  if (!records.length) return 'Tidak ada santri pada kelas ini.';
  const missing = records.find((record) => !['Hadir', 'Izin', 'Sakit', 'Alpa'].includes(record.attendance));
  if (missing) return `Pilih kehadiran untuk ${missing.name}.`;
  const invalid = records.find((record) => record.attendance === 'Hadir' && (!String(record.jilid).trim() || !Number.isInteger(Number(record.page)) || Number(record.page) < 1 || !['Lancar', 'Belum lancar'].includes(record.fluency)));
  return invalid ? `Lengkapi jilid, halaman, dan kelancaran untuk ${invalid.name}.` : null;
}
export function validScores(scores: Record<string, string | number | undefined>): boolean {
  return Object.values(scores).every(value => value == null || value === '' || (Number.isFinite(Number(value)) && Number(value) >= 0 && Number(value) <= 100));
}

export type LessonSession = { className: string; date: string; number: string; rows: Student[] };
export function selectDemoStudent(records: Student[], role: string, selectedId: string): Student | undefined {
  const allowed = role === 'Wali Santri' ? records.filter(student => student.id === 'S-001')
    : role === 'Guru / Wali Kelas' ? records.filter(student => student.className === 'Kelas 1A') : records;
  return allowed.find(student => student.id === selectedId) ?? allowed[0];
}

export function demoStudentHistory(sessions: LessonSession[], role: string, studentId: string | undefined) {
  return sessions.filter(session => role !== 'Guru / Wali Kelas' || session.className === 'Kelas 1A')
    .flatMap(session => session.rows.filter(student => student.id === studentId).map(student => ({ ...student, date: session.date, number: session.number })))
    .sort((a, b) => b.date.localeCompare(a.date) || b.number.localeCompare(a.number));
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

export function recordDemoSession(sessions: LessonSession[], session: LessonSession): LessonSession[] {
  const snapshot = { ...session, rows: session.rows.map(row => ({ ...row })) };
  return [...sessions.filter(item => !(item.className === session.className && item.date === session.date && item.number === session.number)), snapshot];
}

export function checkStudentImport(
  preview: ReturnType<typeof parseStudentCsv>, students: Student[], classes: string[]
): ReturnType<typeof parseStudentCsv> {
  const errors = [...preview.errors];
  const valid = preview.valid.filter(item => {
    if (students.some(student => student.id.toLowerCase() === item.id.toLowerCase())) { errors.push(`NIS ${item.id} sudah ada dalam data contoh.`); return false; }
    if (!classes.some(cls => cls.toLowerCase() === item.className.toLowerCase())) { errors.push(`Kelas ${item.className} belum tersedia untuk NIS ${item.id}.`); return false; }
    return true;
  });
  return { valid, errors };
}

import ExcelJS from 'exceljs';
import { formatDuration } from '../teacher-attendance.ts';

type ExportRow = { date: string; number: number; nis: string; name: string; attendance: string | null; jilid: string | null; page: number | null; fluency: string | null; adab?: string | null; note: string | null };

export async function reportWorkbook(rows: ExportRow[], className: string, period: string, date: string) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'RJI Smart TPQ';
  const sheet = workbook.addWorksheet('Laporan', { views: [{ state: 'frozen', ySplit: 2 }] });
  sheet.addRow([`Laporan ${className} - ${period.toLowerCase()} - tanggal acuan ${date}`]);
  sheet.addRow(['Tanggal', 'Pertemuan', 'NIS', 'Nama', 'Kehadiran', 'Jilid', 'Halaman', 'Kelancaran', 'Adab', 'Catatan']);
  sheet.getRow(2).font = { bold: true };
  for (const row of rows) sheet.addRow([row.date, row.number, row.nis, row.name, row.attendance ?? '', row.jilid ?? '', row.page ?? '', row.attendance === 'Hadir' ? row.fluency ?? '' : '', row.attendance === 'Hadir' ? row.adab ?? '' : '', row.note ?? '']);
  sheet.columns.forEach((column, index) => { column.width = [15, 13, 18, 28, 15, 12, 12, 17, 13, 36][index]; });
  return workbook.xlsx.writeBuffer();
}

export async function studentProgressWorkbook(rows: (Omit<ExportRow, 'name' | 'nis'> & { className: string })[], name: string, nis: string, period: string, date: string) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'RJI Smart TPQ';
  const sheet = workbook.addWorksheet('Perkembangan', { views: [{ state: 'frozen', ySplit: 3 }] });
  sheet.addRow(['Laporan perkembangan santri', name, 'NIS', nis]);
  sheet.addRow(['Periode', period, 'Tanggal acuan', date]);
  sheet.addRow(['Tanggal', 'Pertemuan', 'Kelas', 'Kehadiran', 'Jilid', 'Halaman', 'Kelancaran', 'Adab', 'Catatan']);
  sheet.getRow(3).font = { bold: true };
  for (const row of rows) sheet.addRow([row.date, row.number, row.className, row.attendance ?? '', row.attendance === 'Hadir' ? row.jilid ?? '' : '', row.attendance === 'Hadir' ? row.page ?? '' : '', row.attendance === 'Hadir' ? row.fluency ?? '' : '', row.attendance === 'Hadir' ? row.adab ?? '' : '', row.note ?? '']);
  sheet.columns.forEach((column, index) => { column.width = [15, 14, 25, 15, 12, 12, 17, 13, 36][index]; });
  return workbook.xlsx.writeBuffer();
}

type TeacherRecap = { month: string; teachers: { teacherId?: string; name: string; hadir: number; totalJam: number; scheduledDays: number; percent: number | null; averageMinutes: number | null; weeklyMinutes: number; monthlyMinutes: number }[] };

/** Rekap kehadiran guru per bulan; durations read like the jam amal sheet (H:MM). */
export async function teacherRecapWorkbook(recap: TeacherRecap, monthLabel: string) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'RJI Smart TPQ';
  const sheet = workbook.addWorksheet('Rekap guru', { views: [{ state: 'frozen', ySplit: 2 }] });
  sheet.addRow([`Rekap kehadiran guru - ${monthLabel}`]);
  sheet.addRow(['Nama guru', 'Hari terjadwal', 'Hari hadir (H)', 'Kehadiran (%)', 'Total jam mengajar', 'Jam amal rata-rata per hari', 'Asumsi jam amal per pekan', 'Asumsi jam amal per bulan']);
  sheet.getRow(2).font = { bold: true };
  const duration = (minutes: number | null) => minutes ? formatDuration(minutes) : '';
  for (const t of recap.teachers) sheet.addRow([t.name, t.scheduledDays, t.hadir, t.percent ?? '', t.totalJam, duration(t.averageMinutes), duration(t.weeklyMinutes), duration(t.monthlyMinutes)]);
  sheet.columns.forEach((column, index) => { column.width = [30, 15, 15, 15, 18, 24, 24, 24][index]; });
  return workbook.xlsx.writeBuffer();
}

/** Rekap TPQ: one sheet per part, percentages as whole numbers (empty when there is no denominator). */
export async function tpqRecapWorkbook(recap: import('../tpq-recap-format.ts').TpqRecap, label: string) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'RJI Smart TPQ';
  const p = (value: number | null) => value ?? '';
  const sheet = (name: string, title: string, header: string[], rows: (string | number)[][], widths: number[]) => {
    const ws = workbook.addWorksheet(name, { views: [{ state: 'frozen', ySplit: 2 }] });
    ws.addRow([title]); ws.getRow(1).font = { bold: true };
    ws.addRow(header); ws.getRow(2).font = { bold: true };
    for (const row of rows) ws.addRow(row);
    ws.columns.forEach((column, index) => { column.width = widths[index] ?? 14; });
  };
  const s = recap.summary;
  sheet('Ringkasan', `Rekap TPQ - ${label} (${recap.start} s.d. ${recap.end})`, ['Bagian', 'Nilai'], [
    ['Kelas', s.classes], ['Santri', s.students], ['Pertemuan terjadwal (kelas-hari)', s.scheduledDays], ['Pertemuan terkirim (kelas-hari)', s.sentDays],
    ['Tunggakan', s.missingDays], ['Catatan kehadiran', s.records], ['Hadir', s.hadir], ['Izin', s.izin], ['Sakit', s.sakit], ['Alpa', s.alpa],
    ['Kehadiran (%)', p(s.attendancePercent)], ['Tidak hadir (%)', p(s.absentPercent)], ['Kelancaran (%)', p(s.fluencyPercent)], ['Adab baik (%)', p(s.adabPercent)]], [34, 14]);
  sheet('Per kelas', `Rekap per kelas - ${label}`, ['Kelas', 'Angkatan', 'Pengajar', 'Wali kelas', 'Santri', 'Terjadwal', 'Terkirim', 'Tunggakan', 'Hadir', 'Izin', 'Sakit', 'Alpa', 'Kehadiran (%)', 'Tidak hadir (%)', 'Kelancaran (%)', 'Adab baik (%)'],
    recap.classes.map(c => [c.name, c.cohortName ?? '', c.teachers.join(', '), c.homeroomName ?? '', c.students, c.scheduledDays, c.sentDays, c.missingDays, c.hadir, c.izin, c.sakit, c.alpa,
      p(c.attendancePercent), p(c.absentPercent), p(c.fluencyPercent), p(c.adabPercent)]), [18, 16, 28, 22]);
  if (recap.kind === 'Semester') sheet('Rapor', `Rapor per kelas - ${label}`, ['Kelas', 'Disahkan', 'Diajukan', 'Draf/dikembalikan', 'Belum dibuat', 'Rata-rata disahkan', 'A', 'B', 'C', 'D'],
    recap.classes.map(c => { const r = c.rapor; return [c.name, r?.approved ?? 0, r?.submitted ?? 0, r?.inProgress ?? 0, r?.missing ?? 0, r?.averageTenths == null ? '' : r.averageTenths / 10, r?.grades?.A ?? 0, r?.grades?.B ?? 0, r?.grades?.C ?? 0, r?.grades?.D ?? 0]; }), [18, 12, 12, 18, 14, 18]);
  sheet('Presensi guru', `Presensi guru - ${label}`, ['Nama guru', 'Hari terjadwal', 'Hari hadir (H)', 'Kehadiran (%)', 'Jam mengajar'],
    recap.teachers.map(t => [t.name, t.scheduledDays, t.hadir, p(t.percent), t.jam]), [30, 15, 15, 15, 15]);
  sheet('Perlu perhatian', `Santri perlu perhatian - kehadiran < ${recap.thresholds.percent}% atau alpa >= ${recap.thresholds.alpa}`, ['Santri', 'Kelas', 'Catatan', 'Hadir', 'Alpa', 'Kehadiran (%)'],
    recap.attention.map(a => [a.name, a.className, a.records, a.hadir, a.alpa, p(a.attendancePercent)]), [30, 18]);
  sheet('Hari libur', `Hari libur - ${label}`, ['Mulai', 'Selesai', 'Nama', 'Jenis'], recap.holidays.map(h => [h.startsOn, h.endsOn, h.name, h.kind]), [14, 14, 40, 12]);
  return workbook.xlsx.writeBuffer();
}

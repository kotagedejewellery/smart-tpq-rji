import { summarizeAttendance } from './operations';

const months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

export function monthlyProgress(records: { date: string; attendance: string | null; fluency: string | null }[], year: string) {
  return months.map((month, index) => {
    const prefix = `${year}-${String(index + 1).padStart(2, '0')}-`;
    const entries = records.filter(row => row.date.startsWith(prefix) && ['Hadir', 'Izin', 'Sakit', 'Alpa'].includes(row.attendance ?? ''));
    const summary = summarizeAttendance(entries.map(row => ({ attendance: row.attendance ?? '', fluency: row.fluency ?? '' })));
    return { month, records: entries.length, hadir: summary.present,
      izin: entries.filter(row => row.attendance === 'Izin').length,
      sakit: entries.filter(row => row.attendance === 'Sakit').length,
      alpa: entries.filter(row => row.attendance === 'Alpa').length,
      attendancePercent: summary.attendancePercent, fluencyPercent: summary.fluencyPercent };
  });
}

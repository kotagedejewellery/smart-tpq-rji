// Santri terbaik dan terendah per kelas: the mean of kehadiran %, kelancaran % and adab baik % over the month.
export type StandingCounts = { studentId: string; name: string; recorded: number; hadir: number; lancar: number; dinilai: number; baik: number; adabDinilai: number };
export type Standing = { studentId: string; name: string; meetings: number; attendancePercent: number; fluencyPercent: number | null; adabPercent: number | null; score: number };

export const MIN_MEETINGS = 4;
const percent = (part: number, whole: number) => whole ? Math.round(part / whole * 100) : null;

export function rankStudents(rows: readonly StandingCounts[]) {
  const eligible = rows.filter(row => row.recorded >= MIN_MEETINGS).map((row): Standing => {
    const attendancePercent = percent(row.hadir, row.recorded) ?? 0, fluencyPercent = percent(row.lancar, row.dinilai), adabPercent = percent(row.baik, row.adabDinilai);
    const parts = [attendancePercent, fluencyPercent, adabPercent].filter((value): value is number => value !== null);
    return { studentId: row.studentId, name: row.name, meetings: row.recorded, attendancePercent, fluencyPercent, adabPercent, score: Math.round(parts.reduce((a, b) => a + b, 0) / parts.length) };
  });
  const best = [...eligible].sort((a, b) => b.score - a.score || b.attendancePercent - a.attendancePercent || a.name.localeCompare(b.name, 'id'));
  const top = best.slice(0, 3);
  // The lowest three among those not already listed as best, lowest first.
  const bottom = best.slice(3).reverse().slice(0, 3);
  return { top, bottom, ranked: eligible.length, unranked: rows.length - eligible.length };
}

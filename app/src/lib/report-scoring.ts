// The seventeen components of rapor created before the TPQ format (kept on those rapor as their snapshot).
export const legacyReportComponents = [
  { id: 'pokok_kelancaran', group: 'Materi pokok', label: 'Kelancaran' },
  { id: 'pokok_fashohah', group: 'Materi pokok', label: 'Fashohah' },
  { id: 'pokok_tajwid', group: 'Materi pokok', label: 'Tajwid' },
  { id: 'pokok_suara', group: 'Materi pokok', label: 'Suara dan lagu' },
  { id: 'penunjang_aqidah', group: 'Materi penunjang', label: 'Aqidah Islamiyah' },
  { id: 'penunjang_sholat', group: 'Materi penunjang', label: 'Persholatan' },
  { id: 'penunjang_sirah', group: 'Materi penunjang', label: 'Sirah Nabawiyah' },
  { id: 'penunjang_doa', group: 'Materi penunjang', label: 'Hafalan doa harian' },
  { id: 'penunjang_ayat', group: 'Materi penunjang', label: 'Ayat pilihan' },
  { id: 'penunjang_tulis', group: 'Materi penunjang', label: 'Menulis huruf Al-Quran' },
  { id: 'penunjang_surat', group: 'Materi penunjang', label: 'Hafalan surat pendek' },
  { id: 'penunjang_angka', group: 'Materi penunjang', label: 'Angka' },
  { id: 'akhlak_bersih', group: 'Akhlak', label: 'Kebersihan dan kerapian' },
  { id: 'akhlak_disiplin', group: 'Akhlak', label: 'Kedisiplinan' },
  { id: 'akhlak_guru', group: 'Akhlak', label: 'Adab kepada ustadz/ustadzah' },
  { id: 'akhlak_teman', group: 'Akhlak', label: 'Adab kepada teman' },
  { id: 'akhlak_belajar', group: 'Akhlak', label: 'Adab belajar' }
] as const;

// Components of a new rapor, in the order of the TPQ's "Evaluasi Hasil Belajar" form. Each rapor keeps its own copy.
export const reportComponents = [
  { id: 'pokok_kelancaran', group: 'Materi pokok', label: 'Kelancaran' },
  { id: 'pokok_fashohah', group: 'Materi pokok', label: 'Fashohah' },
  { id: 'pokok_tajwid', group: 'Materi pokok', label: 'Tajwid' },
  { id: 'pokok_suara', group: 'Materi pokok', label: 'Suara dan lagu Rost' },
  { id: 'penunjang_aqidah', group: 'Materi penunjang', label: 'Aqidah Islamiyah' },
  { id: 'penunjang_sholat', group: 'Materi penunjang', label: 'Persholatan' },
  { id: 'penunjang_sirah', group: 'Materi penunjang', label: 'Sirah Nabawiyah' },
  { id: 'penunjang_doa', group: 'Materi penunjang', label: 'Hafalan doa harian' },
  { id: 'penunjang_ayat', group: 'Materi penunjang', label: 'Ayat pilihan' },
  { id: 'penunjang_tulis', group: 'Materi penunjang', label: "Menulis huruf Al-Qur'an" },
  { id: 'penunjang_surat', group: 'Materi penunjang', label: 'Hafalan surat pendek' },
  { id: 'akhlak_bersih', group: 'Akhlak', label: 'Kebersihan dan kerapian' },
  { id: 'akhlak_disiplin', group: 'Akhlak', label: 'Kedisiplinan' },
  { id: 'akhlak_guru', group: 'Akhlak', label: 'Akhlaq kepada ustadz/ah' },
  { id: 'akhlak_teman', group: 'Akhlak', label: 'Akhlaq kepada teman' },
  { id: 'akhlak_belajar', group: 'Akhlak', label: 'Akhlaq ketika belajar' }
] as const;

export type ReportComponent = { id: string; group: string; label: string };
// A rapor that still carries "Angka" was created under the old rule: all seventeen scores required and averaged.
export const isLegacyReport = (components: readonly ReportComponent[]) => components.some(component => component.id === 'penunjang_angka');
export const semesterLabel = (semester: number | string) => Number(semester) === 1 ? 'Ganjil' : Number(semester) === 2 ? 'Genap' : String(semester);


export function parseReportScores(value: unknown, components: readonly ReportComponent[] = reportComponents): Record<string, number> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const result: Record<string, number> = {};
  for (const [key, raw] of Object.entries(value)) {
    if (!components.some(component => component.id === key)) return null;
    if (raw === '' || raw === null || raw === undefined) continue;
    if (typeof raw !== 'string' && typeof raw !== 'number') return null;
    const text = String(raw).trim();
    if (!/^\d{1,3}(?:\.\d{1,2})?$/.test(text)) return null;
    const [whole, fraction = ''] = text.split('.');
    const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
    if (cents > 10000) return null;
    result[key] = cents;
  }
  return result;
}

function gradeForTenths(value: number): 'A' | 'B' | 'C' | 'D' {
  return value >= 860 ? 'A' : value >= 710 ? 'B' : value >= 600 ? 'C' : 'D';
}

export function componentGrade(score: number): 'A' | 'B' | 'C' | 'D' | null {
  if (!Number.isInteger(score) || score < 0 || score > 10000) return null;
  return gradeForTenths(Math.floor((score + 5) / 10));
}

const validScore = (score: unknown): score is number => Number.isInteger(score) && (score as number) >= 0 && (score as number) <= 10000;
// New rule: Materi Pokok and Akhlak are required; Penunjang may be left empty ("-"). Only the filled Pokok and
// Penunjang scores make the total and average; Akhlak stands apart. A legacy rapor needs and averages all seventeen.
function countedScores(scores: Record<string, number>, components: readonly ReportComponent[]): number[] | null {
  if (Object.values(scores).some(score => !validScore(score))) return null;
  if (isLegacyReport(components)) return components.every(component => validScore(scores[component.id])) ? components.map(component => scores[component.id]) : null;
  if (components.some(component => component.group !== 'Materi penunjang' && !validScore(scores[component.id]))) return null;
  return components.filter(component => component.group !== 'Akhlak' && validScore(scores[component.id])).map(component => scores[component.id]);
}

export function calculateReport(scores: Record<string, number>, components: readonly ReportComponent[] = reportComponents): { averageTenths: number; grade: 'A' | 'B' | 'C' | 'D' } | null {
  const counted = countedScores(scores, components);
  if (!counted?.length) return null;
  const sum = counted.reduce((total, score) => total + score, 0);
  // Average in tenths, rounded half up: sum is in hundredths, so divide by 10 per score.
  const averageTenths = Math.floor((sum + 5 * counted.length) / (10 * counted.length));
  return { averageTenths, grade: gradeForTenths(averageTenths) };
}

// "Total nilai" on the rapor: the sum of the scores that make the average.
export function reportTotals(scores: Record<string, number>, components: readonly ReportComponent[] = reportComponents): { totalCents: number; counted: number } | null {
  const counted = countedScores(scores, components);
  return counted?.length ? { totalCents: counted.reduce((total, score) => total + score, 0), counted: counted.length } : null;
}

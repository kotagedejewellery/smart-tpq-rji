export const reportComponents = [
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

export function parseReportScores(value: unknown): Record<string, number> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const result: Record<string, number> = {};
  for (const [key, raw] of Object.entries(value)) {
    if (!reportComponents.some(component => component.id === key)) return null;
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

export function calculateReport(scores: Record<string, number>): { averageTenths: number; grade: 'A' | 'B' | 'C' | 'D' } | null {
  if (Object.keys(scores).length !== reportComponents.length || reportComponents.some(component => !Number.isInteger(scores[component.id]) || scores[component.id] < 0 || scores[component.id] > 10000)) return null;
  const sum = reportComponents.reduce((total, component) => total + scores[component.id], 0);
  const averageTenths = Math.floor((sum + 85) / 170);
  return { averageTenths, grade: gradeForTenths(averageTenths) };
}

import { describe, expect, it } from 'vitest';
import { calculateReport, componentGrade, legacyReportComponents, parseReportScores, reportComponents, reportTotals, semesterLabel } from './report-scoring';

const scores = (value: string, components: readonly { id: string }[] = legacyReportComponents) => Object.fromEntries(components.map(item => [item.id, value]));
// The rapor in the TPQ's own format (Evaluasi Hasil Belajar, Yumna, semester ganjil 2026/2027).
const example = {
  pokok_kelancaran: '92', pokok_fashohah: '87', pokok_tajwid: '88', pokok_suara: '87',
  penunjang_aqidah: '84', penunjang_sholat: '87', penunjang_sirah: '96', penunjang_doa: '89', penunjang_ayat: '', penunjang_tulis: '', penunjang_surat: '89',
  akhlak_bersih: '90', akhlak_disiplin: '88', akhlak_guru: '90', akhlak_teman: '90', akhlak_belajar: '90'
};
describe('report score proposal', () => {
  it('grades individual scores after rounding to one decimal using the agreed thresholds', () => {
    expect(componentGrade(8594)).toBe('B');
    expect(componentGrade(8595)).toBe('A');
    expect(componentGrade(7095)).toBe('B');
    expect(componentGrade(5995)).toBe('C');
    expect(componentGrade(5994)).toBe('D');
    expect(componentGrade(10001)).toBeNull();
  });
  it('keeps the seventeen equally weighted components for a rapor created before the new format', () => {
    const calc = (value: string) => calculateReport(parseReportScores(scores(value), legacyReportComponents)!, legacyReportComponents);
    expect(calc('85.94')).toEqual({ averageTenths: 859, grade: 'B' });
    expect(calc('85.95')).toEqual({ averageTenths: 860, grade: 'A' });
    expect(calc('70.95')).toEqual({ averageTenths: 710, grade: 'B' });
    expect(calc('59.95')).toEqual({ averageTenths: 600, grade: 'C' });
    expect(calc('59.94')).toEqual({ averageTenths: 599, grade: 'D' });
    expect(calculateReport(parseReportScores({ ...scores('80'), penunjang_angka: '' }, legacyReportComponents)!, legacyReportComponents)).toBeNull();
  });
  it('drops Angka from new rapor', () => {
    expect(reportComponents.map(item => item.id)).not.toContain('penunjang_angka');
    expect(reportComponents).toHaveLength(16);
    expect(parseReportScores({ penunjang_angka: '80' })).toBeNull();
    expect(parseReportScores({ penunjang_angka: '80' }, legacyReportComponents)).toEqual({ penunjang_angka: 8000 });
  });
  it('totals and averages only the filled Materi Pokok and Penunjang scores, like the TPQ example', () => {
    const parsed = parseReportScores(example)!;
    expect(calculateReport(parsed)).toEqual({ averageTenths: 888, grade: 'A' });
    expect(reportTotals(parsed)).toEqual({ totalCents: 79900, counted: 9 });
    // Akhlak never moves the average.
    expect(calculateReport({ ...parsed, akhlak_bersih: 0 })).toEqual({ averageTenths: 888, grade: 'A' });
  });
  it('requires every Materi Pokok and Akhlak score; Penunjang may stay empty', () => {
    const parsed = parseReportScores(example)!;
    const without = (id: string) => Object.fromEntries(Object.entries(parsed).filter(([key]) => key !== id));
    expect(calculateReport(without('pokok_tajwid'))).toBeNull();
    expect(calculateReport(without('akhlak_teman'))).toBeNull();
    expect(calculateReport(without('penunjang_sirah'))).toEqual({ averageTenths: 879, grade: 'A' });
  });
  it('legacy totals count all seventeen scores', () => {
    expect(reportTotals(parseReportScores(scores('80'), legacyReportComponents)!, legacyReportComponents)).toEqual({ totalCents: 136000, counted: 17 });
  });
  it('does not calculate incomplete or invalid scores', () => {
    expect(calculateReport(parseReportScores({ [reportComponents[0].id]: '80' })!)).toBeNull();
    expect(parseReportScores({ bad: '1' })).toBeNull();
    expect(parseReportScores({ [reportComponents[0].id]: '100.01' })).toBeNull();
    expect(parseReportScores({ [reportComponents[0].id]: '80.001' })).toBeNull();
  });
  it('names the semester the way the rapor prints it', () => {
    expect(semesterLabel(1)).toBe('Ganjil');
    expect(semesterLabel('2')).toBe('Genap');
  });
});

import { describe, expect, it } from 'vitest';
import { formatDate, reportRangeLabel } from './date-format';

describe('formatDate', () => {
  it('formats ISO dates in Indonesian without shifting the day', () => {
    expect(formatDate('2026-11-02')).toBe('2 Nov 2026');
    expect(formatDate('2018-07-08', 'long')).toBe('8 Juli 2018');
    expect(formatDate('2026-11-02', 'weekday')).toBe('Sen, 2 Nov 2026');
    expect(formatDate('2026-12-31T23:30:00Z')).toBe('31 Des 2026');
  });
  it('returns non-date input unchanged', () => {
    expect(formatDate('')).toBe('');
    expect(formatDate(null)).toBe('');
    expect(formatDate('bukan tanggal')).toBe('bukan tanggal');
  });
});

describe('reportRangeLabel', () => {
  it('names the whole period the class report covers', () => {
    expect(reportRangeLabel('Harian', '2026-12-09')).toBe('Rab, 9 Des 2026');
    expect(reportRangeLabel('Pekanan', '2026-01-01')).toBe('29 Des 2025 sampai 4 Jan 2026');
    expect(reportRangeLabel('Bulanan', '2026-12-11')).toBe('Desember 2026');
    expect(reportRangeLabel('Tahunan', '2026-11-30')).toBe('tahun 2026');
  });
});

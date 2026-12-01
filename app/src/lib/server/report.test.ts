import { describe, expect, it } from 'vitest';
import { reportBounds } from './lessons';

describe('report periods', () => {
  it('uses Monday through Sunday across month and year boundaries', () => {
    expect(reportBounds('2026-01-01', 'Pekanan')).toEqual({ start: '2025-12-29', end: '2026-01-05' });
    expect(reportBounds('2024-02-29', 'Bulanan')).toEqual({ start: '2024-02-01', end: '2024-03-01' });
    expect(reportBounds('2026-11-30', 'Tahunan')).toEqual({ start: '2026-01-01', end: '2027-01-01' });
  });
  it('rejects invalid periods and impossible dates', () => {
    expect(() => reportBounds('2026-02-30', 'Harian')).toThrow();
    expect(() => reportBounds('0000-01-01', 'Harian')).toThrow();
    expect(() => reportBounds('2026-11-30', 'Semester')).toThrow();
  });
});

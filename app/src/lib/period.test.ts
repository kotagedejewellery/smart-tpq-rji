import { describe, expect, it } from 'vitest';
import { matchesReportPeriod } from './operations';
describe('report period', () => {
  it('uses Monday to Sunday without crossing weeks', () => {
    expect(matchesReportPeriod('2026-11-23', '2026-11-24', 'Pekanan')).toBe(true);
    expect(matchesReportPeriod('2026-11-29', '2026-11-24', 'Pekanan')).toBe(true);
    expect(matchesReportPeriod('2026-11-30', '2026-11-24', 'Pekanan')).toBe(false);
  });
  it('filters days, months, years and invalid dates', () => {
    expect(matchesReportPeriod('2026-11-24', '2026-11-24', 'Harian')).toBe(true);
    expect(matchesReportPeriod('2026-11-25', '2026-11-24', 'Harian')).toBe(false);
    expect(matchesReportPeriod('2026-11-30', '2026-11-24', 'Bulanan')).toBe(true);
    expect(matchesReportPeriod('2026-12-01', '2026-11-24', 'Bulanan')).toBe(false);
    expect(matchesReportPeriod('2026-12-01', '2026-11-24', 'Tahunan')).toBe(true);
    expect(matchesReportPeriod('2026-02-30', '2026-02-28', 'Harian')).toBe(false);
  });
});

import { describe, expect, it } from 'vitest';
import { nationalHolidayRanges, nationalHolidays } from './national-holidays';

const count = (year: string, kind: string) => nationalHolidays.filter(day => day.date.startsWith(year) && day.kind === kind).length;

describe('SKB 3 Menteri holiday list', () => {
  it('matches the totals the SKB states for each year, in date order without duplicates', () => {
    expect([count('2026', 'nasional'), count('2026', 'cuti')]).toEqual([17, 8]);
    expect([count('2027', 'nasional'), count('2027', 'cuti')]).toEqual([18, 8]);
    const dates = nationalHolidays.map(day => day.date);
    expect(dates).toEqual([...dates].sort());
    expect(new Set(dates).size).toBe(dates.length);
  });
  it('offers the days of a semester, joining back-to-back days of one holiday and kind', () => {
    expect(nationalHolidayRanges('2026-03-01', '2026-03-31')).toEqual([
      { startsOn: '2026-03-18', endsOn: '2026-03-18', name: 'Hari Suci Nyepi (Tahun Baru Saka 1948)', kind: 'cuti' },
      { startsOn: '2026-03-19', endsOn: '2026-03-19', name: 'Hari Suci Nyepi (Tahun Baru Saka 1948)', kind: 'nasional' },
      { startsOn: '2026-03-20', endsOn: '2026-03-20', name: 'Idulfitri 1447 H', kind: 'cuti' },
      { startsOn: '2026-03-21', endsOn: '2026-03-22', name: 'Idulfitri 1447 H', kind: 'nasional' },
      { startsOn: '2026-03-23', endsOn: '2026-03-24', name: 'Idulfitri 1447 H', kind: 'cuti' }
    ]);
    // Not back-to-back (13 and 14 March are a weekend), so 12 and 15 March stay apart.
    expect(nationalHolidayRanges('2027-03-12', '2027-03-15').map(r => [r.startsOn, r.endsOn])).toEqual([['2027-03-12', '2027-03-12'], ['2027-03-15', '2027-03-15']]);
    expect(nationalHolidayRanges('2028-01-01', '2028-06-30')).toEqual([]);
  });
});

import { describe, expect, it } from 'vitest';
import { nationalHolidayRanges, nationalHolidays, skbChange } from './national-holidays';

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
  it('flags a kept national day or cuti bersama that the current SKB list no longer has', () => {
    // Still matching the SKB: no note, also for a range that spans several SKB days.
    expect(skbChange({ startsOn: '2026-03-21', endsOn: '2026-03-22', kind: 'nasional' })).toBeNull();
    // A date the SKB moved or dropped.
    expect(skbChange({ startsOn: '2026-03-25', endsOn: '2026-03-25', kind: 'cuti' })).toBe('25 Maret 2026 tidak ada di daftar SKB terbaru.');
    expect(skbChange({ startsOn: '2026-03-24', endsOn: '2026-03-26', kind: 'cuti' })).toBe('25 dan 26 Maret 2026 tidak ada di daftar SKB terbaru.');
    // Same date, other kind.
    expect(skbChange({ startsOn: '2026-03-20', endsOn: '2026-03-20', kind: 'nasional' })).toBe('SKB terbaru mencatat 20 Maret 2026 sebagai cuti bersama.');
    // Libur TPQ is the admin's own; a year without an SKB list cannot be checked.
    expect(skbChange({ startsOn: '2026-03-25', endsOn: '2026-03-25', kind: 'tpq' })).toBeNull();
    expect(skbChange({ startsOn: '2028-01-03', endsOn: '2028-01-03', kind: 'nasional' })).toBeNull();
  });
});

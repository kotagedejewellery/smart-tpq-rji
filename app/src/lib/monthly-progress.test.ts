import { describe, expect, it } from 'vitest';
import { monthlyProgress } from './monthly-progress';

describe('annual student progress', () => {
  it('groups only the selected year, preserves zero and empty months, and uses the attendance rules', () => {
    const result = monthlyProgress([
      { date: '2026-01-01', attendance: 'Hadir', fluency: 'Lancar' },
      { date: '2026-01-02', attendance: 'Izin', fluency: null },
      { date: '2026-02-01', attendance: 'Alpa', fluency: 'Lancar' },
      { date: '2025-01-01', attendance: 'Hadir', fluency: 'Lancar' }
    ], '2026');
    expect(result).toHaveLength(12);
    expect(result[0]).toMatchObject({ month: 'Januari', records: 2, hadir: 1, izin: 1, attendancePercent: 50, fluencyPercent: 100 });
    expect(result[1]).toMatchObject({ month: 'Februari', records: 1, alpa: 1, attendancePercent: 0, fluencyPercent: null });
    expect(result[2]).toMatchObject({ month: 'Maret', records: 0, attendancePercent: null, fluencyPercent: null });
  });
});

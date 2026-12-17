import { describe, expect, it } from 'vitest';
import { summarizeAttendance } from './operations';

const students = [
  { attendance: 'Hadir', fluency: 'Lancar' },
  { attendance: 'Hadir', fluency: 'Belum lancar' },
  { attendance: 'Hadir', fluency: 'Lancar' },
  { attendance: 'Izin', fluency: 'Lancar' },
  { attendance: 'Hadir', fluency: 'Lancar' },
  { attendance: 'Hadir', fluency: 'Lancar' }
];

describe('attendance summary', () => {
  it('excludes present students without a fluency assessment from fluency percentages', () => {
    const missing = { ...students[0], fluency: '' };
    expect(summarizeAttendance([missing]).fluencyPercent).toBeNull();
    expect(summarizeAttendance([missing, students[0], { ...students[0], fluency: 'Belum lancar' }])).toMatchObject({ present: 3, attendancePercent: 100, fluencyPercent: 50 });
  });
  it('does not count absent students as fluent', () => {
    const result = summarizeAttendance(students);
    expect(result).toEqual({ present: 5, fluent: 4, attendancePercent: 83, fluencyPercent: 80, adabPercent: null });
  });
  it('shows an unavailable percentage when there is no denominator', () => {
    expect(summarizeAttendance([])).toEqual({ present: 0, fluent: 0, attendancePercent: null, fluencyPercent: null, adabPercent: null });
    expect(summarizeAttendance([students[3]]).fluencyPercent).toBeNull();
    expect(summarizeAttendance([{ ...students[0], attendance: '' }]).attendancePercent).toBeNull();
  });
  it('includes izin and sakit in the denominator and ignores unrecorded attendance', () => {
    const present = Array.from({ length: 18 }, () => ({ ...students[0] }));
    const records = [...present, { ...students[0], attendance: 'Izin' }, { ...students[0], attendance: 'Sakit' }, { ...students[0], attendance: '' }];
    expect(summarizeAttendance(records).attendancePercent).toBe(90);
    expect(summarizeAttendance([{ ...students[0], attendance: 'Alpa' }]).attendancePercent).toBe(0);
  });
  it('counts adab baik among present students rated for adab, like kelancaran', () => {
    const records = [{ attendance: 'Hadir', fluency: 'Lancar', adab: 'Baik' }, { attendance: 'Hadir', fluency: 'Lancar', adab: 'Tidak baik' },
      { attendance: 'Hadir', fluency: 'Lancar', adab: 'Baik' }, { attendance: 'Hadir', fluency: 'Lancar', adab: '' }, { attendance: 'Izin', fluency: '', adab: 'Baik' }];
    expect(summarizeAttendance(records).adabPercent).toBe(67);
    expect(summarizeAttendance([records[3], records[4]]).adabPercent).toBeNull();
  });
});

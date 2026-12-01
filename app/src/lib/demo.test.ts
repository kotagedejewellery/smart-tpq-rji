import { describe, expect, it } from 'vitest';
import { students, summarizeAttendance, selectDemoStudent, demoStudentHistory } from './demo';

describe('demo attendance summary', () => {
  it('excludes present students without a fluency assessment from fluency percentages', () => {
    const missing = { ...students[0], fluency: '' };
    expect(summarizeAttendance([missing]).fluencyPercent).toBeNull();
    expect(summarizeAttendance([missing, students[0], { ...students[0], fluency: 'Belum lancar' }])).toMatchObject({ present: 3, attendancePercent: 100, fluencyPercent: 50 });
  });
  it('does not count absent students as fluent', () => {
    const result = summarizeAttendance(students);
    expect(result).toEqual({ present: 5, fluent: 4, attendancePercent: 83, fluencyPercent: 80 });
  });
  it('shows an unavailable percentage when there is no denominator', () => {
    expect(summarizeAttendance([])).toEqual({ present: 0, fluent: 0, attendancePercent: null, fluencyPercent: null });
    expect(summarizeAttendance([students[3]]).fluencyPercent).toBeNull();
    expect(summarizeAttendance([{ ...students[0], attendance: '' }]).attendancePercent).toBeNull();
  });
  it('includes izin and sakit in the denominator and ignores unrecorded attendance', () => {
    const present = Array.from({ length: 18 }, () => ({ ...students[0] }));
    const records = [...present, { ...students[0], attendance: 'Izin' }, { ...students[0], attendance: 'Sakit' }, { ...students[0], attendance: '' }];
    expect(summarizeAttendance(records).attendancePercent).toBe(90);
    expect(summarizeAttendance([{ ...students[0], attendance: 'Alpa' }]).attendancePercent).toBe(0);
  });
});

describe('demo student scope', () => {
  it('does not fall back to another class when the assigned class has no students', () => {
    const otherClass = students.filter(student => student.className === 'Kelas 1B');
    expect(selectDemoStudent(otherClass, 'Guru / Wali Kelas', 'S-001')).toBeUndefined();
    expect(selectDemoStudent(students, 'Wali Santri', 'S-005')?.id).toBe('S-001');
  });
  it('keeps historical sessions from other classes out of the teacher view', () => {
    const child = students[4];
    const sessions = [{ className: 'Kelas 1B', date: '2026-11-24', number: '1', rows: [child] }];
    expect(demoStudentHistory(sessions, 'Guru / Wali Kelas', child.id)).toEqual([]);
    expect(demoStudentHistory(sessions, 'Admin', child.id)).toHaveLength(1);
  });
});

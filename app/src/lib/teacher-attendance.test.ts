import { describe, expect, it } from 'vitest';
import { summarizeTeacherAttendance, teacherWorkMinutes } from './teacher-attendance';

describe('teacher attendance counts', () => {
  it('counts H separately and each TRUE activity without assigning a weight', () => {
    expect(summarizeTeacherAttendance([
      { h: true, session1: true, session2: true, ev: true, tb: false },
      { h: false, session1: true, session3: true, ev: null, tb: true },
      {}
    ])).toEqual({ h: 1, session1: 2, session2: 1, session3: 1, ev: 1, tb: 1, activities: 6 });
  });
  it('returns zero counts for no entries', () => {
    expect(summarizeTeacherAttendance([])).toEqual({ h: 0, session1: 0, session2: 0, session3: 0, ev: 0, tb: 0, activities: 0 });
  });
});

describe('teacher work duration', () => {
  it('calculates same-day and overnight durations in minutes', () => {
    expect(teacherWorkMinutes('15:30', '20:00')).toBe(270);
    expect(teacherWorkMinutes('23:30', '00:15')).toBe(45);
  });
  it('rejects equal, missing, and invalid times', () => {
    expect(teacherWorkMinutes('08:00', '08:00')).toBeNull();
    expect(teacherWorkMinutes('', '08:00')).toBeNull();
    expect(teacherWorkMinutes('24:00', '08:00')).toBeNull();
    expect(teacherWorkMinutes('08:60', '09:00')).toBeNull();
  });
});

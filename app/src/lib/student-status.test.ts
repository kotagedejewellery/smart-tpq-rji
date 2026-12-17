import { describe, expect, it } from 'vitest';
import { studentStatus, studentStatusText } from './student-status';

describe('student status', () => {
  it('names why an inactive student left, with the date', () => {
    expect(studentStatus({ active: false, inactiveReason: 'lulus' })).toBe('lulus');
    expect(studentStatusText({ active: false, inactiveReason: 'lulus', inactiveOn: '2026-03-01' })).toBe('Lulus 1 Mar 2026');
    expect(studentStatusText({ active: false, inactiveReason: 'keluar', inactiveOn: '2026-12-20' })).toBe('Keluar 20 Des 2026');
  });

  it('keeps students made inactive before reasons existed as plain Nonaktif, and active students unlabelled', () => {
    expect(studentStatus({ active: false, inactiveReason: null })).toBe('nonaktif');
    expect(studentStatusText({ active: false, inactiveReason: null, inactiveOn: null })).toBe('Nonaktif');
    expect(studentStatus({ active: true, inactiveReason: null })).toBe('aktif');
    expect(studentStatusText({ active: true, inactiveReason: null, inactiveOn: null })).toBe('');
  });
});

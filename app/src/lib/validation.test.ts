import { describe, expect, it } from 'vitest';
import { students, validateLesson, validScores } from './demo';

describe('demo form validation', () => {
  it('requires reading details only for present students', () => {
    expect(validateLesson([{ ...students[0], page: '' }])).toContain(students[0].name);
    expect(validateLesson([{ ...students[0], page: '1.5' }])).not.toBeNull();
    expect(validateLesson([{ ...students[0], attendance: 'Izin', page: '', jilid: '' }])).toBeNull();
    expect(validateLesson([])).not.toBeNull();
    expect(validateLesson([{ ...students[0], attendance: '' }])).toContain(students[0].name);
  });
  it('allows partial drafts but rejects invalid scores', () => {
    expect(validScores({ a: '', b: 100, c: undefined })).toBe(true);
    expect(validScores({ a: 101 })).toBe(false);
    expect(validScores({ a: -1 })).toBe(false);
    expect(validScores({ a: 'bad' })).toBe(false);
  });
});

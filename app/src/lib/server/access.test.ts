import { describe, expect, it } from 'vitest';
import { canAccessClass, canAccessStudent, canEditClass, type Role } from './access';

const user = (role: Role) => ({ role, teacherClassIds: ['kelas-1'], guardianStudentIds: ['santri-1'] });

describe('access rules', () => {
  it('denies anonymous users', () => {
    expect(canAccessClass(null, 'kelas-1')).toBe(false);
    expect(canAccessStudent(null, 'santri-1', 'kelas-1')).toBe(false);
    expect(canEditClass(null, 'kelas-1')).toBe(false);
  });
  it('limits teachers to assigned classes', () => {
    expect(canAccessStudent(user('guru'), 'santri-1', 'kelas-1')).toBe(true);
    expect(canAccessStudent(user('guru'), 'santri-1', 'kelas-2')).toBe(false);
    expect(canEditClass(user('guru'), 'kelas-2')).toBe(false);
  });
  it('limits guardians to linked students and read-only access', () => {
    expect(canAccessStudent(user('wali'), 'santri-1', 'kelas-2')).toBe(true);
    expect(canAccessStudent(user('wali'), 'santri-2', 'kelas-1')).toBe(false);
    expect(canAccessClass(user('wali'), 'kelas-1')).toBe(false);
    expect(canEditClass(user('wali'), 'kelas-1')).toBe(false);
  });
  it('allows admin access', () => {
    expect(canAccessStudent(user('admin'), 'santri-2', 'kelas-2')).toBe(true);
    expect(canEditClass(user('admin'), 'kelas-2')).toBe(true);
  });
});

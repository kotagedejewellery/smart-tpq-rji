export type Role = 'admin' | 'guru' | 'wali';

type Access = {
  role: Role;
  teacherClassIds: readonly string[];
  guardianStudentIds: readonly string[];
};

export function canAccessClass(access: Access | null, classId: string): boolean {
  return !!access && (access.role === 'admin' || (access.role === 'guru' && access.teacherClassIds.includes(classId)));
}

export function canAccessStudent(access: Access | null, studentId: string, classId: string): boolean {
  return !!access && (canAccessClass(access, classId) || (access.role === 'wali' && access.guardianStudentIds.includes(studentId)));
}

export function canEditClass(access: Access | null, classId: string): boolean {
  return canAccessClass(access, classId);
}

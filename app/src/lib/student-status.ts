import { formatDate } from './date-format';

export type ExitReason = 'lulus' | 'keluar';
// 'nonaktif' is a student made inactive before the reason was recorded.
export type StudentStatus = 'aktif' | ExitReason | 'nonaktif';
export const statusLabels: Record<StudentStatus, string> = { aktif: 'Aktif', lulus: 'Lulus', keluar: 'Keluar', nonaktif: 'Nonaktif' };

export function studentStatus(student: { active: boolean; inactiveReason: ExitReason | null }): StudentStatus {
  return student.active ? 'aktif' : student.inactiveReason ?? 'nonaktif';
}

// "Lulus 1 Mar 2026", "Nonaktif", or empty for an active student.
export function studentStatusText(student: { active: boolean; inactiveReason: ExitReason | null; inactiveOn: string | null }): string {
  const status = studentStatus(student);
  if (status === 'aktif') return '';
  return student.inactiveOn ? `${statusLabels[status]} ${formatDate(student.inactiveOn)}` : statusLabels[status];
}

// A temporary identifier (ID-SEMENTARA-<uuid>) means no official NIS yet; people never see the token itself.
const temporaryNis = (nis: string) => /^ID-SEMENTARA-/i.test(nis);
// "NIS 2024-017" or "NIS belum ada", for a line of text.
export const nisText = (nis: string) => temporaryNis(nis) ? 'NIS belum ada' : `NIS ${nis}`;
// "2024-017" or "Belum ada", for a value under an "NIS" label.
export const nisValue = (nis: string) => temporaryNis(nis) ? 'Belum ada' : nis;

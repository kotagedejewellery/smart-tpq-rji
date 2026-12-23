import { formatDate } from './date-format';
import { statusLabels, type ExitReason } from './student-status';

// One rule set for bringing back a student who graduated or left, used by menu Santri and the class roster.
type Returning = { name: string; inactiveReason: ExitReason | null; inactiveOn: string | null };
type GroupedClass = { id: string; name: string; cohortName?: string | null };

/** Classes grouped by angkatan (named groups first, then classes without one) for <optgroup>s. */
export function classesByCohort<T extends GroupedClass>(list: T[]): { name: string; classes: T[] }[] {
  return [...new Set(list.map(c => c.cohortName ?? ''))]
    .sort((a, b) => (a === '' ? 1 : b === '' ? -1 : a.localeCompare(b, 'id')))
    .map(name => ({ name: name || 'Belum masuk angkatan', classes: list.filter(c => (c.cohortName ?? '') === name) }));
}

/** The new placement must start after the day the student graduated or left. */
export function reactivationDateError(student: Returning | undefined | null, startsOn: string): string {
  if (!student?.inactiveOn || !startsOn || startsOn > student.inactiveOn) return '';
  return `Tanggal mulai harus setelah ${formatDate(student.inactiveOn)}, tanggal santri ini ${statusLabels[student.inactiveReason ?? 'keluar'].toLowerCase()}.`;
}

/** Earliest allowed start date for the date input (the day after leaving). */
export function reactivationMin(student: Returning | undefined | null): string | undefined {
  if (!student?.inactiveOn) return undefined;
  const next = new Date(`${student.inactiveOn}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  return next.toISOString().slice(0, 10);
}

export function reactivationConfirm(student: Returning, className: string, startsOn: string) {
  return {
    title: 'Aktifkan kembali santri?',
    message: `Aktifkan kembali ${student.name} di ${className} mulai ${formatDate(startsOn)}? Riwayat sebelum ${statusLabels[student.inactiveReason ?? 'keluar'].toLowerCase()} tetap tersimpan.`,
    confirm: 'Aktifkan kembali'
  };
}

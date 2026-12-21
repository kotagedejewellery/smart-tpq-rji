import { formatDate } from './date-format';

// Shared by the Rekap TPQ screen, its print page and the Excel download.
export type RecapClass = { id: string; name: string; cohortName: string | null; homeroomName: string | null; teachers: string[]; students: number;
  scheduledDays: number; sentDays: number; missingDays: number; records: number; hadir: number; izin: number; sakit: number; alpa: number;
  attendancePercent: number | null; absentPercent: number | null; fluencyPercent: number | null; adabPercent: number | null;
  rapor?: { approved: number; submitted: number; inProgress: number; missing: number; averageTenths: number | null; grades: Record<'A' | 'B' | 'C' | 'D', number> } };
export type TpqRecap = { kind: 'Pekanan' | 'Bulanan' | 'Semester'; start: string; end: string; today: string;
  period: { id: string; schoolYear: string; semester: number; startsOn: string; endsOn: string } | null;
  summary: Omit<RecapClass, 'id' | 'name' | 'cohortName' | 'homeroomName' | 'teachers' | 'rapor'> & { classes: number };
  classes: RecapClass[];
  teachers: { id: string; name: string; gender: string | null; scheduledDays: number; hadir: number; jam: number; percent: number | null }[];
  attention: { studentId: string; name: string; classId: string; className: string; records: number; hadir: number; alpa: number; attendancePercent: number | null }[];
  holidays: { startsOn: string; endsOn: string; name: string; kind: string }[];
  thresholds: { percent: number; alpa: number; minRecords: number } };

export function recapLabel(recap: Pick<TpqRecap, 'kind' | 'start' | 'end' | 'period'>) {
  if (recap.kind === 'Semester' && recap.period) return `${recap.period.schoolYear} Semester ${recap.period.semester}`;
  if (recap.kind === 'Bulanan') return new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${recap.start}T00:00:00Z`));
  return `Pekan ${formatDate(recap.start)} – ${formatDate(recap.end)}`;
}
export const recapFile = (recap: Pick<TpqRecap, 'kind' | 'start' | 'period'>) =>
  `rekap-tpq-${recap.kind === 'Semester' && recap.period ? `${recap.period.schoolYear.replace('/', '-')}-s${recap.period.semester}` : recap.kind === 'Bulanan' ? recap.start.slice(0, 7) : `pekan-${recap.start}`}`;
export const pct = (value: number | null | undefined) => value === null || value === undefined ? '—' : `${value}%`;
export const average = (tenths: number | null | undefined) => tenths === null || tenths === undefined ? '—' : (tenths / 10).toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

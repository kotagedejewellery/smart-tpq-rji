export const formatScore = (value: number, digits = 2) => new Intl.NumberFormat('id-ID', { maximumFractionDigits: digits }).format(value);
export const reportState = (state: string) => ({draft:'Draf',returned:'Dikembalikan',submitted:'Diajukan',approved:'Disahkan'}[state] ?? state);

type HistoryItem = { id: string; schoolYear: string; semester: number; revision: number; state: string; averageTenths: number | null; grade: string | null };
export function approvedHistory<T extends HistoryItem>(items: T[]): T[] {
  const periods = new Map<string, T>();
  for (const item of items) {
    if (item.state !== 'approved' || item.averageTenths === null) continue;
    const key = `${item.schoolYear}-${item.semester}`;
    if (!periods.has(key) || periods.get(key)!.revision < item.revision) periods.set(key, item);
  }
  return [...periods.values()].sort((a,b) => a.schoolYear.localeCompare(b.schoolYear) || a.semester-b.semester);
}

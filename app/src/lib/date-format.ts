// Indonesian display dates, e.g. "2 Nov 2026" or "Sen, 2 Nov 2026". Inputs, exports and storage keep ISO (YYYY-MM-DD).
export type DateStyle = 'short' | 'long' | 'weekday';

export function formatDate(iso: string | null | undefined, style: DateStyle = 'short'): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso.slice(0, 10))) return iso ?? '';
  const date = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  if (!Number.isFinite(date.getTime())) return iso;
  return date.toLocaleDateString('id-ID', {
    timeZone: 'UTC', day: 'numeric', year: 'numeric',
    month: style === 'long' ? 'long' : 'short',
    ...(style === 'weekday' ? { weekday: 'short' as const } : {})
  });
}

// The span a class report covers (matches reportBounds: weeks run Monday to Sunday, years are calendar years).
export function reportRangeLabel(period: string, iso: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  const date = new Date(`${iso}T00:00:00Z`);
  if (period === 'Bulanan') return date.toLocaleDateString('id-ID', { timeZone: 'UTC', month: 'long', year: 'numeric' });
  if (period === 'Tahunan') return `tahun ${iso.slice(0, 4)}`;
  if (period === 'Pekanan') {
    const start = new Date(date); start.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7);
    const end = new Date(start); end.setUTCDate(start.getUTCDate() + 6);
    return `${formatDate(start.toISOString())} sampai ${formatDate(end.toISOString())}`;
  }
  return formatDate(iso, 'weekday');
}

// Today on the user's device as ISO (YYYY-MM-DD), the default for "mulai" dates in drawers.
export function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

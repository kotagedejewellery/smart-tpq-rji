// Angkatan colors on the Jadwal KBM. Text stays in the ink color on every tint; the edge marks the row so the
// color never carries meaning alone (the angkatan name is always printed beside it).
export const cohortColors = {
  hijau: { label: 'Hijau', tint: '#e3f1e6', edge: '#2f7d4f' },
  biru: { label: 'Biru', tint: '#e2ecf8', edge: '#2c63a6' },
  ungu: { label: 'Ungu', tint: '#ece6f6', edge: '#6a4c9c' },
  oranye: { label: 'Oranye', tint: '#fbe9dc', edge: '#b55a1c' },
  merah: { label: 'Merah', tint: '#f8e3e3', edge: '#a83a3a' },
  kuning: { label: 'Kuning', tint: '#f8f0cf', edge: '#8a6d0b' },
  toska: { label: 'Toska', tint: '#dcf1ef', edge: '#1f7a72' },
  abu: { label: 'Abu-abu', tint: '#eceeed', edge: '#5d6862' }
} as const;
export type CohortColor = keyof typeof cohortColors;

const neutral = { tint: '#f6f8f5', edge: '#7c9485' };
export function cohortStyle(color: string | null | undefined) {
  const c = color && color in cohortColors ? cohortColors[color as CohortColor] : neutral;
  return `--slot-tint:${c.tint};--slot-edge:${c.edge}`;
}

export const weekdays = ['', 'Senin', 'Selasa', 'Rabu', 'Kamis', "Jum'at", 'Sabtu', 'Minggu'] as const;

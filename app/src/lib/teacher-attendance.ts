export type TeacherAttendance = {
  h?: boolean | null;
  session1?: boolean | null;
  session2?: boolean | null;
  session3?: boolean | null;
  ev?: boolean | null;
  tb?: boolean | null;
};

export function summarizeTeacherAttendance(rows: readonly TeacherAttendance[]) {
  const total = { h: 0, session1: 0, session2: 0, session3: 0, ev: 0, tb: 0, activities: 0 };
  for (const row of rows) {
    for (const key of ['h', 'session1', 'session2', 'session3', 'ev', 'tb'] as const) {
      if (row[key] === true) total[key]++;
    }
  }
  total.activities = total.session1 + total.session2 + total.session3 + total.ev + total.tb;
  return total;
}

export function teacherWorkMinutes(arrival: string, departure: string): number | null {
  const parse = (time: string): number | null => {
    const match = /^(\d{2}):(\d{2})$/.exec(time);
    if (!match) return null;
    const hour = Number(match[1]);
    const minute = Number(match[2]);
    return hour < 24 && minute < 60 ? hour * 60 + minute : null;
  };
  const start = parse(arrival);
  const end = parse(departure);
  if (start === null || end === null || start === end) return null;
  return (end - start + 1440) % 1440;
}

const sessionKeys = ['session1', 'session2', 'session3', 'ev', 'tb'] as const;
const pad = (n: number) => String(n).padStart(2, '0');
// ISO weekday, 1 = Senin ... 7 = Minggu, for a YYYY-MM-DD date.
const isoWeekday = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay() || 7;
const monthDates = (month: string) => {
  const [year, m] = month.split('-').map(Number), last = new Date(Date.UTC(year, m, 0)).getUTCDate();
  return Array.from({ length: last }, (_, i) => `${month}-${pad(i + 1)}`);
};

export type SchedulePeriod = { startsOn: string; endsOn: string; weekdays: readonly number[] };

/** Dates of the month on which the teacher has a lesson in Jadwal KBM, within each semester's own dates, minus hari libur. */
export function scheduledDates(month: string, periods: readonly SchedulePeriod[], holidays: ReadonlyMap<string, string> = new Map()) {
  return new Set(monthDates(month).filter(date => !holidays.has(date) && periods.some(p => p.startsOn <= date && p.endsOn >= date && p.weekdays.includes(isoWeekday(date)))));
}

export type TeacherDay = TeacherAttendance & { date: string };

/**
 * The presensi sheet: one Senin–Sabtu pekan per row group; jam = checks in Sesi 1–3, EV and TB (H not counted);
 * kehadiran = days with H; percentage = kehadiran ÷ hari mengajar terjadwal. A Sunday shows only when recorded.
 */
export function teacherMonth<T extends TeacherDay>(month: string, rows: readonly T[], scheduled: ReadonlySet<string>, holidays: ReadonlyMap<string, string> = new Map()) {
  const byDate = new Map(rows.map(row => [row.date, row]));
  const weeks: { number: number; jam: number; days: { date: string; weekday: number; scheduled: boolean; holiday: string | null; jam: number; record: T | null }[] }[] = [];
  for (const date of monthDates(month)) {
    const weekday = isoWeekday(date), record = byDate.get(date) ?? null;
    if (weekday === 1 || !weeks.length) weeks.push({ number: weeks.length + 1, jam: 0, days: [] });
    if (weekday === 7 && !record) continue;
    const jam = record ? sessionKeys.filter(key => record[key] === true).length : 0;
    const week = weeks[weeks.length - 1];
    week.days.push({ date, weekday, scheduled: scheduled.has(date), holiday: holidays.get(date) ?? null, jam, record });
    week.jam += jam;
  }
  const totalJam = weeks.reduce((sum, w) => sum + w.jam, 0);
  const hadir = rows.filter(row => row.date.startsWith(month) && row.h === true).length;
  const scheduledDays = [...scheduled].filter(date => date.startsWith(month)).length;
  return { month, weeks, totalJam, hadir, scheduledDays, percent: scheduledDays ? Math.round(hadir / scheduledDays * 10000) / 100 : null };
}

export type WorkScheduleEntry = { weekday: number; arrival: string | null; departure: string | null };

/** The jam amal sheet: jam/hari = pulang − datang; rata-rata over filled days; pekan = sum; bulan = pekan × 4. */
export function workScheduleSummary(entries: readonly WorkScheduleEntry[]) {
  const days = entries.map(entry => ({ ...entry, minutes: entry.arrival && entry.departure ? teacherWorkMinutes(entry.arrival, entry.departure) : null }));
  const filled = days.filter(day => day.minutes !== null);
  const weeklyMinutes = filled.reduce((sum, day) => sum + (day.minutes ?? 0), 0);
  return { days, averageMinutes: filled.length ? weeklyMinutes / filled.length : null, weeklyMinutes, monthlyMinutes: weeklyMinutes * 4 };
}

/** H:MM like the sheet, H:MM:SS when an average leaves seconds. */
export function formatDuration(minutes: number) {
  const seconds = Math.round(minutes * 60), h = Math.floor(seconds / 3600), m = Math.floor(seconds % 3600 / 60), s = seconds % 60;
  return `${h}:${pad(m)}${s ? `:${pad(s)}` : ''}`;
}

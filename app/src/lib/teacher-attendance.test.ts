import { describe, expect, it } from 'vitest';
import { formatDuration, scheduledDates, summarizeTeacherAttendance, teacherMonth, teacherWorkMinutes, workScheduleSummary } from './teacher-attendance';

describe('teacher attendance counts', () => {
  it('counts H separately and each TRUE activity without assigning a weight', () => {
    expect(summarizeTeacherAttendance([
      { h: true, session1: true, session2: true, ev: true, tb: false },
      { h: false, session1: true, session3: true, ev: null, tb: true },
      {}
    ])).toEqual({ h: 1, session1: 2, session2: 1, session3: 1, ev: 1, tb: 1, activities: 6 });
  });
  it('returns zero counts for no entries', () => {
    expect(summarizeTeacherAttendance([])).toEqual({ h: 0, session1: 0, session2: 0, session3: 0, ev: 0, tb: 0, activities: 0 });
  });
});

describe('teacher work duration', () => {
  it('calculates same-day and overnight durations in minutes', () => {
    expect(teacherWorkMinutes('15:30', '20:00')).toBe(270);
    expect(teacherWorkMinutes('23:30', '00:15')).toBe(45);
  });
  it('rejects equal, missing, and invalid times', () => {
    expect(teacherWorkMinutes('08:00', '08:00')).toBeNull();
    expect(teacherWorkMinutes('', '08:00')).toBeNull();
    expect(teacherWorkMinutes('24:00', '08:00')).toBeNull();
    expect(teacherWorkMinutes('08:60', '09:00')).toBeNull();
  });
});

// July 2025 starts on a Tuesday, like the TPQ presensi sheet: Pekan 1 = 1–5 Juli.
const r = (date: string, ...keys: ('h' | 'session1' | 'session2' | 'session3' | 'ev' | 'tb')[]) => ({ date, ...Object.fromEntries(keys.map(k => [k, true])) });
const sheet = [
  r('2025-07-01', 'h', 'session1', 'session2', 'ev'), r('2025-07-02', 'h', 'session1', 'session2', 'session3', 'ev'),
  r('2025-07-03', 'h', 'session1', 'session2', 'ev'), r('2025-07-04', 'h', 'session1', 'session2', 'tb'), r('2025-07-05', 'h', 'ev', 'tb'),
  r('2025-07-07', 'h', 'session1', 'session2', 'session3', 'ev'), { ...r('2025-07-08', 'h', 'session2', 'ev'), session1: false },
  r('2025-07-09', 'h', 'session1', 'session2', 'session3', 'ev'), r('2025-07-10', 'h', 'session1', 'session2'),
  r('2025-07-11', 'h', 'session1', 'tb'), r('2025-07-12', 'h', 'ev', 'tb'), r('2025-07-14', 'h', 'session1', 'session2', 'session3', 'ev')
];

describe('teacher scheduled days', () => {
  it('lists the dates in the month that fall on the teacher\'s Jadwal KBM weekdays within the semester', () => {
    expect(scheduledDates('2025-07', [{ startsOn: '2025-07-01', endsOn: '2025-12-31', weekdays: [1, 2, 3, 4, 5, 6] }]).size).toBe(27);
    expect(scheduledDates('2025-07', [{ startsOn: '2025-07-03', endsOn: '2025-12-31', weekdays: [1, 2, 3, 4, 5, 6] }]).size).toBe(25);
    expect([...scheduledDates('2025-07', [{ startsOn: '2025-01-01', endsOn: '2025-07-09', weekdays: [1, 3] }])]).toEqual(['2025-07-02', '2025-07-07', '2025-07-09']);
  });
  it('leaves out hari libur, so a holiday never counts as a teaching day', () => {
    const holidays = new Map([['2025-07-07', 'Libur TPQ'], ['2025-07-06', 'Minggu libur']]);
    expect([...scheduledDates('2025-07', [{ startsOn: '2025-01-01', endsOn: '2025-07-09', weekdays: [1, 3] }], holidays)]).toEqual(['2025-07-02', '2025-07-09']);
  });
});

describe('teacher month recap', () => {
  it('follows the presensi sheet: jam = checks in 1, 2, 3, EV, TB per Senin–Sabtu pekan; kehadiran = H days ÷ scheduled days', () => {
    const scheduled = scheduledDates('2025-07', [{ startsOn: '2025-07-03', endsOn: '2025-12-31', weekdays: [1, 2, 3, 4, 5, 6] }]);
    const month = teacherMonth('2025-07', sheet, scheduled);
    expect(month.weeks.map(w => w.jam)).toEqual([15, 16, 4, 0, 0]);
    expect(month.weeks.map(w => w.days.map(d => d.date.slice(8)))).toEqual([
      ['01', '02', '03', '04', '05'], ['07', '08', '09', '10', '11', '12'], ['14', '15', '16', '17', '18', '19'],
      ['21', '22', '23', '24', '25', '26'], ['28', '29', '30', '31']]);
    expect(month.weeks[1].days[1]).toMatchObject({ date: '2025-07-08', weekday: 2, jam: 2, scheduled: true });
    expect(month).toMatchObject({ totalJam: 35, hadir: 12, scheduledDays: 25, percent: 48 });
  });
  it('shows a Sunday only when something was recorded on it, and has no percentage without a schedule', () => {
    const month = teacherMonth('2025-07', [r('2025-07-06', 'h', 'tb')], new Set());
    expect(month.weeks[0].days.map(d => d.date.slice(8))).toEqual(['01', '02', '03', '04', '05', '06']);
    expect(month).toMatchObject({ totalJam: 1, hadir: 1, scheduledDays: 0, percent: null });
  });
  it('names the hari libur on its day and divides kehadiran by the teaching days left', () => {
    const holidays = new Map([['2025-07-08', 'Libur TPQ']]);
    const scheduled = scheduledDates('2025-07', [{ startsOn: '2025-07-03', endsOn: '2025-12-31', weekdays: [1, 2, 3, 4, 5, 6] }], holidays);
    const month = teacherMonth('2025-07', sheet, scheduled, holidays);
    expect(month.weeks[1].days[1]).toMatchObject({ date: '2025-07-08', scheduled: false, holiday: 'Libur TPQ' });
    expect(month.weeks[1].days[0]).toMatchObject({ date: '2025-07-07', holiday: null });
    expect(month).toMatchObject({ hadir: 12, scheduledDays: 24, percent: 50 });
  });
});

describe('jam amal', () => {
  it('follows the jam amal sheet: average over filled days, week = sum, month = week × 4', () => {
    const neneng = [['15:30', '20:00'], ['15:30', '20:00'], ['15:30', '20:00'], ['15:30', '19:30'], ['15:30', '19:30'], ['15:30', '17:30']]
      .map(([arrival, departure], i) => ({ weekday: i + 1, arrival, departure }));
    expect(workScheduleSummary(neneng)).toMatchObject({ averageMinutes: 235, weeklyMinutes: 1410, monthlyMinutes: 5640 });
    expect(workScheduleSummary(neneng).days.map(d => d.minutes)).toEqual([270, 270, 270, 240, 240, 120]);
    const endra = [{ weekday: 1, arrival: '16:30', departure: '20:00' }, { weekday: 3, arrival: '16:30', departure: '20:00' },
      { weekday: 4, arrival: '16:30', departure: '17:30' }, { weekday: 6, arrival: '15:30', departure: '17:00' }];
    expect(workScheduleSummary(endra)).toMatchObject({ averageMinutes: 142.5, weeklyMinutes: 570, monthlyMinutes: 2280 });
    expect(workScheduleSummary([])).toMatchObject({ averageMinutes: null, weeklyMinutes: 0, monthlyMinutes: 0 });
  });
  it('formats durations like the sheet, with seconds only when needed', () => {
    expect(formatDuration(235)).toBe('3:55');
    expect(formatDuration(142.5)).toBe('2:22:30');
    expect(formatDuration(5640)).toBe('94:00');
  });
});

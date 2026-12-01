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

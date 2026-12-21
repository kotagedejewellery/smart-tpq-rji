import { randomUUID } from 'node:crypto';
import type { Pool, PoolClient } from 'pg';
import { adminTransaction, MasterError, requiredText, validDate } from './master';
import { holidayKinds, nationalHolidayRanges, nationalHolidayYears, skbChange, type HolidayKind } from '../national-holidays';

// Hari libur hold for the whole TPQ: on those dates the Jadwal KBM asks for no lesson and no guru presensi.
// An admin keeps them per semester (each one within the semester's dates); a lesson on a holiday stays allowed.
type Holiday = { startsOn: string; endsOn: string; name: string; kind: HolidayKind };
const columns = `h.id, h.starts_on::text as "startsOn", h.ends_on::text as "endsOn", h.name, h.kind`;

/** SQL true when the date expression falls on a hari libur. */
export const onHoliday = (date: string) => `exists (select 1 from holiday hol where ${date} between hol.starts_on and hol.ends_on)`;

/** The hari libur on a date, national ones first when two overlap. */
export async function holidayOn(client: Pool | PoolClient, date: string): Promise<{ name: string; kind: HolidayKind } | null> {
  return (await client.query(`select name, kind from holiday where $1::date between starts_on and ends_on
    order by array_position(array['nasional','cuti','tpq'], kind), starts_on, name limit 1`, [date])).rows[0] ?? null;
}

/** Each date from start to end (inclusive) that is a hari libur, with its name. */
export async function holidayDates(client: Pool | PoolClient, start: string, end: string) {
  const rows = (await client.query(`select d::date::text as date, h.name from holiday h
    cross join generate_series(greatest(h.starts_on, $1::date), least(h.ends_on, $2::date), interval '1 day') d
    where h.starts_on <= $2::date and h.ends_on >= $1::date
    order by d, array_position(array['nasional','cuti','tpq'], h.kind), h.starts_on, h.name`, [start, end])).rows;
  const dates = new Map<string, string>();
  for (const row of rows) if (!dates.has(row.date)) dates.set(row.date, row.name);
  return dates;
}

/** The hari libur overlapping a semester, for every role's Jadwal KBM. */
export async function periodHolidays(client: Pool | PoolClient, startsOn: string, endsOn: string): Promise<Holiday[]> {
  return (await client.query(`select h.starts_on::text as "startsOn", h.ends_on::text as "endsOn", h.name, h.kind from holiday h
    where h.starts_on <= $2::date and h.ends_on >= $1::date order by h.starts_on, h.ends_on, h.name`, [startsOn, endsOn])).rows;
}

async function semester(client: PoolClient, periodId: unknown) {
  const id = requiredText(periodId, 'Semester', 100);
  const found = await client.query('select id, school_year as "schoolYear", semester, starts_on::text as "startsOn", ends_on::text as "endsOn" from academic_period where id = $1 for share', [id]);
  if (!found.rowCount) throw new MasterError(404, 'Semester tidak ditemukan.');
  return found.rows[0] as { id: string; schoolYear: string; semester: number; startsOn: string; endsOn: string };
}

function parseHoliday(raw: unknown, period: { startsOn: string; endsOn: string }): Holiday {
  const input = (raw ?? {}) as Record<string, unknown>;
  const startsOn = validDate(input.startsOn), endsOn = validDate(input.endsOn);
  if (endsOn < startsOn) throw new MasterError(400, 'Tanggal selesai libur harus setelah atau sama dengan tanggal mulai.');
  if (startsOn < period.startsOn || endsOn > period.endsOn) throw new MasterError(400, 'Tanggal libur harus berada di dalam tanggal semester.');
  const name = requiredText(input.name, 'Nama libur', 80);
  if (typeof input.kind !== 'string' || !Object.hasOwn(holidayKinds, input.kind)) throw new MasterError(400, 'Jenis libur tidak valid.');
  return { startsOn, endsOn, name, kind: input.kind as HolidayKind };
}

/** Admin view of one semester: its hari libur (with the sent lessons that fall on them) and the SKB days not kept yet. */
export async function holidayCalendar(db: Pool, actorId: string, periodId: unknown) {
  return adminTransaction(db, actorId, async client => {
    const period = await semester(client, periodId);
    const holidays = (await client.query(`select ${columns},
        (select count(*)::int from lesson_session l where l.state = 'submitted' and l.session_date between h.starts_on and h.ends_on) as lessons
      from holiday h where h.starts_on <= $2::date and h.ends_on >= $1::date order by h.starts_on, h.ends_on, h.name, h.id`, [period.startsOn, period.endsOn])).rows
      .map(holiday => ({ ...holiday, skbChange: skbChange(holiday) }));
    const kept = await holidayDates(client, period.startsOn, period.endsOn);
    // A suggestion is offered while any of its days is not yet a hari libur.
    const suggestions = nationalHolidayRanges(period.startsOn, period.endsOn).filter(range => {
      for (let d = range.startsOn; d <= range.endsOn; d = nextDay(d)) if (!kept.has(d)) return true;
      return false;
    });
    const years = [];
    for (let year = Number(period.startsOn.slice(0, 4)); year <= Number(period.endsOn.slice(0, 4)); year++) if (!nationalHolidayYears.includes(year)) years.push(year);
    return { period, holidays, suggestions, missingYears: years };
  });
}

const nextDay = (date: string) => { const d = new Date(`${date}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };

/**
 * For the admin dashboard: years of the running and coming semesters (ending on or after today) with no SKB list in
 * the app yet, and kept libur nasional / cuti bersama from today on that the current SKB list no longer has.
 */
export async function holidayReminder(client: PoolClient, today: string) {
  const periods = (await client.query(`select starts_on::text as "startsOn", ends_on::text as "endsOn" from academic_period where ends_on >= $1::date`, [today])).rows;
  const years = new Set<number>();
  for (const p of periods) for (let year = Number(p.startsOn.slice(0, 4)); year <= Number(p.endsOn.slice(0, 4)); year++) if (!nationalHolidayYears.includes(year)) years.add(year);
  const kept = (await client.query(`select h.starts_on::text as "startsOn", h.ends_on::text as "endsOn", h.name, h.kind from holiday h
    where h.kind in ('nasional', 'cuti') and h.ends_on >= $1::date order by h.starts_on, h.name, h.id`, [today])).rows as Holiday[];
  const changed = kept.flatMap(h => { const note = skbChange(h); return note ? [{ name: h.name, startsOn: h.startsOn, endsOn: h.endsOn, note }] : []; });
  return { missingYears: [...years].sort((a, b) => a - b), changed };
}

/** Adds one or more hari libur to a semester (a manual Libur TPQ, or the SKB days the admin chose) in one go. */
export async function createHolidays(db: Pool, actorId: string, input: Record<string, unknown>) {
  return adminTransaction(db, actorId, async client => {
    const period = await semester(client, input.periodId);
    if (!Array.isArray(input.holidays) || !input.holidays.length || input.holidays.length > 60) throw new MasterError(400, 'Daftar libur tidak valid.');
    const holidays = input.holidays.map(raw => parseHoliday(raw, period));
    const created = [];
    for (const holiday of holidays) {
      const id = randomUUID();
      await client.query('insert into holiday (id, starts_on, ends_on, name, kind) values ($1,$2,$3,$4,$5)', [id, holiday.startsOn, holiday.endsOn, holiday.name, holiday.kind]);
      await client.query('insert into holiday_audit (id, actor_id, holiday_id, action, after_data) values ($1,$2,$3,$4,$5)', [randomUUID(), actorId, id, 'holiday_created', JSON.stringify(holiday)]);
      created.push({ id, ...holiday });
    }
    return { created };
  });
}

export async function updateHoliday(db: Pool, actorId: string, id: string, input: Record<string, unknown>) {
  return adminTransaction(db, actorId, async client => {
    const existing = await client.query(`select h.starts_on::text as "startsOn", h.ends_on::text as "endsOn", h.name, h.kind from holiday h where h.id = $1 for update`, [id]);
    if (!existing.rowCount) throw new MasterError(404, 'Hari libur tidak ditemukan.');
    const holiday = parseHoliday(input, await semester(client, input.periodId));
    await client.query('update holiday set starts_on = $1, ends_on = $2, name = $3, kind = $4 where id = $5', [holiday.startsOn, holiday.endsOn, holiday.name, holiday.kind, id]);
    await client.query('insert into holiday_audit (id, actor_id, holiday_id, action, before_data, after_data) values ($1,$2,$3,$4,$5,$6)',
      [randomUUID(), actorId, id, 'holiday_updated', JSON.stringify(existing.rows[0]), JSON.stringify(holiday)]);
    return { id, ...holiday };
  });
}

export async function deleteHoliday(db: Pool, actorId: string, id: string) {
  return adminTransaction(db, actorId, async client => {
    const existing = await client.query(`select h.starts_on::text as "startsOn", h.ends_on::text as "endsOn", h.name, h.kind from holiday h where h.id = $1 for update`, [id]);
    if (!existing.rowCount) throw new MasterError(404, 'Hari libur tidak ditemukan.');
    await client.query('delete from holiday where id = $1', [id]);
    await client.query('insert into holiday_audit (id, actor_id, holiday_id, action, before_data) values ($1,$2,$3,$4,$5)', [randomUUID(), actorId, id, 'holiday_deleted', JSON.stringify(existing.rows[0])]);
    return { id, deleted: true };
  });
}

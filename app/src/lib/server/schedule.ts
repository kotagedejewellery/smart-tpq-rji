import { randomUUID } from 'node:crypto';
import type { Pool, PoolClient } from 'pg';
import { adminTransaction, MasterError, requireActiveClass, requiredText } from './master';
import { weekdays } from '../schedule-colors';
import { periodHolidays } from './holidays';

type Period = { id: string; schoolYear: string; semester: number; startsOn: string; endsOn: string; ended: boolean };
const periodColumns = `p.id, p.school_year as "schoolYear", p.semester, p.starts_on::text as "startsOn", p.ends_on::text as "endsOn", p.ends_on < current_date as ended`;
const periodLabel = (p: Period) => `${p.schoolYear} Semester ${p.semester}`;
const hhmm = (column: string) => `to_char(${column}, 'HH24:MI')`;

// Without a period: the semester running today, else the next one, else the latest that ended.
async function findPeriod(client: Pool | PoolClient, periodId?: string | null): Promise<Period | null> {
  if (periodId) {
    const found = await client.query(`select ${periodColumns} from academic_period p where p.id = $1`, [periodId]);
    if (!found.rowCount) throw new MasterError(404, 'Semester tidak ditemukan.');
    return found.rows[0];
  }
  const found = await client.query(`select ${periodColumns} from academic_period p
    order by p.ends_on < current_date, case when p.ends_on < current_date then -extract(epoch from p.ends_on) else extract(epoch from p.starts_on) end limit 1`);
  return found.rows[0] ?? null;
}

// Admin and guru read the whole schedule; a guru's own lessons are marked: the ones they teach, or, without a named
// teacher, the ones of a class they teach. A wali reads only the lessons of the classes their children are placed in
// today, named with those children, plus the activities on those days; teacher uniforms are not theirs to see.
export async function getSchedule(db: Pool, userId: string, periodId?: string | null) {
  const role = (await db.query('select role from user_role where user_id = $1 and enabled', [userId])).rows[0]?.role;
  if (role !== 'admin' && role !== 'guru' && role !== 'wali') throw new MasterError(403, 'Akses ditolak.');
  const period = await findPeriod(db, periodId);
  if (!period) return { period: null, editable: false, slots: [], uniforms: [], holidays: [] };
  const slots = await db.query(`with children as (select e.student_id, e.class_id from guardian_student g join class_enrollment e on e.student_id = g.student_id
        where $4 = 'wali' and g.user_id = $3 and e.starts_on <= current_date and (e.ends_on is null or e.ends_on >= current_date))
    select s.id, s.weekday, ${hhmm('s.starts_at')} as "startsAt", ${hhmm('s.ends_at')} as "endsAt", s.session,
      s.class_id as "classId", c.name as "className", c.active as "classActive", h.id as "cohortId", h.name as "cohortName", h.color as "cohortColor",
      s.teacher_id as "teacherId", u.name as "teacherName", tp.gender as "teacherGender", s.activity, s.place,
      case when $4 = 'wali' then (select array_agg(st.name order by st.name) from children ch join student st on st.id = ch.student_id where ch.class_id = s.class_id) end as "studentNames",
      $4 = 'admin' and exists (select 1 from schedule_slot o where o.period_id = s.period_id and o.weekday = s.weekday and o.teacher_id = s.teacher_id and o.id <> s.id
        and o.starts_at < s.ends_at and o.ends_at > s.starts_at) as "teacherClash",
      coalesce($2::boolean and (s.teacher_id = $3 or (s.teacher_id is null and exists (select 1 from teacher_class t where t.class_id = s.class_id and t.user_id = $3))), false) as mine
    from schedule_slot s left join school_class c on c.id = s.class_id left join cohort h on h.id = c.cohort_id
    left join "user" u on u.id = s.teacher_id left join teacher_profile tp on tp.user_id = s.teacher_id
    where s.period_id = $1 and ($4 <> 'wali' or s.class_id in (select class_id from children)
      or (s.class_id is null and s.weekday in (select x.weekday from schedule_slot x where x.period_id = s.period_id and x.class_id in (select class_id from children))))
    order by s.weekday, s.starts_at, coalesce(c.name, s.activity), s.id`, [period.id, role === 'guru', userId, role]);
  const uniforms = role === 'wali' ? { rows: [] } : await db.query('select weekday, uniform from schedule_uniform where period_id = $1 order by weekday', [period.id]);
  const holidays = await periodHolidays(db, period.startsOn, period.endsOn);
  const { ended, ...shown } = period;
  return { period: shown, editable: role === 'admin' && !ended, slots: slots.rows, uniforms: uniforms.rows, holidays };
}

async function editablePeriod(client: PoolClient, periodId: unknown) {
  const period = await findPeriod(client, requiredText(periodId, 'Semester', 100));
  if (period!.ended) throw new MasterError(409, 'Semester sudah berakhir; jadwalnya disimpan sebagai arsip dan tidak dapat diubah.');
  await client.query('select 1 from academic_period where id = $1 for share', [period!.id]);
  return period!;
}

function time(value: unknown, label: string) {
  if (typeof value !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) throw new MasterError(400, `${label} tidak valid.`);
  return value;
}
function optionalText(value: unknown, label: string, max: number) {
  return value === null || value === undefined || (typeof value === 'string' && !value.trim()) ? null : requiredText(value, label, max);
}

async function parseSlot(client: PoolClient, input: Record<string, unknown>) {
  const weekday = input.weekday;
  if (typeof weekday !== 'number' || !Number.isInteger(weekday) || weekday < 1 || weekday > 7) throw new MasterError(400, 'Hari tidak valid.');
  const startsAt = time(input.startsAt, 'Jam mulai'), endsAt = time(input.endsAt, 'Jam selesai');
  if (endsAt <= startsAt) throw new MasterError(400, 'Jam selesai harus setelah jam mulai.');
  const session = input.session === null || input.session === undefined || input.session === '' ? null : input.session;
  if (session !== null && (typeof session !== 'number' || ![1, 2, 3].includes(session))) throw new MasterError(400, 'Sesi tidak valid.');
  const place = optionalText(input.place, 'Tempat', 100);
  if (input.kind === 'kegiatan') return { weekday, startsAt, endsAt, session, classId: null, teacherId: null, activity: requiredText(input.activity, 'Nama kegiatan', 60), place };
  if (input.kind !== 'kelas') throw new MasterError(400, 'Jenis jadwal tidak valid.');
  const classId = requiredText(input.classId, 'Kelas', 100);
  await requireActiveClass(client, classId);
  const teacherId = input.teacherId === null || input.teacherId === undefined || input.teacherId === '' ? null : requiredText(input.teacherId, 'Pengajar', 200);
  if (teacherId && !(await client.query(`select 1 from user_role r join teacher_class t on t.user_id = r.user_id and t.class_id = $2
      where r.user_id = $1 and r.role = 'guru' and r.enabled`, [teacherId, classId])).rowCount)
    throw new MasterError(400, 'Pengajar harus guru aktif yang mengampu kelas ini. Atur kelas diampu di menu Guru.');
  return { weekday, startsAt, endsAt, session, classId, teacherId, activity: null, place };
}
type Slot = Awaited<ReturnType<typeof parseSlot>>;

async function refuseClash(client: PoolClient, periodId: string, slot: Slot, exceptId: string | null) {
  if (!slot.classId) return;
  const clash = await client.query(`select ${hhmm('starts_at')} as "startsAt", ${hhmm('ends_at')} as "endsAt" from schedule_slot
    where period_id = $1 and weekday = $2 and class_id = $3 and starts_at < $5::time and ends_at > $4::time and id is distinct from $6 limit 1`,
    [periodId, slot.weekday, slot.classId, slot.startsAt, slot.endsAt, exceptId]);
  if (clash.rowCount) throw new MasterError(409, `Kelas ini sudah terjadwal pada ${weekdays[slot.weekday]} ${clash.rows[0].startsAt}–${clash.rows[0].endsAt}.`);
}

// A teacher may be scheduled twice at once (e.g. two small classes taught together): warn, never refuse.
async function teacherClashes(client: PoolClient, periodId: string, slot: Slot, exceptId: string | null) {
  if (!slot.teacherId) return [];
  const rows = await client.query(`select c.name, ${hhmm('s.starts_at')} as "startsAt", ${hhmm('s.ends_at')} as "endsAt" from schedule_slot s join school_class c on c.id = s.class_id
    where s.period_id = $1 and s.weekday = $2 and s.teacher_id = $3 and s.starts_at < $5::time and s.ends_at > $4::time and s.id is distinct from $6
    order by s.starts_at, c.name`, [periodId, slot.weekday, slot.teacherId, slot.startsAt, slot.endsAt, exceptId]);
  return rows.rows.map(r => `Pengajar juga terjadwal di ${r.name} pada ${weekdays[slot.weekday]} ${r.startsAt}–${r.endsAt}.`);
}

async function slotTarget(client: PoolClient, period: Period, slot: { weekday: number; startsAt: string; classId: string | null; activity: string | null }) {
  const name = slot.classId ? (await client.query('select name from school_class where id = $1', [slot.classId])).rows[0]?.name : slot.activity;
  return `${periodLabel(period)} · ${weekdays[slot.weekday]} ${slot.startsAt} · ${name}`;
}
async function audit(client: PoolClient, actorId: string, periodId: string, action: string, target: string, before: unknown, after: unknown) {
  await client.query('insert into schedule_audit (id, actor_id, period_id, action, target, before_data, after_data) values ($1,$2,$3,$4,$5,$6,$7)',
    [randomUUID(), actorId, periodId, action, target, before === null ? null : JSON.stringify(before), after === null ? null : JSON.stringify(after)]);
}
const slotColumns = `weekday, ${hhmm('starts_at')} as "startsAt", ${hhmm('ends_at')} as "endsAt", session, class_id as "classId", teacher_id as "teacherId", activity, place`;

export async function createSlot(db: Pool, actorId: string, input: Record<string, unknown>) {
  return adminTransaction(db, actorId, async client => {
    const period = await editablePeriod(client, input.periodId);
    const slot = await parseSlot(client, input);
    await refuseClash(client, period.id, slot, null);
    const warnings = await teacherClashes(client, period.id, slot, null);
    const id = randomUUID();
    await client.query(`insert into schedule_slot (id, period_id, weekday, starts_at, ends_at, session, class_id, teacher_id, activity, place)
      values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`, [id, period.id, slot.weekday, slot.startsAt, slot.endsAt, slot.session, slot.classId, slot.teacherId, slot.activity, slot.place]);
    await audit(client, actorId, period.id, 'slot_created', await slotTarget(client, period, slot), null, slot);
    return { id, periodId: period.id, ...slot, warnings };
  });
}

// One lesson time for several classes (e.g. every class of an angkatan): `classes` is [{ classId, teacherId? }].
// Each class gets its own slot with the same checks as a single lesson; any refusal saves none of them.
export async function createClassSlots(db: Pool, actorId: string, input: Record<string, unknown>) {
  return adminTransaction(db, actorId, async client => {
    const period = await editablePeriod(client, input.periodId);
    const list = input.classes;
    if (input.kind !== 'kelas' || !Array.isArray(list) || !list.length || list.length > 50 || list.some(e => !e || typeof e !== 'object'))
      throw new MasterError(400, 'Pilih kelas.');
    const entries = list as Record<string, unknown>[];
    if (new Set(entries.map(e => e.classId)).size !== entries.length) throw new MasterError(400, 'Setiap kelas hanya dapat dipilih sekali.');
    const ids: string[] = [], warnings: string[] = [];
    for (const entry of entries) {
      const classId = requiredText(entry.classId, 'Kelas', 100);
      const name = (await client.query('select name from school_class where id = $1', [classId])).rows[0]?.name ?? 'Kelas';
      // Refusals name the class so the admin knows which one to fix.
      const named = async <T>(step: () => Promise<T>) => {
        try { return await step(); }
        catch (err) { if (err instanceof MasterError) throw new MasterError(err.status, `${name}: ${err.message.charAt(0).toLowerCase()}${err.message.slice(1)}`); throw err; }
      };
      const slot = await named(() => parseSlot(client, { ...input, classId, teacherId: entry.teacherId ?? null }));
      await named(() => refuseClash(client, period.id, slot, null));
      warnings.push(...await teacherClashes(client, period.id, slot, null));
      const id = randomUUID();
      await client.query(`insert into schedule_slot (id, period_id, weekday, starts_at, ends_at, session, class_id, teacher_id, activity, place)
        values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`, [id, period.id, slot.weekday, slot.startsAt, slot.endsAt, slot.session, slot.classId, slot.teacherId, slot.activity, slot.place]);
      await audit(client, actorId, period.id, 'slot_created', await slotTarget(client, period, slot), null, slot);
      ids.push(id);
    }
    return { ids, periodId: period.id, created: ids.length, warnings };
  });
}

async function currentSlot(client: PoolClient, slotId: string) {
  const found = await client.query(`select period_id as "periodId", ${slotColumns} from schedule_slot where id = $1 for update`, [slotId]);
  if (!found.rowCount) throw new MasterError(404, 'Jadwal tidak ditemukan.');
  const { periodId, ...before } = found.rows[0];
  return { period: await editablePeriod(client, periodId), before };
}

export async function updateSlot(db: Pool, actorId: string, slotId: string, input: Record<string, unknown>) {
  return adminTransaction(db, actorId, async client => {
    const { period, before } = await currentSlot(client, slotId);
    const slot = await parseSlot(client, input);
    await refuseClash(client, period.id, slot, slotId);
    const warnings = await teacherClashes(client, period.id, slot, slotId);
    await client.query(`update schedule_slot set weekday = $2, starts_at = $3, ends_at = $4, session = $5, class_id = $6, teacher_id = $7, activity = $8, place = $9,
      updated_at = current_timestamp where id = $1`, [slotId, slot.weekday, slot.startsAt, slot.endsAt, slot.session, slot.classId, slot.teacherId, slot.activity, slot.place]);
    await audit(client, actorId, period.id, 'slot_updated', await slotTarget(client, period, slot), before, slot);
    return { id: slotId, periodId: period.id, ...slot, warnings };
  });
}

export async function deleteSlot(db: Pool, actorId: string, slotId: string) {
  return adminTransaction(db, actorId, async client => {
    const { period, before } = await currentSlot(client, slotId);
    const target = await slotTarget(client, period, before);
    await client.query('delete from schedule_slot where id = $1', [slotId]);
    await audit(client, actorId, period.id, 'slot_deleted', target, before, null);
    return { id: slotId, deleted: true };
  });
}

// An empty uniform clears the day.
export async function setUniform(db: Pool, actorId: string, input: Record<string, unknown>) {
  return adminTransaction(db, actorId, async client => {
    const period = await editablePeriod(client, input.periodId);
    const weekday = input.weekday;
    if (typeof weekday !== 'number' || !Number.isInteger(weekday) || weekday < 1 || weekday > 7) throw new MasterError(400, 'Hari tidak valid.');
    const uniform = optionalText(input.uniform, 'Seragam', 60);
    const before = (await client.query('select uniform from schedule_uniform where period_id = $1 and weekday = $2 for update', [period.id, weekday])).rows[0]?.uniform ?? null;
    if (before === uniform) return { weekday, uniform };
    if (uniform) await client.query(`insert into schedule_uniform (period_id, weekday, uniform) values ($1,$2,$3)
      on conflict (period_id, weekday) do update set uniform = excluded.uniform`, [period.id, weekday, uniform]);
    else await client.query('delete from schedule_uniform where period_id = $1 and weekday = $2', [period.id, weekday]);
    await audit(client, actorId, period.id, 'uniform_updated', `${periodLabel(period)} · Seragam ${weekdays[weekday]}`, { uniform: before }, { uniform });
    return { weekday, uniform };
  });
}

// Copies into an empty, editable semester. Lessons of a closed class are skipped; a teacher who no longer teaches
// the class is cleared so the copy never names someone the class does not have.
export async function copySchedule(db: Pool, actorId: string, input: Record<string, unknown>) {
  return adminTransaction(db, actorId, async client => {
    const target = await editablePeriod(client, input.toPeriodId);
    const source = await findPeriod(client, requiredText(input.fromPeriodId, 'Semester sumber', 100));
    if (source!.id === target.id) throw new MasterError(400, 'Pilih semester sumber yang berbeda.');
    if ((await client.query('select 1 from schedule_slot where period_id = $1 union all select 1 from schedule_uniform where period_id = $1 limit 1', [target.id])).rowCount)
      throw new MasterError(409, 'Semester tujuan sudah memiliki jadwal. Salin hanya ke semester yang jadwalnya masih kosong.');
    const rows = (await client.query(`select s.weekday, s.starts_at, s.ends_at, s.session, s.class_id, s.activity, s.place, coalesce(c.active, true) as active,
        case when s.teacher_id is not null and exists (select 1 from user_role r join teacher_class t on t.user_id = r.user_id and t.class_id = s.class_id
          where r.user_id = s.teacher_id and r.role = 'guru' and r.enabled) then s.teacher_id end as teacher_id, s.teacher_id is not null as had_teacher
      from schedule_slot s left join school_class c on c.id = s.class_id where s.period_id = $1`, [source!.id])).rows;
    const uniforms = (await client.query('select weekday, uniform from schedule_uniform where period_id = $1', [source!.id])).rows;
    if (!rows.length && !uniforms.length) throw new MasterError(400, 'Semester sumber belum memiliki jadwal.');
    let copied = 0, skipped = 0, teachersCleared = 0;
    for (const row of rows) {
      if (!row.active) { skipped++; continue; }
      if (row.had_teacher && !row.teacher_id) teachersCleared++;
      await client.query(`insert into schedule_slot (id, period_id, weekday, starts_at, ends_at, session, class_id, teacher_id, activity, place)
        values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`, [randomUUID(), target.id, row.weekday, row.starts_at, row.ends_at, row.session, row.class_id, row.teacher_id, row.activity, row.place]);
      copied++;
    }
    for (const row of uniforms) await client.query('insert into schedule_uniform (period_id, weekday, uniform) values ($1,$2,$3)', [target.id, row.weekday, row.uniform]);
    const result = { copied, skipped, teachersCleared };
    await audit(client, actorId, target.id, 'schedule_copied', `${periodLabel(target)} dari ${periodLabel(source!)}`, null, { fromPeriodId: source!.id, ...result });
    return result;
  });
}

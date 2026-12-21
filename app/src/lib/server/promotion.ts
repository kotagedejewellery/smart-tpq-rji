import type { PoolClient, Pool } from 'pg';
import { formatDate } from '../date-format';
import { adminTransaction, exitStudent, MasterError, moveStudent, requireActiveClass, requiredText, validDate } from './master';

// Kenaikan kelas (admin): at the start of a semester each santri placed the day before moves up to another class,
// graduates (Lulus) or leaves (Keluar); anyone not listed stays. Target classes must already exist. The semester before
// supplies kehadiran (sent lessons), the last jilid and the rapor state, shown as reference only: an unapproved rapor
// never blocks. Saving is all-or-nothing; history stays with the old class.
export const promotionActions = ['naik', 'lulus', 'keluar'] as const;
const MAX_MOVES = 2000;
const shift = (date: string, days: number) => { const d = new Date(`${date}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); };

type Period = { id: string; schoolYear: string; semester: number; startsOn: string; endsOn: string };

async function targetPeriod(client: PoolClient, input: { periodId?: unknown; startsOn?: unknown }) {
  const periodId = requiredText(input.periodId, 'Semester tujuan', 100);
  const period = (await client.query(`select id, school_year as "schoolYear", semester, starts_on::text as "startsOn", ends_on::text as "endsOn"
    from academic_period where id = $1`, [periodId])).rows[0] as Period | undefined;
  if (!period) throw new MasterError(404, 'Semester tidak ditemukan.');
  const startsOn = input.startsOn === undefined || input.startsOn === '' ? period.startsOn : validDate(input.startsOn);
  if (startsOn < period.startsOn || startsOn > period.endsOn) throw new MasterError(400, 'Tanggal berlaku harus di dalam semester tujuan.');
  return { period, startsOn, day: shift(startsOn, -1) };
}

export async function promotionPlan(db: Pool, actorId: string, input: { periodId?: unknown; startsOn?: unknown }) {
  return adminTransaction(db, actorId, async client => {
    const { period, startsOn, day } = await targetPeriod(client, input);
    const source = (await client.query(`select id, school_year as "schoolYear", semester, starts_on::text as "startsOn", ends_on::text as "endsOn"
      from academic_period where ends_on < $1::date order by ends_on desc limit 1`, [period.startsOn])).rows[0] as Period | undefined ?? null;
    const classes = (await client.query(`select c.id, c.name, c.active, c.jilid, c.cohort_id as "cohortId", h.name as "cohortName"
      from school_class c left join cohort h on h.id = c.cohort_id order by c.name, c.id`)).rows;
    // Santri placed the day before; done = their placement does not continue into the new semester (already processed).
    const students = (await client.query(`select e.class_id as "classId", s.id, s.name, s.nis,
        coalesce(st.records, 0)::int as records, coalesce(st.hadir, 0)::int as hadir, j.jilid, j.page,
        case when r.state is null then null else json_build_object('state', r.state, 'grade', r.grade, 'averageTenths', r.average_tenths) end as rapor,
        (not s.active or (e.ends_on is not null and e.ends_on < $2::date)) as done
      from class_enrollment e join student s on s.id = e.student_id
      left join lateral (select count(*) as records, count(*) filter (where le.attendance = 'Hadir') as hadir
        from lesson_entry le join lesson_session ls on ls.id = le.session_id
        where le.student_id = s.id and ls.state = 'submitted' and le.attendance is not null and ls.session_date between $3::date and $4::date) st on $3::date is not null
      left join lateral (select le.jilid, le.page from lesson_entry le join lesson_session ls on ls.id = le.session_id
        where le.student_id = s.id and ls.state = 'submitted' and le.jilid is not null and ls.session_date <= $1::date
        order by ls.session_date desc, ls.number desc limit 1) j on true
      left join lateral (select rc.state, rc.grade, rc.average_tenths from report_card rc
        where rc.student_id = s.id and rc.school_year = $5 and rc.semester = $6 order by rc.revision desc limit 1) r on true
      where e.starts_on <= $1::date and (e.ends_on is null or e.ends_on >= $1::date)
      order by s.name, s.id`, [day, startsOn, source?.startsOn ?? null, source?.endsOn ?? null, source?.schoolYear ?? null, source?.semester ?? null])).rows;
    return {
      period, source, startsOn,
      classes: classes.map(c => ({ ...c, students: students.filter(s => s.classId === c.id).map(({ classId: _, ...s }) => ({
        id: s.id, name: s.name, nis: s.nis, records: s.records, hadir: s.hadir, attendancePercent: s.records ? Math.round(100 * s.hadir / s.records) : null,
        jilid: s.jilid ?? null, page: s.page ?? null, rapor: s.rapor, done: s.done })) }))
    };
  });
}

type Move = { studentId: string; fromClassId: string; action: typeof promotionActions[number]; classId?: string };

function parseMoves(value: unknown): Move[] {
  if (!Array.isArray(value) || !value.length || value.length > MAX_MOVES) throw new MasterError(400, 'Pilih santri yang naik kelas, lulus atau keluar.');
  const seen = new Set<string>();
  return value.map(raw => {
    const row = (raw ?? {}) as Record<string, unknown>;
    const studentId = requiredText(row.studentId, 'Santri', 100), fromClassId = requiredText(row.fromClassId, 'Kelas asal', 100);
    if (!(promotionActions as readonly unknown[]).includes(row.action)) throw new MasterError(400, 'Pilihan kenaikan kelas tidak valid.');
    if (seen.has(studentId)) throw new MasterError(400, 'Setiap santri hanya boleh dipilih satu kali.');
    seen.add(studentId);
    const action = row.action as Move['action'];
    if (action !== 'naik') return { studentId, fromClassId, action };
    const classId = requiredText(row.classId, 'Kelas tujuan', 100);
    if (classId === fromClassId) throw new MasterError(400, 'Pilih kelas tujuan yang berbeda dari kelas asal.');
    return { studentId, fromClassId, action, classId };
  });
}

export async function applyPromotion(db: Pool, actorId: string, input: { periodId?: unknown; startsOn?: unknown; moves?: unknown }) {
  return adminTransaction(db, actorId, async client => {
    const moves = parseMoves(input.moves);
    const { period, startsOn, day } = await targetPeriod(client, input);
    const reason = `Kenaikan kelas ${period.schoolYear} semester ${period.semester}`;
    if (moves.some(m => m.action !== 'naik') && (await client.query('select $1::date > current_date as future', [day])).rows[0].future)
      throw new MasterError(400, `Lulus atau Keluar dicatat per ${formatDate(day, 'long')}, sehingga baru dapat disimpan mulai tanggal itu. Simpan dulu santri yang naik kelas.`);
    const counts = { naik: 0, lulus: 0, keluar: 0 };
    for (const move of moves) {
      if (move.action === 'naik') {
        await requireActiveClass(client, move.classId!, 'Kelas tujuan tidak ditemukan.', 'Kelas tujuan nonaktif. Aktifkan kelas tersebut atau pilih kelas lain.');
        await moveStudent(client, actorId, move.studentId, move.classId!, startsOn, reason, move.fromClassId);
      } else {
        const placed = await client.query(`select s.name, exists (select 1 from class_enrollment e where e.student_id = s.id and e.class_id = $2
            and e.starts_on <= $3::date and (e.ends_on is null or e.ends_on >= $4::date)) as here from student s where s.id = $1`, [move.studentId, move.fromClassId, day, startsOn]);
        if (!placed.rowCount) throw new MasterError(404, 'Santri tidak ditemukan.');
        if (!placed.rows[0].here) throw new MasterError(409, `${placed.rows[0].name} tidak berada di kelas ini atau sudah diproses.`);
        await exitStudent(client, actorId, move.studentId, move.action, day, reason);
      }
      counts[move.action]++;
    }
    return counts;
  });
}

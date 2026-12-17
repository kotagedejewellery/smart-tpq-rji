import { randomUUID } from 'node:crypto';
import type { Pool } from 'pg';
import { adminTransaction, MasterError, requiredText, validDate } from './master';
import { recordDeletion, takeAuditTrail } from './deletion';

function parsePeriod(input: Record<string, unknown>) {
  const schoolYear = requiredText(input.schoolYear, 'Tahun ajaran', 20).replace(/\s/g, '');
  const years = /^(\d{4})\/(\d{4})$/.exec(schoolYear);
  if (!years || Number(years[1]) < 1 || Number(years[2]) !== Number(years[1]) + 1) throw new MasterError(400, 'Tahun ajaran harus dua tahun berurutan.');
  if (input.semester !== 1 && input.semester !== 2) throw new MasterError(400, 'Semester tidak valid.');
  const startsOn = validDate(input.startsOn), endsOn = validDate(input.endsOn);
  if (endsOn < startsOn) throw new MasterError(400, 'Tanggal akhir harus setelah atau sama dengan tanggal mulai semester.');
  return { schoolYear, semester: input.semester, startsOn, endsOn };
}

export async function listPeriods(db: Pool, actorId: string) {
  const result = await db.query(`select p.id, p.school_year as "schoolYear", p.semester, p.starts_on::text as "startsOn", p.ends_on::text as "endsOn",
      exists (select 1 from report_card c where c.period_id = p.id) as used,
      (exists (select 1 from schedule_slot s where s.period_id = p.id) or exists (select 1 from schedule_uniform u where u.period_id = p.id)) as scheduled
    from academic_period p join user_role r on r.user_id = $1 and r.enabled order by p.starts_on desc, p.semester`, [actorId]);
  return result.rows;
}

export async function createPeriod(db: Pool, actorId: string, input: Record<string, unknown>) {
  return adminTransaction(db, actorId, async client => {
    const data = parsePeriod(input), id = randomUUID();
    await client.query('insert into academic_period (id,school_year,semester,starts_on,ends_on) values ($1,$2,$3,$4,$5)', [id, data.schoolYear, data.semester, data.startsOn, data.endsOn]);
    await client.query('insert into academic_period_audit (id,actor_id,period_id,action,after_data) values ($1,$2,$3,$4,$5)', [randomUUID(), actorId, id, 'created', JSON.stringify(data)]);
    return { id, ...data };
  });
}

export async function updatePeriod(db: Pool, actorId: string, id: string, input: Record<string, unknown>) {
  return adminTransaction(db, actorId, async client => {
    const data = parsePeriod(input);
    const existing = await client.query('select school_year as "schoolYear", semester, starts_on::text as "startsOn", ends_on::text as "endsOn" from academic_period where id=$1 for update', [id]);
    if (!existing.rowCount) throw new MasterError(404, 'Semester tidak ditemukan.');
    const references = await client.query('select 1 from report_card where period_id=$1 limit 1', [id]);
    if (references.rowCount) throw new MasterError(409, 'Semester sudah dipakai rapor dan tidak dapat diubah.');
    await client.query('update academic_period set school_year=$1, semester=$2, starts_on=$3, ends_on=$4 where id=$5', [data.schoolYear, data.semester, data.startsOn, data.endsOn, id]);
    await client.query('insert into academic_period_audit (id,actor_id,period_id,action,before_data,after_data) values ($1,$2,$3,$4,$5,$6)', [randomUUID(), actorId, id, 'updated', JSON.stringify(existing.rows[0]), JSON.stringify(data)]);
    return { id, ...data };
  });
}

// A period never used by a report card may be erased; its creation/edit audit rows are kept in record_deletion_audit.
export async function deletePeriod(db: Pool, actorId: string, id: string) {
  return adminTransaction(db, actorId, async client => {
    const existing = await client.query('select school_year as "schoolYear", semester, starts_on::text as "startsOn", ends_on::text as "endsOn" from academic_period where id=$1 for update', [id]);
    if (!existing.rowCount) throw new MasterError(404, 'Semester tidak ditemukan.');
    const references = await client.query('select 1 from report_card where period_id=$1 limit 1', [id]);
    if (references.rowCount) throw new MasterError(409, 'Semester sudah dipakai rapor sehingga tidak dapat dihapus.');
    if ((await client.query('select 1 from schedule_slot where period_id=$1 union all select 1 from schedule_uniform where period_id=$1 limit 1', [id])).rowCount)
      throw new MasterError(409, 'Semester ini memiliki jadwal KBM. Hapus jadwal dan seragamnya terlebih dahulu.');
    const period = existing.rows[0];
    const audit = await takeAuditTrail(client, 'period', id);
    await client.query('delete from academic_period where id=$1', [id]);
    await recordDeletion(client, actorId, 'period', id, `${period.schoolYear} - Semester ${period.semester}`, { period, audit });
    return { id, deleted: true };
  });
}

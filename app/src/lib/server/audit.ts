import type { Pool } from 'pg';
import { adminTransaction, MasterError } from './master';

export const auditCategories = ['akses', 'akun', 'santri', 'kelas', 'periode', 'pembelajaran', 'presensi guru', 'rapor', 'jadwal', 'mudir'] as const;

// Optional filters narrow the log to one module and/or one actor; without them every event is listed.
export async function listAudit(db: Pool, actorId: string, offset: number, filters: { category?: string; actor?: string } = {}) {
  if (!Number.isInteger(offset) || offset < 0 || offset > 1000000) throw new MasterError(400, 'Halaman audit tidak valid.');
  const category = filters.category || null, actor = filters.actor || null;
  if (category && !(auditCategories as readonly string[]).includes(category)) throw new MasterError(400, 'Modul audit tidak valid.');
  if (actor && actor.length > 200) throw new MasterError(400, 'Pelaku audit tidak valid.');
  return adminTransaction(db, actorId, async client => {
    const result = await client.query(`
      select event.*, u.name as "actorName", lesson.correction_reason as "correctionReason" from (
        select a.id, a.actor_id, a.created_at, 'akses' as category, a.action, target.name || coalesce(' - ' || coalesce(c.name,s.name),'') as target from access_audit a join "user" target on target.id=a.target_user_id left join school_class c on c.id=a.target_id left join student s on s.id=a.target_id
        union all select a.id,a.actor_id,a.created_at,'akun',a.action,target.name from credential_audit a join "user" target on target.id=a.target_user_id
        union all select a.id,a.user_id,a.created_at,'akun','password_changed',target.name from password_change_audit a join "user" target on target.id=a.user_id
        union all select a.id,a.actor_id,a.created_at,'akun',case when a.enabled then 'account_enabled' else 'account_disabled' end,target.name from account_status_audit a join "user" target on target.id=a.target_user_id
        union all select a.id,a.actor_id,a.created_at,'santri',a.action,s.name from student_audit a join student s on s.id=a.student_id
        union all select a.id,a.actor_id,a.created_at,'santri','student_deleted',a.before_data->>'name' from student_deletion_audit a
        union all select a.id,a.actor_id,a.created_at,'santri','student_created',a.after_data->>'name' from student_creation_audit a
        union all select a.id,a.actor_id,a.created_at,'santri','registration_' || a.action,'Pendaftaran: ' || r.student_name from student_registration_audit a join student_registration r on r.id=a.registration_id
        union all select a.id,a.actor_id,a.created_at,'santri',a.action,coalesce(s.name,'Santri terhapus') || coalesce(' (' || nullif(array_to_string(a.fields,', '),'') || ')','') from student_profile_audit a left join student s on s.id=a.student_id
        union all select a.id,a.actor_id,a.created_at,'akun','account_updated',target.name from account_profile_audit a join "user" target on target.id=a.target_user_id
        union all select a.id,a.actor_id,a.created_at,'kelas',a.action,coalesce(a.after_data->>'name',a.before_data->>'name') from class_audit a
        union all select a.id,a.actor_id,a.created_at,'kelas',a.action,coalesce(a.after_data->>'name',a.before_data->>'name') from cohort_audit a
        union all select a.id,a.actor_id,a.created_at,'akun','teacher_profile_updated',target.name || ' (' || array_to_string(a.fields,', ') || ')' from teacher_profile_audit a join "user" target on target.id=a.teacher_id
        union all select a.id,a.actor_id,a.created_at,'jadwal',a.action,a.target from schedule_audit a
        union all select a.id,a.actor_id,a.created_at,'mudir',a.action,coalesce(a.after_data->>'name',a.before_data->>'name') from mudir_audit a
        union all select a.id,a.actor_id,a.created_at,'mudir',a.action,'Tempat penandatanganan: ' || (a.after_data->>'place') from institution_profile_audit a
        union all select a.id,a.actor_id,a.created_at,'periode',a.action,p.school_year || ' - Semester ' || p.semester from academic_period_audit a join academic_period p on p.id=a.period_id
        union all select a.id,a.actor_id,a.created_at,'periode',a.action,'Hari libur: ' || coalesce(a.after_data->>'name',a.before_data->>'name') from holiday_audit a
        union all select a.id,a.actor_id,a.created_at,'pembelajaran',a.action,c.name || ' - ' || l.session_date::text from lesson_audit a join lesson_session l on l.id=a.session_id join school_class c on c.id=l.class_id
        union all select a.id,a.actor_id,a.created_at,'presensi guru','work_schedule_updated',target.name || ' - jam amal' from teacher_work_schedule_audit a join "user" target on target.id=a.teacher_id
        union all select a.id,a.actor_id,a.created_at,'presensi guru','saved',target.name || ' - ' || a.attendance_date::text from teacher_attendance_audit a join "user" target on target.id=a.teacher_id
        union all select a.id,a.actor_id,a.created_at,'presensi guru',a.action,'Pengisian presensi guru ' || a.month from teacher_attendance_month_audit a
        union all select a.id,a.actor_id,a.created_at,a.category,a.action,a.target from record_deletion_audit a
        union all select a.id,a.actor_id,a.created_at,'rapor',a.action,r.student_name || ' - ' || r.school_year || ' - Semester ' || r.semester from report_card_audit a join report_card r on r.id=a.report_id
      ) event join "user" u on u.id=event.actor_id left join lesson_audit lesson on event.category='pembelajaran' and lesson.id=event.id
      where ($2::text is null or event.category=$2) and ($3::text is null or event.actor_id=$3)
      order by event.created_at desc, event.id desc limit 26 offset $1`, [offset, category, actor]);
    return { offset, limit: 25, hasMore: result.rows.length > 25, items: result.rows.slice(0, 25) };
  });
}

export async function lessonCorrectionDetail(db: Pool, actorId: string, auditId: string) {
  return adminTransaction(db, actorId, async client => {
    const result = await client.query(`select a.before_data as before, a.after_data as after,
      a.correction_reason as reason, a.created_at as "createdAt", u.name as "actorName",
      c.name as "className", l.session_date::text as date, l.number
      from lesson_audit a join lesson_session l on l.id=a.session_id
      join school_class c on c.id=l.class_id join "user" u on u.id=a.actor_id
      where a.id=$1 and a.action='corrected'`, [auditId]);
    if (!result.rowCount) throw new MasterError(404, 'Detail koreksi tidak ditemukan.');
    const { before, after, ...detail } = result.rows[0];
    if (!Array.isArray(before) || !Array.isArray(after) || before.length !== after.length || before.length > 500)
      throw new MasterError(409, 'Riwayat koreksi tidak lengkap.');
    const previous = new Map(before.map(row => [row?.studentId, row]));
    if (previous.size !== before.length || after.some(row => !row || typeof row.studentId !== 'string' || !previous.has(row.studentId)) || new Set(after.map(row => row.studentId)).size !== after.length)
      throw new MasterError(409, 'Riwayat koreksi tidak lengkap.');
    const fields = [['attendance', 'Kehadiran'], ['jilid', 'Jilid'], ['page', 'Halaman'], ['fluency', 'Kelancaran'], ['adab', 'Adab'], ['note', 'Catatan']] as const;
    const changes = after.flatMap(row => {
      const old = previous.get(row.studentId);
      const changed = fields.filter(([key]) => (old[key] ?? null) !== (row[key] ?? null))
        .map(([key, label]) => ({ field: label, before: old[key] ?? null, after: row[key] ?? null }));
      return changed.length ? [{ name: old.name, nis: old.nis, fields: changed }] : [];
    });
    return { ...detail, changes };
  });
}

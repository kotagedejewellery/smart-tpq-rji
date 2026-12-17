import type { Pool } from 'pg';

// Restrict the query itself: filtering in the browser exposes other children's data.
export async function listStudents(db: Pool, userId: string) {
  const result = await db.query(`
    select s.id, s.nis, s.nis_temporary as "nisTemporary", s.name, s.active,
      s.inactive_reason as "inactiveReason", s.inactive_on::text as "inactiveOn",
      coalesce(current_class.id, last_class.id) as "classId", coalesce(current_class.name, last_class.name) as "className"
    from student s
    left join lateral (
      select c.id, c.name
      from class_enrollment e join school_class c on c.id = e.class_id
      where e.student_id = s.id and e.starts_on <= current_date
        and (e.ends_on is null or e.ends_on >= current_date)
      order by e.starts_on desc limit 1
    ) current_class on true
    -- Shown only: a student who left keeps the name of their last class. Access below still uses current_class.
    left join lateral (
      select c.id, c.name
      from class_enrollment e join school_class c on c.id = e.class_id
      where e.student_id = s.id and not s.active and e.starts_on <= current_date
      order by e.starts_on desc limit 1
    ) last_class on current_class.id is null
    join user_role r on r.user_id = $1 and r.enabled
    where r.role = 'admin'
      or (r.role = 'guru' and exists (
        select 1 from teacher_class t where t.user_id = r.user_id and t.class_id = current_class.id
      ))
      or (r.role = 'wali' and exists (
        select 1 from guardian_student g where g.user_id = r.user_id and g.student_id = s.id
      ))
    order by s.name, s.id
  `, [userId]);
  return result.rows;
}

alter table record_deletion_audit drop constraint record_deletion_audit_category_check;
alter table record_deletion_audit add constraint record_deletion_audit_category_check
  check (category in ('pembelajaran', 'rapor', 'presensi guru', 'periode'));
alter table record_deletion_audit drop constraint record_deletion_audit_action_check;
alter table record_deletion_audit add constraint record_deletion_audit_action_check
  check (action in ('lesson_draft_deleted', 'report_draft_deleted', 'teacher_attendance_deleted', 'period_deleted'));

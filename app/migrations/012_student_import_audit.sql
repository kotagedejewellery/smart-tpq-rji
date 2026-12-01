alter table student_audit drop constraint student_audit_action_check;
alter table student_audit add constraint student_audit_action_check
  check (action in ('student_updated', 'class_transferred', 'student_imported'));

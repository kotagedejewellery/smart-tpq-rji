-- Why and when an inactive student left. Students made inactive before this migration keep null values.
alter table student add column inactive_reason text check (inactive_reason in ('lulus', 'keluar'));
alter table student add column inactive_on date;
alter table student add constraint student_exit_check
  check ((inactive_reason is null) = (inactive_on is null) and (not active or inactive_reason is null));

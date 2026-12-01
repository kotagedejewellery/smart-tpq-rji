alter table lesson_audit add column correction_reason text;
alter table lesson_audit drop constraint lesson_audit_action_check;
alter table lesson_audit add constraint lesson_audit_action_check
  check (action in ('created', 'draft_saved', 'submitted', 'corrected'));
alter table lesson_audit add constraint lesson_audit_correction_reason_check
  check (action <> 'corrected' or (correction_reason is not null and length(trim(correction_reason)) between 3 and 1000));

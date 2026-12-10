create table record_deletion_audit (
  id text primary key,
  actor_id text not null references "user"(id),
  category text not null check (category in ('pembelajaran', 'rapor', 'presensi guru')),
  action text not null check (action in ('lesson_draft_deleted', 'report_draft_deleted', 'teacher_attendance_deleted')),
  record_id text not null,
  target text not null,
  before_data jsonb not null,
  created_at timestamptz not null default current_timestamp
);
create index record_deletion_audit_record_idx on record_deletion_audit (record_id, created_at);

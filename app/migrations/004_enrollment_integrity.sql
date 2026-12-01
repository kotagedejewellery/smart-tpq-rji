-- Existing overlapping enrollments cause this migration to fail without changing rows.
create extension if not exists btree_gist;
alter table class_enrollment add constraint class_enrollment_no_overlap
  exclude using gist (student_id with =, daterange(starts_on, ends_on, '[]') with &&);

create table student_audit (
  id text primary key,
  actor_id text not null references "user"(id),
  student_id text not null references student(id),
  action text not null check (action in ('student_updated', 'class_transferred')),
  before_data jsonb not null,
  after_data jsonb not null,
  created_at timestamptz not null default current_timestamp
);
create index student_audit_student_idx on student_audit(student_id, created_at);

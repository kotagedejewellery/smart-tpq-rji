-- student_id has no foreign key so the record survives deleting a student without history.
create table student_deletion_audit (
  id text primary key,
  actor_id text not null references "user"(id),
  student_id text not null,
  before_data jsonb not null,
  created_at timestamptz not null default now()
);
create index student_deletion_audit_student_idx on student_deletion_audit (student_id);

create table account_profile_audit (
  id text primary key,
  actor_id text not null references "user"(id),
  target_user_id text not null references "user"(id),
  before_data jsonb not null,
  after_data jsonb not null,
  created_at timestamptz not null default now()
);
create index account_profile_audit_target_idx on account_profile_audit (target_user_id, created_at);

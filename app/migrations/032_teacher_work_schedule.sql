-- Jam amal: the fixed weekly datang/pulang per guru, set by an admin. Additive only.
-- weekday follows ISO like schedule_slot: 1 = Senin ... 7 = Minggu. A day without a row has no jam amal.
create table if not exists teacher_work_schedule (
  teacher_id text not null references "user"(id),
  weekday integer not null check (weekday between 1 and 7),
  arrival time not null,
  departure time not null check (departure <> arrival),
  primary key (teacher_id, weekday)
);

create table if not exists teacher_work_schedule_audit (
  id text primary key,
  actor_id text not null references "user"(id),
  teacher_id text not null references "user"(id),
  before_data jsonb not null,
  after_data jsonb not null,
  created_at timestamptz not null default current_timestamp
);
create index if not exists teacher_work_schedule_audit_teacher_idx on teacher_work_schedule_audit(teacher_id, created_at);

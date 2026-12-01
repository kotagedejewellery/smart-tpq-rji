create table teacher_attendance (
  user_id text not null references "user"(id),
  attendance_date date not null,
  h boolean, session1 boolean, session2 boolean, session3 boolean, ev boolean, tb boolean,
  arrival time, departure time,
  version integer not null default 1 check (version > 0),
  updated_at timestamptz not null default current_timestamp,
  check ((arrival is null and departure is null) or (arrival is not null and departure is not null and arrival <> departure)),
  primary key (user_id, attendance_date)
);
create table teacher_attendance_audit (
  id text primary key,
  actor_id text not null references "user"(id),
  teacher_id text not null references "user"(id),
  attendance_date date not null,
  before_data jsonb,
  after_data jsonb not null,
  created_at timestamptz not null default current_timestamp
);
create index teacher_attendance_audit_teacher_idx on teacher_attendance_audit(teacher_id, attendance_date);

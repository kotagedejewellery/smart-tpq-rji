create table teacher_schedule_snapshot (
  id text primary key,
  teacher_id text not null references "user"(id),
  source_label text not null,
  source_key text not null,
  created_by text not null references "user"(id),
  created_at timestamptz not null default current_timestamp,
  unique (teacher_id, source_key)
);
create table teacher_schedule_entry (
  snapshot_id text not null references teacher_schedule_snapshot(id),
  weekday text not null,
  arrival time,
  departure time,
  primary key (snapshot_id, weekday),
  check ((arrival is null and departure is null) or (arrival is not null and departure is not null and arrival <> departure))
);

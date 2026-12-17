-- Jadwal KBM per semester (academic_period). Additive only: existing rows keep their values.
-- Angkatan color tints its rows on the schedule; null shows the neutral tint.
alter table cohort add column color text check (color in ('hijau', 'biru', 'ungu', 'oranye', 'merah', 'kuning', 'toska', 'abu'));

-- One row of the schedule: a class lesson (class_id, optional teacher) or an activity such as Istirahat (activity).
-- weekday follows ISO: 1 = Senin ... 7 = Minggu.
create table schedule_slot (
  id text primary key,
  period_id text not null references academic_period(id),
  weekday integer not null check (weekday between 1 and 7),
  starts_at time not null,
  ends_at time not null check (ends_at > starts_at),
  session integer check (session between 1 and 3),
  class_id text references school_class(id),
  teacher_id text references "user"(id),
  activity text,
  place text,
  created_at timestamptz not null default current_timestamp,
  updated_at timestamptz not null default current_timestamp,
  check ((class_id is not null and activity is null) or (class_id is null and activity is not null and teacher_id is null))
);
create index schedule_slot_period_idx on schedule_slot (period_id, weekday, starts_at);

-- Seragam guru per hari, per semester.
create table schedule_uniform (
  period_id text not null references academic_period(id),
  weekday integer not null check (weekday between 1 and 7),
  uniform text not null,
  primary key (period_id, weekday)
);

-- period_id has no foreign key so the record survives deleting an emptied period.
create table schedule_audit (
  id text primary key,
  actor_id text not null references "user"(id),
  period_id text not null,
  action text not null check (action in ('slot_created', 'slot_updated', 'slot_deleted', 'uniform_updated', 'schedule_copied')),
  target text not null,
  before_data jsonb,
  after_data jsonb,
  created_at timestamptz not null default current_timestamp
);
create index schedule_audit_period_idx on schedule_audit (period_id, created_at);

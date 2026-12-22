-- Admin opens a month so guru may fill their own presensi for missed days of it (UAT 22 Desember 2026). Additive only.
-- One row per month ever opened; closing keeps the row with open = false, so nothing is deleted.
create table teacher_attendance_month (
  month text primary key check (month ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  open boolean not null,
  updated_by text not null references "user"(id),
  updated_at timestamptz not null default current_timestamp
);

create table teacher_attendance_month_audit (
  id text primary key,
  actor_id text not null references "user"(id),
  month text not null,
  action text not null check (action in ('month_opened', 'month_closed')),
  created_at timestamptz not null default current_timestamp
);
create index teacher_attendance_month_audit_month_idx on teacher_attendance_month_audit (month, created_at);

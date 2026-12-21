-- Hari libur TPQ: a holiday covers every date from starts_on to ends_on for the whole TPQ, so the Jadwal KBM does not
-- require a lesson or guru presensi on it. kind: nasional (libur nasional), cuti (cuti bersama), tpq (libur TPQ). Additive only.
create table if not exists holiday (
  id text primary key,
  starts_on date not null,
  ends_on date not null check (ends_on >= starts_on and ends_on - starts_on <= 366),
  name text not null check (length(btrim(name)) between 1 and 80),
  kind text not null check (kind in ('nasional', 'cuti', 'tpq')),
  created_at timestamptz not null default current_timestamp
);
create index if not exists holiday_range_idx on holiday(starts_on, ends_on);

-- holiday_id has no foreign key: the audit outlives a deleted holiday, whose last data stays in before_data.
create table if not exists holiday_audit (
  id text primary key,
  actor_id text not null references "user"(id),
  holiday_id text not null,
  action text not null check (action in ('holiday_created', 'holiday_updated', 'holiday_deleted')),
  before_data jsonb,
  after_data jsonb,
  created_at timestamptz not null default current_timestamp
);
create index if not exists holiday_audit_holiday_idx on holiday_audit(holiday_id, created_at);

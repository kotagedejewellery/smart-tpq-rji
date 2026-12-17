-- Mudir (pimpinan TPQ). Additive only. One open term at a time: recording a new mudir closes the previous term
-- the day before the new one starts, so the history of leaders is kept.
create table mudir (
  id text primary key,
  name text not null,
  phone text,
  starts_on date not null,
  ends_on date check (ends_on is null or ends_on >= starts_on),
  created_at timestamptz not null default current_timestamp,
  updated_at timestamptz not null default current_timestamp
);
create unique index mudir_starts_on_key on mudir (starts_on);
create unique index mudir_open_key on mudir ((true)) where ends_on is null;

-- mudir_id has no foreign key so the record survives deleting a term entered by mistake.
create table mudir_audit (
  id text primary key,
  actor_id text not null references "user"(id),
  mudir_id text not null,
  action text not null check (action in ('mudir_created', 'mudir_updated', 'mudir_deleted')),
  before_data jsonb,
  after_data jsonb,
  created_at timestamptz not null default current_timestamp
);
create index mudir_audit_mudir_idx on mudir_audit (mudir_id, created_at);

-- The mudir named on a rapor is the one in office when it was approved; older rapor stay without one.
alter table report_card add column mudir_name text;

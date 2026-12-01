create table academic_period (
  id text primary key,
  school_year text not null,
  semester integer not null check (semester in (1,2)),
  starts_on date not null,
  ends_on date not null check (ends_on >= starts_on),
  unique (school_year, semester),
  exclude using gist (school_year with =, daterange(starts_on, ends_on, '[]') with &&)
);
alter table report_card add column period_id text references academic_period(id);
create table academic_period_audit (
  id text primary key,
  actor_id text not null references "user"(id),
  period_id text not null references academic_period(id),
  action text not null check (action in ('created','updated')),
  before_data jsonb,
  after_data jsonb not null,
  created_at timestamptz not null default current_timestamp
);

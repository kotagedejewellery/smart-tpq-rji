-- Angkatan groups classes; a class may stay outside any angkatan. Jilid is the class level shown on its roster.
create table cohort (
  id text primary key,
  name text not null,
  created_at timestamptz not null default now()
);
create unique index cohort_name_key on cohort (lower(name));

alter table school_class add column cohort_id text references cohort(id);
alter table school_class add column jilid text;
create index school_class_cohort_idx on school_class (cohort_id);

-- cohort_id has no foreign key so the record survives deleting an empty angkatan.
create table cohort_audit (
  id text primary key,
  actor_id text not null references "user"(id),
  cohort_id text not null,
  action text not null check (action in ('cohort_created', 'cohort_updated', 'cohort_deleted')),
  before_data jsonb,
  after_data jsonb,
  created_at timestamptz not null default now()
);
create index cohort_audit_cohort_idx on cohort_audit (cohort_id, created_at);

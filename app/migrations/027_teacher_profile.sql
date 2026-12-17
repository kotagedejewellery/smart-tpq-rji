-- Optional personal data of a teacher, completed by the teacher or corrected by an admin.
-- The greeting (Ustadz/Ustadzah) follows from gender, so it is not stored separately.
create table teacher_profile (
  user_id text primary key references "user"(id),
  gender text check (gender in ('L', 'P')),
  birth_place text,
  birth_date date,
  phone text,
  address text,
  education text,
  started_on date,
  version integer not null default 1,
  updated_by text not null references "user"(id),
  updated_at timestamptz not null default now()
);

-- Records who changed which fields, never the values, so the audit does not duplicate personal data.
create table teacher_profile_audit (
  id text primary key,
  actor_id text not null references "user"(id),
  teacher_id text not null references "user"(id),
  fields text[] not null,
  created_at timestamptz not null default now()
);
create index teacher_profile_audit_teacher_idx on teacher_profile_audit(teacher_id, created_at);

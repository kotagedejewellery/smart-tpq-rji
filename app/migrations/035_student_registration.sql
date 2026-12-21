-- Pendaftaran santri baru (admin only): an applicant with biodata and guardian contact, state baru -> diterima / ditolak /
-- dibatalkan. Accepting creates the student, the placement, the biodata and, optionally, the wali account or link;
-- the result stays referenced here. Decided applicants are kept as history. Additive only.
create table if not exists student_registration (
  id text primary key,
  state text not null check (state in ('baru', 'diterima', 'ditolak', 'dibatalkan')),
  student_name text not null check (length(btrim(student_name)) between 1 and 150),
  guardian_name text not null check (length(btrim(guardian_name)) between 1 and 150),
  guardian_phone text not null check (length(guardian_phone) between 6 and 20),
  guardian_email text check (guardian_email is null or length(guardian_email) <= 254),
  note text check (note is null or length(note) <= 500),
  profile jsonb not null default '{}'::jsonb,
  version integer not null default 1 check (version > 0),
  class_id text references school_class(id),
  starts_on date,
  student_id text references student(id),
  guardian_user_id text references "user"(id),
  decision_reason text check (decision_reason is null or length(decision_reason) <= 300),
  decided_by text references "user"(id),
  decided_at timestamptz,
  created_by text not null references "user"(id),
  created_at timestamptz not null default current_timestamp,
  updated_at timestamptz not null default current_timestamp,
  check (state <> 'diterima' or (student_id is not null and class_id is not null and starts_on is not null)),
  check (state <> 'ditolak' or decision_reason is not null),
  check ((state = 'baru') = (decided_at is null))
);
create index if not exists student_registration_state_idx on student_registration(state, created_at);

create table if not exists student_registration_audit (
  id text primary key,
  registration_id text not null references student_registration(id),
  actor_id text not null references "user"(id),
  action text not null check (action in ('created', 'updated', 'accepted', 'rejected', 'cancelled')),
  before_data jsonb,
  after_data jsonb,
  created_at timestamptz not null default current_timestamp
);
create index if not exists student_registration_audit_idx on student_registration_audit(registration_id, created_at);

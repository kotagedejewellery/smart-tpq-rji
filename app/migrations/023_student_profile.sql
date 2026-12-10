-- Optional student biodata and photo. Only fields the TPQ uses are stored: no NIK, religion or parents' birth details.
-- Rows are removed with the student, which is only possible for a student without history.
create table student_profile (
  student_id text primary key references student(id) on delete cascade,
  nickname text,
  gender text check (gender in ('L', 'P')),
  birth_place text,
  birth_date date,
  child_order smallint check (child_order between 1 and 30),
  sibling_count smallint check (sibling_count between 1 and 30),
  aspiration text,
  address text,
  accepted_on date,
  initial_jilid text,
  school_name text,
  school_level text,
  school_grade text,
  father_name text,
  father_job text,
  mother_name text,
  mother_job text,
  parent_phone text,
  version integer not null default 1,
  updated_by text not null references "user"(id),
  updated_at timestamptz not null default now(),
  check (child_order is null or sibling_count is null or child_order <= sibling_count)
);

-- Kept apart from the biodata so student lists never read image bytes. The browser re-encodes photos (no EXIF) before upload.
create table student_photo (
  student_id text primary key references student(id) on delete cascade,
  content bytea not null check (octet_length(content) between 1 and 307200),
  mime_type text not null check (mime_type in ('image/jpeg', 'image/webp')),
  updated_by text not null references "user"(id),
  updated_at timestamptz not null default now()
);

-- Records who changed which fields, never the values, so the audit does not duplicate personal data.
-- student_id has no foreign key so the record survives deleting a student without history.
create table student_profile_audit (
  id text primary key,
  actor_id text not null references "user"(id),
  student_id text not null,
  action text not null check (action in ('profile_updated', 'photo_updated', 'photo_deleted')),
  fields text[] not null default '{}',
  created_at timestamptz not null default now()
);
create index student_profile_audit_student_idx on student_profile_audit (student_id, created_at);

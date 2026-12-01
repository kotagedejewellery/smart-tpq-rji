create table lesson_session (
  id text primary key,
  class_id text not null references school_class(id),
  session_date date not null,
  number integer not null check (number between 1 and 99),
  state text not null check (state in ('draft', 'submitted')),
  version integer not null default 1 check (version > 0),
  created_by text not null references "user"(id),
  created_at timestamptz not null default current_timestamp,
  updated_at timestamptz not null default current_timestamp,
  unique (class_id, session_date, number)
);
create table lesson_entry (
  session_id text not null references lesson_session(id),
  student_id text not null references student(id),
  student_name text not null,
  student_nis text not null,
  attendance text check (attendance in ('Hadir', 'Izin', 'Sakit', 'Alpa')),
  jilid text,
  page integer check (page > 0),
  fluency text check (fluency in ('Lancar', 'Belum lancar')),
  note text,
  primary key (session_id, student_id)
);
create table lesson_audit (
  id text primary key,
  session_id text not null references lesson_session(id),
  actor_id text not null references "user"(id),
  action text not null check (action in ('created', 'draft_saved', 'submitted')),
  before_data jsonb,
  after_data jsonb not null,
  created_at timestamptz not null default current_timestamp
);
create index lesson_session_class_date_idx on lesson_session(class_id, session_date);
create index lesson_entry_student_idx on lesson_entry(student_id, session_id);

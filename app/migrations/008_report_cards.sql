create table report_card (
  id text primary key,
  student_id text not null references student(id),
  class_id text not null references school_class(id),
  student_name text not null,
  student_nis text not null,
  class_name text not null,
  school_year text not null,
  semester integer not null check (semester in (1,2)),
  period_start date not null,
  period_end date not null check (period_end >= period_start),
  revision integer not null check (revision > 0),
  version integer not null default 1 check (version > 0),
  state text not null check (state in ('draft', 'submitted', 'returned', 'approved')),
  components jsonb not null,
  scores jsonb not null default '{}'::jsonb,
  memorization text not null default '',
  advice text not null default '',
  return_reason text,
  average_tenths integer check (average_tenths between 0 and 1000),
  grade text check (grade in ('A','B','C','D')),
  attendance jsonb,
  approved_by text references "user"(id),
  approved_at timestamptz,
  created_by text not null references "user"(id),
  created_at timestamptz not null default current_timestamp,
  updated_at timestamptz not null default current_timestamp,
  unique (student_id, school_year, semester, revision),
  check (state <> 'approved' or (approved_by is not null and approved_at is not null and average_tenths is not null and grade is not null and attendance is not null))
);
create unique index report_card_one_open_idx on report_card(student_id, school_year, semester) where state in ('draft','submitted','returned');
create index report_card_class_idx on report_card(class_id, school_year, semester);

create table report_card_audit (
  id text primary key,
  report_id text not null references report_card(id),
  actor_id text not null references "user"(id),
  action text not null check (action in ('created','saved','submitted','returned','approved','revised')),
  before_data jsonb,
  after_data jsonb not null,
  created_at timestamptz not null default current_timestamp
);
create index report_card_audit_report_idx on report_card_audit(report_id, created_at);

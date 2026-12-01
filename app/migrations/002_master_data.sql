-- Forward-only master data; existing authentication tables are unchanged.
create table user_role (
  user_id text primary key references "user"(id),
  role text not null check (role in ('admin', 'guru', 'wali'))
);

create table school_class (
  id text primary key,
  name text not null unique
);

create table student (
  id text primary key,
  nis text not null unique,
  name text not null,
  active boolean not null default true
);

create table class_enrollment (
  student_id text not null references student(id),
  class_id text not null references school_class(id),
  starts_on date not null,
  ends_on date,
  primary key (student_id, starts_on),
  check (ends_on is null or ends_on >= starts_on)
);
create index class_enrollment_class_idx on class_enrollment(class_id, starts_on);

create table teacher_class (
  user_id text not null references "user"(id),
  class_id text not null references school_class(id),
  primary key (user_id, class_id)
);

create table guardian_student (
  user_id text not null references "user"(id),
  student_id text not null references student(id),
  primary key (user_id, student_id)
);

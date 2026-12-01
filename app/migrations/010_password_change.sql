create table password_change_attempt (
  user_id text primary key references "user"(id),
  window_started timestamptz not null,
  attempts integer not null check (attempts >= 0)
);
create table password_change_audit (
  id text primary key,
  user_id text not null references "user"(id),
  created_at timestamptz not null default current_timestamp
);

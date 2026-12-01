create table credential_audit (
  id text primary key,
  actor_id text not null references "user"(id),
  target_user_id text not null references "user"(id),
  action text not null check (action = 'password_reset'),
  created_at timestamptz not null default current_timestamp
);
create index credential_audit_target_idx on credential_audit(target_user_id, created_at);

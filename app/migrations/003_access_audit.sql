-- Forward-only audit of security-sensitive account and access changes.
create table access_audit (
  id text primary key,
  actor_id text not null references "user"(id),
  action text not null check (action in ('account_created', 'teacher_assigned', 'guardian_linked', 'teacher_unassigned', 'guardian_unlinked')),
  target_user_id text not null references "user"(id),
  target_id text,
  created_at timestamptz not null default current_timestamp
);
create index access_audit_target_user_idx on access_audit(target_user_id, created_at);

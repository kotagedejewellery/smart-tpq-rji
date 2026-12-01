alter table user_role add column enabled boolean not null default true;
create function require_enabled_session() returns trigger language plpgsql as $$
begin
  perform 1 from user_role where user_id = new."userId" and enabled for share;
  if not found then raise exception 'account not enabled' using errcode = '23514'; end if;
  return new;
end;
$$;
create trigger session_requires_enabled_user before insert on "session" for each row execute function require_enabled_session();
create table account_status_audit (
  id text primary key,
  actor_id text not null references "user"(id),
  target_user_id text not null references "user"(id),
  enabled boolean not null,
  created_at timestamptz not null default current_timestamp
);

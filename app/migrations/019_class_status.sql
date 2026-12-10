alter table school_class add column active boolean not null default true;

-- class_id has no foreign key so the record survives deleting an unused class.
create table class_audit (
  id text primary key,
  actor_id text not null references "user"(id),
  class_id text not null,
  action text not null check (action in ('class_updated', 'class_deactivated', 'class_activated', 'class_deleted')),
  before_data jsonb not null,
  after_data jsonb,
  created_at timestamptz not null default now()
);
create index class_audit_class_idx on class_audit (class_id, created_at);

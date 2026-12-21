-- Who added each santri (form, or accepting a registration). student_id has no foreign key, like student_deletion_audit,
-- so a santri without history can still be deleted and its creation stays in Riwayat Audit. Additive only.
create table if not exists student_creation_audit (
  id text primary key,
  actor_id text not null references "user"(id),
  student_id text not null,
  after_data jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists student_creation_audit_student_idx on student_creation_audit (student_id);

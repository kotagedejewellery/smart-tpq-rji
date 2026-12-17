-- Identity of the TPQ that admins maintain in the app. Additive only. One row: the place written before the date
-- above "Mengetahui, Mudir" on printed documents (for example "Yogyakarta, 17 Desember 2026").
create table institution_profile (
  id boolean primary key default true check (id),
  signature_place text not null check (length(btrim(signature_place)) between 1 and 60),
  updated_at timestamptz not null default current_timestamp,
  updated_by text references "user"(id)
);
insert into institution_profile (id, signature_place) values (true, 'Yogyakarta') on conflict (id) do nothing;

create table institution_profile_audit (
  id text primary key,
  actor_id text not null references "user"(id),
  action text not null check (action in ('signature_place_updated')),
  before_data jsonb,
  after_data jsonb,
  created_at timestamptz not null default current_timestamp
);
create index institution_profile_audit_created_idx on institution_profile_audit (created_at);

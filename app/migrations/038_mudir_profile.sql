-- Biodata of each mudir term, entered by admins (UAT 22 Desember 2026). Additive only: nullable columns, existing
-- terms keep their data and simply have no biodata yet. Same limits as teacher_profile.
alter table mudir add column gender text check (gender in ('L', 'P'));
alter table mudir add column birth_place text check (length(birth_place) <= 100);
alter table mudir add column birth_date date;
alter table mudir add column address text check (length(address) <= 300);
alter table mudir add column education text check (length(education) <= 100);

-- Adab per present student per meeting (Baik / Tidak baik). Nullable: lessons and imported history
-- recorded before this column stay empty and show as "—"; nothing existing is rewritten.
alter table lesson_entry add column if not exists adab text check (adab in ('Baik', 'Tidak baik'));

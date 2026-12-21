-- Wali kelas: one of the class's teachers, chosen by an admin. It is printed on the rapor, which keeps the name
-- from its approval day. Additive only: existing classes start without a wali kelas, existing rapor without the name.
alter table school_class add column homeroom_teacher_id text references "user"(id);
alter table report_card add column homeroom_name text;

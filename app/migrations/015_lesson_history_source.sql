alter table lesson_session add column source text not null default 'app' check (source in ('app', 'history'));

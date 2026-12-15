-- Forward-only: a password set by an admin is temporary until its owner replaces it.
alter table user_role add column must_change_password boolean not null default false;
-- Records how a user's own password was changed: in the app, by an emailed link, or by the server script.
alter table password_change_audit add column method text not null default 'self' check (method in ('self', 'email', 'server'));

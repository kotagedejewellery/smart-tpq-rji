import { describe, expect, it } from 'vitest';
import { planNewMigrations, riskyStatements } from './migration-plan.mjs';

const file = (name, sql = 'alter table t add column c text;') => ({ name, sql, checksum: `sum-${name}` });
const applied = (...names) => names.map(name => ({ name, checksum: `sum-${name}` }));

describe('automatic deploy migration plan', () => {
  it('lists only files numbered after the last applied migration', () => {
    const files = [file('001_a.sql'), file('002_b.sql'), file('003_c.sql')];
    expect(planNewMigrations(files, applied('001_a.sql')).map(f => f.name)).toEqual(['002_b.sql', '003_c.sql']);
    expect(planNewMigrations(files, applied('001_a.sql', '002_b.sql', '003_c.sql'))).toEqual([]);
  });

  it('refuses a changed or missing applied migration', () => {
    expect(() => planNewMigrations([file('001_a.sql')], [{ name: '001_a.sql', checksum: 'other' }])).toThrow(/001_a\.sql hilang atau berubah/);
    expect(() => planNewMigrations([file('002_b.sql')], applied('001_a.sql'))).toThrow(/001_a\.sql hilang atau berubah/);
  });

  it('refuses a new file numbered before an applied migration', () => {
    expect(() => planNewMigrations([file('001_a.sql'), file('002_b.sql'), file('003_c.sql')], applied('001_a.sql', '003_c.sql')))
      .toThrow(/002_b\.sql bernomor sebelum migrasi terakhir/);
  });

  it('refuses new migrations that can remove or rewrite data', () => {
    const files = [file('001_a.sql'), file('002_b.sql', 'alter table student drop column nis;')];
    expect(() => planNewMigrations(files, applied('001_a.sql'))).toThrow(/002_b\.sql.*drop column/);
  });
});

describe('risky statement check', () => {
  it('flags statements that drop data, delete rows or rewrite values', () => {
    expect(riskyStatements('DROP TABLE student;')).toEqual(['DROP TABLE']);
    expect(riskyStatements('drop table if exists student;')).toEqual(['drop table']);
    expect(riskyStatements('alter table student\n  drop column nis;')).toEqual(['drop column']);
    expect(riskyStatements('alter table student drop nis;')).toEqual(['drop nis']);
    expect(riskyStatements('drop schema public cascade;')).toEqual(['drop schema']);
    expect(riskyStatements('truncate lesson_entry;')).toEqual(['truncate']);
    expect(riskyStatements('delete from student where active = false;')).toEqual(['delete from']);
    expect(riskyStatements('update student set active = true;')).toEqual(['update student set']);
    expect(riskyStatements('alter table student alter column nis type int;')).toEqual(['alter column nis type']);
  });

  it('allows additive changes and constraint, default or index replacement', () => {
    const sql = [
      'alter table student_audit drop constraint student_audit_action_check;',
      'alter table student add column note text default null;',
      'alter table student alter column note drop default;',
      'alter table student alter column note drop not null;',
      'drop index if exists student_name_idx;',
      'create table x (id text references student(id) on delete cascade on update cascade);',
      '-- drop table student; (a comment, not a statement)',
    ].join('\n');
    expect(riskyStatements(sql)).toEqual([]);
  });
});

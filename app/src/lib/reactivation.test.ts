import { describe, expect, it } from 'vitest';
import { classesByCohort, reactivationConfirm, reactivationDateError, reactivationMin } from './reactivation';

const graduated = { name: 'Salsabila', inactiveReason: 'lulus' as const, inactiveOn: '2026-12-01' };

describe('reactivation rules shared by menu Santri and the class roster', () => {
  it('starts the new placement only after the day the student left', () => {
    expect(reactivationMin(graduated)).toBe('2026-12-02');
    expect(reactivationMin({ ...graduated, inactiveOn: '2026-12-31' })).toBe('2027-01-01');
    expect(reactivationDateError(graduated, '2026-12-01')).toBe('Tanggal mulai harus setelah 1 Des 2026, tanggal santri ini lulus.');
    expect(reactivationDateError({ ...graduated, inactiveReason: 'keluar' }, '2026-11-30')).toMatch(/santri ini keluar\.$/);
    expect(reactivationDateError(graduated, '2026-12-02')).toBe('');
    expect(reactivationDateError(graduated, '')).toBe('');
    expect(reactivationMin({ ...graduated, inactiveOn: null })).toBeUndefined();
  });
  it('names the class and date in the confirmation', () => {
    expect(reactivationConfirm(graduated, '1A', '2026-12-07')).toMatchObject({ title: 'Aktifkan kembali santri?', confirm: 'Aktifkan kembali' });
    expect(reactivationConfirm(graduated, '1A', '2026-12-07').message).toContain('Salsabila di 1A mulai 7 Des 2026');
  });
  it('groups classes by angkatan with classes outside an angkatan last', () => {
    const groups = classesByCohort([{ id: 'x', name: 'Tahfidz' }, { id: 'b', name: '2A', cohortName: 'Angkatan 2' }, { id: 'a', name: '1A', cohortName: 'Angkatan 1' }]);
    expect(groups.map(g => [g.name, g.classes.map(c => c.name)])).toEqual([['Angkatan 1', ['1A']], ['Angkatan 2', ['2A']], ['Belum masuk angkatan', ['Tahfidz']]]);
  });
});

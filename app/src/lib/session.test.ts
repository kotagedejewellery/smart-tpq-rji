import { describe, expect, it } from 'vitest';
import { checkStudentImport, parseStudentCsv, recordDemoSession, students } from './demo';

describe('demo session and import rules', () => {
  it('replaces only the matching session and keeps a snapshot independent of later edits', () => {
    const earlier = { className: 'Kelas 1A', date: '2026-11-24', number: 'Pertemuan 1', rows: [{ ...students[0] }] };
    const other = { ...earlier, date: '2026-11-25' };
    const changed = { ...earlier, rows: [{ ...students[0], attendance: 'Izin' }] };
    const result = recordDemoSession([earlier, other], changed);
    changed.rows[0].attendance = 'Alpa';
    expect(result).toHaveLength(2);
    expect(result.find(item => item.date === '2026-11-24')?.rows[0].attendance).toBe('Izin');
    expect(result.find(item => item.date === '2026-11-25')).toEqual(other);
  });
  it('rejects existing NIS and unknown classes without altering the original preview', () => {
    const preview = parseStudentCsv('NIS,Nama,Kelas\nS-001,Lain,Kelas 1A\nNEW,Baru,Tidak Ada\nS-100,Baru,Kelas 1A');
    const result = checkStudentImport(preview, students, ['Kelas 1A']);
    expect(result.valid.map(item => item.id)).toEqual(['S-100']);
    expect(result.errors).toHaveLength(2);
    expect(preview.errors).toHaveLength(0);
  });
});

import { describe, expect, it } from 'vitest';
import { parseStudentCsv, toCsv } from './operations';

describe('CSV', () => {
  it('reads quoted commas and rejects duplicate or incomplete rows', () => {
    const result = parseStudentCsv('NIS,Nama,Kelas\r\n01,"Alya, Nur",1A\r\n01,Lain,1A\r\n02,,1A');
    expect(result.valid).toEqual([{ id: '01', name: 'Alya, Nur', className: '1A' }]);
    expect(result.errors).toHaveLength(2);
  });
  it('rejects malformed and unexpected formats', () => {
    expect(parseStudentCsv('NIS,Nama,Kelas\n1,"broken,1A').errors).not.toHaveLength(0);
    expect(parseStudentCsv('Nama,NIS,Kelas\nA,1,1A').valid).toHaveLength(0);
  });
  it('accepts missing NIS for multiple students while still rejecting duplicate official NIS', () => {
    const result = parseStudentCsv('NIS,Nama,Kelas\n,A,1A\n,B,1A\n123,C,1A\n123,D,1A');
    expect(result.valid).toHaveLength(3);
    expect(result.valid[0].id).toBe('');
    expect(result.errors).toHaveLength(1);
  });
  it('escapes spreadsheet formulas and quotes in exports', () => {
    expect(toCsv([['=1+1', 'A "B"']])).toContain('"\'=1+1","A ""B"""');
  });
});

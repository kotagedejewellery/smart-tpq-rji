import ExcelJS from 'exceljs';
import { describe, expect, it } from 'vitest';
import { reportWorkbook, studentProgressWorkbook } from './report-excel';

describe('Excel report', () => {
  it('writes untrusted text as text and retains report values', async () => {
    const buffer = await reportWorkbook([{ date: '2026-11-24', number: 1, nis: '001', name: '=1+1', attendance: 'Izin', jilid: null, page: null, fluency: 'Lancar', note: '+test' }], 'Kelas Uji', 'Bulanan', '2026-11-24');
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);
    const row = workbook.getWorksheet('Laporan')!.getRow(3);
    expect(workbook.getWorksheet('Laporan')!.getCell('A1').value).toContain('Kelas Uji');
    expect(row.getCell(3).value).toBe('001');
    expect(row.getCell(4).value).toBe('=1+1');
    expect(row.getCell(4).type).toBe(ExcelJS.ValueType.String);
    expect(row.getCell(8).value).toBe('');
    expect(row.getCell(9).value).toBe('+test');
  });
  it('keeps student report cells as text and omits reading data for absences', async () => {
    const buffer = await studentProgressWorkbook([{ date: '2026-01-01', number: 1, className: '=1+1', attendance: 'Izin', jilid: '2', page: 8, fluency: 'Lancar', note: '+catatan' }], 'Santri', '001', 'Bulanan', '2026-01-01');
    const workbook = new ExcelJS.Workbook(); await workbook.xlsx.load(buffer);
    const sheet = workbook.getWorksheet('Perkembangan')!;
    expect(sheet.getCell('B1').value).toBe('Santri');
    expect(sheet.getCell('C4').type).toBe(ExcelJS.ValueType.String);
    expect(sheet.getCell('C4').value).toBe('=1+1');
    expect(sheet.getCell('E4').value).toBe('');
    expect(sheet.getCell('F4').value).toBe('');
    expect(sheet.getCell('G4').value).toBe('');
    expect(sheet.getCell('H4').value).toBe('+catatan');
  });
});

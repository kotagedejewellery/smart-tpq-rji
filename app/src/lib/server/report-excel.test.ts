import ExcelJS from 'exceljs';
import { describe, expect, it } from 'vitest';
import { reportWorkbook, studentProgressWorkbook, teacherRecapWorkbook } from './report-excel';

describe('Excel report', () => {
  it('writes untrusted text as text and retains report values', async () => {
    const buffer = await reportWorkbook([{ date: '2026-11-24', number: 1, nis: '001', name: '=1+1', attendance: 'Izin', jilid: null, page: null, fluency: 'Lancar', adab: 'Baik', note: '+test' }, { date: '2026-11-24', number: 1, nis: '002', name: 'Hadir', attendance: 'Hadir', jilid: '1', page: 3, fluency: 'Lancar', adab: 'Tidak baik', note: null }], 'Kelas Uji', 'Bulanan', '2026-11-24');
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);
    const row = workbook.getWorksheet('Laporan')!.getRow(3);
    expect(workbook.getWorksheet('Laporan')!.getCell('A1').value).toContain('Kelas Uji');
    expect(row.getCell(3).value).toBe('001');
    expect(row.getCell(4).value).toBe('=1+1');
    expect(row.getCell(4).type).toBe(ExcelJS.ValueType.String);
    expect(row.getCell(8).value).toBe('');
    expect(row.getCell(9).value).toBe('');
    expect(row.getCell(10).value).toBe('+test');
    expect(workbook.getWorksheet('Laporan')!.getRow(2).getCell(9).value).toBe('Adab');
    expect(workbook.getWorksheet('Laporan')!.getRow(4).getCell(9).value).toBe('Tidak baik');
  });
  it('keeps student report cells as text and omits reading data for absences', async () => {
    const buffer = await studentProgressWorkbook([{ date: '2026-01-01', number: 1, className: '=1+1', attendance: 'Izin', jilid: '2', page: 8, fluency: 'Lancar', adab: 'Baik', note: '+catatan' }], 'Santri', '001', 'Bulanan', '2026-01-01');
    const workbook = new ExcelJS.Workbook(); await workbook.xlsx.load(buffer);
    const sheet = workbook.getWorksheet('Perkembangan')!;
    expect(sheet.getCell('B1').value).toBe('Santri');
    expect(sheet.getCell('C4').type).toBe(ExcelJS.ValueType.String);
    expect(sheet.getCell('C4').value).toBe('=1+1');
    expect(sheet.getCell('E4').value).toBe('');
    expect(sheet.getCell('F4').value).toBe('');
    expect(sheet.getCell('G4').value).toBe('');
    expect(sheet.getCell('H3').value).toBe('Adab');
    expect(sheet.getCell('H4').value).toBe('');
    expect(sheet.getCell('I4').value).toBe('+catatan');
  });
  it('writes the monthly guru recap with sheet-style durations and names kept as text', async () => {
    const buffer = await teacherRecapWorkbook({ month: '2025-07', teachers: [
      { teacherId: 'a', name: '=1+1', hadir: 12, totalJam: 35, scheduledDays: 25, percent: 48, averageMinutes: 235, weeklyMinutes: 1410, monthlyMinutes: 5640 },
      { teacherId: 'b', name: 'Guru Baru', hadir: 0, totalJam: 0, scheduledDays: 0, percent: null, averageMinutes: null, weeklyMinutes: 0, monthlyMinutes: 0 }] }, 'Juli 2025');
    const workbook = new ExcelJS.Workbook(); await workbook.xlsx.load(buffer);
    const sheet = workbook.getWorksheet('Rekap guru')!;
    expect(sheet.getCell('A1').value).toBe('Rekap kehadiran guru - Juli 2025');
    expect(sheet.getRow(2).values).toEqual([, 'Nama guru', 'Hari terjadwal', 'Hari hadir (H)', 'Kehadiran (%)', 'Total jam mengajar', 'Jam amal rata-rata per hari', 'Asumsi jam amal per pekan', 'Asumsi jam amal per bulan']);
    expect(sheet.getCell('A3').type).toBe(ExcelJS.ValueType.String);
    expect(sheet.getRow(3).values).toEqual([, '=1+1', 25, 12, 48, 35, '3:55', '23:30', '94:00']);
    expect(sheet.getRow(4).values).toEqual([, 'Guru Baru', 0, 0, '', 0, '', '', '']);
  });
});

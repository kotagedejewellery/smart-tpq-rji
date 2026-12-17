import ExcelJS from 'exceljs';

type ExportRow = { date: string; number: number; nis: string; name: string; attendance: string | null; jilid: string | null; page: number | null; fluency: string | null; adab?: string | null; note: string | null };

export async function reportWorkbook(rows: ExportRow[], className: string, period: string, date: string) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'RJI Smart TPQ';
  const sheet = workbook.addWorksheet('Laporan', { views: [{ state: 'frozen', ySplit: 2 }] });
  sheet.addRow([`Laporan ${className} - ${period.toLowerCase()} - tanggal acuan ${date}`]);
  sheet.addRow(['Tanggal', 'Pertemuan', 'NIS', 'Nama', 'Kehadiran', 'Jilid', 'Halaman', 'Kelancaran', 'Adab', 'Catatan']);
  sheet.getRow(2).font = { bold: true };
  for (const row of rows) sheet.addRow([row.date, row.number, row.nis, row.name, row.attendance ?? '', row.jilid ?? '', row.page ?? '', row.attendance === 'Hadir' ? row.fluency ?? '' : '', row.attendance === 'Hadir' ? row.adab ?? '' : '', row.note ?? '']);
  sheet.columns.forEach((column, index) => { column.width = [15, 13, 18, 28, 15, 12, 12, 17, 13, 36][index]; });
  return workbook.xlsx.writeBuffer();
}

export async function studentProgressWorkbook(rows: (Omit<ExportRow, 'name' | 'nis'> & { className: string })[], name: string, nis: string, period: string, date: string) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'RJI Smart TPQ';
  const sheet = workbook.addWorksheet('Perkembangan', { views: [{ state: 'frozen', ySplit: 3 }] });
  sheet.addRow(['Laporan perkembangan santri', name, 'NIS', nis]);
  sheet.addRow(['Periode', period, 'Tanggal acuan', date]);
  sheet.addRow(['Tanggal', 'Pertemuan', 'Kelas', 'Kehadiran', 'Jilid', 'Halaman', 'Kelancaran', 'Adab', 'Catatan']);
  sheet.getRow(3).font = { bold: true };
  for (const row of rows) sheet.addRow([row.date, row.number, row.className, row.attendance ?? '', row.attendance === 'Hadir' ? row.jilid ?? '' : '', row.attendance === 'Hadir' ? row.page ?? '' : '', row.attendance === 'Hadir' ? row.fluency ?? '' : '', row.attendance === 'Hadir' ? row.adab ?? '' : '', row.note ?? '']);
  sheet.columns.forEach((column, index) => { column.width = [15, 14, 25, 15, 12, 12, 17, 13, 36][index]; });
  return workbook.xlsx.writeBuffer();
}

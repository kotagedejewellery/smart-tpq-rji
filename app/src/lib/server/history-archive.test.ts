import { deflateRawSync } from 'node:zlib';
import { readFile } from 'node:fs/promises';
import ExcelJS from 'exceljs';
import { describe, expect, it } from 'vitest';
import { readHistoryWorkbook } from './history-import';

function forgedArchive(): string {
  const name = Buffer.from('large.xml');
  const compressed = deflateRawSync(Buffer.alloc(20_000_001, 65));
  const local = Buffer.alloc(30); local.writeUInt32LE(0x04034b50); local.writeUInt16LE(20, 4); local.writeUInt16LE(8, 8); local.writeUInt32LE(compressed.length, 18); local.writeUInt32LE(1, 22); local.writeUInt16LE(name.length, 26);
  const central = Buffer.alloc(46); central.writeUInt32LE(0x02014b50); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6); central.writeUInt16LE(8, 10); central.writeUInt32LE(compressed.length, 20); central.writeUInt32LE(1, 24); central.writeUInt16LE(name.length, 28);
  const offset = local.length + name.length + compressed.length;
  const end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50); end.writeUInt16LE(1, 8); end.writeUInt16LE(1, 10); end.writeUInt32LE(central.length + name.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([local, name, compressed, central, name, end]).toString('base64');
}

describe('history XLSX input', () => {
  it('rejects an archive whose real expanded content exceeds its claimed size', async () => {
    await expect(readHistoryWorkbook(forgedArchive())).rejects.toMatchObject({ status: 413 });
  });
  it('still reads an ordinary workbook', async () => {
    const workbook = new ExcelJS.Workbook(); workbook.addWorksheet('Angk. 1').getCell('A1').value = 'Uji';
    const loaded = await readHistoryWorkbook(Buffer.from(await workbook.xlsx.writeBuffer()).toString('base64'));
    expect(loaded.getWorksheet('Angk. 1')?.getCell('A1').text).toBe('Uji');
  });
  it.skipIf(!process.env.TPQ_STUDENT_SOURCE)('reads the provided student workbook without importing it', async () => {
    const file = await readFile(process.env.TPQ_STUDENT_SOURCE!);
    const loaded = await readHistoryWorkbook(file.toString('base64'));
    expect(loaded.getWorksheet('Angk.5')).toBeDefined();
    expect(loaded.getWorksheet('SDN.1')).toBeDefined();
  }, 30000);
});

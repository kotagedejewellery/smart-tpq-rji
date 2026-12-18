import { describe, expect, it } from 'vitest';
import { rankStudents } from './class-standings';

// recorded = catatan kehadiran; hadir; lancar of dinilai (kelancaran); baik of adabDinilai.
const s = (name: string, recorded: number, hadir: number, lancar: number, dinilai: number, baik: number, adabDinilai: number) =>
  ({ studentId: name, name, recorded, hadir, lancar, dinilai, baik, adabDinilai });

describe('class standings', () => {
  it('scores the mean of kehadiran, kelancaran and adab baik percentages and shows each of them', () => {
    const result = rankStudents([s('Ahmad', 8, 8, 8, 8, 8, 8), s('Bilal', 8, 6, 3, 6, 6, 6), s('Citra', 8, 4, 0, 4, 2, 4)]);
    expect(result.top.map(r => [r.name, r.attendancePercent, r.fluencyPercent, r.adabPercent, r.score])).toEqual([
      ['Ahmad', 100, 100, 100, 100], ['Bilal', 75, 50, 100, 75], ['Citra', 50, 0, 50, 33]]);
    expect(result.bottom).toEqual([]);
    expect(result.ranked).toBe(3);
  });
  it('needs at least 4 recorded meetings to be ranked, and never lists one santri in both lists', () => {
    const many = [100, 90, 80, 70, 60, 50, 40].map((p, i) => s(`S${i}`, 10, p / 10, p / 10, p / 10, p / 10, p / 10));
    const result = rankStudents([...many, s('Baru', 3, 3, 0, 3, 0, 3)]);
    expect(result.top.map(r => r.name)).toEqual(['S0', 'S1', 'S2']);
    expect(result.bottom.map(r => r.name)).toEqual(['S6', 'S5', 'S4']);
    expect(result).toMatchObject({ ranked: 7, unranked: 1 });
    const five = rankStudents(many.slice(0, 5));
    expect(five.bottom.map(r => r.name)).toEqual(['S4', 'S3']);
  });
  it('leaves out a component without data, and breaks ties by kehadiran then name', () => {
    const result = rankStudents([s('Zaid', 4, 4, 0, 0, 0, 0), s('Umar', 4, 2, 2, 2, 0, 0), s('Ali', 4, 2, 2, 2, 0, 0)]);
    expect(result.top.map(r => [r.name, r.fluencyPercent, r.adabPercent, r.score])).toEqual([['Zaid', null, null, 100], ['Ali', 100, null, 75], ['Umar', 100, null, 75]]);
  });
});

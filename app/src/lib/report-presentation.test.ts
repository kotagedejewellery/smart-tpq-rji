import { expect, test } from 'vitest';
import { approvedHistory, formatScore } from './report-presentation';
test('formats Indonesian scores without losing significant decimals', () => {
  expect(formatScore(80)).toBe('80'); expect(formatScore(85.95)).toBe('85,95'); expect(formatScore(90.3,1)).toBe('90,3');
});
test('history counts only the latest approved revision per semester, even while a newer draft exists', () => {
  const base = {schoolYear:'2026/2027',semester:1,grade:'A',averageTenths:900,state:'approved'};
  expect(approvedHistory([{...base,id:'old',revision:1},{...base,id:'latest',revision:2},{...base,id:'draft',revision:3,state:'draft'},{...base,id:'next',revision:1,semester:2}]).map(x=>x.id)).toEqual(['latest','next']);
  expect(approvedHistory([{...base,id:'empty',revision:1,averageTenths:null}])).toEqual([]);
});

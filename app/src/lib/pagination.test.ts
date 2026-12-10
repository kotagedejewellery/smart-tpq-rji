import { describe, expect, it } from 'vitest';
import { PAGE_SIZE, pageCount, pageItems, pageNumbers, pageRange } from './pagination';

const list = Array.from({ length: 158 }, (_, i) => i + 1);

describe('pagination', () => {
  it('uses 25 rows per page', () => {
    expect(PAGE_SIZE).toBe(25);
    expect(pageCount(158)).toBe(7);
    expect(pageCount(25)).toBe(1);
    expect(pageCount(0)).toBe(1);
  });

  it('slices the requested page', () => {
    expect(pageItems(list, 0)).toEqual(list.slice(0, 25));
    expect(pageItems(list, 6)).toEqual(list.slice(150));
  });

  it('clamps a page beyond the end after the list shrinks', () => {
    expect(pageItems(list.slice(0, 30), 6)).toEqual(list.slice(25, 30));
    expect(pageItems([], 3)).toEqual([]);
    expect(pageItems(list, -1)).toEqual(list.slice(0, 25));
  });

  it('describes the visible range', () => {
    expect(pageRange(158, 0)).toEqual({ from: 1, to: 25 });
    expect(pageRange(158, 6)).toEqual({ from: 151, to: 158 });
    expect(pageRange(0, 0)).toEqual({ from: 0, to: 0 });
  });

  it('lists every page when there are few', () => {
    expect(pageNumbers(0, 7)).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it('abbreviates long page lists around the current page', () => {
    expect(pageNumbers(0, 20)).toEqual([0, 1, null, 19]);
    expect(pageNumbers(9, 20)).toEqual([0, null, 8, 9, 10, null, 19]);
    expect(pageNumbers(19, 20)).toEqual([0, null, 18, 19]);
    expect(pageNumbers(2, 20)).toEqual([0, 1, 2, 3, null, 19]);
  });
});

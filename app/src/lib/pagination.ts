// Client-side paging for lists the page has already loaded in full. Pages are 0-based.
export const PAGE_SIZE = 25;

export const pageCount = (total: number, size = PAGE_SIZE) => Math.max(1, Math.ceil(total / size));

// A page past the end (e.g. after filtering or deleting) shows the last page instead of nothing.
const clamp = (page: number, total: number, size: number) => Math.min(Math.max(0, page), pageCount(total, size) - 1);

export function pageItems<T>(items: T[], page: number, size = PAGE_SIZE): T[] {
  const start = clamp(page, items.length, size) * size;
  return items.slice(start, start + size);
}

export function pageRange(total: number, page: number, size = PAGE_SIZE) {
  if (!total) return { from: 0, to: 0 };
  const start = clamp(page, total, size) * size;
  return { from: start + 1, to: Math.min(total, start + size) };
}

// Page buttons to show; null marks a gap. Keeps first, last and the neighbours of the current page.
export function pageNumbers(current: number, pages: number): (number | null)[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i);
  const shown = [...new Set([0, current - 1, current, current + 1, pages - 1])].filter(n => n >= 0 && n < pages).sort((a, b) => a - b);
  return shown.flatMap((n, i) => (i && n - shown[i - 1] > 1 ? [null, n] : [n]));
}

export function paginateItems<T>(
  items: T[],
  page: number,
  rowsPerPage: number,
): T[] {
  const start = page * rowsPerPage;
  return items.slice(start, start + rowsPerPage);
}

export function getMaxPage(count: number, rowsPerPage: number): number {
  if (count === 0) return 0;
  return Math.max(0, Math.ceil(count / rowsPerPage) - 1);
}

export function clampPage(page: number, maxPage: number): number {
  return Math.min(Math.max(0, page), maxPage);
}

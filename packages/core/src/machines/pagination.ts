/**
 * Pagination 纯逻辑 —— 框架无关,React / Vue / Web Components 共享。
 */

export type PageItem = number | 'ellipsis-start' | 'ellipsis-end';

export function clampPage(target: number, total: number): number {
  const safeTotal = Math.max(1, Math.floor(total) || 1);
  const floored = Math.floor(target);
  if (!Number.isFinite(floored)) return 1;
  return Math.min(Math.max(1, floored), safeTotal);
}

export function buildRange(page: number, total: number, siblingCount: number): PageItem[] {
  const safeSibling = Math.max(0, Math.floor(siblingCount));
  const totalSlots = safeSibling * 2 + 5;
  if (total <= totalSlots) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const leftSibling = Math.max(page - safeSibling, 1);
  const rightSibling = Math.min(page + safeSibling, total);
  const showLeftEllipsis = leftSibling > 2;
  const showRightEllipsis = rightSibling < total - 1;

  const items: PageItem[] = [1];

  if (showLeftEllipsis) {
    items.push('ellipsis-start');
  } else {
    for (let p = 2; p < leftSibling; p++) items.push(p);
  }

  for (let p = leftSibling; p <= rightSibling; p++) {
    if (p !== 1 && p !== total) items.push(p);
  }

  if (showRightEllipsis) {
    items.push('ellipsis-end');
  } else {
    for (let p = rightSibling + 1; p < total; p++) items.push(p);
  }

  items.push(total);
  return items;
}

export function pageRange(
  page: number,
  pageSize: number | undefined,
  totalItems: number | undefined,
): [number, number] | null {
  if (pageSize === undefined || totalItems === undefined) return null;
  if (totalItems <= 0) return [0, 0];
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, totalItems);
  return [start, end];
}

export function pageCountFromItems(totalItems: number, pageSize: number): number {
  if (pageSize <= 0) return 1;
  return Math.max(1, Math.ceil(totalItems / pageSize));
}

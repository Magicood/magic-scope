/**
 * Breadcrumb 纯逻辑 —— 折叠省略计算,框架无关,全框架共享。
 */

export interface BreadcrumbRenderEntry<TItem> {
  ellipsis: boolean;
  item?: TItem;
  index?: number;
  collapsed?: { item: TItem; index: number }[];
}

export interface CollapseOptions {
  total: number;
  maxItems?: number | undefined;
  itemsBeforeCollapse?: number | undefined;
  itemsAfterCollapse?: number | undefined;
}

export function resolveCollapse({
  total,
  maxItems,
  itemsBeforeCollapse = 1,
  itemsAfterCollapse = 1,
}: CollapseOptions): { before: number; after: number } | null {
  if (maxItems == null || maxItems <= 0 || total <= maxItems) return null;

  const before = Math.max(0, Math.min(itemsBeforeCollapse, total));
  const after = Math.max(0, Math.min(itemsAfterCollapse, total - before));

  if (before + after >= total - 1) return null;

  return { before, after: total - after };
}

export function buildRenderEntries<TItem>(
  items: TItem[],
  options: Omit<CollapseOptions, 'total'>,
  expanded: boolean,
): BreadcrumbRenderEntry<TItem>[] {
  const total = items.length;
  const collapse = expanded ? null : resolveCollapse({ total, ...options });

  if (!collapse) {
    return items.map((item, index) => ({ ellipsis: false, item, index }));
  }

  const { before, after } = collapse;
  const head: BreadcrumbRenderEntry<TItem>[] = items
    .slice(0, before)
    .map((item, index) => ({ ellipsis: false, item, index }));

  const collapsed = items.slice(before, after).map((item, i) => ({ item, index: before + i }));

  const tail: BreadcrumbRenderEntry<TItem>[] = items
    .slice(after)
    .map((item, i) => ({ ellipsis: false, item, index: after + i }));

  return [...head, { ellipsis: true, collapsed }, ...tail];
}

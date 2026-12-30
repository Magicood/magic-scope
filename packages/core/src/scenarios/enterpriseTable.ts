import { createStore, type Store } from '../store';

export type PinSide = 'left' | 'right' | null;
export type SummaryMode = 'sum' | 'avg' | 'count' | 'min' | 'max';

export interface EnterpriseColumnNode {
  key: string;
  title: string;
  width?: number;
  minWidth?: number;
  pinned?: PinSide;
  hidden?: boolean;
  editable?: boolean;
  sortable?: boolean;
  align?: 'start' | 'center' | 'end';
  summary?: SummaryMode;
  children?: EnterpriseColumnNode[];
}

export interface HeaderCellSpec {
  key: string;
  title: string;
  colSpan: number;
  rowSpan: number;
  isLeaf: boolean;
  column: EnterpriseColumnNode;
}

export interface EnterpriseTreeRow extends Record<string, unknown> {
  id: string;
  children?: EnterpriseTreeRow[];
  hasChildren?: boolean;
}

export interface FlatTreeRow {
  row: EnterpriseTreeRow;
  depth: number;
  hasChildren: boolean;
  expanded: boolean;
  loading: boolean;
}

export interface EnterpriseTableState {
  columns: EnterpriseColumnNode[];
  rows: EnterpriseTreeRow[];
  expandedIds: string[];
  loadingIds: string[];
  widths: Record<string, number>;
  hiddenKeys: string[];
  pinnedMap: Record<string, PinSide>;
  sortKey: string | null;
  sortDir: 'asc' | 'desc' | null;
  query: string;
}

export interface EnterpriseTableOptions {
  columns: EnterpriseColumnNode[];
  rows: EnterpriseTreeRow[];
  storageKey?: string;
  loadChildren?: (row: EnterpriseTreeRow) => Promise<EnterpriseTreeRow[]>;
}

export interface EnterpriseTableEngine extends Store<EnterpriseTableState> {
  getLeafColumns(): EnterpriseColumnNode[];
  getVisibleLeafColumns(): EnterpriseColumnNode[];
  getHeaderRows(): HeaderCellSpec[][];
  getPinnedOffsets(): Record<string, { side: 'left' | 'right'; offset: number }>;
  getFlatRows(): FlatTreeRow[];
  getSummaryValues(): Record<string, number | string>;
  toggleExpand(rowId: string): Promise<void>;
  resizeColumn(key: string, width: number): void;
  toggleColumnVisible(key: string): void;
  pinColumn(key: string, side: PinSide): void;
  toggleSort(key: string): void;
  setQuery(q: string): void;
  editCell(rowId: string, colKey: string, value: unknown): void;
  resetView(): void;
  exportCsv(): string;
}

function collectLeaves(nodes: EnterpriseColumnNode[]): EnterpriseColumnNode[] {
  const out: EnterpriseColumnNode[] = [];
  for (const n of nodes) {
    if (n.children && n.children.length > 0) {
      out.push(...collectLeaves(n.children));
    } else {
      out.push(n);
    }
  }
  return out;
}

function maxTreeDepth(nodes: EnterpriseColumnNode[], hidden: Set<string>): number {
  let max = 0;
  for (const n of nodes) {
    if (n.children && n.children.length > 0) {
      const childDepth = maxTreeDepth(n.children, hidden);
      if (childDepth > 0) max = Math.max(max, 1 + childDepth);
    } else if (!hidden.has(n.key)) {
      max = Math.max(max, 1);
    }
  }
  return max;
}

function countVisibleLeaves(node: EnterpriseColumnNode, hidden: Set<string>): number {
  if (node.children && node.children.length > 0) {
    return node.children.reduce((s, c) => s + countVisibleLeaves(c, hidden), 0);
  }
  return hidden.has(node.key) ? 0 : 1;
}

/** 将 N 级嵌套表头树编译为标准 `<thead>` 所需的 `rowSpan / colSpan` 二维单元格矩阵。 */
export function buildGroupedHeaderRows(
  columns: EnterpriseColumnNode[],
  hiddenKeys: string[] = [],
): HeaderCellSpec[][] {
  const hidden = new Set(hiddenKeys);
  const depth = maxTreeDepth(columns, hidden);
  if (depth === 0) return [];
  const rows: HeaderCellSpec[][] = Array.from({ length: depth }, () => []);

  const walk = (nodes: EnterpriseColumnNode[], level: number) => {
    for (const node of nodes) {
      const span = countVisibleLeaves(node, hidden);
      if (span === 0) continue;
      const isLeaf = !node.children || node.children.length === 0;
      rows[level]?.push({
        key: node.key,
        title: node.title,
        colSpan: span,
        rowSpan: isLeaf ? depth - level : 1,
        isLeaf,
        column: node,
      });
      if (!isLeaf && node.children) {
        walk(node.children, level + 1);
      }
    }
  };
  walk(columns, 0);
  return rows;
}

function updateRowInTree(
  rows: EnterpriseTreeRow[],
  targetId: string,
  updater: (row: EnterpriseTreeRow) => EnterpriseTreeRow,
): EnterpriseTreeRow[] {
  return rows.map((r) => {
    if (r.id === targetId) return updater(r);
    if (r.children && r.children.length > 0) {
      return { ...r, children: updateRowInTree(r.children, targetId, updater) };
    }
    return r;
  });
}

function findRowInTree(rows: EnterpriseTreeRow[], targetId: string): EnterpriseTreeRow | undefined {
  for (const r of rows) {
    if (r.id === targetId) return r;
    if (r.children) {
      const hit = findRowInTree(r.children, targetId);
      if (hit) return hit;
    }
  }
  return undefined;
}

/**
 * 纯自研企业级重度表格引擎：
 * 多级分组表头、左右固定列偏移计算、拖拽调宽/显隐本地持久化、
 * 树形层级 + 异步懒加载子节点、单元格行内编辑、底部汇总行（SUM/AVG/COUNT/MIN/MAX）与 CSV 导出。
 */
export function createEnterpriseTableEngine(
  options: EnterpriseTableOptions,
): EnterpriseTableEngine {
  const { columns, rows, storageKey, loadChildren } = options;
  const leaves = collectLeaves(columns);

  const defaultWidths: Record<string, number> = {};
  const defaultPinned: Record<string, PinSide> = {};
  const defaultHidden: string[] = [];
  for (const c of leaves) {
    defaultWidths[c.key] = c.width ?? 140;
    if (c.pinned) defaultPinned[c.key] = c.pinned;
    if (c.hidden) defaultHidden.push(c.key);
  }

  let saved: Partial<Pick<EnterpriseTableState, 'widths' | 'hiddenKeys' | 'pinnedMap'>> = {};
  if (storageKey && typeof localStorage !== 'undefined') {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) saved = JSON.parse(raw) as typeof saved;
    } catch {
      // 忽略
    }
  }

  const store = createStore<EnterpriseTableState>({
    columns,
    rows,
    expandedIds: [],
    loadingIds: [],
    widths: { ...defaultWidths, ...(saved.widths ?? {}) },
    hiddenKeys: saved.hiddenKeys ?? defaultHidden,
    pinnedMap: { ...defaultPinned, ...(saved.pinnedMap ?? {}) },
    sortKey: null,
    sortDir: null,
    query: '',
  });

  const persist = (s: EnterpriseTableState) => {
    if (!storageKey || typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({ widths: s.widths, hiddenKeys: s.hiddenKeys, pinnedMap: s.pinnedMap }),
      );
    } catch {
      // 忽略
    }
  };

  const getVisibleLeafColumns = (): EnterpriseColumnNode[] => {
    const s = store.getState();
    const hidden = new Set(s.hiddenKeys);
    const vis = collectLeaves(s.columns).filter((c) => !hidden.has(c.key));
    const left = vis.filter((c) => s.pinnedMap[c.key] === 'left');
    const mid = vis.filter((c) => !s.pinnedMap[c.key]);
    const right = vis.filter((c) => s.pinnedMap[c.key] === 'right');
    return [...left, ...mid, ...right];
  };

  const getPinnedOffsets = (): Record<string, { side: 'left' | 'right'; offset: number }> => {
    const s = store.getState();
    const vis = getVisibleLeafColumns();
    const offsets: Record<string, { side: 'left' | 'right'; offset: number }> = {};
    let leftAcc = 0;
    for (const c of vis) {
      if (s.pinnedMap[c.key] === 'left') {
        offsets[c.key] = { side: 'left', offset: leftAcc };
        leftAcc += s.widths[c.key] ?? c.width ?? 140;
      }
    }
    let rightAcc = 0;
    for (let i = vis.length - 1; i >= 0; i -= 1) {
      const c = vis[i];
      if (c && s.pinnedMap[c.key] === 'right') {
        offsets[c.key] = { side: 'right', offset: rightAcc };
        rightAcc += s.widths[c.key] ?? c.width ?? 140;
      }
    }
    return offsets;
  };

  const getFlatRows = (): FlatTreeRow[] => {
    const s = store.getState();
    const expanded = new Set(s.expandedIds);
    const loading = new Set(s.loadingIds);
    const q = s.query.trim().toLowerCase();

    const matches = (row: EnterpriseTreeRow): boolean => {
      if (!q) return true;
      for (const [k, v] of Object.entries(row)) {
        if (k === 'children') continue;
        if (
          String(v ?? '')
            .toLowerCase()
            .includes(q)
        )
          return true;
      }
      return Boolean(row.children?.some(matches));
    };

    const sortList = (list: EnterpriseTreeRow[]): EnterpriseTreeRow[] => {
      if (!s.sortKey || !s.sortDir) return list;
      const key = s.sortKey;
      const dir = s.sortDir === 'asc' ? 1 : -1;
      return [...list].sort((a, b) => {
        const av = a[key];
        const bv = b[key];
        if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir;
        return String(av ?? '').localeCompare(String(bv ?? '')) * dir;
      });
    };

    const out: FlatTreeRow[] = [];
    const walk = (list: EnterpriseTreeRow[], depth: number) => {
      for (const row of sortList(list.filter(matches))) {
        const hasChildren = Boolean(row.hasChildren || (row.children && row.children.length > 0));
        const isOpen = expanded.has(row.id) || Boolean(q && row.children?.some(matches));
        out.push({
          row,
          depth,
          hasChildren,
          expanded: isOpen,
          loading: loading.has(row.id),
        });
        if (isOpen && row.children && row.children.length > 0) {
          walk(row.children, depth + 1);
        }
      }
    };
    walk(s.rows, 0);
    return out;
  };

  const getSummaryValues = (): Record<string, number | string> => {
    const vis = getVisibleLeafColumns();
    const flat = getFlatRows();
    const out: Record<string, number | string> = {};
    for (const col of vis) {
      if (!col.summary) continue;
      const nums = flat.map((f) => Number(f.row[col.key])).filter((n) => Number.isFinite(n));
      if (col.summary === 'count') out[col.key] = flat.length;
      else if (nums.length === 0) out[col.key] = 0;
      else if (col.summary === 'sum')
        out[col.key] = Math.round(nums.reduce((a, b) => a + b, 0) * 100) / 100;
      else if (col.summary === 'avg')
        out[col.key] = Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 100) / 100;
      else if (col.summary === 'min') out[col.key] = Math.min(...nums);
      else if (col.summary === 'max') out[col.key] = Math.max(...nums);
    }
    return out;
  };

  return {
    getState: store.getState,
    subscribe: store.subscribe,
    getLeafColumns: () => collectLeaves(store.getState().columns),
    getVisibleLeafColumns,
    getHeaderRows: () =>
      buildGroupedHeaderRows(store.getState().columns, store.getState().hiddenKeys),
    getPinnedOffsets,
    getFlatRows,
    getSummaryValues,
    async toggleExpand(rowId) {
      const s = store.getState();
      if (s.expandedIds.includes(rowId)) {
        store.setState((cur) => ({
          ...cur,
          expandedIds: cur.expandedIds.filter((id) => id !== rowId),
        }));
        return;
      }
      const target = findRowInTree(s.rows, rowId);
      if (!target) return;
      if (
        target.hasChildren &&
        (!target.children || target.children.length === 0) &&
        loadChildren
      ) {
        store.setState((cur) => ({ ...cur, loadingIds: [...cur.loadingIds, rowId] }));
        try {
          const loaded = await loadChildren(target);
          store.setState((cur) => ({
            ...cur,
            rows: updateRowInTree(cur.rows, rowId, (r) => ({ ...r, children: loaded })),
            loadingIds: cur.loadingIds.filter((id) => id !== rowId),
            expandedIds: cur.expandedIds.includes(rowId)
              ? cur.expandedIds
              : [...cur.expandedIds, rowId],
          }));
        } catch {
          store.setState((cur) => ({
            ...cur,
            loadingIds: cur.loadingIds.filter((id) => id !== rowId),
          }));
        }
        return;
      }
      store.setState((cur) => ({ ...cur, expandedIds: [...cur.expandedIds, rowId] }));
    },
    resizeColumn(key, width) {
      const clamped = Math.max(72, Math.min(480, Math.round(width)));
      store.setState((cur) => {
        const next = { ...cur, widths: { ...cur.widths, [key]: clamped } };
        persist(next);
        return next;
      });
    },
    toggleColumnVisible(key) {
      store.setState((cur) => {
        const exists = cur.hiddenKeys.includes(key);
        const hiddenKeys = exists
          ? cur.hiddenKeys.filter((k) => k !== key)
          : [...cur.hiddenKeys, key];
        const next = { ...cur, hiddenKeys };
        persist(next);
        return next;
      });
    },
    pinColumn(key, side) {
      store.setState((cur) => {
        const pinnedMap = { ...cur.pinnedMap, [key]: side };
        const next = { ...cur, pinnedMap };
        persist(next);
        return next;
      });
    },
    toggleSort(key) {
      store.setState((cur) => {
        if (cur.sortKey !== key) return { ...cur, sortKey: key, sortDir: 'asc' };
        if (cur.sortDir === 'asc') return { ...cur, sortDir: 'desc' };
        return { ...cur, sortKey: null, sortDir: null };
      });
    },
    setQuery(q) {
      store.setState((cur) => ({ ...cur, query: q }));
    },
    editCell(rowId, colKey, value) {
      store.setState((cur) => ({
        ...cur,
        rows: updateRowInTree(cur.rows, rowId, (r) => ({ ...r, [colKey]: value })),
      }));
    },
    resetView() {
      if (storageKey && typeof localStorage !== 'undefined') {
        try {
          localStorage.removeItem(storageKey);
        } catch {
          // 忽略
        }
      }
      store.setState((cur) => ({
        ...cur,
        widths: { ...defaultWidths },
        hiddenKeys: [...defaultHidden],
        pinnedMap: { ...defaultPinned },
        sortKey: null,
        sortDir: null,
        query: '',
      }));
    },
    exportCsv() {
      const cols = getVisibleLeafColumns();
      const flat = getFlatRows();
      const esc = (v: unknown) => {
        const str = String(v ?? '');
        return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
      };
      const lines = [cols.map((c) => esc(c.title)).join(',')];
      for (const f of flat) {
        lines.push(cols.map((c) => esc(f.row[c.key])).join(','));
      }
      return lines.join('\n');
    },
  };
}

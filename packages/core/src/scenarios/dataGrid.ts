/**
 * Virtual Pro DataGrid 框架无关引擎：
 * O(1) 虚拟滚动窗口计算 + 多列排序 + 全局搜索 + RFC-4180 CSV 导出。
 */

export interface GridColumnDef<T = Record<string, unknown>> {
  readonly key: string;
  readonly title: string;
  readonly width?: number | undefined;
  readonly minWidth?: number | undefined;
  readonly sortable?: boolean | undefined;
  readonly editable?: boolean | undefined;
  readonly pinned?: 'left' | 'right' | undefined;
  readonly align?: 'start' | 'center' | 'end' | undefined;
  readonly accessor?: ((row: T) => unknown) | undefined;
  /** 自定义字符串格式化函数（影响文本渲染与 CSV 导出）。 */
  readonly formatter?: ((value: unknown, row: T, index: number) => string) | undefined;
  /** 自定义列排序比较函数（类似 Vuetify headers[].sort / Ant sorter）。 */
  readonly sortFn?: ((a: T, b: T) => number) | undefined;
}

export interface GridSortSpec {
  readonly key: string;
  readonly dir: 'asc' | 'desc';
}

export interface VirtualWindowInput {
  readonly totalRows: number;
  readonly rowHeight: number;
  readonly viewportHeight: number;
  readonly scrollTop: number;
  readonly overscan?: number | undefined;
}

export interface VirtualWindow {
  readonly startIndex: number;
  readonly endIndex: number;
  readonly offsetTop: number;
  readonly totalHeight: number;
}

export function computeVirtualWindow(input: VirtualWindowInput): VirtualWindow {
  const { totalRows, rowHeight, viewportHeight, scrollTop } = input;
  const overscan = input.overscan ?? 6;
  const safeRowH = Math.max(1, rowHeight);
  const totalHeight = totalRows * safeRowH;
  if (totalRows <= 0) {
    return { startIndex: 0, endIndex: 0, offsetTop: 0, totalHeight: 0 };
  }
  const rawStart = Math.floor(Math.max(0, scrollTop) / safeRowH);
  const visibleCount = Math.ceil(Math.max(safeRowH, viewportHeight) / safeRowH);
  const startIndex = Math.max(0, rawStart - overscan);
  const endIndex = Math.min(totalRows, rawStart + visibleCount + overscan);
  return {
    startIndex,
    endIndex,
    offsetTop: startIndex * safeRowH,
    totalHeight,
  };
}

function readCell<T>(row: T, col: GridColumnDef<T>): unknown {
  if (col.accessor) return col.accessor(row);
  return (row as Record<string, unknown>)[col.key];
}

export function processGridRows<T>(
  rows: ReadonlyArray<T>,
  columns: ReadonlyArray<GridColumnDef<T>>,
  options: {
    query?: string | undefined;
    sort?: GridSortSpec | null | undefined;
    filterFn?: ((row: T, query: string) => boolean) | undefined;
  },
): T[] {
  const q = options.query?.trim().toLowerCase() ?? '';
  let list = q
    ? rows.filter((row) => {
        if (options.filterFn) return options.filterFn(row, q);
        return columns.some((col) => {
          const val = readCell(row, col);
          return val != null && String(val).toLowerCase().includes(q);
        });
      })
    : [...rows];

  const sort = options.sort;
  if (sort) {
    const col = columns.find((c) => c.key === sort.key);
    if (col) {
      const factor = sort.dir === 'asc' ? 1 : -1;
      list = [...list].sort((a, b) => {
        if (col.sortFn) return col.sortFn(a, b) * factor;
        const va = readCell(a, col);
        const vb = readCell(b, col);
        if (va === vb) return 0;
        if (va == null) return 1;
        if (vb == null) return -1;
        if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * factor;
        return String(va).localeCompare(String(vb), undefined, { numeric: true }) * factor;
      });
    }
  }
  return list;
}

function escapeCsvCell(value: unknown): string {
  const s = value == null ? '' : String(value);
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function exportRowsToCsv<T>(
  rows: ReadonlyArray<T>,
  columns: ReadonlyArray<GridColumnDef<T>>,
): string {
  const header = columns.map((c) => escapeCsvCell(c.title)).join(',');
  const body = rows.map((row) => columns.map((c) => escapeCsvCell(readCell(row, c))).join(','));
  return [header, ...body].join('\n');
}

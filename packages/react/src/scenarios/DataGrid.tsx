import {
  computeVirtualWindow,
  exportRowsToCsv,
  type GridColumnDef,
  type GridSortSpec,
  processGridRows,
} from '@magic-scope/core';
import {
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Checkbox } from '../components/Checkbox';

export interface DataGridColumn<T extends Record<string, unknown> = Record<string, unknown>>
  extends GridColumnDef<T> {
  /** 自定义单元格 React 渲染插槽（支持渲染徽章、进度条、微图、操作按钮等）。 */
  readonly renderCell?: ((value: unknown, row: T, rowIndex: number) => ReactNode) | undefined;
}

export interface DataGridProps<T extends Record<string, unknown>> {
  columns: ReadonlyArray<DataGridColumn<T>>;
  rows: ReadonlyArray<T>;
  /** 行唯一键提取函数；未传时自动按 row.id / row.key / 行索引兜底，防止缺参报错。 */
  rowKey?: (row: T, index: number) => string;
  rowHeight?: number;
  /** 行高密度预设（compact=32px / default=38px / comfortable=46px）。 */
  density?: 'compact' | 'default' | 'comfortable';
  height?: number;
  selectable?: boolean;
  /** 行级可选判断函数（返回 false 禁用该行复选框）。 */
  rowSelectable?: (row: T) => boolean;
  /** 自定义全局过滤函数（覆盖默认全列模糊匹配）。 */
  filterFn?: (row: T, query: string) => boolean;
  /** 加载中骨架遮罩态。 */
  loading?: boolean;
  /** 空数据提示文案。 */
  emptyText?: string;
  onRowClick?: (row: T) => void;
  onCellEdit?: (rowId: string, colKey: string, nextValue: string) => void;
  onSelectionChange?: (selectedIds: string[], selectedRows: T[]) => void;
  onSortChange?: (sort: GridSortSpec | null) => void;
  onBatchAction?: (selectedIds: string[]) => void;
  batchActionLabel?: string;
  csvFilename?: string;
  className?: string;
}

export function DataGrid<T extends Record<string, unknown>>({
  columns,
  rows,
  rowKey,
  rowHeight,
  density = 'default',
  height = 420,
  selectable = true,
  rowSelectable,
  filterFn,
  loading = false,
  emptyText = '暂无匹配数据',
  onRowClick,
  onCellEdit,
  onSelectionChange,
  onSortChange,
  onBatchAction,
  batchActionLabel = '批量导出所选',
  csvFilename = 'magic-scope-grid.csv',
  className,
}: DataGridProps<T>) {
  const effectiveRowHeight =
    rowHeight ?? (density === 'compact' ? 32 : density === 'comfortable' ? 46 : 38);
  const resolveRowKey = (row: T, index: number): string =>
    typeof rowKey === 'function' ? rowKey(row, index) : String(row.id ?? row.key ?? index);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<GridSortSpec | null>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [widths, setWidths] = useState<Record<string, number>>(() =>
    Object.fromEntries(columns.map((c) => [c.key, c.width ?? 150])),
  );
  const [editing, setEditing] = useState<{ rowId: string; colKey: string; draft: string } | null>(
    null,
  );
  const dragRef = useRef<{ colKey: string; startX: number; startW: number } | null>(null);

  const processed = useMemo(
    () => processGridRows(rows, columns, { query, sort, filterFn }),
    [rows, columns, query, sort, filterFn],
  );

  const win = useMemo(
    () =>
      computeVirtualWindow({
        totalRows: processed.length,
        rowHeight: effectiveRowHeight,
        viewportHeight: height,
        scrollTop,
        overscan: 6,
      }),
    [processed.length, effectiveRowHeight, height, scrollTop],
  );

  const visibleRows = processed.slice(win.startIndex, win.endIndex);

  const toggleSort = (colKey: string) => {
    setSort((prev) => {
      const next: GridSortSpec | null =
        !prev || prev.key !== colKey
          ? { key: colKey, dir: 'asc' }
          : prev.dir === 'asc'
            ? { key: colKey, dir: 'desc' }
            : null;
      onSortChange?.(next);
      return next;
    });
  };

  const emitSelection = (next: Set<string>) => {
    if (!onSelectionChange) return;
    const ids = [...next];
    const picked = processed.filter((r, i) => next.has(resolveRowKey(r, i)));
    onSelectionChange(ids, picked);
  };

  const toggleRow = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      emitSelection(next);
      return next;
    });
  };

  const selectableVisible = visibleRows.filter((r) => (rowSelectable ? rowSelectable(r) : true));
  const allVisibleSelected =
    selectableVisible.length > 0 &&
    selectableVisible.every((r, idx) => selected.has(resolveRowKey(r, win.startIndex + idx)));

  const toggleAllVisible = () => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) {
        visibleRows.forEach((r, idx) => {
          next.delete(resolveRowKey(r, win.startIndex + idx));
        });
      } else {
        visibleRows.forEach((r, idx) => {
          if (!rowSelectable || rowSelectable(r)) {
            next.add(resolveRowKey(r, win.startIndex + idx));
          }
        });
      }
      emitSelection(next);
      return next;
    });
  };

  const startResize = (colKey: string, e: ReactPointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const startW = widths[colKey] ?? 150;
    dragRef.current = { colKey, startX: e.clientX, startW };
    const onMove = (ev: PointerEvent) => {
      const st = dragRef.current;
      if (!st) return;
      const nextW = Math.max(72, st.startW + (ev.clientX - st.startX));
      setWidths((prev) => ({ ...prev, [st.colKey]: nextW }));
    };
    const onUp = () => {
      dragRef.current = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const triggerCsvExport = (targetRows: ReadonlyArray<T>) => {
    const csv = exportRowsToCsv(targetRows, columns);
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = csvFilename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 400);
  };

  const commitEdit = () => {
    if (!editing) return;
    onCellEdit?.(editing.rowId, editing.colKey, editing.draft);
    setEditing(null);
  };

  return (
    <section className={['ms-datagrid', className].filter(Boolean).join(' ')}>
      <div className="ms-datagrid__toolbar">
        <input
          type="search"
          className="ms-datagrid__search"
          value={query}
          placeholder="全列实时搜索过滤（支持万级数据即时检索）…"
          aria-label="搜索表格数据"
          onChange={(e) => {
            setQuery(e.target.value);
            setScrollTop(0);
          }}
        />
        <div className="ms-datagrid__actions">
          <span className="ms-datagrid__meta">
            匹配 {processed.length.toLocaleString()} / {rows.length.toLocaleString()} 行 · 虚拟DOM仅{' '}
            {visibleRows.length} 行
          </span>
          <button
            type="button"
            className="ms-datagrid__btn"
            onClick={() => triggerCsvExport(processed)}
          >
            导出 CSV
          </button>
        </div>
      </div>

      <div
        className="ms-datagrid__viewport"
        style={{ maxBlockSize: `${height}px` }}
        onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
      >
        <div className="ms-datagrid__head">
          {selectable && (
            <div className="ms-datagrid__th ms-datagrid__cell--check">
              <Checkbox
                size="sm"
                checked={allVisibleSelected}
                aria-label="全选当前可视行"
                onCheckedChange={toggleAllVisible}
              />
            </div>
          )}
          {columns.map((col) => {
            const w = widths[col.key] ?? col.width ?? 150;
            const sortDir = sort?.key === col.key ? sort.dir : null;
            return (
              <div
                key={col.key}
                className={['ms-datagrid__th', col.pinned && 'ms-datagrid__th--pinned']
                  .filter(Boolean)
                  .join(' ')}
                style={{ inlineSize: `${w}px` }}
              >
                {col.sortable ? (
                  <button
                    type="button"
                    className="ms-datagrid__sort-btn"
                    onClick={() => toggleSort(col.key)}
                  >
                    <span>{col.title}</span>
                    <span aria-hidden="true">
                      {sortDir === 'asc' ? '▲' : sortDir === 'desc' ? '▼' : '⇅'}
                    </span>
                  </button>
                ) : (
                  <span>{col.title}</span>
                )}
                <div
                  className="ms-datagrid__resizer"
                  aria-hidden="true"
                  onPointerDown={(e) => startResize(col.key, e)}
                />
              </div>
            );
          })}
        </div>

        <div
          className="ms-datagrid__body"
          style={{
            blockSize: `${Math.max(win.totalHeight, visibleRows.length === 0 ? 120 : 0)}px`,
            paddingBlockStart: `${win.offsetTop}px`,
          }}
        >
          {loading ? (
            <div className="ms-datagrid__empty">正在加载数据…</div>
          ) : visibleRows.length === 0 ? (
            <div className="ms-datagrid__empty">{emptyText}</div>
          ) : (
            visibleRows.map((row, idx) => {
              const absIdx = win.startIndex + idx;
              const id = resolveRowKey(row, absIdx);
              const isSel = selected.has(id);
              const canSelect = rowSelectable ? rowSelectable(row) : true;
              return (
                <div
                  key={id}
                  className="ms-datagrid__row"
                  data-selected={isSel ? '' : undefined}
                  style={{ blockSize: `${effectiveRowHeight}px` }}
                >
                  {selectable && (
                    <div className="ms-datagrid__cell ms-datagrid__cell--check">
                      <Checkbox
                        size="sm"
                        disabled={!canSelect}
                        checked={isSel}
                        aria-label={`选择行 ${id}`}
                        onCheckedChange={() => canSelect && toggleRow(id)}
                      />
                    </div>
                  )}
                  {columns.map((col) => {
                    const w = widths[col.key] ?? col.width ?? 150;
                    const raw = col.accessor ? col.accessor(row) : row[col.key];
                    const valStr = col.formatter
                      ? col.formatter(raw, row, absIdx)
                      : raw == null
                        ? ''
                        : String(raw);
                    const isEditingCell = editing?.rowId === id && editing.colKey === col.key;
                    const customNode = col.renderCell ? col.renderCell(raw, row, absIdx) : null;

                    return (
                      <div
                        key={col.key}
                        className={['ms-datagrid__cell', col.pinned && 'ms-datagrid__cell--pinned']
                          .filter(Boolean)
                          .join(' ')}
                        style={{
                          inlineSize: `${w}px`,
                          justifyContent:
                            col.align === 'end'
                              ? 'flex-end'
                              : col.align === 'center'
                                ? 'center'
                                : undefined,
                        }}
                        title={
                          col.editable
                            ? `${valStr}（双击编辑）`
                            : onRowClick
                              ? `${valStr}（点击查看详情）`
                              : valStr
                        }
                      >
                        {isEditingCell ? (
                          <input
                            type="text"
                            className="ms-datagrid__edit-input"
                            value={editing.draft}
                            onChange={(e) =>
                              setEditing((prev) =>
                                prev ? { ...prev, draft: e.target.value } : null,
                              )
                            }
                            onBlur={commitEdit}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') commitEdit();
                              if (e.key === 'Escape') setEditing(null);
                            }}
                          />
                        ) : customNode !== null ? (
                          customNode
                        ) : col.editable && onCellEdit ? (
                          <button
                            type="button"
                            className="ms-datagrid__sort-btn"
                            onDoubleClick={() =>
                              setEditing({ rowId: id, colKey: col.key, draft: valStr })
                            }
                          >
                            {valStr}
                          </button>
                        ) : onRowClick ? (
                          <button
                            type="button"
                            className="ms-datagrid__sort-btn"
                            onClick={() => onRowClick(row)}
                          >
                            {valStr}
                          </button>
                        ) : (
                          valStr
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })
          )}
        </div>
      </div>

      {selected.size > 0 && (
        <div className="ms-datagrid__batchbar">
          <span>已选中 {selected.size} 条记录</span>
          <div className="ms-datagrid__actions">
            <button
              type="button"
              className="ms-datagrid__btn"
              onClick={() => {
                const ids = [...selected];
                if (onBatchAction) {
                  onBatchAction(ids);
                } else {
                  const picked = processed.filter((r, idx) => selected.has(resolveRowKey(r, idx)));
                  triggerCsvExport(picked);
                }
              }}
            >
              {batchActionLabel}
            </button>
            <button
              type="button"
              className="ms-datagrid__btn"
              onClick={() => setSelected(new Set())}
            >
              取消选择
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

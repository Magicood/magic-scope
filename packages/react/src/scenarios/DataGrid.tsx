import {
  computeVirtualWindow,
  exportRowsToCsv,
  type GridColumnDef,
  type GridSortSpec,
  processGridRows,
} from '@magic-scope/core';
import { type PointerEvent as ReactPointerEvent, useMemo, useRef, useState } from 'react';
import { Checkbox } from '../components/Checkbox';

export interface DataGridProps<T extends Record<string, unknown>> {
  columns: ReadonlyArray<GridColumnDef<T>>;
  rows: ReadonlyArray<T>;
  /** 行唯一键提取函数；未传时自动按 row.id / row.key / 行索引兜底，防止缺参报错。 */
  rowKey?: (row: T, index: number) => string;
  rowHeight?: number;
  height?: number;
  selectable?: boolean;
  onRowClick?: (row: T) => void;
  onCellEdit?: (rowId: string, colKey: string, nextValue: string) => void;
  onBatchAction?: (selectedIds: string[]) => void;
  batchActionLabel?: string;
  csvFilename?: string;
  className?: string;
}

export function DataGrid<T extends Record<string, unknown>>({
  columns,
  rows,
  rowKey,
  rowHeight = 38,
  height = 420,
  selectable = true,
  onRowClick,
  onCellEdit,
  onBatchAction,
  batchActionLabel = '批量导出所选',
  csvFilename = 'magic-scope-grid.csv',
  className,
}: DataGridProps<T>) {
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
    () => processGridRows(rows, columns, { query, sort }),
    [rows, columns, query, sort],
  );

  const win = useMemo(
    () =>
      computeVirtualWindow({
        totalRows: processed.length,
        rowHeight,
        viewportHeight: height,
        scrollTop,
        overscan: 6,
      }),
    [processed.length, rowHeight, height, scrollTop],
  );

  const visibleRows = processed.slice(win.startIndex, win.endIndex);

  const toggleSort = (colKey: string) => {
    setSort((prev) => {
      if (!prev || prev.key !== colKey) return { key: colKey, dir: 'asc' };
      if (prev.dir === 'asc') return { key: colKey, dir: 'desc' };
      return null;
    });
  };

  const toggleRow = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allVisibleSelected =
    visibleRows.length > 0 &&
    visibleRows.every((r, idx) => selected.has(resolveRowKey(r, win.startIndex + idx)));

  const toggleAllVisible = () => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) {
        visibleRows.forEach((r, idx) => {
          next.delete(resolveRowKey(r, win.startIndex + idx));
        });
      } else {
        visibleRows.forEach((r, idx) => {
          next.add(resolveRowKey(r, win.startIndex + idx));
        });
      }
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
            blockSize: `${win.totalHeight}px`,
            paddingBlockStart: `${win.offsetTop}px`,
          }}
        >
          {visibleRows.map((row, idx) => {
            const id = resolveRowKey(row, win.startIndex + idx);
            const isSel = selected.has(id);
            return (
              <div
                key={id}
                className="ms-datagrid__row"
                data-selected={isSel ? '' : undefined}
                style={{ blockSize: `${rowHeight}px` }}
              >
                {selectable && (
                  <div className="ms-datagrid__cell ms-datagrid__cell--check">
                    <Checkbox
                      size="sm"
                      checked={isSel}
                      aria-label={`选择行 ${id}`}
                      onCheckedChange={() => toggleRow(id)}
                    />
                  </div>
                )}
                {columns.map((col) => {
                  const w = widths[col.key] ?? col.width ?? 150;
                  const raw = col.accessor ? col.accessor(row) : row[col.key];
                  const valStr = raw == null ? '' : String(raw);
                  const isEditingCell = editing?.rowId === id && editing.colKey === col.key;

                  return (
                    <div
                      key={col.key}
                      className={['ms-datagrid__cell', col.pinned && 'ms-datagrid__cell--pinned']
                        .filter(Boolean)
                        .join(' ')}
                      style={{ inlineSize: `${w}px` }}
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
                            setEditing((prev) => (prev ? { ...prev, draft: e.target.value } : null))
                          }
                          onBlur={commitEdit}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitEdit();
                            if (e.key === 'Escape') setEditing(null);
                          }}
                        />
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
          })}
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

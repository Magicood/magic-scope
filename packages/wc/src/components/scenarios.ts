import { runViewTransition } from '@magic-scope/browser';
import {
  buildSplitRows,
  computeLineDiff,
  computeVirtualWindow,
  createKanbanStore,
  exportRowsToCsv,
  type GridColumnDef,
  type GridSortSpec,
  getDiffStats,
  type KanbanColumnData,
  processGridRows,
} from '@magic-scope/core';
import { defineElement, hEl, MsElement } from '../base';

export class MsDiffViewerElement extends MsElement {
  static observedAttributes = ['old-text', 'new-text', 'filename', 'mode'];
  private _mode: 'split' | 'unified' = 'split';

  protected render(): void {
    const oldText = this.str('old-text', '');
    const newText = this.str('new-text', '');
    const filename = this.str('filename', 'diff.ts');
    const lines = computeLineDiff(oldText, newText);
    const split = buildSplitRows(lines);
    const stats = getDiffStats(lines);

    const btnSplit = hEl(
      'button',
      { type: 'button', class: 'ms-diff__btn', 'data-active': this._mode === 'split' ? '' : null },
      '分栏 Split',
    );
    btnSplit.addEventListener('click', () => {
      this._mode = 'split';
      this.render();
    });
    const btnUnified = hEl(
      'button',
      {
        type: 'button',
        class: 'ms-diff__btn',
        'data-active': this._mode === 'unified' ? '' : null,
      },
      '统一 Unified',
    );
    btnUnified.addEventListener('click', () => {
      this._mode = 'unified';
      this.render();
    });

    const body = hEl('div', { class: 'ms-diff__body' });
    if (this._mode === 'unified') {
      for (const l of lines) {
        body.appendChild(
          hEl(
            'div',
            {
              class: [
                'ms-diff__line',
                l.type === 'insert' ? 'ms-diff__line--add' : '',
                l.type === 'delete' ? 'ms-diff__line--remove' : '',
              ]
                .filter(Boolean)
                .join(' '),
            },
            [
              hEl('span', { class: 'ms-diff__ln' }, String(l.newLine ?? l.oldLine ?? '')),
              hEl(
                'span',
                { class: 'ms-diff__sign' },
                l.type === 'insert' ? '+' : l.type === 'delete' ? '-' : ' ',
              ),
              hEl('span', { class: 'ms-diff__code' }, l.text),
            ],
          ),
        );
      }
    } else {
      for (const r of split) {
        body.appendChild(
          hEl('div', { class: 'ms-diff__split-row' }, [
            hEl(
              'div',
              {
                class: [
                  'ms-diff__line',
                  r.left.type === 'empty' ? 'ms-diff__line--empty' : '',
                  r.left.type === 'delete' ? 'ms-diff__line--remove' : '',
                ]
                  .filter(Boolean)
                  .join(' '),
              },
              [
                hEl('span', { class: 'ms-diff__ln' }, String(r.left.line ?? '')),
                hEl('span', { class: 'ms-diff__sign' }, r.left.type === 'delete' ? '-' : ' '),
                hEl('span', { class: 'ms-diff__code' }, r.left.text),
              ],
            ),
            hEl(
              'div',
              {
                class: [
                  'ms-diff__line',
                  r.right.type === 'empty' ? 'ms-diff__line--empty' : '',
                  r.right.type === 'insert' ? 'ms-diff__line--add' : '',
                ]
                  .filter(Boolean)
                  .join(' '),
              },
              [
                hEl('span', { class: 'ms-diff__ln' }, String(r.right.line ?? '')),
                hEl('span', { class: 'ms-diff__sign' }, r.right.type === 'insert' ? '+' : ' '),
                hEl('span', { class: 'ms-diff__code' }, r.right.text),
              ],
            ),
          ]),
        );
      }
    }

    this.replaceChildren(
      hEl('section', { class: 'ms-diff' }, [
        hEl('div', { class: 'ms-diff__bar' }, [
          hEl('div', { class: 'ms-diff__meta' }, [
            hEl('span', { class: 'ms-diff__filename' }, filename),
            hEl('span', { class: 'ms-diff__stat-add' }, `+${stats.added}`),
            hEl('span', { class: 'ms-diff__stat-del' }, `-${stats.removed}`),
          ]),
          hEl('div', { class: 'ms-diff__controls' }, [btnSplit, btnUnified]),
        ]),
        body,
      ]),
    );
  }
}

export class MsKanbanBoardElement extends MsElement {
  static observedAttributes = ['columns'];
  private _store: ReturnType<typeof createKanbanStore> | null = null;
  private _unsub: (() => void) | null = null;

  private _ensureStore(): ReturnType<typeof createKanbanStore> {
    if (!this._store) {
      const cols = this.json<KanbanColumnData[]>('columns', []);
      this._store = createKanbanStore(cols);
      this._unsub = this._store.subscribe(() => {
        if (this.isConnected) this.render();
      });
    }
    return this._store;
  }

  override disconnectedCallback(): void {
    this._unsub?.();
    this._unsub = null;
    this._store = null;
    super.disconnectedCallback();
  }

  protected render(): void {
    const store = this._ensureStore();
    const state = store.getState();

    const undoBtn = hEl(
      'button',
      { type: 'button', class: 'ms-kanban__btn', disabled: !state.canUndo },
      '↶ 撤销',
    );
    undoBtn.addEventListener('click', () => runViewTransition(() => store.undo()));
    const redoBtn = hEl(
      'button',
      { type: 'button', class: 'ms-kanban__btn', disabled: !state.canRedo },
      '↷ 重做',
    );
    redoBtn.addEventListener('click', () => runViewTransition(() => store.redo()));

    const colsEl = hEl('div', { class: 'ms-kanban__columns' });
    state.columns.forEach((col, idx) => {
      const prev = state.columns[idx - 1];
      const next = state.columns[idx + 1];
      const list = hEl('div', { class: 'ms-kanban__list' });
      for (const card of col.cards) {
        const tagsEl = hEl('div', { class: 'ms-kanban__tags' });
        if (card.priority) {
          tagsEl.appendChild(
            hEl(
              'span',
              { class: `ms-kanban__tag ms-kanban__priority--${card.priority}` },
              card.priority,
            ),
          );
        }
        for (const tag of card.tags ?? []) {
          tagsEl.appendChild(hEl('span', { class: 'ms-kanban__tag' }, tag));
        }

        const moveBtns = hEl('div', { class: 'ms-kanban__move-btns' });
        if (prev) {
          const b = hEl('button', { type: 'button', class: 'ms-kanban__move' }, '←');
          b.addEventListener('click', () =>
            runViewTransition(() => store.moveCard(card.id, prev.id)),
          );
          moveBtns.appendChild(b);
        }
        if (next) {
          const b = hEl('button', { type: 'button', class: 'ms-kanban__move' }, '→');
          b.addEventListener('click', () =>
            runViewTransition(() => store.moveCard(card.id, next.id)),
          );
          moveBtns.appendChild(b);
        }
        list.appendChild(
          hEl('article', { class: 'ms-kanban__card' }, [
            hEl('div', { class: 'ms-kanban__card-title' }, card.title),
            card.description ? hEl('p', { class: 'ms-kanban__card-desc' }, card.description) : null,
            hEl('div', { class: 'ms-kanban__card-foot' }, [tagsEl, moveBtns]),
          ]),
        );
      }
      colsEl.appendChild(
        hEl(
          'div',
          {
            class: 'ms-kanban__column',
            'data-wip-exceeded': store.isOverWip(col.id) ? '' : null,
          },
          [
            hEl('div', { class: 'ms-kanban__col-head' }, [
              hEl('h4', { class: 'ms-kanban__col-title' }, col.title),
              hEl(
                'span',
                { class: 'ms-kanban__wip' },
                `${col.cards.length}${col.wipLimit ? ` / ${col.wipLimit}` : ''}`,
              ),
            ]),
            list,
          ],
        ),
      );
    });

    this.replaceChildren(
      hEl('section', { class: 'ms-kanban' }, [
        hEl('div', { class: 'ms-kanban__bar' }, [
          hEl('span', { class: 'ms-browser-sub' }, 'Web Components 原生看板 · WIP 限制 + 撤销重做'),
          hEl('div', { class: 'ms-kanban__tools' }, [undoBtn, redoBtn]),
        ]),
        colsEl,
      ]),
    );
  }
}

const DEFAULT_WC_GRID_COLUMNS: ReadonlyArray<GridColumnDef> = [
  { key: 'id', title: '节点 ID', width: 110, pinned: 'left' },
  { key: 'name', title: '服务实例', width: 190 },
  { key: 'region', title: '可用区', width: 130 },
  { key: 'qps', title: '实时 QPS', width: 110, sortable: true },
  { key: 'latency', title: 'P99 延迟', width: 100 },
  { key: 'status', title: '状态', width: 90 },
];

const DEFAULT_WC_GRID_ROWS: ReadonlyArray<Record<string, unknown>> = Array.from(
  { length: 240 },
  (_, i) => ({
    id: `NODE-${1001 + i}`,
    name: `边缘支付网关 #${i + 1}`,
    region: i % 3 === 0 ? '华东-上海' : i % 3 === 1 ? '华南-深圳' : '亚太-新加坡',
    qps: 1400 + ((i * 173) % 8200),
    latency: `${9 + (i % 22)}ms`,
    status: i % 11 === 0 ? '降级' : '健康',
  }),
);

export class MsDataGridElement extends MsElement {
  static observedAttributes = ['columns', 'rows', 'height'];
  private _query = '';
  private _sort: GridSortSpec | null = null;
  private _scrollTop = 0;
  private _propRows: ReadonlyArray<Record<string, unknown>> | null = null;
  private _propCols: ReadonlyArray<GridColumnDef> | null = null;

  set gridRows(v: ReadonlyArray<Record<string, unknown>>) {
    this._propRows = v;
    if (this.isConnected) this.render();
  }

  set gridColumns(v: ReadonlyArray<GridColumnDef>) {
    this._propCols = v;
    if (this.isConnected) this.render();
  }

  protected render(): void {
    const rawCols = this._propCols ?? this.json<GridColumnDef[]>('columns', []);
    const rawRows = this._propRows ?? this.json<Record<string, unknown>[]>('rows', []);
    const columns = rawCols.length > 0 ? rawCols : DEFAULT_WC_GRID_COLUMNS;
    const rows = rawRows.length > 0 ? rawRows : rawCols.length > 0 ? [] : DEFAULT_WC_GRID_ROWS;
    const height = this.num('height', 400);
    const rowHeight = 38;
    const processed = processGridRows(rows, columns, { query: this._query, sort: this._sort });

    const metaEl = hEl('span', { class: 'ms-datagrid__meta' }, '');
    const body = hEl('div', { class: 'ms-datagrid__body' });

    const paintWindow = (list: ReadonlyArray<Record<string, unknown>>) => {
      const win = computeVirtualWindow({
        totalRows: list.length,
        rowHeight,
        viewportHeight: height,
        scrollTop: this._scrollTop,
      });
      const visible = list.slice(win.startIndex, win.endIndex);
      metaEl.textContent = `${list.length.toLocaleString()} 行 · 虚拟DOM ${visible.length} 行`;
      body.style.blockSize = `${win.totalHeight}px`;
      body.style.paddingBlockStart = `${win.offsetTop}px`;
      const frag = document.createDocumentFragment();
      for (const r of visible) {
        const rowEl = hEl('div', { class: 'ms-datagrid__row', style: `block-size:${rowHeight}px` });
        for (const c of columns) {
          rowEl.appendChild(
            hEl(
              'div',
              {
                class: `ms-datagrid__cell${c.pinned ? ' ms-datagrid__cell--pinned' : ''}`,
                style: `inline-size:${c.width ?? 140}px`,
              },
              String(r[c.key] ?? ''),
            ),
          );
        }
        frag.appendChild(rowEl);
      }
      body.replaceChildren(frag);
    };

    let currentList = processed;
    paintWindow(currentList);

    const search = hEl('input', {
      type: 'search',
      class: 'ms-datagrid__search',
      value: this._query,
      placeholder: '搜索表格数据…',
    }) as HTMLInputElement;
    search.addEventListener('input', () => {
      this._query = search.value;
      this._scrollTop = 0;
      viewport.scrollTop = 0;
      currentList = processGridRows(rows, columns, { query: this._query, sort: this._sort });
      paintWindow(currentList);
    });

    const csvBtn = hEl('button', { type: 'button', class: 'ms-datagrid__btn' }, '导出 CSV');
    csvBtn.addEventListener('click', () => {
      const csv = exportRowsToCsv(currentList, columns);
      const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' });
      const u = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = u;
      a.download = 'magic-scope-wc-grid.csv';
      a.click();
      setTimeout(() => URL.revokeObjectURL(u), 300);
    });

    const head = hEl('div', { class: 'ms-datagrid__head', role: 'row' });
    for (const c of columns) {
      const th = hEl('div', {
        class: `ms-datagrid__th${c.pinned ? ' ms-datagrid__th--pinned' : ''}`,
        style: `inline-size:${c.width ?? 140}px`,
      });
      if (c.sortable) {
        const sortBtn = hEl('button', { type: 'button', class: 'ms-datagrid__sort-btn' }, [
          hEl('span', {}, c.title),
          hEl('span', {}, this._sort?.key === c.key ? (this._sort.dir === 'asc' ? '▲' : '▼') : '⇅'),
        ]);
        sortBtn.addEventListener('click', () => {
          if (!this._sort || this._sort.key !== c.key) this._sort = { key: c.key, dir: 'asc' };
          else if (this._sort.dir === 'asc') this._sort = { key: c.key, dir: 'desc' };
          else this._sort = null;
          this.render();
        });
        th.appendChild(sortBtn);
      } else {
        th.textContent = c.title;
      }
      head.appendChild(th);
    }

    const viewport = hEl(
      'div',
      { class: 'ms-datagrid__viewport', style: `max-block-size:${height}px` },
      [head, body],
    );
    viewport.addEventListener('scroll', () => {
      this._scrollTop = viewport.scrollTop;
      paintWindow(currentList);
    });

    this.replaceChildren(
      hEl('section', { class: 'ms-datagrid' }, [
        hEl('div', { class: 'ms-datagrid__toolbar' }, [
          search,
          hEl('div', { class: 'ms-datagrid__actions' }, [metaEl, csvBtn]),
        ]),
        viewport,
      ]),
    );
    viewport.scrollTop = this._scrollTop;
  }
}

export function registerScenarioElements(): void {
  defineElement('ms-diff-viewer', MsDiffViewerElement);
  defineElement('ms-kanban-board', MsKanbanBoardElement);
  defineElement('ms-data-grid', MsDataGridElement);
}

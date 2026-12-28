import { runViewTransition } from '@magic-scope/browser';
import {
  buildSplitRows,
  computeLineDiff,
  computeVirtualWindow,
  createKanbanStore,
  type GridColumnDef,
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
            hEl('div', { class: 'ms-kanban__card-foot' }, [moveBtns]),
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
          hEl('span', { class: 'ms-browser-sub' }, 'Web Components 原生看板'),
          hEl('div', { class: 'ms-kanban__tools' }, [undoBtn, redoBtn]),
        ]),
        colsEl,
      ]),
    );
  }
}

export class MsDataGridElement extends MsElement {
  static observedAttributes = ['columns', 'rows', 'height'];
  private _query = '';

  protected render(): void {
    const columns = this.json<GridColumnDef[]>('columns', []);
    const rows = this.json<Record<string, unknown>[]>('rows', []);
    const height = this.num('height', 300);
    const processed = processGridRows(rows, columns, { query: this._query });
    const win = computeVirtualWindow({
      totalRows: processed.length,
      rowHeight: 36,
      viewportHeight: height,
      scrollTop: 0,
    });
    const visible = processed.slice(win.startIndex, win.endIndex);

    const search = hEl('input', {
      type: 'search',
      class: 'ms-datagrid__search',
      value: this._query,
      placeholder: '搜索数据…',
    }) as HTMLInputElement;
    search.addEventListener('change', () => {
      this._query = search.value;
      this.render();
    });

    const head = hEl('div', { class: 'ms-datagrid__head', role: 'row' });
    for (const c of columns) {
      head.appendChild(
        hEl('div', { class: 'ms-datagrid__th', style: `inline-size:${c.width ?? 140}px` }, c.title),
      );
    }

    const body = hEl('div', { class: 'ms-datagrid__body' });
    for (const r of visible) {
      const rowEl = hEl('div', { class: 'ms-datagrid__row', style: 'block-size:36px' });
      for (const c of columns) {
        rowEl.appendChild(
          hEl(
            'div',
            { class: 'ms-datagrid__cell', style: `inline-size:${c.width ?? 140}px` },
            String(r[c.key] ?? ''),
          ),
        );
      }
      body.appendChild(rowEl);
    }

    this.replaceChildren(
      hEl('section', { class: 'ms-datagrid' }, [
        hEl('div', { class: 'ms-datagrid__toolbar' }, [
          search,
          hEl('span', { class: 'ms-datagrid__meta' }, `${processed.length} 行`),
        ]),
        hEl('div', { class: 'ms-datagrid__viewport', style: `max-block-size:${height}px` }, [
          head,
          body,
        ]),
      ]),
    );
  }
}

export function registerScenarioElements(): void {
  defineElement('ms-diff-viewer', MsDiffViewerElement);
  defineElement('ms-kanban-board', MsKanbanBoardElement);
  defineElement('ms-data-grid', MsDataGridElement);
}

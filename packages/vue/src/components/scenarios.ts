import { runViewTransition } from '@magic-scope/browser';
import {
  buildSplitRows,
  computeBezierEdge,
  computeLineDiff,
  computeVirtualWindow,
  createFlowStore,
  createKanbanStore,
  DEFAULT_NODE_HEIGHT,
  DEFAULT_NODE_WIDTH,
  exportRowsToCsv,
  type FlowEdge,
  type FlowNode,
  type GridColumnDef,
  type GridSortSpec,
  getDiffStats,
  type KanbanColumnData,
  processGridRows,
} from '@magic-scope/core';
import { computed, defineComponent, h, onBeforeUnmount, type PropType, ref } from 'vue';

const DEFAULT_VUE_GRID_COLUMNS: ReadonlyArray<GridColumnDef> = [
  { key: 'id', title: '节点 ID', width: 110, pinned: 'left' },
  { key: 'name', title: '服务实例', width: 190 },
  { key: 'region', title: '可用区', width: 130 },
  { key: 'qps', title: '实时 QPS', width: 110, sortable: true },
  { key: 'latency', title: 'P99 延迟', width: 100 },
  { key: 'status', title: '状态', width: 90 },
];

const DEFAULT_VUE_GRID_ROWS: ReadonlyArray<Record<string, unknown>> = Array.from(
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

export const DataGrid = defineComponent({
  name: 'MsDataGrid',
  props: {
    columns: {
      type: Array as PropType<ReadonlyArray<GridColumnDef>>,
      default: () => DEFAULT_VUE_GRID_COLUMNS,
    },
    rows: {
      type: Array as PropType<ReadonlyArray<Record<string, unknown>>>,
      default: () => DEFAULT_VUE_GRID_ROWS,
    },
    rowKeyField: { type: String, default: 'id' },
    rowHeight: { type: Number, default: 38 },
    height: { type: Number, default: 380 },
  },
  setup(props) {
    const query = ref('');
    const sort = ref<GridSortSpec | null>(null);
    const scrollTop = ref(0);

    const processed = computed(() =>
      processGridRows(props.rows, props.columns, { query: query.value, sort: sort.value }),
    );
    const win = computed(() =>
      computeVirtualWindow({
        totalRows: processed.value.length,
        rowHeight: props.rowHeight,
        viewportHeight: props.height,
        scrollTop: scrollTop.value,
      }),
    );

    const toggleSort = (key: string) => {
      if (!sort.value || sort.value.key !== key) sort.value = { key, dir: 'asc' };
      else if (sort.value.dir === 'asc') sort.value = { key, dir: 'desc' };
      else sort.value = null;
    };

    const exportCsv = () => {
      const csv = exportRowsToCsv(processed.value, props.columns);
      const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' });
      const u = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = u;
      a.download = 'magic-scope-vue-grid.csv';
      a.click();
      setTimeout(() => URL.revokeObjectURL(u), 300);
    };

    return () => {
      const visible = processed.value.slice(win.value.startIndex, win.value.endIndex);
      return h('section', { class: 'ms-datagrid' }, [
        h('div', { class: 'ms-datagrid__toolbar' }, [
          h('input', {
            type: 'search',
            class: 'ms-datagrid__search',
            value: query.value,
            placeholder: '搜索表格数据…',
            onInput: (e: Event) => {
              query.value = (e.target as HTMLInputElement).value;
              scrollTop.value = 0;
            },
          }),
          h('div', { class: 'ms-datagrid__actions' }, [
            h(
              'span',
              { class: 'ms-datagrid__meta' },
              `${processed.value.length.toLocaleString()} 行 · 虚拟DOM ${visible.length} 行`,
            ),
            h(
              'button',
              { type: 'button', class: 'ms-datagrid__btn', onClick: exportCsv },
              '导出 CSV',
            ),
          ]),
        ]),
        h(
          'div',
          {
            class: 'ms-datagrid__viewport',
            style: { maxBlockSize: `${props.height}px` },
            onScroll: (e: Event) => {
              scrollTop.value = (e.currentTarget as HTMLElement).scrollTop;
            },
          },
          [
            h(
              'div',
              { class: 'ms-datagrid__head', role: 'row' },
              props.columns.map((col) =>
                h(
                  'div',
                  {
                    key: col.key,
                    class: ['ms-datagrid__th', col.pinned && 'ms-datagrid__th--pinned'],
                    style: { inlineSize: `${col.width ?? 150}px` },
                    role: 'columnheader',
                  },
                  col.sortable
                    ? h(
                        'button',
                        {
                          type: 'button',
                          class: 'ms-datagrid__sort-btn',
                          onClick: () => toggleSort(col.key),
                        },
                        [
                          h('span', null, col.title),
                          h(
                            'span',
                            null,
                            sort.value?.key === col.key
                              ? sort.value.dir === 'asc'
                                ? '▲'
                                : '▼'
                              : '⇅',
                          ),
                        ],
                      )
                    : col.title,
                ),
              ),
            ),
            h(
              'div',
              {
                class: 'ms-datagrid__body',
                style: {
                  blockSize: `${win.value.totalHeight}px`,
                  paddingBlockStart: `${win.value.offsetTop}px`,
                },
              },
              visible.map((row, idx) =>
                h(
                  'div',
                  {
                    key: String(row[props.rowKeyField] ?? idx),
                    class: 'ms-datagrid__row',
                    style: { blockSize: `${props.rowHeight}px` },
                    role: 'row',
                  },
                  props.columns.map((col) =>
                    h(
                      'div',
                      {
                        key: col.key,
                        class: ['ms-datagrid__cell', col.pinned && 'ms-datagrid__cell--pinned'],
                        style: { inlineSize: `${col.width ?? 150}px` },
                        role: 'cell',
                      },
                      String(row[col.key] ?? ''),
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ]);
    };
  },
});

export const KanbanBoard = defineComponent({
  name: 'MsKanbanBoard',
  props: {
    initialColumns: { type: Array as PropType<ReadonlyArray<KanbanColumnData>>, required: true },
  },
  setup(props) {
    const store = createKanbanStore(props.initialColumns);
    const state = ref(store.getState());
    const unsub = store.subscribe(() => {
      state.value = store.getState();
    });
    onBeforeUnmount(unsub);

    return () =>
      h('section', { class: 'ms-kanban' }, [
        h('div', { class: 'ms-kanban__bar' }, [
          h('span', { class: 'ms-browser-sub' }, 'Vue 3 看板 · WIP 限制 + 撤销重做'),
          h('div', { class: 'ms-kanban__tools' }, [
            h(
              'button',
              {
                type: 'button',
                class: 'ms-kanban__btn',
                disabled: !state.value.canUndo,
                onClick: () => runViewTransition(() => store.undo()),
              },
              '↶ 撤销',
            ),
            h(
              'button',
              {
                type: 'button',
                class: 'ms-kanban__btn',
                disabled: !state.value.canRedo,
                onClick: () => runViewTransition(() => store.redo()),
              },
              '↷ 重做',
            ),
          ]),
        ]),
        h(
          'div',
          { class: 'ms-kanban__columns' },
          state.value.columns.map((col, idx) => {
            const prev = state.value.columns[idx - 1];
            const next = state.value.columns[idx + 1];
            const over = store.isOverWip(col.id);
            return h(
              'div',
              {
                key: col.id,
                class: 'ms-kanban__column',
                'data-wip-exceeded': over ? '' : undefined,
              },
              [
                h('div', { class: 'ms-kanban__col-head' }, [
                  h('h4', { class: 'ms-kanban__col-title' }, col.title),
                  h(
                    'span',
                    { class: 'ms-kanban__wip' },
                    `${col.cards.length}${col.wipLimit ? ` / ${col.wipLimit}` : ''}`,
                  ),
                ]),
                h(
                  'div',
                  { class: 'ms-kanban__list' },
                  col.cards.map((card) =>
                    h('article', { key: card.id, class: 'ms-kanban__card' }, [
                      h('div', { class: 'ms-kanban__card-title' }, card.title),
                      card.description
                        ? h('p', { class: 'ms-kanban__card-desc' }, card.description)
                        : null,
                      h('div', { class: 'ms-kanban__card-foot' }, [
                        h('div', { class: 'ms-kanban__tags' }, [
                          card.priority
                            ? h(
                                'span',
                                {
                                  class: [
                                    'ms-kanban__tag',
                                    `ms-kanban__priority--${card.priority}`,
                                  ],
                                },
                                card.priority,
                              )
                            : null,
                          ...(card.tags ?? []).map((tag) =>
                            h('span', { key: tag, class: 'ms-kanban__tag' }, tag),
                          ),
                        ]),
                        h('div', { class: 'ms-kanban__move-btns' }, [
                          prev
                            ? h(
                                'button',
                                {
                                  type: 'button',
                                  class: 'ms-kanban__move',
                                  onClick: () =>
                                    runViewTransition(() => store.moveCard(card.id, prev.id)),
                                },
                                '←',
                              )
                            : null,
                          next
                            ? h(
                                'button',
                                {
                                  type: 'button',
                                  class: 'ms-kanban__move',
                                  onClick: () =>
                                    runViewTransition(() => store.moveCard(card.id, next.id)),
                                },
                                '→',
                              )
                            : null,
                        ]),
                      ]),
                    ]),
                  ),
                ),
              ],
            );
          }),
        ),
      ]);
  },
});

export const FlowCanvas = defineComponent({
  name: 'MsFlowCanvas',
  props: {
    initialNodes: { type: Array as PropType<ReadonlyArray<FlowNode>>, required: true },
    initialEdges: { type: Array as PropType<ReadonlyArray<FlowEdge>>, required: true },
  },
  setup(props) {
    const store = createFlowStore({ nodes: props.initialNodes, edges: props.initialEdges });
    const state = ref(store.getState());
    const unsub = store.subscribe(() => {
      state.value = store.getState();
    });
    onBeforeUnmount(unsub);

    return () => {
      const map = new Map(state.value.nodes.map((n) => [n.id, n]));
      return h('section', { class: 'ms-flow' }, [
        h('div', { class: 'ms-flow__toolbar' }, [
          h(
            'button',
            { type: 'button', class: 'ms-flow__btn', onClick: () => store.zoomBy(1.15) },
            '＋',
          ),
          h(
            'button',
            { type: 'button', class: 'ms-flow__btn', onClick: () => store.zoomBy(0.85) },
            '－',
          ),
          h(
            'button',
            { type: 'button', class: 'ms-flow__btn', onClick: () => store.autoLayout() },
            '自动布局',
          ),
          h(
            'button',
            {
              type: 'button',
              class: 'ms-flow__btn',
              onClick: () => {
                const idx = state.value.nodes.length + 1;
                store.addNode({
                  id: `vue-n-${idx}`,
                  title: `扩展节点 #${idx}`,
                  subtitle: 'Vue 3 DAG 引擎',
                  kind: 'process',
                  x: 80 + ((idx * 140) % 520),
                  y: 60 + ((idx * 64) % 200),
                });
              },
            },
            '+ 添加节点',
          ),
        ]),
        h('div', { class: 'ms-flow__stage' }, [
          h(
            'div',
            {
              class: 'ms-flow__world',
              style: {
                transform: `translate(${state.value.viewport.x}px, ${state.value.viewport.y}px) scale(${state.value.viewport.zoom})`,
              },
            },
            [
              h(
                'svg',
                { class: 'ms-flow__edges', width: 2000, height: 1200 },
                state.value.edges.map((e) => {
                  const s = map.get(e.source);
                  const t = map.get(e.target);
                  if (!s || !t) return null;
                  const curve = computeBezierEdge(
                    {
                      x: s.x + (s.width ?? DEFAULT_NODE_WIDTH),
                      y: s.y + (s.height ?? DEFAULT_NODE_HEIGHT) / 2,
                    },
                    { x: t.x, y: t.y + (t.height ?? DEFAULT_NODE_HEIGHT) / 2 },
                  );
                  return h('path', {
                    key: e.id,
                    d: curve.path,
                    class: 'ms-flow__edge-path ms-flow__edge-path--animated',
                  });
                }),
              ),
              ...state.value.nodes.map((n) =>
                h(
                  'div',
                  {
                    key: n.id,
                    class: 'ms-flow__node',
                    style: { transform: `translate(${n.x}px, ${n.y}px)` },
                  },
                  [
                    h('div', { class: 'ms-flow__node-head' }, [
                      h('span', { class: 'ms-flow__node-title' }, n.title),
                      h('span', { class: 'ms-flow__node-kind' }, n.kind ?? 'process'),
                    ]),
                    n.subtitle ? h('div', { class: 'ms-flow__node-sub' }, n.subtitle) : null,
                  ],
                ),
              ),
            ],
          ),
        ]),
      ]);
    };
  },
});

export const DiffViewer = defineComponent({
  name: 'MsDiffViewer',
  props: {
    oldText: { type: String, required: true },
    newText: { type: String, required: true },
    filename: { type: String, default: 'tokens.config.ts' },
  },
  setup(props) {
    const mode = ref<'split' | 'unified'>('split');
    const lines = computed(() => computeLineDiff(props.oldText, props.newText));
    const split = computed(() => buildSplitRows(lines.value));
    const stats = computed(() => getDiffStats(lines.value));

    return () =>
      h('section', { class: 'ms-diff' }, [
        h('div', { class: 'ms-diff__bar' }, [
          h('div', { class: 'ms-diff__meta' }, [
            h('span', { class: 'ms-diff__filename' }, props.filename),
            h('span', { class: 'ms-diff__stat-add' }, `+${stats.value.added}`),
            h('span', { class: 'ms-diff__stat-del' }, `-${stats.value.removed}`),
          ]),
          h('div', { class: 'ms-diff__controls' }, [
            h(
              'button',
              {
                type: 'button',
                class: 'ms-diff__btn',
                'data-active': mode.value === 'split' ? '' : undefined,
                onClick: () => {
                  mode.value = 'split';
                },
              },
              '分栏 Split',
            ),
            h(
              'button',
              {
                type: 'button',
                class: 'ms-diff__btn',
                'data-active': mode.value === 'unified' ? '' : undefined,
                onClick: () => {
                  mode.value = 'unified';
                },
              },
              '统一 Unified',
            ),
          ]),
        ]),
        h(
          'div',
          { class: 'ms-diff__body' },
          mode.value === 'unified'
            ? lines.value.map((l, i) =>
                h(
                  'div',
                  {
                    key: i,
                    class: [
                      'ms-diff__line',
                      l.type === 'insert' && 'ms-diff__line--add',
                      l.type === 'delete' && 'ms-diff__line--remove',
                    ],
                  },
                  [
                    h('span', { class: 'ms-diff__ln' }, String(l.newLine ?? l.oldLine ?? '')),
                    h(
                      'span',
                      { class: 'ms-diff__sign' },
                      l.type === 'insert' ? '+' : l.type === 'delete' ? '-' : ' ',
                    ),
                    h('span', { class: 'ms-diff__code' }, l.text),
                  ],
                ),
              )
            : split.value.map((r, i) =>
                h('div', { key: i, class: 'ms-diff__split-row' }, [
                  h(
                    'div',
                    {
                      class: [
                        'ms-diff__line',
                        r.left.type === 'empty' && 'ms-diff__line--empty',
                        r.left.type === 'delete' && 'ms-diff__line--remove',
                      ],
                    },
                    [
                      h('span', { class: 'ms-diff__ln' }, String(r.left.line ?? '')),
                      h('span', { class: 'ms-diff__sign' }, r.left.type === 'delete' ? '-' : ' '),
                      h('span', { class: 'ms-diff__code' }, r.left.text),
                    ],
                  ),
                  h(
                    'div',
                    {
                      class: [
                        'ms-diff__line',
                        r.right.type === 'empty' && 'ms-diff__line--empty',
                        r.right.type === 'insert' && 'ms-diff__line--add',
                      ],
                    },
                    [
                      h('span', { class: 'ms-diff__ln' }, String(r.right.line ?? '')),
                      h('span', { class: 'ms-diff__sign' }, r.right.type === 'insert' ? '+' : ' '),
                      h('span', { class: 'ms-diff__code' }, r.right.text),
                    ],
                  ),
                ]),
              ),
        ),
      ]);
  },
});

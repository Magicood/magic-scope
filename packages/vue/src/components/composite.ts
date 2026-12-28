import {
  createIdleMonitor,
  type DeviceTelemetrySnapshot,
  decryptAesGcm,
  digestText,
  encryptAesGcm,
  generateSecureToken,
  type IdleStatus,
  readDeviceTelemetry,
} from '@magic-scope/browser';
import {
  blocksToMarkdown,
  compileGroupToSql,
  computeGanttLayout,
  createRichEditorStore,
  type EditorBlock,
  type EditorBlockType,
  evaluateQueryGroup,
  flattenJsonTree,
  GANTT_ROW_HEIGHT,
  type GanttTask,
  type GanttZoomScale,
  getOperatorsForField,
  type QueryFieldDef,
  type QueryNode,
  type QueryOperator,
  type QueryRuleGroup,
  updateQueryTree,
} from '@magic-scope/core';
import { computed, defineComponent, h, onBeforeUnmount, onMounted, type PropType, ref } from 'vue';

export const DeviceTelemetry = defineComponent({
  name: 'MsDeviceTelemetry',
  setup() {
    const snap = ref<DeviceTelemetrySnapshot | null>(null);
    const refresh = () => {
      void readDeviceTelemetry().then((res) => {
        snap.value = res;
      });
    };
    onMounted(refresh);
    return () =>
      h('section', { class: 'ms-telemetry' }, [
        h('div', { class: 'ms-browser-head' }, [
          h('div', null, [
            h('h3', { class: 'ms-browser-title' }, '设备硬件与网络实时遥测'),
            h('p', { class: 'ms-browser-sub' }, 'Vue 3 原生实时采样'),
          ]),
          h('button', { type: 'button', class: 'ms-browser-btn', onClick: refresh }, '刷新采样'),
        ]),
        h('div', { class: 'ms-telemetry__grid' }, [
          h('div', { class: 'ms-telemetry__tile' }, [
            h('span', { class: 'ms-telemetry__label' }, '网络状态'),
            h(
              'span',
              { class: 'ms-telemetry__value' },
              snap.value
                ? snap.value.online
                  ? `在线 · ${snap.value.network.effectiveType.toUpperCase()}`
                  : '离线'
                : '探测中…',
            ),
          ]),
          h('div', { class: 'ms-telemetry__tile' }, [
            h('span', { class: 'ms-telemetry__label' }, 'CPU 核心'),
            h('span', { class: 'ms-telemetry__value' }, `${snap.value?.cpuCores ?? '-'} 核`),
          ]),
          h('div', { class: 'ms-telemetry__tile' }, [
            h('span', { class: 'ms-telemetry__label' }, '电池电量'),
            h(
              'span',
              { class: 'ms-telemetry__value' },
              snap.value?.battery.levelPct != null ? `${snap.value.battery.levelPct}%` : '未开放',
            ),
          ]),
        ]),
      ]);
  },
});

export const WebCryptoVault = defineComponent({
  name: 'MsWebCryptoVault',
  setup() {
    const plain = ref('magic-scope Vue 3 本地端到端加密');
    const passphrase = ref('aurora-vue-key');
    const cipher = ref('');
    const decrypted = ref('');
    const sha = ref('');
    const updateSha = () => {
      void digestText(plain.value, 'SHA-256').then((v) => {
        sha.value = v;
      });
    };
    onMounted(updateSha);

    const enc = async () => {
      cipher.value = await encryptAesGcm(plain.value, passphrase.value);
      decrypted.value = '';
    };
    const dec = async () => {
      decrypted.value = await decryptAesGcm(cipher.value, passphrase.value);
    };

    return () =>
      h('section', { class: 'ms-crypto-vault' }, [
        h('div', { class: 'ms-browser-head' }, [
          h('h3', { class: 'ms-browser-title' }, 'Web Crypto 加密保险箱（AES-256-GCM）'),
          h(
            'button',
            {
              type: 'button',
              class: 'ms-browser-btn',
              onClick: () => {
                passphrase.value = generateSecureToken(18);
              },
            },
            '生成随机口令',
          ),
        ]),
        h('div', { class: 'ms-crypto-vault__grid' }, [
          h('input', {
            type: 'text',
            class: 'ms-browser-input',
            value: plain.value,
            onInput: (e: Event) => {
              plain.value = (e.target as HTMLInputElement).value;
              updateSha();
            },
          }),
          h('input', {
            type: 'text',
            class: 'ms-browser-input',
            value: passphrase.value,
            onInput: (e: Event) => {
              passphrase.value = (e.target as HTMLInputElement).value;
            },
          }),
        ]),
        h('div', { class: 'ms-eyedropper__actions' }, [
          h(
            'button',
            { type: 'button', class: 'ms-browser-btn ms-browser-btn--primary', onClick: enc },
            'AES-256-GCM 加密',
          ),
          h(
            'button',
            { type: 'button', class: 'ms-browser-btn', disabled: !cipher.value, onClick: dec },
            '解密校验',
          ),
        ]),
        sha.value ? h('div', { class: 'ms-crypto-vault__output' }, `SHA-256: ${sha.value}`) : null,
        cipher.value
          ? h('div', { class: 'ms-crypto-vault__output' }, `密文: ${cipher.value}`)
          : null,
        decrypted.value
          ? h('div', { class: 'ms-crypto-vault__output' }, `解密: ${decrypted.value}`)
          : null,
      ]);
  },
});

export const IdlePresenceDetector = defineComponent({
  name: 'MsIdlePresenceDetector',
  props: {
    thresholdSeconds: { type: Number, default: 10 },
  },
  setup(props) {
    const status = ref<IdleStatus>('active');
    const rem = ref(props.thresholdSeconds * 1000);
    const ctrl = createIdleMonitor({
      thresholdMs: props.thresholdSeconds * 1000,
      onStatusChange: (s) => {
        status.value = s;
      },
      onTick: (_e, r) => {
        rem.value = r;
      },
    });
    onMounted(() => ctrl.start());
    onBeforeUnmount(() => ctrl.stop());
    return () => {
      const pct = Math.max(
        0,
        Math.min(100, Math.round((rem.value / (props.thresholdSeconds * 1000)) * 100)),
      );
      return h(
        'section',
        { class: 'ms-idle-guard', 'data-idle': status.value === 'idle' ? '' : undefined },
        [
          h('div', { class: 'ms-browser-head' }, [
            h('h3', { class: 'ms-browser-title' }, '用户活跃态检测守卫'),
            h(
              'button',
              { type: 'button', class: 'ms-browser-btn', onClick: () => ctrl.resetActivity() },
              '立即保活',
            ),
          ]),
          h('div', { class: 'ms-idle-guard__meter' }, [
            h('div', { class: 'ms-idle-guard__fill', style: { inlineSize: `${pct}%` } }),
          ]),
        ],
      );
    };
  },
});

export const RichTextComposer = defineComponent({
  name: 'MsRichTextComposer',
  props: {
    initialBlocks: {
      type: Array as PropType<ReadonlyArray<EditorBlock>>,
      default: () => [
        { id: 'v1', type: 'heading1', text: 'magic-scope Vue 3 块级协作文档' },
        {
          id: 'v2',
          type: 'paragraph',
          text: '支持结构化块类型切换、待办勾选、撤销重做与实时 Markdown 导出。',
        },
        { id: 'v3', type: 'callout', text: '与 React / Web Components 100% 共享无头文档状态机。' },
        { id: 'v4', type: 'todo', text: '完成三框架 22 大复杂场景对齐', checked: true },
        { id: 'v5', type: 'code', text: "import { RichTextComposer } from '@magic-scope/vue';" },
      ],
    },
  },
  setup(props) {
    const store = createRichEditorStore(props.initialBlocks);
    const state = ref(store.getState());
    const showMd = ref(false);
    const unsub = store.subscribe(() => {
      state.value = store.getState();
    });
    onBeforeUnmount(unsub);
    const blockTypes: readonly { value: EditorBlockType; label: string }[] = [
      { value: 'heading1', label: 'H1' },
      { value: 'heading2', label: 'H2' },
      { value: 'paragraph', label: '正文' },
      { value: 'quote', label: '引用' },
      { value: 'callout', label: '提示' },
      { value: 'todo', label: '待办' },
      { value: 'code', label: '代码' },
    ];
    return () =>
      h('section', { class: 'ms-editor' }, [
        h('div', { class: 'ms-editor__bar' }, [
          h('div', { class: 'ms-editor__tools' }, [
            h(
              'button',
              {
                type: 'button',
                class: 'ms-editor__btn',
                onClick: () =>
                  store.insertAfter(state.value.activeBlockId, {
                    id: `v-${Date.now()}`,
                    type: 'paragraph',
                    text: '新增正文块…',
                  }),
              },
              '+ 段落',
            ),
            h(
              'button',
              {
                type: 'button',
                class: 'ms-editor__btn',
                onClick: () =>
                  store.insertAfter(state.value.activeBlockId, {
                    id: `v-${Date.now()}`,
                    type: 'todo',
                    text: '新增待办任务项',
                    checked: false,
                  }),
              },
              '+ 待办',
            ),
            h(
              'button',
              {
                type: 'button',
                class: 'ms-editor__btn',
                disabled: !state.value.canUndo,
                onClick: () => store.undo(),
              },
              '↶ 撤销',
            ),
            h(
              'button',
              {
                type: 'button',
                class: 'ms-editor__btn',
                disabled: !state.value.canRedo,
                onClick: () => store.redo(),
              },
              '↷ 重做',
            ),
          ]),
          h(
            'button',
            {
              type: 'button',
              class: 'ms-editor__btn',
              'data-active': showMd.value ? '' : undefined,
              onClick: () => {
                showMd.value = !showMd.value;
              },
            },
            showMd.value ? '返回编辑' : 'Markdown 预览',
          ),
        ]),
        showMd.value
          ? h(
              'pre',
              { class: 'ms-mcp-console__pre', style: { margin: '0.75rem' } },
              blocksToMarkdown(state.value.blocks),
            )
          : h(
              'div',
              { class: 'ms-editor__canvas' },
              state.value.blocks.map((b) =>
                h(
                  'div',
                  {
                    key: b.id,
                    class: ['ms-editor__block', `ms-editor__block--${b.type}`],
                    'data-active': state.value.activeBlockId === b.id ? '' : undefined,
                    onClick: () => store.setActive(b.id),
                  },
                  [
                    h(
                      'select',
                      {
                        class: 'ms-editor__type-select',
                        value: b.type,
                        onChange: (e: Event) =>
                          store.updateBlock(b.id, {
                            type: (e.target as HTMLSelectElement).value as EditorBlockType,
                          }),
                      },
                      blockTypes.map((bt) =>
                        h('option', { key: bt.value, value: bt.value }, bt.label),
                      ),
                    ),
                    h('div', { style: { display: 'flex', alignItems: 'center', gap: '0.4rem' } }, [
                      b.type === 'todo'
                        ? h('input', {
                            type: 'checkbox',
                            checked: Boolean(b.checked),
                            onChange: (e: Event) =>
                              store.updateBlock(b.id, {
                                checked: (e.target as HTMLInputElement).checked,
                              }),
                          })
                        : null,
                      h('input', {
                        type: 'text',
                        class: 'ms-editor__input',
                        value: b.text,
                        onInput: (e: Event) =>
                          store.updateBlock(b.id, { text: (e.target as HTMLInputElement).value }),
                      }),
                    ]),
                    h(
                      'button',
                      {
                        type: 'button',
                        class: 'ms-editor__btn',
                        onClick: () => store.removeBlock(b.id),
                      },
                      '×',
                    ),
                  ],
                ),
              ),
            ),
        h('div', { class: 'ms-editor__footer' }, [
          h(
            'span',
            null,
            `${state.value.blocks.length} 个结构块 · Markdown ${blocksToMarkdown(state.value.blocks).length} 字符`,
          ),
        ]),
      ]);
  },
});

export const QueryBuilder = defineComponent({
  name: 'MsQueryBuilder',
  props: {
    fields: { type: Array as PropType<ReadonlyArray<QueryFieldDef>>, required: true },
    initialGroup: { type: Object as PropType<QueryRuleGroup>, required: true },
    sampleRecords: {
      type: Array as PropType<ReadonlyArray<Record<string, unknown>>>,
      default: () => [],
    },
  },
  setup(props) {
    const group = ref<QueryRuleGroup>(props.initialGroup);
    const sql = computed(() => compileGroupToSql(group.value, props.fields));
    const matches = computed(() =>
      props.sampleRecords.filter((r) => evaluateQueryGroup(group.value, r)),
    );

    const renderGroup = (g: QueryRuleGroup, isRoot: boolean): ReturnType<typeof h> =>
      h(
        'div',
        { key: g.id, class: ['ms-query__group', g.combinator === 'OR' && 'ms-query__group--or'] },
        [
          h('div', { class: 'ms-query__group-head' }, [
            h(
              'button',
              {
                type: 'button',
                class: 'ms-query__comb',
                onClick: () => {
                  group.value = updateQueryTree(group.value, g.id, (n) =>
                    n.kind === 'group'
                      ? { ...n, combinator: n.combinator === 'AND' ? 'OR' : 'AND' }
                      : n,
                  );
                },
              },
              g.combinator,
            ),
            h('div', { class: 'ms-query__actions' }, [
              h(
                'button',
                {
                  type: 'button',
                  class: 'ms-query__btn',
                  onClick: () => {
                    const firstField = props.fields[0];
                    if (!firstField) return;
                    group.value = updateQueryTree(group.value, g.id, (n) =>
                      n.kind === 'group'
                        ? {
                            ...n,
                            children: [
                              ...n.children,
                              {
                                kind: 'rule',
                                id: `r-${Date.now()}`,
                                field: firstField.key,
                                operator:
                                  getOperatorsForField(firstField.type)[0]?.value ?? 'equals',
                                value: firstField.options?.[0] ?? '',
                              },
                            ],
                          }
                        : n,
                    );
                  },
                },
                '+ 条件',
              ),
              h(
                'button',
                {
                  type: 'button',
                  class: 'ms-query__btn',
                  onClick: () => {
                    group.value = updateQueryTree(group.value, g.id, (n) =>
                      n.kind === 'group'
                        ? {
                            ...n,
                            children: [
                              ...n.children,
                              {
                                kind: 'group',
                                id: `g-${Date.now()}`,
                                combinator: g.combinator === 'AND' ? 'OR' : 'AND',
                                children: [],
                              },
                            ],
                          }
                        : n,
                    );
                  },
                },
                '+ 子条件组',
              ),
              !isRoot
                ? h(
                    'button',
                    {
                      type: 'button',
                      class: 'ms-query__btn',
                      onClick: () => {
                        group.value = updateQueryTree(group.value, g.id, () => null);
                      },
                    },
                    '移除组',
                  )
                : null,
            ]),
          ]),
          ...g.children.map((child: QueryNode) => {
            if (child.kind === 'group') return renderGroup(child, false);
            const fieldDef = props.fields.find((f) => f.key === child.field) ?? props.fields[0];
            const ops = getOperatorsForField(fieldDef?.type ?? 'string');
            return h('div', { key: child.id, class: 'ms-query__rule' }, [
              h(
                'select',
                {
                  class: 'ms-query__select',
                  value: child.field,
                  onChange: (e: Event) => {
                    const nextKey = (e.target as HTMLSelectElement).value;
                    const nf = props.fields.find((f) => f.key === nextKey);
                    group.value = updateQueryTree(group.value, child.id, (n) =>
                      n.kind === 'rule'
                        ? {
                            ...n,
                            field: nextKey,
                            operator:
                              getOperatorsForField(nf?.type ?? 'string')[0]?.value ?? 'equals',
                            value: nf?.options?.[0] ?? '',
                          }
                        : n,
                    );
                  },
                },
                props.fields.map((f) => h('option', { key: f.key, value: f.key }, f.label)),
              ),
              h(
                'select',
                {
                  class: 'ms-query__select',
                  value: child.operator,
                  onChange: (e: Event) => {
                    const op = (e.target as HTMLSelectElement).value as QueryOperator;
                    group.value = updateQueryTree(group.value, child.id, (n) =>
                      n.kind === 'rule' ? { ...n, operator: op } : n,
                    );
                  },
                },
                ops.map((o) => h('option', { key: o.value, value: o.value }, o.label)),
              ),
              fieldDef?.type === 'enum' && fieldDef.options
                ? h(
                    'select',
                    {
                      class: 'ms-query__select',
                      value: child.value,
                      onChange: (e: Event) => {
                        const v = (e.target as HTMLSelectElement).value;
                        group.value = updateQueryTree(group.value, child.id, (n) =>
                          n.kind === 'rule' ? { ...n, value: v } : n,
                        );
                      },
                    },
                    fieldDef.options.map((opt) => h('option', { key: opt, value: opt }, opt)),
                  )
                : h('input', {
                    type: fieldDef?.type === 'number' ? 'number' : 'text',
                    class: 'ms-query__input',
                    value: child.value,
                    onInput: (e: Event) => {
                      const v = (e.target as HTMLInputElement).value;
                      group.value = updateQueryTree(group.value, child.id, (n) =>
                        n.kind === 'rule' ? { ...n, value: v } : n,
                      );
                    },
                  }),
              h(
                'button',
                {
                  type: 'button',
                  class: 'ms-query__btn',
                  onClick: () => {
                    group.value = updateQueryTree(group.value, child.id, () => null);
                  },
                },
                '×',
              ),
            ]);
          }),
        ],
      );

    return () =>
      h('section', { class: 'ms-query' }, [
        renderGroup(group.value, true),
        h(
          'pre',
          { class: 'ms-query__sql' },
          `SELECT * FROM services WHERE ${sql.value || '1 = 1'};`,
        ),
        props.sampleRecords.length > 0
          ? h('div', { class: 'ms-query__matches' }, [
              h(
                'span',
                { class: 'ms-browser-sub' },
                `实时命中 ${matches.value.length} / ${props.sampleRecords.length} 条：`,
              ),
              ...matches.value.map((rec, i) =>
                h(
                  'span',
                  { key: i, class: 'ms-query__match-chip' },
                  String(rec.name ?? rec.service ?? i),
                ),
              ),
            ])
          : null,
      ]);
  },
});

export const GanttTimeline = defineComponent({
  name: 'MsGanttTimeline',
  props: {
    initialTasks: { type: Array as PropType<ReadonlyArray<GanttTask>>, required: true },
  },
  setup(props) {
    const scale = ref<GanttZoomScale>('day');
    const totalDays = 20;
    const layout = computed(() => computeGanttLayout(props.initialTasks, scale.value, totalDays));
    return () =>
      h('section', { class: 'ms-gantt' }, [
        h('div', { class: 'ms-gantt__bar' }, [
          h('strong', null, `Vue 3 甘特排期轴 · ${props.initialTasks.length} 项里程碑`),
          h('div', { class: 'ms-gantt__controls' }, [
            h(
              'button',
              {
                type: 'button',
                class: 'ms-gantt__btn',
                'data-active': scale.value === 'day' ? '' : undefined,
                onClick: () => {
                  scale.value = 'day';
                },
              },
              '按天',
            ),
            h(
              'button',
              {
                type: 'button',
                class: 'ms-gantt__btn',
                'data-active': scale.value === 'week' ? '' : undefined,
                onClick: () => {
                  scale.value = 'week';
                },
              },
              '按周',
            ),
          ]),
        ]),
        h('div', { class: 'ms-gantt__body' }, [
          h('div', { class: 'ms-gantt__sidebar' }, [
            h('div', { class: 'ms-gantt__side-head' }, '里程碑任务'),
            ...props.initialTasks.map((t) =>
              h('div', { key: t.id, class: 'ms-gantt__side-row' }, [
                h('span', { class: 'ms-gantt__task-name' }, t.title),
                h(
                  'span',
                  { class: 'ms-gantt__task-meta' },
                  `${t.group ?? '主干'} · ${t.progress}%`,
                ),
              ]),
            ),
          ]),
          h('div', { class: 'ms-gantt__scroll' }, [
            h(
              'div',
              {
                class: 'ms-gantt__timeline-head',
                style: { inlineSize: `${layout.value.totalWidth}px` },
              },
              Array.from({ length: totalDays }, (_, i) =>
                h(
                  'div',
                  {
                    key: i,
                    class: 'ms-gantt__day-cell',
                    style: { inlineSize: `${layout.value.dayWidth}px` },
                  },
                  `D${i + 1}`,
                ),
              ),
            ),
            h(
              'div',
              {
                class: 'ms-gantt__grid',
                style: {
                  inlineSize: `${layout.value.totalWidth}px`,
                  blockSize: `${layout.value.totalHeight}px`,
                  backgroundSize: `${layout.value.dayWidth}px 100%`,
                },
              },
              layout.value.bars.map((bar) =>
                h(
                  'div',
                  {
                    key: bar.task.id,
                    class: 'ms-gantt__task-bar',
                    style: {
                      insetBlockStart: `${bar.rowIndex * GANTT_ROW_HEIGHT + 8}px`,
                      insetInlineStart: `${bar.leftPx}px`,
                      inlineSize: `${Math.max(56, bar.widthPx)}px`,
                    },
                  },
                  [
                    h('div', {
                      class: 'ms-gantt__task-progress',
                      style: { inlineSize: `${bar.task.progress}%` },
                    }),
                    h(
                      'span',
                      { class: 'ms-gantt__task-label' },
                      `${bar.task.title} · ${bar.task.progress}%`,
                    ),
                  ],
                ),
              ),
            ),
          ]),
        ]),
      ]);
  },
});

export const JsonInspector = defineComponent({
  name: 'MsJsonInspector',
  props: {
    initialValue: { type: null as unknown as PropType<unknown>, required: true },
  },
  setup(props) {
    const query = ref('');
    const expanded = ref(new Set<string>(['$', '$.theme', '$.packages']));
    const copied = ref('');
    const tree = computed(() => flattenJsonTree(props.initialValue, expanded.value, query.value));

    const togglePath = (path: string) => {
      const next = new Set(expanded.value);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      expanded.value = next;
    };

    const expandAll = () => {
      const all = new Set<string>(['$']);
      const walk = (v: unknown, p: string) => {
        if (Array.isArray(v)) {
          all.add(p);
          v.forEach((it, idx) => {
            walk(it, `${p}[${idx}]`);
          });
        } else if (v && typeof v === 'object') {
          all.add(p);
          for (const [k, val] of Object.entries(v)) {
            walk(val, `${p}.${k}`);
          }
        }
      };
      walk(props.initialValue, '$');
      expanded.value = all;
    };

    return () =>
      h('section', { class: 'ms-json' }, [
        h('div', { class: 'ms-json__bar' }, [
          h('input', {
            type: 'search',
            class: 'ms-json__search',
            value: query.value,
            placeholder: '按 Key 或 Value 检索 JSON…',
            onInput: (e: Event) => {
              query.value = (e.target as HTMLInputElement).value;
            },
          }),
          h('div', { class: 'ms-json__tools' }, [
            h('button', { type: 'button', class: 'ms-json__btn', onClick: expandAll }, '全部展开'),
            h(
              'button',
              {
                type: 'button',
                class: 'ms-json__btn',
                onClick: () => {
                  expanded.value = new Set(['$']);
                },
              },
              '折叠',
            ),
          ]),
        ]),
        h(
          'div',
          { class: 'ms-json__tree' },
          tree.value.rows.map((r) => {
            const isOpen = expanded.value.has(r.path);
            const displayVal =
              r.type === 'object'
                ? `{${r.childCount} keys}`
                : r.type === 'array'
                  ? `[${r.childCount} items]`
                  : r.type === 'string'
                    ? JSON.stringify(r.value)
                    : String(r.value);
            return h(
              'div',
              {
                key: r.path,
                class: 'ms-json__row',
                'data-matched': r.matched ? '' : undefined,
                style: { paddingInlineStart: `${0.6 + r.depth * 1.15}rem` },
              },
              [
                h('div', { class: 'ms-json__main' }, [
                  r.expandable
                    ? h(
                        'button',
                        {
                          type: 'button',
                          class: 'ms-json__toggle',
                          onClick: () => togglePath(r.path),
                        },
                        isOpen ? '▾' : '▸',
                      )
                    : h('span', { class: 'ms-json__toggle' }, ' '),
                  h('span', { class: 'ms-json__key' }, `${r.keyName}:`),
                  h(
                    'span',
                    { class: r.expandable ? 'ms-json__summary' : `ms-json__val--${r.type}` },
                    displayVal,
                  ),
                ]),
                h(
                  'button',
                  {
                    type: 'button',
                    class: 'ms-json__path-btn',
                    onClick: () => {
                      void navigator.clipboard?.writeText(r.path);
                      copied.value = r.path;
                      setTimeout(() => {
                        if (copied.value === r.path) copied.value = '';
                      }, 1000);
                    },
                  },
                  copied.value === r.path ? '已复制 ✓' : r.path,
                ),
              ],
            );
          }),
        ),
      ]);
  },
});

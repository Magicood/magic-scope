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
  evaluateQueryGroup,
  flattenJsonTree,
  GANTT_ROW_HEIGHT,
  type GanttTask,
  type QueryFieldDef,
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
      default: () => [{ id: 'v1', type: 'heading1', text: 'Vue 3 块级编辑器' }],
    },
  },
  setup(props) {
    const store = createRichEditorStore(props.initialBlocks);
    const state = ref(store.getState());
    const unsub = store.subscribe(() => {
      state.value = store.getState();
    });
    onBeforeUnmount(unsub);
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
                    text: '新增段落块',
                  }),
              },
              '+ 段落',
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
          ]),
        ]),
        h(
          'div',
          { class: 'ms-editor__canvas' },
          state.value.blocks.map((b) =>
            h('div', { key: b.id, class: ['ms-editor__block', `ms-editor__block--${b.type}`] }, [
              h('span', { class: 'ms-editor__type-select' }, b.type),
              h('input', {
                type: 'text',
                class: 'ms-editor__input',
                value: b.text,
                onInput: (e: Event) =>
                  store.updateBlock(b.id, { text: (e.target as HTMLInputElement).value }),
              }),
            ]),
          ),
        ),
        h('div', { class: 'ms-editor__footer' }, [
          h('span', null, `Markdown 长度：${blocksToMarkdown(state.value.blocks).length}`),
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
    return () =>
      h('section', { class: 'ms-query' }, [
        h('div', { class: 'ms-query__group' }, [
          h('div', { class: 'ms-query__group-head' }, [
            h(
              'button',
              {
                type: 'button',
                class: 'ms-query__comb',
                onClick: () => {
                  group.value = updateQueryTree(group.value, group.value.id, (n) =>
                    n.kind === 'group'
                      ? { ...n, combinator: n.combinator === 'AND' ? 'OR' : 'AND' }
                      : n,
                  );
                },
              },
              group.value.combinator,
            ),
          ]),
        ]),
        h(
          'pre',
          { class: 'ms-query__sql' },
          `SELECT * FROM services WHERE ${sql.value || '1 = 1'};`,
        ),
        props.sampleRecords.length > 0
          ? h(
              'p',
              { class: 'ms-browser-sub' },
              `命中 ${matches.value.length} / ${props.sampleRecords.length} 条`,
            )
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
    const layout = computed(() => computeGanttLayout(props.initialTasks, 'day', 20));
    return () =>
      h('section', { class: 'ms-gantt' }, [
        h('div', { class: 'ms-gantt__body' }, [
          h('div', { class: 'ms-gantt__sidebar' }, [
            h('div', { class: 'ms-gantt__side-head' }, '任务'),
            ...props.initialTasks.map((t) =>
              h('div', { key: t.id, class: 'ms-gantt__side-row' }, [
                h('span', { class: 'ms-gantt__task-name' }, t.title),
              ]),
            ),
          ]),
          h('div', { class: 'ms-gantt__scroll' }, [
            h(
              'div',
              {
                class: 'ms-gantt__grid',
                style: {
                  inlineSize: `${layout.value.totalWidth}px`,
                  blockSize: `${layout.value.totalHeight}px`,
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
                      inlineSize: `${bar.widthPx}px`,
                    },
                  },
                  [h('span', { class: 'ms-gantt__task-label' }, bar.task.title)],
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
    const expanded = ref(new Set<string>(['$']));
    const tree = computed(() => flattenJsonTree(props.initialValue, expanded.value, query.value));
    return () =>
      h('section', { class: 'ms-json' }, [
        h('div', { class: 'ms-json__bar' }, [
          h('input', {
            type: 'search',
            class: 'ms-json__search',
            value: query.value,
            placeholder: '搜索 JSON…',
            onInput: (e: Event) => {
              query.value = (e.target as HTMLInputElement).value;
            },
          }),
        ]),
        h(
          'div',
          { class: 'ms-json__tree' },
          tree.value.rows.map((r) => {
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
                style: { paddingInlineStart: `${0.7 + r.depth * 1.15}rem` },
              },
              [
                h('span', { class: 'ms-json__key' }, `${r.keyName}: `),
                h('span', { class: `ms-json__val--${r.type}` }, displayVal),
              ],
            );
          }),
        ),
      ]);
  },
});

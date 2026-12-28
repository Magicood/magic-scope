import {
  type ChatActionChip,
  type ChatMessage,
  clampSwipeOffset,
  computePullResistance,
  countActiveFilters,
  countOrgNodes,
  countUnreadNotifications,
  distributeMasonry,
  type FilterFieldDef,
  type FilterValues,
  filterNotifications,
  getActiveFilterTags,
  type NotificationCategory,
  type NotificationItem,
  type OrgNode,
  type PullRefreshState,
  resolveSwipeSnap,
  type SavedFilterView,
  type SwipeActionItem,
  type SwipeSide,
  toggleOrgNodeCollapse,
} from '@magic-scope/core';
import { computed, defineComponent, h, onBeforeUnmount, onMounted, type PropType, ref } from 'vue';

/* —— PullToRefresh (Vue 3) —— */
export const PullToRefresh = defineComponent({
  name: 'MsPullToRefresh',
  props: {
    threshold: { type: Number, default: 68 },
    maxPull: { type: Number, default: 124 },
    hint: { type: String, default: '下拉列表区域，或点击右侧刷新' },
    pullText: { type: String, default: '下拉即可刷新' },
    readyText: { type: String, default: '松开立即刷新' },
    refreshingText: { type: String, default: '正在刷新…' },
    onRefresh: {
      type: Function as PropType<() => Promise<void> | void>,
      required: true,
    },
  },
  setup(props, { slots }) {
    const distance = ref(0);
    const state = ref<PullRefreshState>('idle');
    const dragging = ref(false);
    let startY: number | null = null;

    const trigger = async () => {
      if (state.value === 'refreshing') return;
      state.value = 'refreshing';
      distance.value = Math.min(props.threshold, 54);
      try {
        await props.onRefresh();
      } finally {
        state.value = 'idle';
        distance.value = 0;
      }
    };

    const onDown = (clientY: number) => {
      if (state.value === 'refreshing') return;
      startY = clientY;
      dragging.value = true;
    };
    const onMove = (clientY: number) => {
      if (!dragging.value || startY === null) return;
      const physics = computePullResistance(clientY - startY, props.threshold, props.maxPull);
      distance.value = physics.distance;
      state.value = physics.state;
    };
    const onUp = () => {
      if (!dragging.value) return;
      dragging.value = false;
      startY = null;
      if (state.value === 'ready') void trigger();
      else if (state.value !== 'refreshing') {
        state.value = 'idle';
        distance.value = 0;
      }
    };

    return () => {
      const label =
        state.value === 'refreshing'
          ? props.refreshingText
          : state.value === 'ready'
            ? props.readyText
            : props.pullText;
      return h(
        'section',
        {
          class: 'ms-ptr',
          'data-state': state.value,
          'data-dragging': dragging.value ? '' : undefined,
        },
        [
          h('div', { class: 'ms-ptr__bar' }, [
            h('span', props.hint),
            h(
              'button',
              {
                type: 'button',
                class: 'ms-ptr__trigger',
                disabled: state.value === 'refreshing',
                onClick: () => void trigger(),
              },
              state.value === 'refreshing' ? '刷新中…' : '↻ 立即刷新',
            ),
          ]),
          h(
            'div',
            { class: 'ms-ptr__indicator', style: { blockSize: `${distance.value}px` } },
            distance.value > 12
              ? [
                  h('span', { class: 'ms-ptr__spinner' }, state.value === 'refreshing' ? '◌' : '↓'),
                  h('span', label),
                ]
              : [],
          ),
          h(
            'div',
            {
              class: 'ms-ptr__body',
              onPointerdown: (e: PointerEvent) => {
                if (e.button === 0) onDown(e.clientY);
              },
              onPointermove: (e: PointerEvent) => onMove(e.clientY),
              onPointerup: onUp,
              onPointercancel: onUp,
            },
            slots.default?.(),
          ),
        ],
      );
    };
  },
});

/* —— InfiniteScroll (Vue 3) —— */
export const InfiniteScroll = defineComponent({
  name: 'MsInfiniteScroll',
  props: {
    hasMore: { type: Boolean, required: true },
    loading: { type: Boolean, default: false },
    error: { type: String as PropType<string | null>, default: null },
    itemCount: { type: Number, default: undefined },
    totalCount: { type: Number, default: undefined },
    endText: { type: String, default: '已加载全部内容' },
    onLoadMore: {
      type: Function as PropType<() => Promise<void> | void>,
      required: true,
    },
  },
  setup(props, { slots }) {
    const sentinel = ref<HTMLElement | null>(null);
    let observer: IntersectionObserver | null = null;

    onMounted(() => {
      if (!sentinel.value || typeof IntersectionObserver === 'undefined') return;
      observer = new IntersectionObserver((entries) => {
        if (
          entries.some((e) => e.isIntersecting) &&
          props.hasMore &&
          !props.loading &&
          !props.error
        ) {
          void props.onLoadMore();
        }
      });
      observer.observe(sentinel.value);
    });
    onBeforeUnmount(() => observer?.disconnect());

    return () =>
      h('div', { class: 'ms-inf' }, [
        h('div', { class: 'ms-inf__content' }, slots.default?.()),
        h('div', { ref: sentinel, class: 'ms-inf__sentinel', 'aria-hidden': 'true' }),
        h('div', { class: 'ms-inf__footer' }, [
          props.error
            ? h(
                'button',
                { type: 'button', class: 'ms-inf__btn', onClick: props.onLoadMore },
                '重新加载',
              )
            : props.loading
              ? h('span', '◌ 正在加载下一批…')
              : props.hasMore
                ? h(
                    'button',
                    { type: 'button', class: 'ms-inf__btn', onClick: props.onLoadMore },
                    '↓ 加载更多',
                  )
                : h('span', `✓ ${props.endText}`),
          typeof props.itemCount === 'number'
            ? h(
                'span',
                { class: 'ms-inf__meta' },
                typeof props.totalCount === 'number'
                  ? `已展示 ${props.itemCount} / ${props.totalCount} 项`
                  : `已展示 ${props.itemCount} 项`,
              )
            : null,
        ]),
      ]);
  },
});

/* —— SwipeAction (Vue 3) —— */
export const SwipeAction = defineComponent({
  name: 'MsSwipeAction',
  props: {
    leftActions: { type: Array as PropType<readonly SwipeActionItem[]>, default: () => [] },
    rightActions: { type: Array as PropType<readonly SwipeActionItem[]>, default: () => [] },
    actionWidth: { type: Number, default: 76 },
  },
  emits: ['action'],
  setup(props, { emit, slots }) {
    const offset = ref(0);
    const side = ref<SwipeSide>('closed');
    const dragging = ref(false);
    let startX = 0;
    let baseOffset = 0;

    return () => {
      const leftWidth = props.leftActions.length * props.actionWidth;
      const rightWidth = props.rightActions.length * props.actionWidth;
      const fire = (key: string) => {
        emit('action', key);
        side.value = 'closed';
        offset.value = 0;
      };
      return h(
        'div',
        {
          class: 'ms-swipe',
          'data-side': side.value,
          'data-dragging': dragging.value ? '' : undefined,
        },
        [
          props.leftActions.length
            ? h(
                'div',
                {
                  class: 'ms-swipe__tray ms-swipe__tray--left',
                  style: { inlineSize: `${leftWidth}px` },
                },
                props.leftActions.map((act) =>
                  h(
                    'button',
                    {
                      key: act.key,
                      type: 'button',
                      class: ['ms-swipe__act', act.tone && `ms-swipe__act--${act.tone}`],
                      style: { inlineSize: `${props.actionWidth}px` },
                      onClick: () => fire(act.key),
                    },
                    act.label,
                  ),
                ),
              )
            : null,
          props.rightActions.length
            ? h(
                'div',
                {
                  class: 'ms-swipe__tray ms-swipe__tray--right',
                  style: { inlineSize: `${rightWidth}px` },
                },
                props.rightActions.map((act) =>
                  h(
                    'button',
                    {
                      key: act.key,
                      type: 'button',
                      class: ['ms-swipe__act', act.tone && `ms-swipe__act--${act.tone}`],
                      style: { inlineSize: `${props.actionWidth}px` },
                      onClick: () => fire(act.key),
                    },
                    act.label,
                  ),
                ),
              )
            : null,
          h(
            'div',
            {
              class: 'ms-swipe__content',
              style: { transform: `translate3d(${offset.value}px, 0, 0)` },
              onPointerdown: (e: PointerEvent) => {
                if (e.button !== 0) return;
                startX = e.clientX;
                baseOffset = offset.value;
                dragging.value = true;
              },
              onPointermove: (e: PointerEvent) => {
                if (!dragging.value) return;
                offset.value = clampSwipeOffset(
                  baseOffset + (e.clientX - startX),
                  leftWidth,
                  rightWidth,
                );
              },
              onPointerup: () => {
                if (!dragging.value) return;
                dragging.value = false;
                const snap = resolveSwipeSnap(offset.value, leftWidth, rightWidth);
                side.value = snap.side;
                offset.value = snap.targetOffset;
              },
            },
            slots.default?.(),
          ),
        ],
      );
    };
  },
});

/* —— Masonry (Vue 3) —— */
export const Masonry = defineComponent({
  name: 'MsMasonry',
  props: {
    items: { type: Array as PropType<readonly Record<string, unknown>[]>, required: true },
    columns: { type: Number, default: 3 },
    gap: { type: Number, default: 14 },
  },
  setup(props, { slots }) {
    const buckets = computed(() =>
      distributeMasonry(props.items, props.columns, (item) =>
        typeof item.height === 'number' ? item.height : 160,
      ),
    );
    return () =>
      h(
        'div',
        {
          class: 'ms-masonry',
          style: {
            gridTemplateColumns: `repeat(${buckets.value.length}, minmax(0, 1fr))`,
            gap: `${props.gap}px`,
          },
        },
        buckets.value.map((col) =>
          h(
            'div',
            { key: col.index, class: 'ms-masonry__col', style: { gap: `${props.gap}px` } },
            col.items.map(({ item, originalIndex }) =>
              h(
                'div',
                { key: originalIndex, class: 'ms-masonry__item' },
                slots.item
                  ? slots.item({ item, index: originalIndex })
                  : String(item.title ?? originalIndex),
              ),
            ),
          ),
        ),
      );
  },
});

/* —— NotificationCenter (Vue 3) —— */
export const NotificationCenter = defineComponent({
  name: 'MsNotificationCenter',
  props: {
    items: { type: Array as PropType<readonly NotificationItem[]>, required: true },
    title: { type: String, default: '消息通知中心' },
  },
  emits: ['markRead', 'markAllRead', 'delete'],
  setup(props, { emit }) {
    const cat = ref<NotificationCategory>('all');
    const unread = computed(() => countUnreadNotifications(props.items));
    const visible = computed(() => filterNotifications(props.items, cat.value));
    const tabs: readonly { key: NotificationCategory; label: string }[] = [
      { key: 'all', label: '全部' },
      { key: 'unread', label: '未读' },
      { key: 'alert', label: '告警' },
      { key: 'system', label: '系统' },
    ];
    return () =>
      h('section', { class: 'ms-notif' }, [
        h('div', { class: 'ms-notif__head' }, [
          h('div', { class: 'ms-notif__title-row' }, [
            h('h3', { class: 'ms-notif__title' }, props.title),
            h('span', { class: 'ms-notif__badge' }, String(unread.value)),
          ]),
          h(
            'button',
            {
              type: 'button',
              class: 'ms-notif__tool-btn',
              disabled: unread.value === 0,
              onClick: () => emit('markAllRead'),
            },
            '全部已读',
          ),
        ]),
        h(
          'div',
          { class: 'ms-notif__tabs' },
          tabs.map((t) =>
            h(
              'button',
              {
                key: t.key,
                type: 'button',
                class: 'ms-notif__tab',
                'data-active': cat.value === t.key ? '' : undefined,
                onClick: () => {
                  cat.value = t.key;
                },
              },
              t.label,
            ),
          ),
        ),
        h(
          'div',
          { class: 'ms-notif__list' },
          visible.value.length === 0
            ? [h('div', { class: 'ms-notif__empty' }, '暂无待处理消息')]
            : visible.value.map((item) =>
                h(
                  'article',
                  {
                    key: item.id,
                    class: 'ms-notif__item',
                    'data-unread': !item.read ? '' : undefined,
                  },
                  [
                    h('span', {
                      class: ['ms-notif__dot', item.tone && `ms-notif__dot--${item.tone}`],
                    }),
                    h('div', { class: 'ms-notif__body' }, [
                      h('div', { class: 'ms-notif__item-head' }, [
                        h('span', { class: 'ms-notif__item-title' }, item.title),
                        h('span', { class: 'ms-notif__time' }, item.time),
                      ]),
                      h('p', { class: 'ms-notif__msg' }, item.message),
                    ]),
                    h('div', { class: 'ms-notif__item-ops' }, [
                      !item.read
                        ? h(
                            'button',
                            {
                              type: 'button',
                              class: 'ms-notif__mini-btn',
                              onClick: () => emit('markRead', item.id),
                            },
                            '已读',
                          )
                        : null,
                      h(
                        'button',
                        {
                          type: 'button',
                          class: 'ms-notif__mini-btn',
                          onClick: () => emit('delete', item.id),
                        },
                        '×',
                      ),
                    ]),
                  ],
                ),
              ),
        ),
      ]);
  },
});

/* —— ChatThread (Vue 3) —— */
export const ChatThread = defineComponent({
  name: 'MsChatThread',
  props: {
    messages: { type: Array as PropType<readonly ChatMessage[]>, required: true },
    quickPrompts: { type: Array as PropType<readonly string[]>, default: () => [] },
    title: { type: String, default: '智能协同对话流' },
  },
  emits: ['send', 'actionClick'],
  setup(props, { emit }) {
    const draft = ref('');
    const submit = () => {
      const text = draft.value.trim();
      if (!text) return;
      draft.value = '';
      emit('send', text);
    };
    return () =>
      h('section', { class: 'ms-chat' }, [
        h('div', { class: 'ms-chat__head' }, [h('h3', { class: 'ms-chat__title' }, props.title)]),
        h(
          'div',
          { class: 'ms-chat__stream' },
          props.messages.map((m) =>
            h('div', { key: m.id, class: ['ms-chat__msg', `ms-chat__msg--${m.role}`] }, [
              h('div', { class: 'ms-chat__meta' }, [h('span', m.author), h('span', m.time)]),
              h('div', { class: 'ms-chat__bubble' }, m.content),
              m.actions?.length
                ? h(
                    'div',
                    { class: 'ms-chat__chips' },
                    m.actions.map((act: ChatActionChip) =>
                      h(
                        'button',
                        {
                          key: act.id,
                          type: 'button',
                          class: ['ms-chat__chip', act.tone && `ms-chat__chip--${act.tone}`],
                          onClick: () => emit('actionClick', m, act),
                        },
                        act.label,
                      ),
                    ),
                  )
                : null,
            ]),
          ),
        ),
        props.quickPrompts.length
          ? h(
              'div',
              { class: 'ms-chat__chips' },
              props.quickPrompts.map((p) =>
                h(
                  'button',
                  {
                    key: p,
                    type: 'button',
                    class: 'ms-chat__chip',
                    onClick: () => emit('send', p),
                  },
                  `✦ ${p}`,
                ),
              ),
            )
          : null,
        h(
          'form',
          {
            class: 'ms-chat__composer',
            onSubmit: (e: Event) => {
              e.preventDefault();
              submit();
            },
          },
          [
            h('input', {
              type: 'text',
              class: 'ms-chat__input',
              value: draft.value,
              placeholder: '输入对话消息…',
              onInput: (e: Event) => {
                draft.value = (e.target as HTMLInputElement).value;
              },
            }),
            h(
              'button',
              { type: 'submit', class: 'ms-chat__send', disabled: !draft.value.trim() },
              '发送',
            ),
          ],
        ),
      ]);
  },
});

/* —— ProFilterBar (Vue 3) —— */
export const ProFilterBar = defineComponent({
  name: 'MsProFilterBar',
  props: {
    fields: { type: Array as PropType<readonly FilterFieldDef[]>, required: true },
    keyword: { type: String, default: '' },
    values: { type: Object as PropType<FilterValues>, default: () => ({}) },
    savedViews: { type: Array as PropType<readonly SavedFilterView[]>, default: () => [] },
    resultCount: { type: Number, default: undefined },
  },
  emits: ['update:keyword', 'update:values', 'applyView'],
  setup(props, { emit }) {
    return () => {
      const tags = getActiveFilterTags(props.keyword, props.values, props.fields);
      const active = countActiveFilters(props.keyword, props.values);
      return h('section', { class: 'ms-filterbar' }, [
        h('div', { class: 'ms-filterbar__row' }, [
          h('input', {
            type: 'search',
            class: 'ms-filterbar__search',
            value: props.keyword,
            placeholder: '输入关键词实时筛选…',
            onInput: (e: Event) => emit('update:keyword', (e.target as HTMLInputElement).value),
          }),
          ...props.fields.map((f) =>
            h('label', { key: f.key, class: 'ms-filterbar__field' }, [
              h('span', { class: 'ms-filterbar__label' }, f.label),
              h(
                'select',
                {
                  class: 'ms-filterbar__control',
                  value: props.values[f.key] ?? 'all',
                  onChange: (e: Event) =>
                    emit('update:values', {
                      ...props.values,
                      [f.key]: (e.target as HTMLSelectElement).value,
                    }),
                },
                (f.options ?? []).map((opt) =>
                  h('option', { key: opt.value, value: opt.value }, opt.label),
                ),
              ),
            ]),
          ),
          active > 0
            ? h(
                'button',
                {
                  type: 'button',
                  class: 'ms-filterbar__btn',
                  onClick: () => {
                    emit('update:keyword', '');
                    emit('update:values', {});
                  },
                },
                `重置 (${active})`,
              )
            : null,
          typeof props.resultCount === 'number'
            ? h('span', { class: 'ms-filterbar__count' }, `命中 ${props.resultCount} 项`)
            : null,
        ]),
        tags.length
          ? h(
              'div',
              { class: 'ms-filterbar__tags' },
              tags.map((t) =>
                h(
                  'span',
                  { key: t.key, class: 'ms-filterbar__tag' },
                  `${t.label}: ${t.valueLabel}`,
                ),
              ),
            )
          : null,
        props.savedViews.length
          ? h('div', { class: 'ms-filterbar__views' }, [
              h('span', { class: 'ms-filterbar__label' }, '快捷视图：'),
              ...props.savedViews.map((v) =>
                h(
                  'button',
                  {
                    key: v.id,
                    type: 'button',
                    class: 'ms-filterbar__view-pill',
                    onClick: () => emit('applyView', v),
                  },
                  `★ ${v.name}`,
                ),
              ),
            ])
          : null,
      ]);
    };
  },
});

/* —— OrgChart (Vue 3) —— */
export const OrgChart = defineComponent({
  name: 'MsOrgChart',
  props: {
    root: { type: Object as PropType<OrgNode>, required: true },
    selectedId: { type: String, default: undefined },
    title: { type: String, default: '组织架构图' },
  },
  emits: ['select'],
  setup(props, { emit }) {
    const collapsed = ref<Set<string>>(new Set());
    const renderNode = (node: OrgNode): ReturnType<typeof h> => {
      const children = node.children ?? [];
      const isCol = collapsed.value.has(node.id);
      return h('div', { key: node.id, class: 'ms-org__branch' }, [
        h(
          'button',
          {
            type: 'button',
            class: 'ms-org__node',
            'data-selected': props.selectedId === node.id ? '' : undefined,
            onClick: () => emit('select', node),
          },
          [
            h('div', { class: 'ms-org__node-head' }, [
              h('span', { class: 'ms-org__node-name' }, node.name),
              h('span', {
                class: ['ms-org__status', node.status && `ms-org__status--${node.status}`],
              }),
            ]),
            h('span', { class: 'ms-org__node-title' }, node.title),
          ],
        ),
        children.length
          ? h(
              'button',
              {
                type: 'button',
                class: 'ms-org__toggle',
                onClick: () => {
                  collapsed.value = toggleOrgNodeCollapse(collapsed.value, node.id);
                },
              },
              isCol ? `展开 ${children.length}` : `收起 (${children.length})`,
            )
          : null,
        children.length && !isCol
          ? h('div', { class: 'ms-org__children' }, children.map(renderNode))
          : null,
      ]);
    };

    return () =>
      h('section', { class: 'ms-org' }, [
        h('div', { class: 'ms-org__toolbar' }, [
          h('h3', { class: 'ms-org__title' }, `${props.title} · ${countOrgNodes(props.root)} 节点`),
        ]),
        h('div', { class: 'ms-org__canvas' }, [
          h('div', { class: 'ms-org__tree' }, [renderNode(props.root)]),
        ]),
      ]);
  },
});

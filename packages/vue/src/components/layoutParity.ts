import {
  computePullResistance,
  cx,
  type PullRefreshState,
  type SwipeActionItem,
} from '@magic-scope/core';
import {
  computed,
  defineComponent,
  h,
  onBeforeUnmount,
  onMounted,
  type PropType,
  ref,
  watch,
} from 'vue';
import { SwipeAction } from './feedComposite';

export const Grid = defineComponent({
  name: 'MsGrid',
  props: {
    columns: { type: [Number, String], default: 3 },
    gap: { type: String, default: 'var(--ms-space-3)' },
  },
  setup(props, { slots }) {
    return () =>
      h(
        'div',
        {
          class: 'ms-grid',
          style: {
            display: 'grid',
            gridTemplateColumns:
              typeof props.columns === 'number'
                ? `repeat(${props.columns}, minmax(0, 1fr))`
                : props.columns,
            gap: props.gap,
          },
        },
        slots.default?.(),
      );
  },
});

export const Container = defineComponent({
  name: 'MsContainer',
  props: {
    maxWidth: { type: String, default: '64rem' },
    centered: { type: Boolean, default: true },
  },
  setup(props, { slots }) {
    return () =>
      h(
        'div',
        {
          class: cx('ms-container', props.centered && 'ms-container--centered'),
          style: { maxInlineSize: props.maxWidth },
        },
        slots.default?.(),
      );
  },
});

export const Center = defineComponent({
  name: 'MsCenter',
  props: {
    inline: { type: Boolean, default: false },
    gap: { type: String, default: undefined },
  },
  setup(props, { slots }) {
    return () =>
      h(
        'div',
        {
          class: cx('ms-center', props.inline && 'ms-center--inline'),
          style: props.gap ? { gap: props.gap } : undefined,
        },
        slots.default?.(),
      );
  },
});

export const AspectRatio = defineComponent({
  name: 'MsAspectRatio',
  props: {
    ratio: { type: Number, default: 16 / 9 },
    rounded: { type: String as PropType<'sm' | 'md' | 'lg' | 'xl'>, default: 'md' },
  },
  setup(props, { slots }) {
    return () =>
      h(
        'div',
        {
          class: cx('ms-aspect-ratio', `ms-aspect-ratio--rounded-${props.rounded}`),
          style: { aspectRatio: String(props.ratio) },
        },
        [h('div', { class: 'ms-aspect-ratio__content' }, slots.default?.())],
      );
  },
});

export const ScrollArea = defineComponent({
  name: 'MsScrollArea',
  props: {
    maxHeight: { type: String, default: '14rem' },
    onRefresh: { type: Function as PropType<() => Promise<void> | void>, default: undefined },
    refreshHint: { type: String, default: '向下拖拽即可刷新' },
    hasMore: { type: Boolean, default: false },
    loadingMore: { type: Boolean, default: false },
    onLoadMore: { type: Function as PropType<() => Promise<void> | void>, default: undefined },
    endText: { type: String, default: '已加载全部内容' },
  },
  setup(props, { slots }) {
    const viewportRef = ref<HTMLElement | null>(null);
    const sentinelRef = ref<HTMLElement | null>(null);
    const pullDist = ref(0);
    const pullState = ref<PullRefreshState>('idle');
    const internalLoading = ref(false);
    let pullStartY: number | null = null;
    let loadPending = false;
    let observer: IntersectionObserver | null = null;

    const isLoadingMore = computed(() => props.loadingMore || internalLoading.value);

    const runRefresh = async () => {
      if (!props.onRefresh || pullState.value === 'refreshing') return;
      pullState.value = 'refreshing';
      pullDist.value = 46;
      try {
        await props.onRefresh();
      } finally {
        pullState.value = 'idle';
        pullDist.value = 0;
      }
    };

    const runLoadMore = async () => {
      if (!props.onLoadMore || !props.hasMore || isLoadingMore.value || loadPending) return;
      loadPending = true;
      internalLoading.value = true;
      try {
        await props.onLoadMore();
      } finally {
        loadPending = false;
        internalLoading.value = false;
      }
    };

    const bindObserver = () => {
      observer?.disconnect();
      observer = null;
      if (
        !props.onLoadMore ||
        !props.hasMore ||
        isLoadingMore.value ||
        !sentinelRef.value ||
        typeof IntersectionObserver === 'undefined'
      ) {
        return;
      }
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) void runLoadMore();
        },
        { root: viewportRef.value, rootMargin: '64px' },
      );
      observer.observe(sentinelRef.value);
    };

    onMounted(bindObserver);
    watch(() => [props.hasMore, props.loadingMore, internalLoading.value], bindObserver);
    onBeforeUnmount(() => observer?.disconnect());

    return () =>
      h(
        'div',
        {
          class: cx(
            'ms-scroll-area',
            'ms-scroll-area--vertical',
            props.onRefresh && 'ms-scroll-area--refreshable',
          ),
          'data-pull-state': props.onRefresh ? pullState.value : undefined,
        },
        [
          props.onRefresh
            ? h('div', { class: 'ms-scroll-area__refresh-bar' }, [
                h(
                  'span',
                  pullState.value === 'refreshing'
                    ? '◌ 正在刷新…'
                    : pullState.value === 'ready'
                      ? '↑ 松开立即刷新'
                      : props.refreshHint,
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    class: 'ms-scroll-area__mini-btn',
                    disabled: pullState.value === 'refreshing',
                    onClick: () => void runRefresh(),
                  },
                  pullState.value === 'refreshing' ? '刷新中…' : '↻ 刷新',
                ),
              ])
            : null,
          props.onRefresh && pullDist.value > 0
            ? h(
                'div',
                {
                  class: 'ms-scroll-area__pull-indicator',
                  style: { blockSize: `${pullDist.value}px` },
                },
                pullState.value === 'refreshing'
                  ? '◌ 正在同步…'
                  : pullState.value === 'ready'
                    ? '↑ 松开立即刷新'
                    : '↓ 继续下拉刷新',
              )
            : null,
          h(
            'div',
            {
              ref: viewportRef,
              class: 'ms-scroll-area__viewport',
              style: { maxBlockSize: props.maxHeight, overflowY: 'auto' },
              onScroll: (e: Event) => {
                const vp = e.currentTarget as HTMLElement;
                if (vp.scrollHeight - vp.scrollTop - vp.clientHeight <= 56) {
                  void runLoadMore();
                }
              },
              onPointerdown: (e: PointerEvent) => {
                if (!props.onRefresh || e.button !== 0 || pullState.value === 'refreshing') return;
                const vp = e.currentTarget as HTMLElement;
                if (vp.scrollTop > 2) return;
                pullStartY = e.clientY;
                try {
                  vp.setPointerCapture(e.pointerId);
                } catch {
                  /* noop */
                }
              },
              onPointermove: (e: PointerEvent) => {
                if (pullStartY === null || !props.onRefresh) return;
                const delta = e.clientY - pullStartY;
                if (delta <= 0) {
                  pullDist.value = 0;
                  pullState.value = 'idle';
                  return;
                }
                const p = computePullResistance(delta, 60, 108);
                pullDist.value = p.distance;
                pullState.value = p.state;
              },
              onPointerup: (e: PointerEvent) => {
                try {
                  const vp = e.currentTarget as HTMLElement;
                  if (vp.hasPointerCapture(e.pointerId)) vp.releasePointerCapture(e.pointerId);
                } catch {
                  /* noop */
                }
                if (pullStartY === null) return;
                pullStartY = null;
                if (pullState.value === 'ready') void runRefresh();
                else if (pullState.value !== 'refreshing') {
                  pullDist.value = 0;
                  pullState.value = 'idle';
                }
              },
            },
            [
              h('div', { class: 'ms-scroll-area__content' }, [
                slots.default?.(),
                props.onLoadMore
                  ? h('div', {
                      ref: sentinelRef,
                      class: 'ms-scroll-area__sentinel',
                      'aria-hidden': 'true',
                    })
                  : null,
                props.onLoadMore
                  ? h('div', { class: 'ms-scroll-area__load-footer' }, [
                      isLoadingMore.value
                        ? h('span', '◌ 正在加载更多…')
                        : props.hasMore
                          ? h(
                              'button',
                              {
                                type: 'button',
                                class: 'ms-scroll-area__mini-btn',
                                onClick: () => void runLoadMore(),
                              },
                              '↓ 加载更多',
                            )
                          : h('span', `✓ ${props.endText}`),
                    ])
                  : null,
              ]),
            ],
          ),
        ],
      );
  },
});

export const Splitter = defineComponent({
  name: 'MsSplitter',
  props: {
    direction: { type: String as PropType<'horizontal' | 'vertical'>, default: 'horizontal' },
    defaultRatio: { type: Number, default: 50 },
  },
  setup(props, { slots }) {
    const ratio = ref(props.defaultRatio);
    return () =>
      h(
        'div',
        {
          class: cx('ms-splitter', `ms-splitter--${props.direction}`),
          style: { minBlockSize: '10rem' },
        },
        [
          h('div', { class: 'ms-splitter__panel', style: { flex: `0 0 ${ratio.value}%` } }, [
            slots.first?.() ?? '左侧面板',
          ]),
          h(
            'button',
            {
              type: 'button',
              class: 'ms-splitter__gutter',
              'aria-label': '调整分栏比例',
              onClick: () => {
                ratio.value = ratio.value === 50 ? 35 : ratio.value === 35 ? 65 : 50;
              },
            },
            [h('span', { class: 'ms-splitter__handle' })],
          ),
          h('div', { class: 'ms-splitter__panel', style: { flex: '1 1 0%' } }, [
            slots.second?.() ?? '右侧面板',
          ]),
        ],
      );
  },
});

export const VisuallyHidden = defineComponent({
  name: 'MsVisuallyHidden',
  props: {
    focusable: { type: Boolean, default: false },
  },
  setup(props, { slots }) {
    return () =>
      h(
        'span',
        { class: cx('ms-visually-hidden', props.focusable && 'ms-visually-hidden--focusable') },
        slots.default?.(),
      );
  },
});

export const Watermark = defineComponent({
  name: 'MsWatermark',
  props: {
    content: { type: String, default: 'magic-scope' },
    opacity: { type: Number, default: 0.14 },
  },
  setup(props, { slots }) {
    return () => {
      const svg = encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="110"><text x="16" y="64" fill="currentColor" opacity="${props.opacity}" font-size="14" transform="rotate(-22 90 55)">${props.content}</text></svg>`,
      );
      return h('div', { class: 'ms-watermark' }, [
        slots.default?.(),
        h('div', {
          class: 'ms-watermark__overlay',
          'aria-hidden': 'true',
          style: { backgroundImage: `url("data:image/svg+xml,${svg}")` },
        }),
      ]);
    };
  },
});

export const List = defineComponent({
  name: 'MsList',
  props: {
    items: { type: Array as PropType<ReadonlyArray<string>>, default: () => [] },
    ordered: { type: Boolean, default: false },
    spacing: { type: String as PropType<'sm' | 'md' | 'lg'>, default: 'sm' },
    tone: { type: String, default: undefined },
    leftActions: { type: Array as PropType<readonly SwipeActionItem[]>, default: undefined },
    rightActions: { type: Array as PropType<readonly SwipeActionItem[]>, default: undefined },
  },
  emits: ['swipeAction'],
  setup(props, { emit, slots }) {
    return () => {
      const hasSwipe = Boolean(props.leftActions?.length || props.rightActions?.length);
      const tag = props.ordered ? 'ol' : 'ul';
      return h(
        tag,
        {
          class: cx(
            'ms-list',
            props.ordered ? 'ms-list--ordered' : 'ms-list--unordered',
            `ms-list--spacing-${props.spacing}`,
            props.tone && `ms-tone-${props.tone}`,
            props.tone && 'ms-list--toned',
            hasSwipe && 'ms-list--custom-marker',
          ),
        },
        slots.default
          ? slots.default()
          : props.items.map((text, idx) =>
              h(
                'li',
                { key: `${idx}-${text}`, class: 'ms-list__item' },
                hasSwipe
                  ? [
                      h(
                        SwipeAction,
                        {
                          leftActions: props.leftActions ?? [],
                          rightActions: props.rightActions ?? [],
                          onAction: (key: string) => emit('swipeAction', key, idx),
                        },
                        () => h('span', { class: 'ms-list__content' }, text),
                      ),
                    ]
                  : [h('span', { class: 'ms-list__content' }, text)],
              ),
            ),
      );
    };
  },
});

export const Prose = defineComponent({
  name: 'MsProse',
  props: {
    size: { type: String as PropType<'sm' | 'md' | 'lg'>, default: 'md' },
  },
  setup(props, { slots }) {
    return () =>
      h('article', { class: cx('ms-prose', `ms-prose--${props.size}`) }, slots.default?.());
  },
});

export const Marquee = defineComponent({
  name: 'MsMarquee',
  props: {
    items: { type: Array as PropType<ReadonlyArray<string>>, default: () => [] },
    pauseOnHover: { type: Boolean, default: true },
  },
  setup(props, { slots }) {
    return () =>
      h(
        'div',
        {
          class: cx(
            'ms-marquee',
            props.pauseOnHover && 'ms-marquee--pause-hover',
            'ms-marquee--gradient',
          ),
        },
        [
          h('div', { class: 'ms-marquee__track' }, [
            h(
              'div',
              { class: 'ms-marquee__group' },
              slots.default
                ? slots.default()
                : props.items.map((it) =>
                    h('span', { key: it, class: 'ms-badge ms-badge--soft ms-tone-primary' }, it),
                  ),
            ),
            h(
              'div',
              { class: 'ms-marquee__group', 'aria-hidden': 'true' },
              slots.default
                ? slots.default()
                : props.items.map((it) =>
                    h(
                      'span',
                      { key: `${it}-dup`, class: 'ms-badge ms-badge--soft ms-tone-primary' },
                      it,
                    ),
                  ),
            ),
          ]),
        ],
      );
  },
});

export const Toolbar = defineComponent({
  name: 'MsToolbar',
  props: {
    items: {
      type: Array as PropType<ReadonlyArray<{ id: string; label: string; active?: boolean }>>,
      default: () => [],
    },
    variant: { type: String as PropType<'outline' | 'solid'>, default: 'outline' },
  },
  emits: ['select'],
  setup(props, { emit, slots }) {
    const activeId = ref(props.items.find((i) => i.active)?.id ?? props.items[0]?.id ?? '');
    return () =>
      h(
        'div',
        { class: cx('ms-toolbar', `ms-toolbar--${props.variant}`), role: 'toolbar' },
        slots.default
          ? slots.default()
          : props.items.map((item) =>
              h(
                'button',
                {
                  key: item.id,
                  type: 'button',
                  class: cx(
                    'ms-toolbar__button',
                    activeId.value === item.id
                      ? 'ms-toolbar__button--soft'
                      : 'ms-toolbar__button--ghost',
                  ),
                  'aria-pressed': activeId.value === item.id,
                  onClick: () => {
                    activeId.value = item.id;
                    emit('select', item.id);
                  },
                },
                [h('span', { class: 'ms-toolbar__label' }, item.label)],
              ),
            ),
      );
  },
});

import { cx } from '@magic-scope/core';
import { defineComponent, h, type PropType, ref } from 'vue';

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
  },
  setup(props, { slots }) {
    return () =>
      h('div', { class: 'ms-scroll-area ms-scroll-area--vertical' }, [
        h(
          'div',
          {
            class: 'ms-scroll-area__viewport',
            style: { maxBlockSize: props.maxHeight, overflowY: 'auto' },
          },
          [h('div', { class: 'ms-scroll-area__content' }, slots.default?.())],
        ),
      ]);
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
  },
  setup(props, { slots }) {
    return () => {
      const tag = props.ordered ? 'ol' : 'ul';
      return h(
        tag,
        {
          class: cx(
            'ms-list',
            props.ordered ? 'ms-list--ordered' : 'ms-list--unordered',
            'ms-list--spacing-sm',
          ),
        },
        slots.default
          ? slots.default()
          : props.items.map((text, idx) =>
              h('li', { key: `${idx}-${text}`, class: 'ms-list__item' }, [
                h('span', { class: 'ms-list__content' }, text),
              ]),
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

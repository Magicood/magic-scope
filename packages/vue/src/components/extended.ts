import { cx } from '@magic-scope/core';
import { defineComponent, h, type PropType, ref } from 'vue';

export interface VueStepItem {
  title: string;
  description?: string | undefined;
  status?: 'wait' | 'process' | 'finish' | 'error' | undefined;
}

export const Steps = defineComponent({
  name: 'MsSteps',
  props: {
    items: { type: Array as PropType<ReadonlyArray<VueStepItem>>, default: () => [] },
    current: { type: Number, default: 0 },
    direction: { type: String as PropType<'horizontal' | 'vertical'>, default: 'horizontal' },
    labelPlacement: { type: String as PropType<'horizontal' | 'vertical'>, default: 'horizontal' },
    size: { type: String as PropType<'sm' | 'default'>, default: 'default' },
    progressDot: { type: Boolean, default: false },
    tone: { type: String, default: 'primary' },
  },
  emits: ['change'],
  setup(props, { emit }) {
    return () =>
      h(
        'div',
        {
          class: cx(
            'ms-steps',
            `ms-steps--${props.direction}`,
            `ms-steps--${props.size}`,
            props.progressDot && 'ms-steps--dot',
            props.direction === 'horizontal' &&
              props.labelPlacement === 'vertical' &&
              'ms-steps--label-vertical',
            `ms-tone-${props.tone}`,
          ),
        },
        [
          h(
            'ol',
            { class: 'ms-steps__list' },
            props.items.map((item, idx) => {
              const st =
                item.status ??
                (idx < props.current ? 'finish' : idx === props.current ? 'process' : 'wait');
              const tone = st === 'error' ? 'danger' : st === 'wait' ? 'neutral' : props.tone;
              const isLast = idx === props.items.length - 1;
              return h(
                'li',
                {
                  key: idx,
                  class: cx('ms-steps__item', `ms-steps__item--${st}`, 'ms-steps__item--clickable'),
                  'data-status': st,
                },
                [
                  h('div', { class: `ms-steps__rail ms-tone-${tone}` }, [
                    h(
                      'button',
                      {
                        type: 'button',
                        class: 'ms-steps__icon',
                        onClick: () => emit('change', idx),
                      },
                      h(
                        'span',
                        { class: 'ms-steps__icon-inner' },
                        props.progressDot ? undefined : st === 'finish' ? '✓' : String(idx + 1),
                      ),
                    ),
                    !isLast
                      ? h('span', {
                          class: cx('ms-steps__tail', st === 'finish' && 'ms-steps__tail--finish'),
                        })
                      : null,
                  ]),
                  h('div', { class: 'ms-steps__content' }, [
                    h('div', { class: 'ms-steps__title' }, item.title),
                    item.description
                      ? h('div', { class: 'ms-steps__description' }, item.description)
                      : null,
                  ]),
                ],
              );
            }),
          ),
        ],
      );
  },
});

export interface VueDescriptionItem {
  label: string;
  value: string;
  span?: number | undefined;
}

export const Descriptions = defineComponent({
  name: 'MsDescriptions',
  props: {
    title: { type: String, default: undefined },
    items: { type: Array as PropType<ReadonlyArray<VueDescriptionItem>>, default: () => [] },
    columns: { type: Number, default: 2 },
    bordered: { type: Boolean, default: true },
    layout: { type: String as PropType<'horizontal' | 'vertical'>, default: 'horizontal' },
    tone: { type: String, default: 'primary' },
  },
  setup(props) {
    return () =>
      h(
        'div',
        {
          class: cx(
            'ms-descriptions',
            `ms-descriptions--${props.layout}`,
            props.bordered && 'ms-descriptions--bordered',
            `ms-tone-${props.tone}`,
          ),
          style: { '--ms-desc-cols-base': String(props.columns) },
        },
        [
          props.title
            ? h('div', { class: 'ms-descriptions__header' }, [
                h('div', { class: 'ms-descriptions__title' }, props.title),
              ])
            : null,
          h('div', { class: 'ms-descriptions__body' }, [
            h(
              'div',
              { class: 'ms-descriptions__row' },
              props.items.map((it, idx) =>
                h(
                  'div',
                  {
                    key: idx,
                    class: 'ms-descriptions__cell',
                    style: it.span ? { '--ms-desc-span': String(it.span) } : undefined,
                  },
                  [
                    h('div', { class: 'ms-descriptions__label' }, [
                      h('span', { class: 'ms-descriptions__label-text' }, it.label),
                    ]),
                    h('div', { class: 'ms-descriptions__content' }, it.value),
                  ],
                ),
              ),
            ),
          ]),
        ],
      );
  },
});

export interface VueTimelineItem {
  title: string;
  time?: string | undefined;
  body?: string | undefined;
  tone?: string | undefined;
}

export const Timeline = defineComponent({
  name: 'MsTimeline',
  props: {
    items: { type: Array as PropType<ReadonlyArray<VueTimelineItem>>, default: () => [] },
  },
  setup(props) {
    return () =>
      h(
        'ol',
        { class: 'ms-timeline' },
        props.items.map((it, idx) =>
          h(
            'li',
            {
              key: idx,
              class: cx(
                'ms-timeline__item',
                it.tone && `ms-tone-${it.tone}`,
                it.tone && 'ms-timeline__item--toned',
              ),
            },
            [
              h('div', { class: 'ms-timeline__node' }, [
                h('span', { class: 'ms-timeline__dot' }),
                h('span', { class: 'ms-timeline__line' }),
              ]),
              h('div', { class: 'ms-timeline__content' }, [
                h('div', { class: 'ms-timeline__header' }, [
                  h('span', { class: 'ms-timeline__title' }, it.title),
                  it.time ? h('span', { class: 'ms-timeline__time' }, it.time) : null,
                ]),
                it.body ? h('div', { class: 'ms-timeline__body' }, it.body) : null,
              ]),
            ],
          ),
        ),
      );
  },
});

export const Result = defineComponent({
  name: 'MsResult',
  props: {
    status: {
      type: String as PropType<'success' | 'info' | 'warning' | 'error'>,
      default: 'success',
    },
    title: { type: String, required: true },
    subtitle: { type: String, default: undefined },
  },
  setup(props, { slots }) {
    const tone = props.status === 'error' ? 'danger' : props.status;
    return () =>
      h('section', { class: cx('ms-result', `ms-tone-${tone}`) }, [
        h('div', { class: 'ms-result__icon' }, props.status === 'success' ? '✓' : '!'),
        h('h3', { class: 'ms-result__title' }, props.title),
        props.subtitle ? h('p', { class: 'ms-result__subtitle' }, props.subtitle) : null,
        slots.default ? h('div', { class: 'ms-result__actions' }, slots.default()) : null,
      ]);
  },
});

export const Rate = defineComponent({
  name: 'MsRate',
  props: {
    modelValue: { type: Number, default: 4 },
    count: { type: Number, default: 5 },
    tone: { type: String, default: 'warning' },
  },
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    const val = ref(props.modelValue);
    return () =>
      h(
        'div',
        { class: cx('ms-rate', `ms-tone-${props.tone}`), role: 'radiogroup' },
        Array.from({ length: props.count }, (_, idx) => {
          const star = idx + 1;
          const active = star <= val.value;
          return h(
            'button',
            {
              key: star,
              type: 'button',
              class: cx('ms-rate__star', active && 'ms-rate__star--active'),
              'aria-label': `${star} 星`,
              onClick: () => {
                val.value = star;
                emit('update:modelValue', star);
              },
            },
            '★',
          );
        }),
      );
  },
});

export const Spin = defineComponent({
  name: 'MsSpin',
  props: {
    spinning: { type: Boolean, default: true },
    tip: { type: String, default: '加载中…' },
  },
  setup(props, { slots }) {
    return () =>
      h('div', { class: 'ms-spin' }, [
        h('div', { class: 'ms-spin__container' }, slots.default?.()),
        props.spinning
          ? h('div', { class: 'ms-spin__mask' }, [
              h('span', { class: 'ms-spinner ms-spinner--md ms-spinner--ring ms-tone-primary' }, [
                h('span', { class: 'ms-spinner__indicator' }),
                h('span', { class: 'ms-spinner__label' }, props.tip),
              ]),
            ])
          : null,
      ]);
  },
});

export const Text = defineComponent({
  name: 'MsText',
  props: {
    size: { type: String, default: 'base' },
    tone: { type: String, default: undefined },
    dimmed: { type: Boolean, default: false },
  },
  setup(props, { slots }) {
    return () =>
      h(
        'span',
        {
          class: cx(
            'ms-text',
            `ms-text--size-${props.size}`,
            props.tone && `ms-tone-${props.tone}`,
            props.tone && 'ms-text--toned',
            props.dimmed && 'ms-text--dimmed',
          ),
        },
        slots.default?.(),
      );
  },
});

export const Heading = defineComponent({
  name: 'MsHeading',
  props: {
    level: { type: Number as PropType<1 | 2 | 3 | 4>, default: 2 },
  },
  setup(props, { slots }) {
    return () =>
      h(
        `h${props.level}`,
        { class: cx('ms-heading', `ms-heading--h${props.level}`) },
        slots.default?.(),
      );
  },
});

export const Paragraph = defineComponent({
  name: 'MsParagraph',
  props: {
    dimmed: { type: Boolean, default: false },
  },
  setup(props, { slots }) {
    return () =>
      h(
        'p',
        { class: cx('ms-paragraph', props.dimmed && 'ms-paragraph--dimmed') },
        slots.default?.(),
      );
  },
});

export const Code = defineComponent({
  name: 'MsCode',
  setup(_, { slots }) {
    return () => h('code', { class: 'ms-code' }, slots.default?.());
  },
});

export const Blockquote = defineComponent({
  name: 'MsBlockquote',
  props: { tone: { type: String, default: 'primary' } },
  setup(props, { slots }) {
    return () =>
      h('blockquote', { class: cx('ms-blockquote', `ms-tone-${props.tone}`) }, slots.default?.());
  },
});

export const Mark = defineComponent({
  name: 'MsMark',
  props: { tone: { type: String, default: 'primary' } },
  setup(props, { slots }) {
    return () => h('mark', { class: cx('ms-mark', `ms-tone-${props.tone}`) }, slots.default?.());
  },
});

export const Label = defineComponent({
  name: 'MsLabel',
  props: { required: { type: Boolean, default: false } },
  setup(props, { slots }) {
    return () =>
      h(
        'label',
        { class: cx('ms-label', props.required && 'ms-label--required') },
        slots.default?.(),
      );
  },
});

export const Stack = defineComponent({
  name: 'MsStack',
  props: {
    direction: { type: String as PropType<'vertical' | 'horizontal'>, default: 'vertical' },
    gap: { type: String, default: 'var(--ms-space-3)' },
  },
  setup(props, { slots }) {
    return () =>
      h(
        'div',
        {
          class: cx('ms-stack', `ms-stack--${props.direction}`),
          style: { gap: props.gap },
        },
        slots.default?.(),
      );
  },
});

export const Flex = defineComponent({
  name: 'MsFlex',
  props: { gap: { type: String, default: 'var(--ms-space-3)' } },
  setup(props, { slots }) {
    return () => h('div', { class: 'ms-flex', style: { gap: props.gap } }, slots.default?.());
  },
});

export const Collapsible = defineComponent({
  name: 'MsCollapsible',
  props: {
    title: { type: String, default: '展开内容' },
    defaultOpen: { type: Boolean, default: false },
  },
  setup(props, { slots }) {
    const open = ref(props.defaultOpen);
    return () =>
      h('div', { class: 'ms-collapsible', 'data-open': open.value ? '' : undefined }, [
        h(
          'button',
          {
            type: 'button',
            class: 'ms-collapsible__trigger',
            'aria-expanded': open.value,
            onClick: () => {
              open.value = !open.value;
            },
          },
          props.title,
        ),
        open.value ? h('div', { class: 'ms-collapsible__content' }, slots.default?.()) : null,
      ]);
  },
});

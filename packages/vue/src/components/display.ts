import { cx, getInitials } from '@magic-scope/core';
import { defineComponent, h, type PropType, ref } from 'vue';
import { useMessages } from '../i18n';

export type DisplayTone =
  | 'primary'
  | 'accent'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'neutral';

/** Card —— 极光工艺卡片容器（支持 elevated / outline、密度内边距、interactive 与 tone）。 */
export const Card = defineComponent({
  name: 'MsCard',
  props: {
    variant: { type: String as PropType<'elevated' | 'outline'>, default: 'elevated' },
    padding: { type: String as PropType<'none' | 'sm' | 'md' | 'lg'>, default: 'md' },
    tone: { type: String as PropType<DisplayTone>, default: 'neutral' },
    interactive: { type: Boolean, default: false },
    spotlight: { type: Boolean, default: false },
    tilt: { type: Boolean, default: false },
    as: { type: String, default: 'div' },
  },
  setup(props, { slots, attrs }) {
    return () =>
      h(
        props.as,
        {
          ...attrs,
          tabindex: props.interactive ? 0 : attrs.tabindex,
          class: [
            cx(
              'ms-card',
              `ms-card--${props.variant}`,
              `ms-card--pad-${props.padding}`,
              `ms-tone-${props.tone}`,
              props.interactive && 'ms-card--interactive',
              props.spotlight && 'ms-card--spotlight',
              props.tilt && 'ms-card--tilt',
            ),
            attrs.class,
          ],
          onPointermove: (e: PointerEvent) => {
            if (!props.spotlight && !props.tilt) return;
            const el = e.currentTarget as HTMLElement | null;
            if (!el) return;
            const rect = el.getBoundingClientRect();
            if (rect.width <= 0 || rect.height <= 0) return;
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            if (props.spotlight) {
              el.style.setProperty('--ms-mx', `${x.toFixed(0)}px`);
              el.style.setProperty('--ms-my', `${y.toFixed(0)}px`);
            }
            if (props.tilt) {
              el.style.setProperty(
                '--ms-tilt-x',
                `${(-(y / rect.height - 0.5) * 10).toFixed(2)}deg`,
              );
              el.style.setProperty('--ms-tilt-y', `${((x / rect.width - 0.5) * 12).toFixed(2)}deg`);
            }
          },
          onPointerleave: (e: PointerEvent) => {
            if (!props.tilt) return;
            const el = e.currentTarget as HTMLElement | null;
            if (!el) return;
            el.style.setProperty('--ms-tilt-x', '0deg');
            el.style.setProperty('--ms-tilt-y', '0deg');
          },
        },
        slots.default?.(),
      );
  },
});

export const CardHeader = defineComponent({
  name: 'MsCardHeader',
  setup(_, { slots, attrs }) {
    return () =>
      h('div', { ...attrs, class: ['ms-card__header', attrs.class] }, [
        h('div', { class: 'ms-card__header-content' }, slots.default?.()),
        slots.action ? h('div', { class: 'ms-card__header-action' }, slots.action()) : null,
      ]);
  },
});

export const CardTitle = defineComponent({
  name: 'MsCardTitle',
  props: {
    subtitle: { type: String, default: undefined },
  },
  setup(props, { slots, attrs }) {
    return () =>
      h('div', { ...attrs, class: ['ms-card__title-group', attrs.class] }, [
        h('h3', { class: 'ms-card__title' }, slots.default?.()),
        props.subtitle || slots.subtitle
          ? h('p', { class: 'ms-card__subtitle' }, slots.subtitle?.() ?? props.subtitle)
          : null,
      ]);
  },
});

export const CardBody = defineComponent({
  name: 'MsCardBody',
  setup(_, { slots, attrs }) {
    return () => h('div', { ...attrs, class: ['ms-card__body', attrs.class] }, slots.default?.());
  },
});

export const CardFooter = defineComponent({
  name: 'MsCardFooter',
  props: {
    align: { type: String as PropType<'start' | 'between' | 'end'>, default: 'end' },
  },
  setup(props, { slots, attrs }) {
    return () =>
      h(
        'div',
        {
          ...attrs,
          class: [cx('ms-card__footer', `ms-card__footer--${props.align}`), attrs.class],
        },
        slots.default?.(),
      );
  },
});

/** Badge —— 状态/数字/圆点徽标。 */
export const Badge = defineComponent({
  name: 'MsBadge',
  props: {
    variant: { type: String as PropType<'solid' | 'soft' | 'outline' | 'glow'>, default: 'soft' },
    tone: { type: String as PropType<DisplayTone>, default: 'primary' },
    size: { type: String as PropType<'sm' | 'md'>, default: 'md' },
    dot: { type: Boolean, default: false },
    count: { type: Number, default: undefined },
    max: { type: Number, default: 99 },
    pulse: { type: Boolean, default: false },
  },
  setup(props, { slots, attrs }) {
    return () => {
      const displayCount =
        props.count !== undefined
          ? props.count > props.max
            ? `${props.max}+`
            : String(props.count)
          : null;
      return h(
        'span',
        {
          ...attrs,
          class: [
            cx(
              'ms-badge',
              `ms-badge--${props.variant}`,
              `ms-tone-${props.tone}`,
              props.size === 'sm' && 'ms-badge--sm',
              props.dot && 'ms-badge--dot',
              props.count !== undefined && 'ms-badge--count',
              props.pulse && 'ms-badge--pulse',
            ),
            attrs.class,
          ],
        },
        props.dot
          ? []
          : [
              slots.icon
                ? h('span', { class: 'ms-badge__icon', 'aria-hidden': 'true' }, slots.icon())
                : null,
              h('span', { class: 'ms-badge__label' }, displayCount ?? slots.default?.()),
            ],
      );
    };
  },
});

/** Tag —— 标签（支持可关闭、可选中过滤、6 语义色调）。 */
export const Tag = defineComponent({
  name: 'MsTag',
  props: {
    variant: { type: String as PropType<'soft' | 'solid' | 'outline'>, default: 'soft' },
    tone: { type: String as PropType<DisplayTone>, default: 'primary' },
    size: { type: String as PropType<'sm' | 'md'>, default: 'md' },
    closable: { type: Boolean, default: false },
    checkable: { type: Boolean, default: false },
    selected: { type: Boolean, default: false },
  },
  emits: ['close', 'update:selected', 'change'],
  setup(props, { slots, emit, attrs }) {
    const t = useMessages();
    return () =>
      h(
        'span',
        {
          ...attrs,
          role: props.checkable ? 'button' : attrs.role,
          tabindex: props.checkable ? 0 : attrs.tabindex,
          'aria-pressed': props.checkable ? props.selected : undefined,
          class: [
            cx(
              'ms-tag',
              `ms-tag--${props.variant}`,
              `ms-tag--${props.size}`,
              `ms-tone-${props.tone}`,
              props.closable && 'ms-tag--closable',
              props.checkable && 'ms-tag--checkable',
              props.selected && 'ms-tag--selected',
            ),
            attrs.class,
          ],
          onClick: props.checkable
            ? () => {
                const next = !props.selected;
                emit('update:selected', next);
                emit('change', next);
              }
            : undefined,
        },
        [
          slots.icon
            ? h('span', { class: 'ms-tag__icon', 'aria-hidden': 'true' }, slots.icon())
            : null,
          h('span', { class: 'ms-tag__label' }, slots.default?.()),
          props.closable
            ? h(
                'button',
                {
                  type: 'button',
                  class: 'ms-tag__close',
                  'aria-label': t('tag.remove'),
                  onClick: (e: MouseEvent) => {
                    e.stopPropagation();
                    emit('close');
                  },
                },
                '×',
              )
            : null,
        ],
      );
  },
});

/** Avatar —— 头像（图片降级首字母、状态点、圆/方形状）。 */
export const Avatar = defineComponent({
  name: 'MsAvatar',
  props: {
    src: { type: String, default: undefined },
    alt: { type: String, default: '' },
    name: { type: String, default: '' },
    size: { type: String as PropType<'sm' | 'md' | 'lg'>, default: 'md' },
    shape: { type: String as PropType<'circle' | 'rounded' | 'square'>, default: 'circle' },
    tone: { type: String as PropType<DisplayTone>, default: 'primary' },
    status: {
      type: String as PropType<'online' | 'offline' | 'busy' | 'away'>,
      default: undefined,
    },
    ring: { type: Boolean, default: false },
  },
  setup(props, { attrs }) {
    const failed = ref(false);
    const t = useMessages();
    const statusTone: Record<string, string> = {
      online: 'ms-tone-success',
      offline: 'ms-tone-neutral',
      busy: 'ms-tone-danger',
      away: 'ms-tone-warning',
    };
    const statusKey: Record<
      string,
      'avatar.status.online' | 'avatar.status.offline' | 'avatar.status.busy' | 'avatar.status.away'
    > = {
      online: 'avatar.status.online',
      offline: 'avatar.status.offline',
      busy: 'avatar.status.busy',
      away: 'avatar.status.away',
    };

    return () => {
      const showImg = Boolean(props.src) && !failed.value;
      const initials = getInitials(props.name || props.alt);
      return h(
        'span',
        {
          ...attrs,
          role: 'img',
          'aria-label': props.alt || props.name || undefined,
          class: [
            cx(
              'ms-avatar',
              `ms-avatar--${props.size}`,
              `ms-avatar--${props.shape}`,
              `ms-tone-${props.tone}`,
              !showImg && 'ms-avatar--fallback',
              props.ring && 'ms-avatar--ring',
            ),
            attrs.class,
          ],
        },
        [
          showImg
            ? h('img', {
                class: 'ms-avatar__img',
                src: props.src,
                alt: props.alt || props.name,
                onError: () => {
                  failed.value = true;
                },
              })
            : h('span', { class: 'ms-avatar__initials', 'aria-hidden': 'true' }, initials || '?'),
          props.status
            ? h('span', {
                class: cx('ms-avatar__status', statusTone[props.status]),
                title: t(statusKey[props.status] ?? 'avatar.status.online'),
                'aria-label': t(statusKey[props.status] ?? 'avatar.status.online'),
              })
            : null,
        ],
      );
    };
  },
});

/** Kbd —— 键盘快捷键键帽（支持单键或 `keys` 组合键）。 */
export const Kbd = defineComponent({
  name: 'MsKbd',
  props: {
    keys: { type: Array as PropType<string[]>, default: undefined },
    separator: { type: String, default: '+' },
    size: { type: String as PropType<'sm' | 'md' | 'lg'>, default: 'md' },
    tone: { type: String as PropType<DisplayTone>, default: 'neutral' },
  },
  setup(props, { slots, attrs }) {
    return () => {
      const isCombo = Boolean(props.keys && props.keys.length > 0);
      return h(
        'kbd',
        {
          ...attrs,
          class: [
            cx(
              'ms-kbd',
              `ms-kbd--${props.size}`,
              `ms-tone-${props.tone}`,
              isCombo && 'ms-kbd--combo',
            ),
            attrs.class,
          ],
        },
        isCombo && props.keys
          ? props.keys.flatMap((k, i) => [
              i > 0 ? h('span', { key: `sep-${i}`, class: 'ms-kbd__sep' }, props.separator) : null,
              h('span', { key: `k-${i}`, class: 'ms-kbd__key' }, k),
            ])
          : slots.default?.(),
      );
    };
  },
});

/** Empty —— 空状态占位。 */
export const Empty = defineComponent({
  name: 'MsEmpty',
  props: {
    description: { type: String, default: undefined },
    size: { type: String as PropType<'sm' | 'md' | 'lg'>, default: 'md' },
  },
  setup(props, { slots, attrs }) {
    const t = useMessages();
    return () =>
      h('div', { ...attrs, class: [cx('ms-empty', `ms-empty--${props.size}`), attrs.class] }, [
        h('div', { class: 'ms-empty__image', 'aria-hidden': 'true' }, [
          slots.icon?.() ??
            h(
              'svg',
              { class: 'ms-empty__svg', viewBox: '0 0 64 48', width: 64, height: 48, fill: 'none' },
              [
                h('rect', {
                  x: 8,
                  y: 10,
                  width: 48,
                  height: 30,
                  rx: 6,
                  stroke: 'currentColor',
                  'stroke-width': 1.5,
                  opacity: 0.45,
                }),
                h('path', {
                  d: 'M18 22h28M18 30h18',
                  stroke: 'currentColor',
                  'stroke-width': 1.5,
                  'stroke-linecap': 'round',
                  opacity: 0.35,
                }),
              ],
            ),
        ]),
        h('p', { class: 'ms-empty__description' }, props.description ?? t('empty.description')),
        slots.default ? h('div', { class: 'ms-empty__footer' }, slots.default()) : null,
      ]);
  },
});

/** Statistic —— 关键指标数值展示（含等宽数字、前后缀与趋势标识）。 */
export const Statistic = defineComponent({
  name: 'MsStatistic',
  props: {
    title: { type: String, default: undefined },
    value: { type: [String, Number], required: true },
    prefix: { type: String, default: undefined },
    suffix: { type: String, default: undefined },
    trend: { type: String as PropType<'up' | 'down'>, default: undefined },
    delta: { type: String, default: undefined },
    tone: { type: String as PropType<DisplayTone>, default: 'primary' },
    size: { type: String as PropType<'sm' | 'md' | 'lg'>, default: 'md' },
  },
  setup(props, { attrs }) {
    return () =>
      h(
        'div',
        {
          ...attrs,
          class: [
            cx('ms-statistic', `ms-statistic--${props.size}`, `ms-tone-${props.tone}`),
            attrs.class,
          ],
        },
        [
          props.title ? h('div', { class: 'ms-statistic__title' }, props.title) : null,
          h('div', { class: 'ms-statistic__value' }, [
            props.prefix ? h('span', { class: 'ms-statistic__prefix' }, props.prefix) : null,
            h('span', { class: 'ms-statistic__number' }, String(props.value)),
            props.suffix ? h('span', { class: 'ms-statistic__suffix' }, props.suffix) : null,
          ]),
          props.trend || props.delta
            ? h(
                'div',
                {
                  class: cx(
                    'ms-statistic__trend',
                    props.trend === 'up' && 'ms-statistic__trend-up',
                    props.trend === 'down' && 'ms-statistic__trend-down',
                  ),
                },
                [
                  props.trend
                    ? h(
                        'span',
                        { class: 'ms-statistic__trend-icon', 'aria-hidden': 'true' },
                        props.trend === 'up' ? '↑' : '↓',
                      )
                    : null,
                  props.delta ? h('span', null, props.delta) : null,
                ],
              )
            : null,
        ],
      );
  },
});

/** Divider —— 水平 / 垂直分隔线（支持标签文字与虚线）。 */
export const Divider = defineComponent({
  name: 'MsDivider',
  props: {
    orientation: { type: String as PropType<'horizontal' | 'vertical'>, default: 'horizontal' },
    label: { type: String, default: undefined },
    align: { type: String as PropType<'start' | 'center' | 'end'>, default: 'center' },
    dashed: { type: Boolean, default: false },
    tone: { type: String as PropType<DisplayTone>, default: 'neutral' },
  },
  setup(props, { slots, attrs }) {
    return () => {
      const hasLabel = Boolean(props.label || slots.default);
      return h(
        'div',
        {
          ...attrs,
          role: 'separator',
          'aria-orientation': props.orientation,
          class: [
            cx(
              'ms-divider',
              `ms-divider--${props.orientation}`,
              `ms-tone-${props.tone}`,
              hasLabel && 'ms-divider--labeled',
              props.align === 'start' && 'ms-divider--align-start',
              props.align === 'end' && 'ms-divider--align-end',
              props.dashed && 'ms-divider--dashed',
            ),
            attrs.class,
          ],
        },
        hasLabel
          ? [
              h('span', { class: 'ms-divider__line', 'aria-hidden': 'true' }),
              h('span', { class: 'ms-divider__content' }, slots.default?.() ?? props.label),
              h('span', { class: 'ms-divider__line', 'aria-hidden': 'true' }),
            ]
          : [],
      );
    };
  },
});

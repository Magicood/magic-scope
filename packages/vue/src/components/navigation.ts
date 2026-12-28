import {
  buildRange,
  buildRenderEntries,
  clampPage,
  createAccordionMachine,
  createDisclosure,
  createTabsMachine,
  cx,
  measureIndicatorRect,
  nextId,
  type Placement,
  resolvePlacement,
  togglePopoverSafe,
} from '@magic-scope/core';
import {
  defineComponent,
  h,
  nextTick,
  onBeforeUnmount,
  onMounted,
  type PropType,
  ref,
  watch,
} from 'vue';
import { useCoreStore } from '../composables/useCoreStore';
import { useMessages } from '../i18n';

export type NavTone = 'primary' | 'accent' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';

export interface VueTabItem {
  value: string;
  label: string;
  content?: string | undefined;
  disabled?: boolean | undefined;
  badge?: string | number | undefined;
}

/** Tabs —— 标签页（基于 `@magic-scope/core` createTabsMachine + 滑块指示条测量）。 */
export const Tabs = defineComponent({
  name: 'MsTabs',
  props: {
    modelValue: { type: String, default: undefined },
    defaultValue: { type: String, default: undefined },
    items: { type: Array as PropType<VueTabItem[]>, required: true },
    variant: { type: String as PropType<'underline' | 'pill'>, default: 'underline' },
    orientation: { type: String as PropType<'horizontal' | 'vertical'>, default: 'horizontal' },
    size: { type: String as PropType<'sm' | 'md' | 'lg'>, default: 'md' },
    tone: { type: String as PropType<NavTone>, default: 'primary' },
  },
  emits: ['update:modelValue', 'change'],
  setup(props, { slots, emit, attrs }) {
    const idBase = nextId('ms-tabs');
    const tabRefs = ref<Array<HTMLButtonElement | null>>([]);
    const indPos = ref(0);
    const indSize = ref(0);

    const machine = createTabsMachine({
      items: props.items,
      value: props.modelValue,
      defaultValue: props.defaultValue,
      orientation: props.orientation,
      idBase,
      onChange: (val) => {
        emit('update:modelValue', val);
        emit('change', val);
      },
    });
    const state = useCoreStore(machine);

    const syncIndicator = () => {
      const el = tabRefs.value[state.value.selectedIndex] ?? null;
      const rect = measureIndicatorRect(el, props.orientation);
      if (rect) {
        indPos.value = rect.pos;
        indSize.value = rect.size;
      }
    };

    watch(
      () => [props.items, props.modelValue, props.orientation] as const,
      ([items, value, orientation]) => {
        machine.updateConfig({ items, value, orientation });
        void nextTick(syncIndicator);
      },
    );
    watch(
      () => state.value.selectedIndex,
      () => void nextTick(syncIndicator),
    );
    onMounted(() => void nextTick(syncIndicator));

    return () => {
      const s = state.value;
      const listProps = machine.getTabListProps();
      return h(
        'div',
        {
          ...attrs,
          class: [
            cx(
              'ms-tabs',
              `ms-tabs--${props.variant}`,
              `ms-tabs--${props.size}`,
              `ms-tone-${props.tone}`,
              props.orientation === 'vertical' && 'ms-tabs--vertical',
            ),
            attrs.class,
          ],
        },
        [
          h(
            'div',
            {
              ...listProps,
              class: 'ms-tabs__list',
              style: {
                '--ms-tabs-ind-pos': `${indPos.value}px`,
                '--ms-tabs-ind-size': `${indSize.value}px`,
              },
            },
            [
              h('span', { class: 'ms-tabs__indicator', 'aria-hidden': 'true' }),
              ...props.items.map((item, idx) => {
                const tp = machine.getTabProps(item, idx);
                return h(
                  'button',
                  {
                    key: item.value,
                    ref: (el) => {
                      tabRefs.value[idx] = el as HTMLButtonElement | null;
                    },
                    type: 'button',
                    ...tp,
                    disabled: Boolean(item.disabled),
                    class: cx(
                      'ms-tabs__tab',
                      tp['aria-selected'] && 'ms-tabs__tab--selected',
                      item.disabled && 'ms-tabs__tab--disabled',
                    ),
                    onClick: () => machine.select(item.value),
                    onKeydown: (e: KeyboardEvent) => {
                      const intent = machine.onKeyDown(idx, e.key);
                      if (intent) {
                        e.preventDefault();
                        tabRefs.value[intent.activateIndex]?.focus();
                      }
                    },
                  },
                  [
                    h('span', { class: 'ms-tabs__label' }, item.label),
                    item.badge !== undefined
                      ? h('span', { class: 'ms-tabs__badge' }, String(item.badge))
                      : null,
                  ],
                );
              }),
            ],
          ),
          ...props.items.map((item) => {
            const pp = machine.getTabPanelProps(item.value);
            if (pp.hidden) return null;
            return h(
              'div',
              { key: item.value, ...pp, class: 'ms-tabs__panel' },
              slots[`panel-${item.value}`]?.({ item }) ??
                slots.panel?.({ item, active: s.selected }) ??
                item.content ??
                undefined,
            );
          }),
        ],
      );
    };
  },
});

export interface VueAccordionItem {
  value: string;
  title: string;
  content?: string | undefined;
  disabled?: boolean | undefined;
}

/** Accordion —— 折叠手风琴（基于 `@magic-scope/core` createAccordionMachine）。 */
export const Accordion = defineComponent({
  name: 'MsAccordion',
  props: {
    modelValue: { type: Array as PropType<string[]>, default: undefined },
    defaultValue: { type: Array as PropType<string[]>, default: () => [] },
    items: { type: Array as PropType<VueAccordionItem[]>, required: true },
    type: { type: String as PropType<'single' | 'multiple'>, default: 'single' },
    collapsible: { type: Boolean, default: true },
    tone: { type: String as PropType<NavTone>, default: 'primary' },
  },
  emits: ['update:modelValue', 'change'],
  setup(props, { slots, emit, attrs }) {
    const idBase = nextId('ms-acc');
    const triggerRefs = ref<Array<HTMLButtonElement | null>>([]);
    const machine = createAccordionMachine({
      items: props.items,
      type: props.type,
      collapsible: props.collapsible,
      value: props.modelValue,
      defaultValue: props.defaultValue,
      idBase,
      onChange: (next) => {
        emit('update:modelValue', next);
        emit('change', next);
      },
    });
    const state = useCoreStore(machine);

    watch(
      () => [props.items, props.modelValue, props.type, props.collapsible] as const,
      ([items, value, type, collapsible]) =>
        machine.updateConfig({ items, value, type, collapsible }),
    );

    return () => {
      const openSet = new Set(state.value.openValues);
      return h(
        'div',
        { ...attrs, class: [cx('ms-accordion', `ms-tone-${props.tone}`), attrs.class] },
        props.items.map((item, idx) => {
          const isOpen = openSet.has(item.value);
          const tp = machine.getTriggerProps(item.value, Boolean(item.disabled));
          const pp = machine.getPanelProps(item.value);
          return h(
            'div',
            {
              key: item.value,
              class: cx(
                'ms-accordion__item',
                isOpen && 'ms-accordion__item--open',
                item.disabled && 'ms-accordion__item--disabled',
              ),
            },
            [
              h('h3', { class: 'ms-accordion__heading' }, [
                h(
                  'button',
                  {
                    ref: (el) => {
                      triggerRefs.value[idx] = el as HTMLButtonElement | null;
                    },
                    type: 'button',
                    ...tp,
                    class: 'ms-accordion__trigger',
                    onClick: () => machine.toggle(item.value),
                    onKeydown: (e: KeyboardEvent) => {
                      const intent = machine.onKeyDown(idx, e.key);
                      if (intent) {
                        e.preventDefault();
                        triggerRefs.value[intent.focusIndex]?.focus();
                      }
                    },
                  },
                  [
                    h('span', { class: 'ms-accordion__icon', 'aria-hidden': 'true' }),
                    h('span', { class: 'ms-accordion__title' }, item.title),
                  ],
                ),
              ]),
              h('div', { ...pp, class: 'ms-accordion__panel', inert: !isOpen || undefined }, [
                h('div', { class: 'ms-accordion__panel-inner' }, [
                  h(
                    'div',
                    { class: 'ms-accordion__content' },
                    slots[`item-${item.value}`]?.({ item }) ?? item.content ?? undefined,
                  ),
                ]),
              ]),
            ],
          );
        }),
      );
    };
  },
});

export interface VueBreadcrumbItem {
  label: string;
  href?: string | undefined;
}

/** Breadcrumb —— 面包屑导航（支持折叠展开，由 `@magic-scope/core` buildRenderEntries 驱动）。 */
export const Breadcrumb = defineComponent({
  name: 'MsBreadcrumb',
  props: {
    items: { type: Array as PropType<VueBreadcrumbItem[]>, required: true },
    separator: { type: String, default: '/' },
    maxItems: { type: Number, default: undefined },
  },
  emits: ['select'],
  setup(props, { emit, attrs }) {
    const t = useMessages();
    const expanded = ref(false);
    return () => {
      const entries = buildRenderEntries(props.items, { maxItems: props.maxItems }, expanded.value);
      return h(
        'nav',
        { ...attrs, 'aria-label': t('breadcrumb.nav'), class: ['ms-breadcrumb', attrs.class] },
        [
          h(
            'ol',
            { class: 'ms-breadcrumb__list' },
            entries.map((entry, idx) => {
              const isLast = idx === entries.length - 1;
              const sep =
                idx > 0
                  ? h(
                      'span',
                      { class: 'ms-breadcrumb__separator', 'aria-hidden': 'true' },
                      props.separator,
                    )
                  : null;
              if (entry.ellipsis) {
                return h(
                  'li',
                  {
                    key: `ellipsis-${idx}`,
                    class: 'ms-breadcrumb__item ms-breadcrumb__item--collapse',
                  },
                  [
                    sep,
                    h(
                      'button',
                      {
                        type: 'button',
                        class: 'ms-breadcrumb__ellipsis',
                        'aria-label': t('breadcrumb.expand', {
                          count: entry.collapsed?.length ?? 0,
                        }),
                        onClick: () => {
                          expanded.value = true;
                        },
                      },
                      '…',
                    ),
                  ],
                );
              }
              const item = entry.item;
              if (!item) return null;
              return h('li', { key: `${item.label}-${idx}`, class: 'ms-breadcrumb__item' }, [
                sep,
                isLast
                  ? h(
                      'span',
                      { class: 'ms-breadcrumb__current', 'aria-current': 'page' },
                      item.label,
                    )
                  : item.href
                    ? h(
                        'a',
                        {
                          class: 'ms-breadcrumb__link',
                          href: item.href,
                          onClick: () => emit('select', item, entry.index),
                        },
                        item.label,
                      )
                    : h('span', { class: 'ms-breadcrumb__text' }, item.label),
              ]);
            }),
          ),
        ],
      );
    };
  },
});

/** Pagination —— 分页器（基于 `@magic-scope/core` buildRange + clampPage）。 */
export const Pagination = defineComponent({
  name: 'MsPagination',
  props: {
    modelValue: { type: Number, default: undefined },
    defaultPage: { type: Number, default: 1 },
    total: { type: Number, required: true },
    siblingCount: { type: Number, default: 1 },
    size: { type: String as PropType<'sm' | 'md' | 'lg'>, default: 'md' },
    tone: { type: String as PropType<NavTone>, default: 'primary' },
  },
  emits: ['update:modelValue', 'change'],
  setup(props, { emit, attrs }) {
    const t = useMessages();
    const internal = ref(props.defaultPage);
    const current = () =>
      clampPage(props.modelValue !== undefined ? props.modelValue : internal.value, props.total);

    const goTo = (p: number) => {
      const next = clampPage(p, props.total);
      if (next === current()) return;
      if (props.modelValue === undefined) internal.value = next;
      emit('update:modelValue', next);
      emit('change', next);
    };

    return () => {
      const page = current();
      const range = buildRange(page, props.total, props.siblingCount);
      return h(
        'nav',
        {
          ...attrs,
          'aria-label': t('pagination.nav'),
          class: [
            cx(
              'ms-pagination',
              props.size !== 'md' && `ms-pagination--${props.size}`,
              `ms-tone-${props.tone}`,
            ),
            attrs.class,
          ],
        },
        [
          h('ul', { class: 'ms-pagination__list' }, [
            h('li', { class: 'ms-pagination__item' }, [
              h(
                'button',
                {
                  type: 'button',
                  class: 'ms-pagination__btn',
                  disabled: page <= 1,
                  'aria-label': t('pagination.prev'),
                  onClick: () => goTo(page - 1),
                },
                '‹',
              ),
            ]),
            ...range.map((item) =>
              typeof item === 'number'
                ? h('li', { key: `p-${item}`, class: 'ms-pagination__item' }, [
                    h(
                      'button',
                      {
                        type: 'button',
                        class: cx(
                          'ms-pagination__btn',
                          item === page && 'ms-pagination__btn--current',
                        ),
                        'aria-label': t('pagination.page', { page: item }),
                        'aria-current': item === page ? 'page' : undefined,
                        onClick: () => goTo(item),
                      },
                      String(item),
                    ),
                  ])
                : h('li', { key: item, class: 'ms-pagination__item' }, [
                    h('span', { class: 'ms-pagination__ellipsis', 'aria-hidden': 'true' }, '…'),
                  ]),
            ),
            h('li', { class: 'ms-pagination__item' }, [
              h(
                'button',
                {
                  type: 'button',
                  class: 'ms-pagination__btn',
                  disabled: page >= props.total,
                  'aria-label': t('pagination.next'),
                  onClick: () => goTo(page + 1),
                },
                '›',
              ),
            ]),
          ]),
        ],
      );
    };
  },
});

export interface VueSegmentedOption {
  value: string;
  label: string;
  disabled?: boolean | undefined;
}

/** Segmented —— 分段控制器（带平滑物理滑块指示条 + `v-model`）。 */
export const Segmented = defineComponent({
  name: 'MsSegmented',
  props: {
    modelValue: { type: String, default: undefined },
    defaultValue: { type: String, default: undefined },
    options: { type: Array as PropType<VueSegmentedOption[]>, required: true },
    size: { type: String as PropType<'sm' | 'md' | 'lg'>, default: 'md' },
    tone: { type: String as PropType<NavTone>, default: 'primary' },
    block: { type: Boolean, default: false },
    vertical: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
  },
  emits: ['update:modelValue', 'change'],
  setup(props, { emit, attrs }) {
    const t = useMessages();
    const internal = ref(props.defaultValue ?? props.options[0]?.value ?? '');
    const btnRefs = ref<Array<HTMLButtonElement | null>>([]);
    const ind = ref({ x: 0, y: 0, w: 0, h: 0, visible: false });

    const current = () => (props.modelValue !== undefined ? props.modelValue : internal.value);

    const measure = () => {
      const idx = props.options.findIndex((o) => o.value === current());
      const rect = measureIndicatorRect(btnRefs.value[idx] ?? null);
      if (rect && rect.w > 0) {
        ind.value = { x: rect.x, y: rect.y, w: rect.w, h: rect.h, visible: true };
      }
    };

    onMounted(() => void nextTick(measure));
    watch(
      () => [props.modelValue, internal.value, props.options],
      () => void nextTick(measure),
    );

    return () => {
      const val = current();
      return h(
        'div',
        {
          ...attrs,
          role: 'radiogroup',
          'aria-label': t('segmented.label'),
          class: [
            cx(
              'ms-segmented',
              props.size !== 'md' && `ms-segmented--${props.size}`,
              `ms-tone-${props.tone}`,
              props.block && 'ms-segmented--block',
              props.vertical && 'ms-segmented--vertical',
              props.disabled && 'ms-segmented--disabled',
            ),
            attrs.class,
          ],
          style: {
            '--ms-segmented-x': `${ind.value.x}px`,
            '--ms-segmented-y': `${ind.value.y}px`,
            '--ms-segmented-w': `${ind.value.w}px`,
            '--ms-segmented-h': `${ind.value.h}px`,
          },
        },
        [
          h('span', {
            class: 'ms-segmented__indicator',
            'data-visible': ind.value.visible ? '' : undefined,
            'aria-hidden': 'true',
          }),
          ...props.options.map((opt, idx) => {
            const selected = opt.value === val;
            const isDisabled = props.disabled || Boolean(opt.disabled);
            return h(
              'button',
              {
                key: opt.value,
                ref: (el) => {
                  btnRefs.value[idx] = el as HTMLButtonElement | null;
                },
                type: 'button',
                role: 'radio',
                'aria-checked': selected,
                'data-selected': selected ? '' : undefined,
                disabled: isDisabled,
                class: cx(
                  'ms-segmented__item',
                  selected && 'ms-segmented__item--selected',
                  isDisabled && 'ms-segmented__item--disabled',
                ),
                onClick: () => {
                  if (isDisabled || selected) return;
                  if (props.modelValue === undefined) internal.value = opt.value;
                  emit('update:modelValue', opt.value);
                  emit('change', opt.value);
                },
              },
              [
                h('span', { class: 'ms-segmented__inner' }, [
                  h('span', { class: 'ms-segmented__label' }, opt.label),
                ]),
              ],
            );
          }),
        ],
      );
    };
  },
});

/** Tooltip —— 提示气泡（基于 CSS Anchor Positioning + Popover API + `@magic-scope/core`）。 */
export const Tooltip = defineComponent({
  name: 'MsTooltip',
  props: {
    content: { type: String, required: true },
    placement: { type: String as PropType<Placement>, default: 'top' },
    tone: { type: String as PropType<NavTone>, default: 'neutral' },
    arrow: { type: Boolean, default: true },
    offset: { type: Number, default: 8 },
  },
  setup(props, { slots }) {
    const id = nextId('ms-tip');
    const anchorName = `--${id}`;
    const tipRef = ref<HTMLDivElement | null>(null);
    const open = ref(false);

    const setOpen = (next: boolean) => {
      open.value = next;
      togglePopoverSafe(tipRef.value, next);
    };

    return () => {
      const resolved = resolvePlacement(props.placement);
      return h('span', { style: { display: 'inline-flex', position: 'relative' } }, [
        h(
          'span',
          {
            style: { display: 'inline-flex', anchorName },
            'aria-describedby': open.value ? id : undefined,
            onMouseenter: () => setOpen(true),
            onMouseleave: () => setOpen(false),
            onFocusin: () => setOpen(true),
            onFocusout: () => setOpen(false),
          },
          slots.default?.(),
        ),
        h(
          'div',
          {
            ref: tipRef,
            id,
            role: 'tooltip',
            popover: 'manual',
            class: cx('ms-tooltip', `ms-tone-${props.tone}`),
            'data-ms-side': resolved.side,
            'data-ms-align': resolved.align,
            style: {
              positionAnchor: anchorName,
              '--ms-tooltip-area': resolved.positionArea,
              '--ms-tooltip-offset': `${props.offset}px`,
            },
          },
          [
            props.content,
            props.arrow ? h('span', { class: 'ms-tooltip__arrow', 'aria-hidden': 'true' }) : null,
          ],
        ),
      ]);
    };
  },
});

/** Popover —— 浮层气泡（基于 `@magic-scope/core` createDisclosure + resolvePlacement）。 */
export const Popover = defineComponent({
  name: 'MsPopover',
  props: {
    open: { type: Boolean, default: undefined },
    defaultOpen: { type: Boolean, default: false },
    placement: { type: String as PropType<Placement>, default: 'bottom' },
    tone: { type: String as PropType<NavTone>, default: 'neutral' },
    arrow: { type: Boolean, default: true },
    offset: { type: Number, default: 8 },
  },
  emits: ['update:open', 'openChange'],
  setup(props, { slots, emit }) {
    const id = nextId('ms-pop');
    const anchorName = `--${id}`;
    const triggerRef = ref<HTMLElement | null>(null);
    const popRef = ref<HTMLDivElement | null>(null);

    const disclosure = createDisclosure({
      ...(props.open !== undefined ? { open: props.open } : {}),
      defaultOpen: props.defaultOpen,
      onOpenChange: (next) => {
        emit('update:open', next);
        emit('openChange', next);
      },
    });
    const state = useCoreStore(disclosure);

    const syncPop = (isOpen: boolean) => togglePopoverSafe(popRef.value, isOpen);
    watch(() => state.value.open, syncPop);
    watch(
      () => props.open,
      (v) => {
        if (v !== undefined) syncPop(v);
      },
    );

    const onDocPointer = (e: MouseEvent) => {
      const currentOpen = props.open !== undefined ? props.open : state.value.open;
      if (!currentOpen) return;
      const target = e.target as Node;
      if (triggerRef.value?.contains(target) || popRef.value?.contains(target)) return;
      disclosure.setOpen(false);
    };
    onMounted(() => document.addEventListener('pointerdown', onDocPointer));
    onBeforeUnmount(() => document.removeEventListener('pointerdown', onDocPointer));

    return () => {
      const resolved = resolvePlacement(props.placement);
      const isOpen = props.open !== undefined ? props.open : state.value.open;
      return h('span', { style: { display: 'inline-flex', position: 'relative' } }, [
        h(
          'span',
          {
            ref: triggerRef,
            style: { display: 'inline-flex', anchorName },
            'aria-expanded': isOpen,
            'aria-controls': id,
            onClick: () => disclosure.setOpen(!isOpen),
          },
          slots.trigger?.(),
        ),
        h(
          'div',
          {
            ref: popRef,
            id,
            popover: 'manual',
            class: cx('ms-popover', `ms-tone-${props.tone}`),
            'data-ms-side': resolved.side,
            'data-ms-align': resolved.align,
            style: {
              positionAnchor: anchorName,
              '--ms-popover-area': resolved.positionArea,
              '--ms-popover-offset': `${props.offset}px`,
            },
          },
          [
            props.arrow ? h('span', { class: 'ms-popover__arrow', 'aria-hidden': 'true' }) : null,
            h('div', { class: 'ms-popover__panel' }, slots.default?.()),
          ],
        ),
      ]);
    };
  },
});

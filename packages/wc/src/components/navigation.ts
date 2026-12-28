import {
  buildRange,
  buildRenderEntries,
  clampPage,
  createAccordionMachine,
  createTabsMachine,
  cx,
  measureIndicatorRect,
  nextId,
  type Placement,
  resolvePlacement,
  togglePopoverSafe,
  translate,
} from '@magic-scope/core';
import { defineElement, hEl, MsElement } from '../base';

export interface WcTabItem {
  value: string;
  label: string;
  content?: string | undefined;
  disabled?: boolean | undefined;
  badge?: string | number | undefined;
}

/** `<ms-tabs>` —— 标签页（基于 `@magic-scope/core` createTabsMachine + 滑块指示条）。 */
export class MsTabsElement extends MsElement {
  static observedAttributes = ['items', 'value', 'variant', 'orientation', 'size', 'tone'];
  private _idBase = nextId('ms-wc-tabs');
  private _value: string | undefined;

  protected override render(): void {
    const items = this.json<WcTabItem[]>('items', []);
    const orientation = this.str('orientation', 'horizontal') as 'horizontal' | 'vertical';
    const variant = this.str('variant', 'underline');
    const size = this.str('size', 'md');
    const tone = this.str('tone', 'primary');
    const controlled = this.getAttribute('value') ?? undefined;
    const selectedInit = controlled ?? this._value ?? items.find((i) => !i.disabled)?.value;

    const machine = createTabsMachine({
      items,
      value: selectedInit,
      orientation,
      idBase: this._idBase,
      onChange: (val) => {
        this._value = val;
        this.setAttribute('value', val);
        this.emit('ms-change', { value: val });
      },
    });
    const state = machine.getState();
    const listProps = machine.getTabListProps();
    const tabBtns: HTMLButtonElement[] = [];

    const indicator = hEl('span', { className: 'ms-tabs__indicator', 'aria-hidden': 'true' });
    const listEl = hEl(
      'div',
      { ...listProps, className: 'ms-tabs__list' },
      indicator,
      items.map((item, idx) => {
        const tp = machine.getTabProps(item, idx);
        const btn = hEl(
          'button',
          {
            type: 'button',
            ...tp,
            'aria-selected': String(tp['aria-selected']),
            disabled: Boolean(item.disabled),
            className: cx(
              'ms-tabs__tab',
              tp['aria-selected'] && 'ms-tabs__tab--selected',
              item.disabled && 'ms-tabs__tab--disabled',
            ),
            onClick: () => machine.select(item.value),
            onKeydown: (e: Event) => {
              const ke = e as KeyboardEvent;
              const intent = machine.onKeyDown(idx, ke.key);
              if (intent) {
                ke.preventDefault();
                requestAnimationFrame(() => {
                  const nextBtns = this.querySelectorAll<HTMLButtonElement>('[role="tab"]');
                  nextBtns[intent.activateIndex]?.focus();
                });
              }
            },
          },
          hEl('span', { className: 'ms-tabs__label' }, item.label),
          item.badge !== undefined
            ? hEl('span', { className: 'ms-tabs__badge' }, String(item.badge))
            : null,
        );
        tabBtns.push(btn);
        return btn;
      }),
    );

    const activeItem = items[state.selectedIndex];
    const panel = activeItem
      ? hEl(
          'div',
          {
            ...machine.getTabPanelProps(activeItem.value),
            hidden: undefined,
            className: 'ms-tabs__panel',
          },
          activeItem.content ?? '',
        )
      : null;

    this.setContent(
      hEl(
        'div',
        {
          className: cx(
            'ms-tabs',
            `ms-tabs--${variant}`,
            `ms-tabs--${size}`,
            `ms-tone-${tone}`,
            orientation === 'vertical' && 'ms-tabs--vertical',
          ),
        },
        listEl,
        panel,
      ),
    );

    const activeBtn = tabBtns[state.selectedIndex] ?? null;
    requestAnimationFrame(() => {
      const rect = measureIndicatorRect(activeBtn, orientation);
      if (rect) {
        listEl.style.setProperty('--ms-tabs-ind-pos', `${rect.pos}px`);
        listEl.style.setProperty('--ms-tabs-ind-size', `${rect.size}px`);
      }
    });
  }
}

export interface WcAccordionItem {
  value: string;
  title: string;
  content: string;
  disabled?: boolean | undefined;
}

/** `<ms-accordion>` —— 折叠手风琴（基于 `@magic-scope/core` createAccordionMachine）。 */
export class MsAccordionElement extends MsElement {
  static observedAttributes = ['items', 'type', 'collapsible', 'tone', 'value'];
  private _idBase = nextId('ms-wc-acc');
  private _openValues: string[] = [];

  override connectedCallback(): void {
    const raw = this.getAttribute('value');
    if (raw) this._openValues = raw.split(',').filter(Boolean);
    super.connectedCallback();
  }

  protected override render(): void {
    const items = this.json<WcAccordionItem[]>('items', []);
    const type = this.str('type', 'single') as 'single' | 'multiple';
    const collapsible = this.getAttribute('collapsible') !== 'false';
    const tone = this.str('tone', 'primary');

    const machine = createAccordionMachine({
      items,
      type,
      collapsible,
      value: this._openValues,
      idBase: this._idBase,
      onChange: (next) => {
        this._openValues = next;
        this.emit('ms-change', { value: next });
        this.render();
      },
    });

    const openSet = new Set(this._openValues);
    this.setContent(
      hEl(
        'div',
        { className: cx('ms-accordion', `ms-tone-${tone}`) },
        items.map((item, idx) => {
          const isOpen = openSet.has(item.value);
          const tp = machine.getTriggerProps(item.value, Boolean(item.disabled));
          const pp = machine.getPanelProps(item.value);
          return hEl(
            'div',
            {
              className: cx(
                'ms-accordion__item',
                isOpen && 'ms-accordion__item--open',
                item.disabled && 'ms-accordion__item--disabled',
              ),
            },
            hEl(
              'h3',
              { className: 'ms-accordion__heading' },
              hEl(
                'button',
                {
                  type: 'button',
                  ...tp,
                  'aria-expanded': String(tp['aria-expanded']),
                  className: 'ms-accordion__trigger',
                  onClick: () => machine.toggle(item.value),
                  onKeydown: (e: Event) => {
                    const ke = e as KeyboardEvent;
                    const intent = machine.onKeyDown(idx, ke.key);
                    if (intent) {
                      ke.preventDefault();
                      this.querySelectorAll<HTMLButtonElement>('.ms-accordion__trigger')[
                        intent.focusIndex
                      ]?.focus();
                    }
                  },
                },
                hEl('span', { className: 'ms-accordion__icon', 'aria-hidden': 'true' }),
                hEl('span', { className: 'ms-accordion__title' }, item.title),
              ),
            ),
            hEl(
              'div',
              {
                ...pp,
                'aria-hidden': String(pp['aria-hidden']),
                className: 'ms-accordion__panel',
                inert: !isOpen,
              },
              hEl(
                'div',
                { className: 'ms-accordion__panel-inner' },
                hEl('div', { className: 'ms-accordion__content' }, item.content),
              ),
            ),
          );
        }),
      ),
    );
  }
}

export interface WcBreadcrumbItem {
  label: string;
  href?: string | undefined;
}

/** `<ms-breadcrumb>` —— 面包屑导航（支持折叠展开）。 */
export class MsBreadcrumbElement extends MsElement {
  static observedAttributes = ['items', 'separator', 'max-items'];
  private _expanded = false;

  protected override render(): void {
    const items = this.json<WcBreadcrumbItem[]>('items', []);
    const separator = this.str('separator', '/');
    const maxItems = this.hasAttribute('max-items') ? this.num('max-items', 0) : undefined;
    const entries = buildRenderEntries(items, { maxItems }, this._expanded);

    this.setContent(
      hEl(
        'nav',
        { 'aria-label': translate('breadcrumb.nav'), className: 'ms-breadcrumb' },
        hEl(
          'ol',
          { className: 'ms-breadcrumb__list' },
          entries.map((entry, idx) => {
            const isLast = idx === entries.length - 1;
            const sep =
              idx > 0
                ? hEl(
                    'span',
                    { className: 'ms-breadcrumb__separator', 'aria-hidden': 'true' },
                    separator,
                  )
                : null;
            if (entry.ellipsis) {
              return hEl(
                'li',
                { className: 'ms-breadcrumb__item ms-breadcrumb__item--collapse' },
                sep,
                hEl(
                  'button',
                  {
                    type: 'button',
                    className: 'ms-breadcrumb__ellipsis',
                    'aria-label': translate('breadcrumb.expand', {
                      count: entry.collapsed?.length ?? 0,
                    }),
                    onClick: () => {
                      this._expanded = true;
                      this.render();
                    },
                  },
                  '…',
                ),
              );
            }
            const item = entry.item;
            if (!item) return null;
            return hEl(
              'li',
              { className: 'ms-breadcrumb__item' },
              sep,
              isLast
                ? hEl(
                    'span',
                    { className: 'ms-breadcrumb__current', 'aria-current': 'page' },
                    item.label,
                  )
                : item.href
                  ? hEl('a', { className: 'ms-breadcrumb__link', href: item.href }, item.label)
                  : hEl('span', { className: 'ms-breadcrumb__text' }, item.label),
            );
          }),
        ),
      ),
    );
  }
}

/** `<ms-pagination>` —— 分页器（基于 `@magic-scope/core` buildRange + clampPage）。 */
export class MsPaginationElement extends MsElement {
  static observedAttributes = ['page', 'total', 'sibling-count', 'size', 'tone'];

  protected override render(): void {
    const total = this.num('total', 1);
    const page = clampPage(this.num('page', 1), total);
    const siblingCount = this.num('sibling-count', 1);
    const size = this.str('size', 'md');
    const tone = this.str('tone', 'primary');
    const range = buildRange(page, total, siblingCount);

    const goTo = (p: number) => {
      const next = clampPage(p, total);
      if (next === page) return;
      this.setAttribute('page', String(next));
      this.emit('ms-change', { page: next });
    };

    this.setContent(
      hEl(
        'nav',
        {
          'aria-label': translate('pagination.nav'),
          className: cx(
            'ms-pagination',
            size !== 'md' && `ms-pagination--${size}`,
            `ms-tone-${tone}`,
          ),
        },
        hEl(
          'ul',
          { className: 'ms-pagination__list' },
          hEl(
            'li',
            { className: 'ms-pagination__item' },
            hEl(
              'button',
              {
                type: 'button',
                className: 'ms-pagination__btn',
                disabled: page <= 1,
                'aria-label': translate('pagination.prev'),
                onClick: () => goTo(page - 1),
              },
              '‹',
            ),
          ),
          range.map((item) =>
            typeof item === 'number'
              ? hEl(
                  'li',
                  { className: 'ms-pagination__item' },
                  hEl(
                    'button',
                    {
                      type: 'button',
                      className: cx(
                        'ms-pagination__btn',
                        item === page && 'ms-pagination__btn--current',
                      ),
                      'aria-label': translate('pagination.page', { page: item }),
                      'aria-current': item === page ? 'page' : undefined,
                      onClick: () => goTo(item),
                    },
                    String(item),
                  ),
                )
              : hEl(
                  'li',
                  { className: 'ms-pagination__item' },
                  hEl('span', { className: 'ms-pagination__ellipsis', 'aria-hidden': 'true' }, '…'),
                ),
          ),
          hEl(
            'li',
            { className: 'ms-pagination__item' },
            hEl(
              'button',
              {
                type: 'button',
                className: 'ms-pagination__btn',
                disabled: page >= total,
                'aria-label': translate('pagination.next'),
                onClick: () => goTo(page + 1),
              },
              '›',
            ),
          ),
        ),
      ),
    );
  }
}

export interface WcSegmentedOption {
  value: string;
  label: string;
  disabled?: boolean | undefined;
}

/** `<ms-segmented>` —— 分段控制器（带平滑物理滑块指示条）。 */
export class MsSegmentedElement extends MsElement {
  static observedAttributes = ['options', 'value', 'size', 'tone', 'block', 'vertical', 'disabled'];

  protected override render(): void {
    const options = this.json<WcSegmentedOption[]>('options', []);
    const value = this.getAttribute('value') ?? options[0]?.value ?? '';
    const size = this.str('size', 'md');
    const tone = this.str('tone', 'primary');
    const block = this.bool('block');
    const vertical = this.bool('vertical');
    const disabled = this.bool('disabled');

    const indicator = hEl('span', { className: 'ms-segmented__indicator', 'aria-hidden': 'true' });
    const btns: HTMLButtonElement[] = [];

    const root = hEl(
      'div',
      {
        role: 'radiogroup',
        'aria-label': translate('segmented.label'),
        className: cx(
          'ms-segmented',
          size !== 'md' && `ms-segmented--${size}`,
          `ms-tone-${tone}`,
          block && 'ms-segmented--block',
          vertical && 'ms-segmented--vertical',
          disabled && 'ms-segmented--disabled',
        ),
      },
      indicator,
      options.map((opt) => {
        const selected = opt.value === value;
        const isDisabled = disabled || Boolean(opt.disabled);
        const btn = hEl(
          'button',
          {
            type: 'button',
            role: 'radio',
            'aria-checked': String(selected),
            'data-selected': selected ? '' : undefined,
            disabled: isDisabled,
            className: cx(
              'ms-segmented__item',
              selected && 'ms-segmented__item--selected',
              isDisabled && 'ms-segmented__item--disabled',
            ),
            onClick: () => {
              if (isDisabled || selected) return;
              this.setAttribute('value', opt.value);
              this.emit('ms-change', { value: opt.value });
            },
          },
          hEl(
            'span',
            { className: 'ms-segmented__inner' },
            hEl('span', { className: 'ms-segmented__label' }, opt.label),
          ),
        );
        btns.push(btn);
        return btn;
      }),
    );

    this.setContent(root);
    const activeIdx = options.findIndex((o) => o.value === value);
    const activeBtn = btns[activeIdx] ?? null;
    requestAnimationFrame(() => {
      const rect = measureIndicatorRect(activeBtn);
      if (rect && rect.w > 0) {
        root.style.setProperty('--ms-segmented-x', `${rect.x}px`);
        root.style.setProperty('--ms-segmented-y', `${rect.y}px`);
        root.style.setProperty('--ms-segmented-w', `${rect.w}px`);
        root.style.setProperty('--ms-segmented-h', `${rect.h}px`);
        indicator.setAttribute('data-visible', '');
      }
    });
  }
}

/** `<ms-tooltip>` —— 提示气泡（基于 CSS Anchor Positioning + Popover API）。 */
export class MsTooltipElement extends MsElement {
  static observedAttributes = ['content', 'placement', 'tone', 'arrow', 'offset'];
  private _id = nextId('ms-wc-tip');

  protected override render(): void {
    const content = this.str('content', '');
    const placement = this.str('placement', 'top') as Placement;
    const tone = this.str('tone', 'neutral');
    const arrow = this.getAttribute('arrow') !== 'false';
    const offset = this.num('offset', 8);
    const resolved = resolvePlacement(placement);
    const anchorName = `--${this._id}`;

    const tip = hEl(
      'div',
      {
        id: this._id,
        role: 'tooltip',
        popover: 'manual',
        className: cx('ms-tooltip', `ms-tone-${tone}`),
        'data-ms-side': resolved.side,
        'data-ms-align': resolved.align,
        style: {
          positionAnchor: anchorName,
          '--ms-tooltip-area': resolved.positionArea,
          '--ms-tooltip-offset': `${offset}px`,
        },
      },
      content,
      arrow ? hEl('span', { className: 'ms-tooltip__arrow', 'aria-hidden': 'true' }) : null,
    );

    const trigger = hEl(
      'span',
      {
        style: { display: 'inline-flex', anchorName },
        onMouseenter: () => togglePopoverSafe(tip, true),
        onMouseleave: () => togglePopoverSafe(tip, false),
        onFocusin: () => togglePopoverSafe(tip, true),
        onFocusout: () => togglePopoverSafe(tip, false),
      },
      this.slotContent(),
    );

    this.setContent(
      hEl('span', { style: { display: 'inline-flex', position: 'relative' } }, trigger, tip),
    );
  }
}

/** `<ms-popover>` —— 浮层气泡（`trigger-label` 作为默认触发文案，宿主内容作为浮层正文）。 */
export class MsPopoverElement extends MsElement {
  static observedAttributes = ['open', 'trigger-label', 'placement', 'tone', 'arrow', 'offset'];
  private _id = nextId('ms-wc-pop');

  protected override render(): void {
    const open = this.bool('open');
    const triggerLabel = this.str('trigger-label', '打开浮层');
    const placement = this.str('placement', 'bottom') as Placement;
    const tone = this.str('tone', 'neutral');
    const arrow = this.getAttribute('arrow') !== 'false';
    const offset = this.num('offset', 8);
    const resolved = resolvePlacement(placement);
    const anchorName = `--${this._id}`;

    const setOpen = (next: boolean) => {
      if (next) this.setAttribute('open', '');
      else this.removeAttribute('open');
      this.emit('ms-open-change', { open: next });
    };

    const trigger = hEl(
      'button',
      {
        type: 'button',
        className: 'ms-button ms-button--outline ms-button--md ms-tone-primary',
        'aria-expanded': String(open),
        'aria-controls': this._id,
        style: { anchorName },
        onClick: () => setOpen(!this.bool('open')),
      },
      hEl(
        'span',
        { className: 'ms-button__content' },
        hEl('span', { className: 'ms-button__label' }, triggerLabel),
      ),
    );

    const pop = hEl(
      'div',
      {
        id: this._id,
        popover: 'manual',
        className: cx('ms-popover', `ms-tone-${tone}`),
        'data-ms-side': resolved.side,
        'data-ms-align': resolved.align,
        style: {
          positionAnchor: anchorName,
          '--ms-popover-area': resolved.positionArea,
          '--ms-popover-offset': `${offset}px`,
        },
      },
      arrow ? hEl('span', { className: 'ms-popover__arrow', 'aria-hidden': 'true' }) : null,
      hEl('div', { className: 'ms-popover__panel' }, this.slotContent()),
    );

    const onDocDown = (e: Event) => {
      if (!this.bool('open')) return;
      const target = e.target as Node;
      if (trigger.contains(target) || pop.contains(target)) return;
      setOpen(false);
    };
    document.addEventListener('pointerdown', onDocDown);
    this.onCleanup(() => document.removeEventListener('pointerdown', onDocDown));

    this.setContent(
      hEl('span', { style: { display: 'inline-flex', position: 'relative' } }, trigger, pop),
    );
    togglePopoverSafe(pop, open);
  }
}

export function registerNavigationElements(): void {
  defineElement('ms-tabs', MsTabsElement);
  defineElement('ms-accordion', MsAccordionElement);
  defineElement('ms-breadcrumb', MsBreadcrumbElement);
  defineElement('ms-pagination', MsPaginationElement);
  defineElement('ms-segmented', MsSegmentedElement);
  defineElement('ms-tooltip', MsTooltipElement);
  defineElement('ms-popover', MsPopoverElement);
}

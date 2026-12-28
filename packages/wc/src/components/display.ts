import { cx, getInitials, translate } from '@magic-scope/core';
import { defineElement, hEl, hSvg, MsElement } from '../base';

/** `<ms-card>` —— 极光工艺卡片容器（支持 title / subtitle 属性及默认内容）。 */
export class MsCardElement extends MsElement {
  static observedAttributes = [
    'variant',
    'padding',
    'tone',
    'interactive',
    'spotlight',
    'tilt',
    'title',
    'subtitle',
  ];

  protected override render(): void {
    const variant = this.str('variant', 'elevated');
    const padding = this.str('padding', 'md');
    const tone = this.str('tone', 'neutral');
    const interactive = this.bool('interactive');
    const spotlight = this.bool('spotlight');
    const tilt = this.bool('tilt');
    const title = this.getAttribute('title');
    const subtitle = this.getAttribute('subtitle');

    const header =
      title || subtitle
        ? hEl(
            'div',
            { className: 'ms-card__header' },
            hEl(
              'div',
              { className: 'ms-card__header-content' },
              hEl(
                'div',
                { className: 'ms-card__title-group' },
                title ? hEl('h3', { className: 'ms-card__title' }, title) : null,
                subtitle ? hEl('p', { className: 'ms-card__subtitle' }, subtitle) : null,
              ),
            ),
          )
        : null;

    const card = hEl(
      'div',
      {
        tabindex: interactive ? '0' : undefined,
        className: cx(
          'ms-card',
          `ms-card--${variant}`,
          `ms-card--pad-${padding}`,
          `ms-tone-${tone}`,
          interactive && 'ms-card--interactive',
          spotlight && 'ms-card--spotlight',
          tilt && 'ms-card--tilt',
        ),
      },
      header,
      hEl('div', { className: 'ms-card__body' }, this.slotContent()),
    );
    if (spotlight || tilt) {
      card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        if (spotlight) {
          card.style.setProperty('--ms-mx', `${x.toFixed(0)}px`);
          card.style.setProperty('--ms-my', `${y.toFixed(0)}px`);
        }
        if (tilt) {
          card.style.setProperty('--ms-tilt-x', `${(-(y / rect.height - 0.5) * 10).toFixed(2)}deg`);
          card.style.setProperty('--ms-tilt-y', `${((x / rect.width - 0.5) * 12).toFixed(2)}deg`);
        }
      });
      if (tilt) {
        card.addEventListener('pointerleave', () => {
          card.style.setProperty('--ms-tilt-x', '0deg');
          card.style.setProperty('--ms-tilt-y', '0deg');
        });
      }
    }
    this.setContent(card);
  }
}

/** `<ms-badge>` —— 徽标（支持 solid / soft / outline / glow、count、dot、pulse）。 */
export class MsBadgeElement extends MsElement {
  static observedAttributes = ['variant', 'tone', 'size', 'dot', 'count', 'max', 'pulse'];

  protected override render(): void {
    const variant = this.str('variant', 'soft');
    const tone = this.str('tone', 'primary');
    const size = this.str('size', 'md');
    const dot = this.bool('dot');
    const pulse = this.bool('pulse');
    const hasCount = this.hasAttribute('count');
    const count = this.num('count', 0);
    const max = this.num('max', 99);

    const badge = hEl(
      'span',
      {
        className: cx(
          'ms-badge',
          `ms-badge--${variant}`,
          `ms-tone-${tone}`,
          size === 'sm' && 'ms-badge--sm',
          dot && 'ms-badge--dot',
          hasCount && 'ms-badge--count',
          pulse && 'ms-badge--pulse',
        ),
      },
      dot
        ? null
        : hEl(
            'span',
            { className: 'ms-badge__label' },
            hasCount ? (count > max ? `${max}+` : String(count)) : this.slotContent(),
          ),
    );
    this.setContent(badge);
  }
}

/** `<ms-tag>` —— 标签（支持 closable 派发 `ms-close`，checkable 派发 `ms-change`）。 */
export class MsTagElement extends MsElement {
  static observedAttributes = ['variant', 'tone', 'size', 'closable', 'checkable', 'selected'];

  protected override render(): void {
    const variant = this.str('variant', 'soft');
    const tone = this.str('tone', 'primary');
    const size = this.str('size', 'md');
    const closable = this.bool('closable');
    const checkable = this.bool('checkable');
    const selected = this.bool('selected');

    const tag = hEl(
      'span',
      {
        role: checkable ? 'button' : undefined,
        tabindex: checkable ? '0' : undefined,
        'aria-pressed': checkable ? String(selected) : undefined,
        className: cx(
          'ms-tag',
          `ms-tag--${variant}`,
          `ms-tag--${size}`,
          `ms-tone-${tone}`,
          closable && 'ms-tag--closable',
          checkable && 'ms-tag--checkable',
          selected && 'ms-tag--selected',
        ),
        onClick: checkable
          ? () => {
              const next = !this.bool('selected');
              if (next) this.setAttribute('selected', '');
              else this.removeAttribute('selected');
              this.emit('ms-change', { selected: next });
            }
          : undefined,
      },
      hEl('span', { className: 'ms-tag__label' }, this.slotContent()),
      closable
        ? hEl(
            'button',
            {
              type: 'button',
              className: 'ms-tag__close',
              'aria-label': translate('tag.remove'),
              onClick: (e: Event) => {
                e.stopPropagation();
                this.emit('ms-close');
              },
            },
            '×',
          )
        : null,
    );
    this.setContent(tag);
  }
}

/** `<ms-avatar>` —— 头像（图片 / 首字母降级 / 在线状态点）。 */
export class MsAvatarElement extends MsElement {
  static observedAttributes = ['src', 'alt', 'name', 'size', 'shape', 'tone', 'status', 'ring'];
  private _failed = false;

  protected override render(): void {
    const src = this.getAttribute('src');
    const alt = this.str('alt', '');
    const name = this.str('name', '');
    const size = this.str('size', 'md');
    const shape = this.str('shape', 'circle');
    const tone = this.str('tone', 'primary');
    const status = this.getAttribute('status');
    const ring = this.bool('ring');

    const showImg = Boolean(src) && !this._failed;
    const statusTone: Record<string, string> = {
      online: 'ms-tone-success',
      offline: 'ms-tone-neutral',
      busy: 'ms-tone-danger',
      away: 'ms-tone-warning',
    };

    const avatar = hEl(
      'span',
      {
        role: 'img',
        'aria-label': alt || name || undefined,
        className: cx(
          'ms-avatar',
          `ms-avatar--${size}`,
          `ms-avatar--${shape}`,
          `ms-tone-${tone}`,
          !showImg && 'ms-avatar--fallback',
          ring && 'ms-avatar--ring',
        ),
      },
      showImg
        ? hEl('img', {
            className: 'ms-avatar__img',
            src,
            alt: alt || name,
            onError: () => {
              this._failed = true;
              this.render();
            },
          })
        : hEl(
            'span',
            { className: 'ms-avatar__initials', 'aria-hidden': 'true' },
            getInitials(name || alt) || '?',
          ),
      status
        ? hEl('span', {
            className: cx('ms-avatar__status', statusTone[status] ?? 'ms-tone-neutral'),
          })
        : null,
    );
    this.setContent(avatar);
  }
}

/** `<ms-kbd>` —— 键帽（支持单键或 `keys="⌘,K"` 组合键）。 */
export class MsKbdElement extends MsElement {
  static observedAttributes = ['keys', 'separator', 'size', 'tone'];

  protected override render(): void {
    const rawKeys = this.getAttribute('keys');
    const keys = rawKeys
      ? rawKeys
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : [];
    const sep = this.str('separator', '+');
    const size = this.str('size', 'md');
    const tone = this.str('tone', 'neutral');
    const isCombo = keys.length > 0;

    const children = isCombo
      ? keys.flatMap((k, i) => [
          i > 0 ? hEl('span', { className: 'ms-kbd__sep' }, sep) : null,
          hEl('span', { className: 'ms-kbd__key' }, k),
        ])
      : this.slotContent();

    this.setContent(
      hEl(
        'kbd',
        {
          className: cx('ms-kbd', `ms-kbd--${size}`, `ms-tone-${tone}`, isCombo && 'ms-kbd--combo'),
        },
        children,
      ),
    );
  }
}

/** `<ms-empty>` —— 空状态。 */
export class MsEmptyElement extends MsElement {
  static observedAttributes = ['description', 'size'];

  protected override render(): void {
    const desc = this.getAttribute('description') ?? translate('empty.description');
    const size = this.str('size', 'md');
    const svg = hSvg(
      'svg',
      { className: 'ms-empty__svg', viewBox: '0 0 64 48', width: 64, height: 48, fill: 'none' },
      hSvg('rect', {
        x: 8,
        y: 10,
        width: 48,
        height: 30,
        rx: 6,
        stroke: 'currentColor',
        'stroke-width': 1.5,
        opacity: 0.45,
      }),
      hSvg('path', {
        d: 'M18 22h28M18 30h18',
        stroke: 'currentColor',
        'stroke-width': 1.5,
        'stroke-linecap': 'round',
        opacity: 0.35,
      }),
    );
    const extra = this.slotContent();
    this.setContent(
      hEl(
        'div',
        { className: cx('ms-empty', `ms-empty--${size}`) },
        hEl('div', { className: 'ms-empty__image', 'aria-hidden': 'true' }, svg),
        hEl('p', { className: 'ms-empty__description' }, desc),
        extra.length > 0 ? hEl('div', { className: 'ms-empty__footer' }, extra) : null,
      ),
    );
  }
}

/** `<ms-statistic>` —— 指标统计卡片数值。 */
export class MsStatisticElement extends MsElement {
  static observedAttributes = [
    'title',
    'value',
    'prefix',
    'suffix',
    'trend',
    'delta',
    'tone',
    'size',
  ];

  protected override render(): void {
    const title = this.getAttribute('title');
    const value = this.str('value', '0');
    const prefix = this.getAttribute('prefix');
    const suffix = this.getAttribute('suffix');
    const trend = this.getAttribute('trend');
    const delta = this.getAttribute('delta');
    const tone = this.str('tone', 'primary');
    const size = this.str('size', 'md');

    this.setContent(
      hEl(
        'div',
        { className: cx('ms-statistic', `ms-statistic--${size}`, `ms-tone-${tone}`) },
        title ? hEl('div', { className: 'ms-statistic__title' }, title) : null,
        hEl(
          'div',
          { className: 'ms-statistic__value' },
          prefix ? hEl('span', { className: 'ms-statistic__prefix' }, prefix) : null,
          hEl('span', { className: 'ms-statistic__number' }, value),
          suffix ? hEl('span', { className: 'ms-statistic__suffix' }, suffix) : null,
        ),
        trend || delta
          ? hEl(
              'div',
              {
                className: cx(
                  'ms-statistic__trend',
                  trend === 'up' && 'ms-statistic__trend-up',
                  trend === 'down' && 'ms-statistic__trend-down',
                ),
              },
              trend
                ? hEl(
                    'span',
                    { className: 'ms-statistic__trend-icon', 'aria-hidden': 'true' },
                    trend === 'up' ? '↑' : '↓',
                  )
                : null,
              delta ? hEl('span', null, delta) : null,
            )
          : null,
      ),
    );
  }
}

/** `<ms-divider>` —— 分隔线。 */
export class MsDividerElement extends MsElement {
  static observedAttributes = ['orientation', 'label', 'align', 'dashed', 'tone'];

  protected override render(): void {
    const orientation = this.str('orientation', 'horizontal');
    const label = this.getAttribute('label') ?? this.slotText();
    const align = this.str('align', 'center');
    const dashed = this.bool('dashed');
    const tone = this.str('tone', 'neutral');
    const hasLabel = label.length > 0;

    this.setContent(
      hEl(
        'div',
        {
          role: 'separator',
          'aria-orientation': orientation,
          className: cx(
            'ms-divider',
            `ms-divider--${orientation}`,
            `ms-tone-${tone}`,
            hasLabel && 'ms-divider--labeled',
            align === 'start' && 'ms-divider--align-start',
            align === 'end' && 'ms-divider--align-end',
            dashed && 'ms-divider--dashed',
          ),
        },
        hasLabel ? hEl('span', { className: 'ms-divider__line', 'aria-hidden': 'true' }) : null,
        hasLabel ? hEl('span', { className: 'ms-divider__content' }, label) : null,
        hasLabel ? hEl('span', { className: 'ms-divider__line', 'aria-hidden': 'true' }) : null,
      ),
    );
  }
}

export function registerDisplayElements(): void {
  defineElement('ms-card', MsCardElement);
  defineElement('ms-badge', MsBadgeElement);
  defineElement('ms-tag', MsTagElement);
  defineElement('ms-avatar', MsAvatarElement);
  defineElement('ms-kbd', MsKbdElement);
  defineElement('ms-empty', MsEmptyElement);
  defineElement('ms-statistic', MsStatisticElement);
  defineElement('ms-divider', MsDividerElement);
}

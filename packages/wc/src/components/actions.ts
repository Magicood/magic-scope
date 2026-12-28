import { cx, translate } from '@magic-scope/core';
import { defineElement, hEl, MsElement } from '../base';

/** `<ms-button>` —— 主操作按钮（支持 variant / tone / size / shape / loading / icon-only / full-width / glow / disabled）。 */
export class MsButtonElement extends MsElement {
  static observedAttributes = [
    'variant',
    'tone',
    'size',
    'shape',
    'loading',
    'icon-only',
    'full-width',
    'glow',
    'ripple',
    'shine',
    'disabled',
    'type',
    'label',
  ];

  protected override render(): void {
    const variant = this.str('variant', 'solid');
    const tone = this.str('tone', 'primary');
    const size = this.str('size', 'md');
    const shape = this.str('shape', 'default');
    const glow = this.str('glow', 'auto');
    const ripple = this.getAttribute('ripple') !== 'false';
    const shine = this.bool('shine');
    const loading = this.bool('loading');
    const disabled = this.bool('disabled') || loading;
    const iconOnly = this.bool('icon-only');
    const fullWidth = this.bool('full-width');
    const label = this.getAttribute('label');

    this.style.display = fullWidth ? 'block' : '';
    this.style.inlineSize = fullWidth ? '100%' : '';

    const classes = cx(
      'ms-button',
      `ms-button--${variant}`,
      `ms-button--${size}`,
      `ms-tone-${tone}`,
      shape !== 'default' && `ms-button--${shape}`,
      iconOnly && 'ms-button--icon-only',
      fullWidth && 'ms-button--full',
      loading && 'ms-button--loading',
      glow !== 'auto' && `ms-button--glow-${glow}`,
      ripple && variant !== 'link' && 'ms-button--ripple',
      shine && 'ms-button--shine',
    );

    const btn = hEl(
      'button',
      {
        type: this.str('type', 'button'),
        className: classes,
        disabled,
        'aria-busy': loading ? 'true' : undefined,
      },
      loading ? hEl('span', { className: 'ms-button__spinner', 'aria-hidden': 'true' }) : null,
      hEl(
        'span',
        { className: 'ms-button__content' },
        hEl('span', { className: 'ms-button__label' }, label ?? this.slotContent()),
      ),
    );
    if (ripple && variant !== 'link' && !disabled) {
      btn.addEventListener('pointerdown', (e) => {
        const rect = btn.getBoundingClientRect();
        btn.style.setProperty('--ms-rx', `${(e.clientX - rect.left).toFixed(0)}px`);
        btn.style.setProperty('--ms-ry', `${(e.clientY - rect.top).toFixed(0)}px`);
        delete btn.dataset.msRippling;
        void btn.offsetWidth;
        btn.dataset.msRippling = '';
      });
    }
    this.setContent(btn);
  }
}

/** `<ms-button-group>` —— 按钮组，支持吸附合并圆角与边框。 */
export class MsButtonGroupElement extends MsElement {
  static observedAttributes = ['orientation', 'attached'];

  protected override render(): void {
    const orientation = this.str('orientation', 'horizontal');
    const attached = this.getAttribute('attached') !== 'false';
    const wrap = hEl(
      'div',
      {
        role: 'group',
        className: cx(
          'ms-button-group',
          `ms-button-group--${orientation}`,
          attached && 'ms-button-group--attached',
        ),
      },
      this.slotContent(),
    );
    this.setContent(wrap);
  }
}

/** `<ms-copy-button>` —— 一键复制按钮。 */
export class MsCopyButtonElement extends MsElement {
  static observedAttributes = ['value', 'tone', 'variant', 'size', 'timeout', 'disabled'];
  private _copied = false;
  private _timer: ReturnType<typeof setTimeout> | undefined;

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    if (this._timer) clearTimeout(this._timer);
  }

  protected override render(): void {
    const value = this.str('value', '');
    const tone = this._copied ? 'success' : this.str('tone', 'primary');
    const variant = this.str('variant', 'outline');
    const size = this.str('size', 'sm');
    const timeout = this.num('timeout', 1800);
    const disabled = this.bool('disabled');
    const text = this._copied
      ? `✓ ${translate('typography.copied')}`
      : this.slotText() || translate('typography.copy');

    const btn = hEl(
      'button',
      {
        type: 'button',
        disabled,
        'aria-label': this._copied ? translate('typography.copied') : translate('typography.copy'),
        className: cx(
          'ms-button',
          `ms-button--${variant}`,
          `ms-button--${size}`,
          `ms-tone-${tone}`,
          'ms-copy-button',
        ),
        onClick: async () => {
          if (disabled) return;
          try {
            if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
              await navigator.clipboard.writeText(value);
            }
            this._copied = true;
            this.emit('ms-copy', { value });
            this.render();
            if (this._timer) clearTimeout(this._timer);
            this._timer = setTimeout(() => {
              this._copied = false;
              if (this.isConnected) this.render();
            }, timeout);
          } catch {
            // 剪贴板权限受限时静默忽略
          }
        },
      },
      hEl(
        'span',
        { className: 'ms-button__content' },
        hEl('span', { className: 'ms-copy-button__content' }, text),
      ),
    );
    this.setContent(btn);
  }
}

/** `<ms-toggle>` —— 双态按压切换按钮（派发 `ms-change` 事件）。 */
export class MsToggleElement extends MsElement {
  static observedAttributes = ['pressed', 'variant', 'tone', 'size', 'shape', 'glow', 'disabled'];

  protected override render(): void {
    const pressed = this.bool('pressed');
    const variant = this.str('variant', 'soft');
    const tone = this.str('tone', 'primary');
    const size = this.str('size', 'md');
    const shape = this.str('shape', 'default');
    const glow = this.bool('glow');
    const disabled = this.bool('disabled');

    const btn = hEl(
      'button',
      {
        type: 'button',
        disabled,
        'aria-pressed': String(pressed),
        className: cx(
          'ms-toggle',
          `ms-toggle--${variant}`,
          `ms-toggle--${size}`,
          `ms-tone-${tone}`,
          shape !== 'default' && `ms-toggle--${shape}`,
          glow && 'ms-toggle--glow',
          pressed && 'ms-toggle--pressed',
        ),
        onClick: () => {
          if (disabled) return;
          const next = !this.bool('pressed');
          if (next) this.setAttribute('pressed', '');
          else this.removeAttribute('pressed');
          this.emit('ms-change', { pressed: next });
        },
      },
      hEl(
        'span',
        { className: 'ms-toggle__content' },
        hEl('span', { className: 'ms-toggle__label' }, this.slotContent()),
      ),
    );
    this.setContent(btn);
  }
}

/** `<ms-link>` —— 语义超链接。 */
export class MsLinkElement extends MsElement {
  static observedAttributes = ['href', 'tone', 'size', 'underline', 'external', 'disabled'];

  protected override render(): void {
    const href = this.getAttribute('href');
    const tone = this.str('tone', 'primary');
    const size = this.str('size', 'base');
    const underline = this.str('underline', 'hover');
    const external = this.bool('external');
    const disabled = this.bool('disabled');

    const a = hEl(
      'a',
      {
        href: disabled ? undefined : (href ?? '#'),
        target: external ? '_blank' : undefined,
        rel: external ? 'noopener noreferrer' : undefined,
        'aria-disabled': disabled ? 'true' : undefined,
        className: cx(
          'ms-link',
          `ms-link--size-${size}`,
          `ms-link--underline-${underline}`,
          tone !== 'neutral' && 'ms-link--toned',
          `ms-tone-${tone}`,
          external && 'ms-link--external',
          disabled && 'ms-link--disabled',
        ),
      },
      hEl('span', { className: 'ms-link__label' }, this.slotContent()),
      external ? hEl('span', { className: 'ms-link__external', 'aria-hidden': 'true' }, '↗') : null,
      external ? hEl('span', { className: 'ms-link__sr-only' }, translate('link.newWindow')) : null,
    );
    this.setContent(a);
  }
}

export function registerActionElements(): void {
  defineElement('ms-button', MsButtonElement);
  defineElement('ms-button-group', MsButtonGroupElement);
  defineElement('ms-copy-button', MsCopyButtonElement);
  defineElement('ms-toggle', MsToggleElement);
  defineElement('ms-link', MsLinkElement);
}

import {
  type CoreToastVariant,
  clamp,
  coreToast,
  coreToastStore,
  createToastTimer,
  cx,
  lockBodyScroll,
  nextId,
  syncNativeDialog,
  translate,
} from '@magic-scope/core';
import { defineElement, hEl, hSvg, MsElement } from '../base';

/** `<ms-alert>` —— 行内提示条。 */
export class MsAlertElement extends MsElement {
  static observedAttributes = ['tone', 'title', 'closable'];

  protected override render(): void {
    const tone = this.str('tone', 'info');
    const title = this.getAttribute('title');
    const closable = this.bool('closable');
    const icons: Record<string, string> = {
      primary: '✦',
      accent: '✦',
      info: 'ℹ',
      success: '✓',
      warning: '⚠',
      danger: '✕',
    };

    const el = hEl(
      'div',
      {
        role: tone === 'danger' || tone === 'warning' ? 'alert' : 'status',
        className: cx('ms-alert', `ms-tone-${tone}`),
      },
      hEl('span', { className: 'ms-alert__icon', 'aria-hidden': 'true' }, icons[tone] ?? 'ℹ'),
      hEl(
        'div',
        { className: 'ms-alert__body' },
        title ? hEl('p', { className: 'ms-alert__title' }, title) : null,
        hEl('div', { className: 'ms-alert__description' }, this.slotContent()),
      ),
      closable
        ? hEl(
            'button',
            {
              type: 'button',
              className: 'ms-alert__close',
              'aria-label': translate('alert.close'),
              onClick: () => this.emit('ms-close'),
            },
            '×',
          )
        : null,
    );
    this.setContent(el);
  }
}

/** `<ms-progress>` —— 线性 / 环形进度条。 */
export class MsProgressElement extends MsElement {
  static observedAttributes = [
    'value',
    'max',
    'variant',
    'size',
    'tone',
    'indeterminate',
    'striped',
    'animated',
    'show-label',
  ];

  protected override render(): void {
    const value = this.num('value', 0);
    const max = this.num('max', 100);
    const variant = this.str('variant', 'linear');
    const size = this.str('size', 'md');
    const tone = this.str('tone', 'primary');
    const indeterminate = this.bool('indeterminate');
    const striped = this.bool('striped');
    const animated = this.bool('animated');
    const showLabel = this.bool('show-label');
    const pct = max > 0 ? clamp((value / max) * 100, 0, 100) : 0;

    const classes = cx(
      'ms-progress',
      `ms-progress--${variant}`,
      `ms-progress--${size}`,
      `ms-tone-${tone}`,
      indeterminate && 'ms-progress--indeterminate',
      striped && 'ms-progress--striped',
      animated && 'ms-progress--animated',
      showLabel && 'ms-progress--has-label',
    );
    const aria = {
      role: 'progressbar',
      'aria-label': translate('progress.label'),
      'aria-valuemin': '0',
      'aria-valuemax': String(max),
      'aria-valuenow': indeterminate ? undefined : String(Math.round(pct)),
    };

    if (variant === 'circular') {
      const r = 18;
      const circ = 2 * Math.PI * r;
      const offset = circ * (1 - pct / 100);
      const svg = hSvg(
        'svg',
        { className: 'ms-progress__svg', viewBox: '0 0 44 44' },
        hSvg('circle', {
          className: 'ms-progress__track',
          cx: 22,
          cy: 22,
          r,
          fill: 'none',
          'stroke-width': 4,
        }),
        hSvg('circle', {
          className: 'ms-progress__fill',
          cx: 22,
          cy: 22,
          r,
          fill: 'none',
          'stroke-width': 4,
          'stroke-linecap': 'round',
          'stroke-dasharray': circ,
          'stroke-dashoffset': offset,
        }),
      );
      this.setContent(
        hEl(
          'div',
          { ...aria, className: classes, style: { '--ms-progress-circ': String(circ) } },
          svg,
          showLabel && !indeterminate
            ? hEl(
                'span',
                { className: 'ms-progress__label ms-progress__label--center' },
                `${Math.round(pct)}%`,
              )
            : null,
        ),
      );
      return;
    }

    this.setContent(
      hEl(
        'div',
        { ...aria, className: classes },
        hEl(
          'div',
          { className: 'ms-progress__track' },
          hEl('span', {
            className: 'ms-progress__fill',
            style: indeterminate ? undefined : { inlineSize: `${pct}%` },
          }),
        ),
        showLabel && !indeterminate
          ? hEl('span', { className: 'ms-progress__label' }, `${Math.round(pct)}%`)
          : null,
      ),
    );
  }
}

/** `<ms-spinner>` —— 加载指示器。 */
export class MsSpinnerElement extends MsElement {
  static observedAttributes = ['size', 'tone', 'variant', 'label'];

  protected override render(): void {
    const size = this.str('size', 'md');
    const tone = this.str('tone', 'primary');
    const variant = this.str('variant', 'ring');
    const label = this.getAttribute('label');

    const indicator =
      variant === 'dots'
        ? hEl(
            'span',
            { className: 'ms-spinner__indicator', 'aria-hidden': 'true' },
            hEl('span', { className: 'ms-spinner__dot' }),
            hEl('span', { className: 'ms-spinner__dot' }),
            hEl('span', { className: 'ms-spinner__dot' }),
          )
        : variant === 'bars'
          ? hEl(
              'span',
              { className: 'ms-spinner__indicator', 'aria-hidden': 'true' },
              hEl('span', { className: 'ms-spinner__bar' }),
              hEl('span', { className: 'ms-spinner__bar' }),
              hEl('span', { className: 'ms-spinner__bar' }),
            )
          : hEl('span', { className: 'ms-spinner__indicator', 'aria-hidden': 'true' });

    this.setContent(
      hEl(
        'span',
        {
          role: 'status',
          'aria-label': label ?? translate('spinner.label'),
          className: cx(
            'ms-spinner',
            `ms-spinner--${size}`,
            `ms-spinner--${variant}`,
            `ms-tone-${tone}`,
          ),
        },
        indicator,
        label ? hEl('span', { className: 'ms-spinner__label' }, label) : null,
      ),
    );
  }
}

/** `<ms-skeleton>` —— 骨架屏占位。 */
export class MsSkeletonElement extends MsElement {
  static observedAttributes = ['variant', 'animation', 'width', 'height', 'lines'];

  protected override render(): void {
    const variant = this.str('variant', 'text');
    const animation = this.str('animation', 'shimmer');
    const width = this.getAttribute('width');
    const height = this.getAttribute('height');
    const lines = this.num('lines', 1);

    if (variant === 'text' && lines > 1) {
      const items = Array.from({ length: lines }, (_, i) =>
        hEl('span', {
          className: 'ms-skeleton__line',
          style: i === lines - 1 ? { inlineSize: '68%' } : undefined,
        }),
      );
      this.setContent(
        hEl(
          'div',
          {
            'aria-hidden': 'true',
            className: cx(
              'ms-skeleton',
              'ms-skeleton--multiline',
              `ms-skeleton--anim-${animation}`,
            ),
          },
          items,
        ),
      );
      return;
    }

    this.setContent(
      hEl('span', {
        'aria-hidden': 'true',
        className: cx('ms-skeleton', `ms-skeleton--${variant}`, `ms-skeleton--anim-${animation}`),
        style: {
          ...(width ? { inlineSize: width } : {}),
          ...(height ? { blockSize: height } : {}),
        },
      }),
    );
  }
}

export const toast = coreToast;

/** `<ms-toaster>` —— 原生通知容器，订阅 `@magic-scope/core` 全局 coreToastStore。 */
export class MsToasterElement extends MsElement {
  static observedAttributes = ['position', 'max'];
  private _unsub: (() => void) | undefined;

  override connectedCallback(): void {
    super.connectedCallback();
    const max = this.num('max', 5);
    coreToastStore.setConfig({ max });
    this._unsub?.();
    this._unsub = coreToastStore.subscribe(() => this.render());
  }

  override disconnectedCallback(): void {
    this._unsub?.();
    this._unsub = undefined;
    super.disconnectedCallback();
  }

  protected override render(): void {
    const position = this.str('position', 'bottom-end');
    const state = coreToastStore.getState();
    const toneMap: Record<CoreToastVariant, string> = {
      default: 'ms-tone-neutral',
      success: 'ms-tone-success',
      warning: 'ms-tone-warning',
      danger: 'ms-tone-danger',
      info: 'ms-tone-info',
      loading: 'ms-tone-info',
    };
    const iconMap: Record<CoreToastVariant, string | null> = {
      default: null,
      success: '✓',
      warning: '⚠',
      danger: '✕',
      info: 'ℹ',
      loading: null,
    };

    const items = state.items.map((r) => {
      const timer = r.dismissing
        ? null
        : createToastTimer(r.duration, () => coreToastStore.dismiss(r.id, 'auto'));
      if (timer) this.onCleanup(() => timer.dispose());
      const iconEl =
        r.variant === 'loading'
          ? hEl('span', { className: 'ms-toast__spinner', 'aria-hidden': 'true' })
          : iconMap[r.variant];
      return hEl(
        'li',
        {
          className: cx(
            'ms-toast',
            `ms-toast--${r.variant}`,
            toneMap[r.variant],
            r.dismissing && 'ms-toast--exiting',
          ),
          onMouseenter: () => timer?.pause(),
          onMouseleave: () => timer?.resume(),
        },
        iconEl ? hEl('span', { className: 'ms-toast__icon', 'aria-hidden': 'true' }, iconEl) : null,
        hEl(
          'div',
          { className: 'ms-toast__content' },
          hEl('p', { className: 'ms-toast__message' }, r.message),
          r.description ? hEl('p', { className: 'ms-toast__description' }, r.description) : null,
        ),
        hEl(
          'button',
          {
            type: 'button',
            className: 'ms-toast__close',
            'aria-label': translate('toast.close'),
            onClick: () => coreToastStore.dismiss(r.id, 'manual'),
          },
          '×',
        ),
      );
    });

    this.setContent(
      hEl(
        'ol',
        {
          className: cx('ms-toaster', `ms-toaster--${position}`),
          'aria-label': translate('toaster.region'),
        },
        items,
      ),
    );
  }
}

/** `<ms-dialog>` —— 原生 `<dialog>` 模态框（基于 `@magic-scope/core`）。 */
export class MsDialogElement extends MsElement {
  static observedAttributes = [
    'open',
    'title',
    'description',
    'size',
    'placement',
    'closable',
    'backdrop',
    'dismissable',
  ];
  private _dialog: HTMLDialogElement | null = null;
  private _unlock: (() => void) | undefined;
  private _titleId = nextId('ms-wc-dialog-title');

  override disconnectedCallback(): void {
    this._unlock?.();
    this._unlock = undefined;
    super.disconnectedCallback();
  }

  protected override render(): void {
    const open = this.bool('open');
    const title = this.getAttribute('title');
    const description = this.getAttribute('description');
    const size = this.str('size', 'md');
    const placement = this.str('placement', 'center');
    const closable = this.getAttribute('closable') !== 'false';
    const backdrop = this.str('backdrop', 'blur');
    const dismissable = this.getAttribute('dismissable') !== 'false';

    const close = () => {
      this.removeAttribute('open');
      this.emit('ms-close');
    };

    const dlg = hEl(
      'dialog',
      {
        'aria-labelledby': title ? this._titleId : undefined,
        'data-ms-backdrop': backdrop,
        className: cx('ms-dialog', `ms-dialog--${size}`, placement === 'top' && 'ms-dialog--top'),
        onCancel: (e: Event) => {
          e.preventDefault();
          close();
        },
        onClick: (e: Event) => {
          if (dismissable && e.target === dlg) close();
        },
      },
      hEl(
        'div',
        { className: 'ms-dialog__panel' },
        closable
          ? hEl(
              'button',
              {
                type: 'button',
                className: 'ms-dialog__close',
                'aria-label': translate('dialog.close'),
                onClick: close,
              },
              '×',
            )
          : null,
        title || description
          ? hEl(
              'div',
              { className: 'ms-dialog__header' },
              title ? hEl('h2', { id: this._titleId, className: 'ms-dialog__title' }, title) : null,
              description ? hEl('p', { className: 'ms-dialog__description' }, description) : null,
            )
          : null,
        hEl('div', { className: 'ms-dialog__body' }, this.slotContent()),
      ),
    );
    this._dialog = dlg;
    this.setContent(dlg);
    syncNativeDialog(this._dialog, open);
    this._unlock?.();
    this._unlock = open ? lockBodyScroll() : undefined;
  }
}

/** `<ms-drawer>` —— 四向抽屉。 */
export class MsDrawerElement extends MsElement {
  static observedAttributes = [
    'open',
    'title',
    'placement',
    'size',
    'closable',
    'backdrop',
    'dismissable',
  ];
  private _unlock: (() => void) | undefined;
  private _titleId = nextId('ms-wc-drawer-title');

  override disconnectedCallback(): void {
    this._unlock?.();
    this._unlock = undefined;
    super.disconnectedCallback();
  }

  protected override render(): void {
    const open = this.bool('open');
    const title = this.getAttribute('title');
    const placement = this.str('placement', 'end');
    const size = this.str('size', 'md');
    const closable = this.getAttribute('closable') !== 'false';
    const backdrop = this.str('backdrop', 'blur');
    const dismissable = this.getAttribute('dismissable') !== 'false';

    const close = () => {
      this.removeAttribute('open');
      this.emit('ms-close');
    };

    const dlg = hEl(
      'dialog',
      {
        'aria-labelledby': title ? this._titleId : undefined,
        'data-ms-backdrop': backdrop,
        className: cx('ms-drawer', `ms-drawer--${placement}`, `ms-drawer--${size}`),
        onCancel: (e: Event) => {
          e.preventDefault();
          close();
        },
        onClick: (e: Event) => {
          if (dismissable && e.target === dlg) close();
        },
      },
      hEl(
        'div',
        { className: 'ms-drawer__panel' },
        title
          ? hEl(
              'div',
              { className: 'ms-drawer__header' },
              hEl('h2', { id: this._titleId, className: 'ms-drawer__title' }, title),
              closable
                ? hEl(
                    'button',
                    {
                      type: 'button',
                      className: 'ms-drawer__close',
                      'aria-label': translate('drawer.close'),
                      onClick: close,
                    },
                    '×',
                  )
                : null,
            )
          : null,
        hEl('div', { className: 'ms-drawer__body' }, this.slotContent()),
      ),
    );
    this.setContent(dlg);
    syncNativeDialog(dlg, open);
    this._unlock?.();
    this._unlock = open ? lockBodyScroll() : undefined;
  }
}

export function registerFeedbackElements(): void {
  defineElement('ms-alert', MsAlertElement);
  defineElement('ms-progress', MsProgressElement);
  defineElement('ms-spinner', MsSpinnerElement);
  defineElement('ms-skeleton', MsSkeletonElement);
  defineElement('ms-toaster', MsToasterElement);
  defineElement('ms-dialog', MsDialogElement);
  defineElement('ms-drawer', MsDrawerElement);
}

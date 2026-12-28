import {
  createTabSync,
  createWakeLock,
  isEyeDropperSupported,
  parseHexColor,
  pickScreenColor,
  probeBrowserCapabilities,
  type SampledColor,
  shareNative,
} from '@magic-scope/browser';
import { defineElement, hEl, MsElement } from '../base';

export class MsCapabilityMatrixElement extends MsElement {
  static observedAttributes = ['title'];
  protected render(): void {
    const reports = probeBrowserCapabilities();
    const okCount = reports.filter((r) => r.supported).length;
    const title = this.str('title', '当前浏览器前沿 Web API 探测矩阵');

    const grid = hEl('div', { class: 'ms-cap-matrix__grid' });
    for (const item of reports) {
      grid.appendChild(
        hEl(
          'div',
          {
            class: 'ms-cap-matrix__card',
            'data-supported': item.supported ? '' : null,
          },
          [
            hEl('div', { class: 'ms-cap-matrix__row' }, [
              hEl('span', { class: 'ms-cap-matrix__name' }, item.name),
              hEl('span', { class: 'ms-cap-matrix__tag' }, item.supported ? '原生' : '降级'),
            ]),
            hEl(
              'div',
              { class: 'ms-cap-matrix__meta' },
              item.supported ? item.api : `降级方案：${item.fallback}`,
            ),
          ],
        ),
      );
    }

    const root = hEl('section', { class: 'ms-cap-matrix' }, [
      hEl('div', { class: 'ms-browser-head' }, [
        hEl('div', {}, [
          hEl('h3', { class: 'ms-browser-title' }, title),
          hEl('p', { class: 'ms-browser-sub' }, '原生 Web Component 零依赖探测'),
        ]),
        hEl('span', { class: 'ms-cap-matrix__stats' }, `原生支持 ${okCount} / ${reports.length}`),
      ]),
      grid,
    ]);
    this.replaceChildren(root);
  }
}

export class MsEyeDropperElement extends MsElement {
  static observedAttributes = ['value'];
  private _color: SampledColor = parseHexColor('#8B5CF6');

  override connectedCallback(): void {
    const attr = this.getAttribute('value');
    if (attr) this._color = parseHexColor(attr);
    super.connectedCallback();
  }

  private _update(next: SampledColor): void {
    this._color = next;
    this.emit('ms-change', next);
    this.render();
  }

  protected render(): void {
    const supported = isEyeDropperSupported();
    const c = this._color;

    const actions = hEl('div', { class: 'ms-eyedropper__actions' });
    if (supported) {
      const btn = hEl(
        'button',
        { type: 'button', class: 'ms-browser-btn ms-browser-btn--primary' },
        '全屏吸管取色',
      );
      btn.addEventListener('click', async () => {
        const picked = await pickScreenColor();
        if (picked) this._update(picked);
      });
      actions.appendChild(btn);
    }
    const picker = hEl('input', {
      type: 'color',
      class: 'ms-eyedropper__fallback',
      value: c.hex,
      'aria-label': '选择颜色',
    }) as HTMLInputElement;
    picker.addEventListener('input', () => this._update(parseHexColor(picker.value)));
    actions.appendChild(picker);

    const spaces = hEl('div', { class: 'ms-eyedropper__spaces' });
    for (const [lab, val] of [
      ['HEX', c.hex],
      ['RGB', c.rgbCss],
      ['HSL', c.hslCss],
      ['OKLCH', c.oklchCss],
    ] as const) {
      spaces.appendChild(
        hEl('button', { type: 'button', class: 'ms-eyedropper__code' }, [
          hEl('span', {}, val),
          hEl('strong', {}, lab),
        ]),
      );
    }

    this.replaceChildren(
      hEl('section', { class: 'ms-eyedropper' }, [
        hEl('div', { class: 'ms-browser-head' }, [
          hEl('h3', { class: 'ms-browser-title' }, '原生 <ms-eye-dropper> 取色器'),
        ]),
        hEl('div', { class: 'ms-eyedropper__top' }, [
          hEl('div', { class: 'ms-eyedropper__swatch', style: `background:${c.hex}` }),
          actions,
        ]),
        spaces,
      ]),
    );
  }
}

export class MsWakeLockElement extends MsElement {
  private _active = false;
  private _ctrl = createWakeLock((v) => {
    this._active = v;
    if (this.isConnected) this.render();
  });

  override disconnectedCallback(): void {
    this._ctrl.dispose();
    super.disconnectedCallback();
  }

  protected render(): void {
    const btn = hEl(
      'button',
      {
        type: 'button',
        class: 'ms-browser-pill',
        'data-active': this._active ? '' : null,
      },
      [
        hEl('span', { class: 'ms-browser-pill__dot', 'aria-hidden': 'true' }),
        `屏幕常亮：${this._active ? '已锁定' : '未开启'}`,
      ],
    );
    btn.addEventListener('click', () => {
      if (this._active) void this._ctrl.release();
      else void this._ctrl.request();
    });
    this.replaceChildren(btn);
  }
}

export class MsShareButtonElement extends MsElement {
  static observedAttributes = ['title', 'text', 'url', 'label'];
  private _feedback: string | null = null;

  protected render(): void {
    const label = this._feedback ?? this.str('label', '系统级分享');
    const btn = hEl(
      'button',
      {
        type: 'button',
        class: 'ms-browser-pill',
        'data-active': this._feedback ? '' : null,
      },
      [hEl('span', { class: 'ms-browser-pill__dot', 'aria-hidden': 'true' }), label],
    );
    btn.addEventListener('click', async () => {
      const res = await shareNative({
        title: this.str('title', 'magic-scope'),
        text: this.str('text', ''),
        url: this.str('url', typeof window !== 'undefined' ? window.location.href : ''),
      });
      this._feedback = res.ok
        ? res.method === 'native'
          ? '已调起系统分享'
          : '已复制链接 ✓'
        : '已取消';
      this.render();
      setTimeout(() => {
        this._feedback = null;
        if (this.isConnected) this.render();
      }, 1500);
    });
    this.replaceChildren(btn);
  }
}

export class MsTabSyncElement extends MsElement {
  static observedAttributes = ['channel'];
  private _count = 0;
  private _msg = '跨标签页实时通道就绪';
  private _sync: ReturnType<typeof createTabSync<{ seq: number }>> | null = null;

  override connectedCallback(): void {
    this._sync = createTabSync<{ seq: number }>(this.str('channel', 'magic-scope-sync'), {
      onMessage: (d) => {
        this._count += 1;
        this._msg = `收到同源同步 #${d.seq}`;
        if (this.isConnected) this.render();
      },
    });
    super.connectedCallback();
  }

  override disconnectedCallback(): void {
    this._sync?.dispose();
    this._sync = null;
    super.disconnectedCallback();
  }

  protected render(): void {
    const btn = hEl(
      'button',
      {
        type: 'button',
        class: 'ms-browser-pill',
        'data-active': this._count > 0 ? '' : null,
      },
      [hEl('span', { class: 'ms-browser-pill__dot', 'aria-hidden': 'true' }), this._msg],
    );
    btn.addEventListener('click', () => {
      this._count += 1;
      this._sync?.broadcast({ seq: this._count });
      this._msg = `已广播 #${this._count}`;
      this.render();
    });
    this.replaceChildren(btn);
  }
}

export function registerBrowserElements(): void {
  defineElement('ms-capability-matrix', MsCapabilityMatrixElement);
  defineElement('ms-eye-dropper', MsEyeDropperElement);
  defineElement('ms-wake-lock', MsWakeLockElement);
  defineElement('ms-share-button', MsShareButtonElement);
  defineElement('ms-tab-sync', MsTabSyncElement);
}

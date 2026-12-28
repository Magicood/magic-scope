import { defineElement, hEl, MsElement } from '../base';

export class MsTextElement extends MsElement {
  static observedAttributes = ['size', 'tone', 'dimmed'];
  protected render(): void {
    const size = this.str('size', 'base');
    const tone = this.str('tone', '');
    const dimmed = this.bool('dimmed');
    this.replaceChildren(
      hEl(
        'span',
        {
          class: [
            'ms-text',
            `ms-text--size-${size}`,
            tone ? `ms-tone-${tone} ms-text--toned` : '',
            dimmed ? 'ms-text--dimmed' : '',
          ]
            .filter(Boolean)
            .join(' '),
        },
        this.slotText() || '极光语义文本',
      ),
    );
  }
}

export class MsHeadingElement extends MsElement {
  static observedAttributes = ['level'];
  protected render(): void {
    const level = Math.min(4, Math.max(1, this.num('level', 2)));
    this.replaceChildren(
      hEl(
        `h${level}` as 'h1' | 'h2' | 'h3' | 'h4',
        { class: 'ms-heading ms-heading--title' },
        this.slotText() || '极光工艺标题',
      ),
    );
  }
}

export class MsParagraphElement extends MsElement {
  static observedAttributes = ['dimmed'];
  protected render(): void {
    this.replaceChildren(
      hEl(
        'p',
        { class: this.bool('dimmed') ? 'ms-paragraph ms-paragraph--dimmed' : 'ms-paragraph' },
        this.slotText() || '采用光学排版比例与共享设计令牌的多框架段落文本。',
      ),
    );
  }
}

export class MsCodeElement extends MsElement {
  protected render(): void {
    this.replaceChildren(
      hEl(
        'code',
        { class: 'ms-code ms-code--inline ms-code--soft ms-tone-neutral' },
        this.slotText() || 'pnpm add @magic-scope/wc',
      ),
    );
  }
}

export class MsBlockquoteElement extends MsElement {
  static observedAttributes = ['tone', 'cite'];
  protected render(): void {
    const tone = this.str('tone', 'primary');
    const cite = this.str('cite', '');
    const kids: HTMLElement[] = [
      hEl('div', { class: 'ms-blockquote__content' }, this.slotText() || '纯自研、跨框架同源。'),
    ];
    if (cite)
      kids.push(
        hEl('footer', { class: 'ms-blockquote__footer' }, [
          hEl('cite', { class: 'ms-blockquote__cite' }, cite),
        ]),
      );
    this.replaceChildren(
      hEl('blockquote', { class: `ms-blockquote ms-blockquote--bordered ms-tone-${tone}` }, kids),
    );
  }
}

export class MsMarkElement extends MsElement {
  static observedAttributes = ['tone'];
  protected render(): void {
    const tone = this.str('tone', 'primary');
    this.replaceChildren(
      hEl('mark', { class: `ms-mark ms-tone-${tone}` }, this.slotText() || '高亮关键词'),
    );
  }
}

export class MsLabelElement extends MsElement {
  static observedAttributes = ['required'];
  protected render(): void {
    const req = this.bool('required');
    const kids: Array<HTMLElement | string> = [this.slotText() || '字段标签'];
    if (req) kids.push(hEl('span', { class: 'ms-label__required' }, ' *'));
    this.replaceChildren(hEl('label', { class: 'ms-label ms-label--md ms-tone-neutral' }, kids));
  }
}

export class MsListElement extends MsElement {
  static observedAttributes = ['items', 'ordered'];
  protected render(): void {
    const items = this.json<string[]>('items', ['React 19', 'Vue 3', 'Web Components']);
    const ordered = this.bool('ordered');
    const el = hEl(
      ordered ? 'ol' : 'ul',
      {
        class: `ms-list ${ordered ? 'ms-list--ordered' : 'ms-list--unordered'} ms-list--spacing-sm`,
      },
      items.map((text) =>
        hEl('li', { class: 'ms-list__item' }, [hEl('span', { class: 'ms-list__content' }, text)]),
      ),
    );
    this.replaceChildren(el);
  }
}

export class MsProseElement extends MsElement {
  static observedAttributes = ['size'];
  protected render(): void {
    const size = this.str('size', 'md');
    this.replaceChildren(
      hEl('article', { class: `ms-prose ms-prose--${size}` }, [
        hEl('h3', null, '长文排印 Prose'),
        hEl('p', null, this.slotText() || '自动约束行宽、段落间距与代码块视觉对比度。'),
      ]),
    );
  }
}

export class MsStackElement extends MsElement {
  static observedAttributes = ['direction', 'gap'];
  protected render(): void {
    const dir = this.str('direction', 'vertical');
    const gap = this.str('gap', 'var(--ms-space-3)');
    this.replaceChildren(
      hEl(
        'div',
        {
          class: `ms-stack ms-stack--${dir}`,
          style: `display:flex;flex-direction:${dir === 'horizontal' ? 'row' : 'column'};gap:${gap}`,
        },
        [
          hEl('span', { class: 'ms-badge ms-badge--soft ms-tone-primary' }, 'Stack A'),
          hEl('span', { class: 'ms-badge ms-badge--soft ms-tone-accent' }, 'Stack B'),
        ],
      ),
    );
  }
}

export class MsFlexElement extends MsElement {
  static observedAttributes = ['gap'];
  protected render(): void {
    const gap = this.str('gap', '0.75rem');
    this.replaceChildren(
      hEl('div', { class: 'ms-flex', style: `display:flex;flex-wrap:wrap;gap:${gap}` }, [
        hEl('span', { class: 'ms-badge ms-badge--soft ms-tone-info' }, 'Flex 1'),
        hEl('span', { class: 'ms-badge ms-badge--soft ms-tone-success' }, 'Flex 2'),
        hEl('span', { class: 'ms-badge ms-badge--soft ms-tone-primary' }, 'Flex 3'),
      ]),
    );
  }
}

export class MsGridElement extends MsElement {
  static observedAttributes = ['columns'];
  protected render(): void {
    const cols = this.num('columns', 3);
    this.replaceChildren(
      hEl(
        'div',
        {
          class: 'ms-grid',
          style: `display:grid;grid-template-columns:repeat(${cols},minmax(0,1fr));gap:0.75rem;inline-size:100%`,
        },
        Array.from({ length: cols }, (_, i) =>
          hEl(
            'div',
            { class: 'ms-card ms-card--outlined', style: 'padding:0.75rem;text-align:center' },
            `网格 #${i + 1}`,
          ),
        ),
      ),
    );
  }
}

export class MsContainerElement extends MsElement {
  protected render(): void {
    this.replaceChildren(
      hEl(
        'div',
        {
          class: 'ms-container ms-container--centered',
          style: 'padding:0.85rem;border:1px dashed var(--ms-color-border);border-radius:10px',
        },
        this.slotText() || '居中定宽容器 Container',
      ),
    );
  }
}

export class MsCenterElement extends MsElement {
  protected render(): void {
    this.replaceChildren(
      hEl(
        'div',
        {
          class: 'ms-center',
          style:
            'min-block-size:4.5rem;border:1px dashed var(--ms-color-border);border-radius:10px',
        },
        this.slotText() || '绝对居中 Center',
      ),
    );
  }
}

export class MsAspectRatioElement extends MsElement {
  static observedAttributes = ['ratio'];
  protected render(): void {
    const ratio = this.str('ratio', '16 / 9');
    this.replaceChildren(
      hEl(
        'div',
        {
          class: 'ms-aspect-ratio ms-aspect-ratio--rounded-lg',
          style: `aspect-ratio:${ratio};max-inline-size:18rem;background:linear-gradient(135deg,#8B5CF6,#0EA5E9);color:#fff;display:grid;place-items:center`,
        },
        [
          hEl(
            'div',
            { class: 'ms-aspect-ratio__content', style: 'display:grid;place-items:center' },
            `比例 ${ratio}`,
          ),
        ],
      ),
    );
  }
}

export class MsScrollAreaElement extends MsElement {
  protected render(): void {
    this.replaceChildren(
      hEl('div', { class: 'ms-scroll-area ms-scroll-area--vertical' }, [
        hEl(
          'div',
          {
            class: 'ms-scroll-area__viewport',
            style:
              'max-block-size:9rem;overflow-y:auto;padding:0.75rem;border:1px solid var(--ms-color-border);border-radius:10px',
          },
          Array.from({ length: 8 }, (_, i) =>
            hEl('div', { style: 'padding:0.28rem 0' }, `滚动内容条目 #${i + 1} · Aurora Craft`),
          ),
        ),
      ]),
    );
  }
}

export class MsSplitterElement extends MsElement {
  private _ratio = 50;
  protected render(): void {
    const gutter = hEl(
      'button',
      { type: 'button', class: 'ms-splitter__gutter', 'aria-label': '切换比例' },
      [hEl('span', { class: 'ms-splitter__handle' })],
    );
    gutter.addEventListener('click', () => {
      this._ratio = this._ratio === 50 ? 35 : this._ratio === 35 ? 65 : 50;
      this.render();
    });
    this.replaceChildren(
      hEl(
        'div',
        {
          class: 'ms-splitter ms-splitter--horizontal',
          style: 'min-block-size:7rem;inline-size:100%',
        },
        [
          hEl(
            'div',
            { class: 'ms-splitter__panel', style: `flex:0 0 ${this._ratio}%;padding:0.75rem` },
            `左侧 ${this._ratio}%`,
          ),
          gutter,
          hEl(
            'div',
            { class: 'ms-splitter__panel', style: 'flex:1 1 0%;padding:0.75rem' },
            `右侧 ${100 - this._ratio}%`,
          ),
        ],
      ),
    );
  }
}

export class MsVisuallyHiddenElement extends MsElement {
  protected render(): void {
    this.replaceChildren(
      hEl('div', null, [
        hEl('span', { class: 'ms-visually-hidden' }, this.slotText() || '屏幕阅读器专享提示文本'),
        hEl(
          'span',
          { class: 'ms-badge ms-badge--soft ms-tone-info' },
          '已隐藏视觉并保留读屏可访问性',
        ),
      ]),
    );
  }
}

export class MsWatermarkElement extends MsElement {
  static observedAttributes = ['content'];
  protected render(): void {
    const content = this.str('content', 'magic-scope');
    const svg = encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="100"><text x="16" y="60" fill="currentColor" opacity="0.16" font-size="14" transform="rotate(-20 90 50)">${content}</text></svg>`,
    );
    this.replaceChildren(
      hEl(
        'div',
        {
          class: 'ms-watermark',
          style:
            'min-block-size:7rem;padding:1rem;border:1px solid var(--ms-color-border);border-radius:10px',
        },
        [
          hEl('p', null, this.slotText() || '带防篡改水印层的内容容器'),
          hEl('div', {
            class: 'ms-watermark__overlay',
            'aria-hidden': 'true',
            style: `background-image:url("data:image/svg+xml,${svg}")`,
          }),
        ],
      ),
    );
  }
}

export class MsMarqueeElement extends MsElement {
  static observedAttributes = ['items'];
  protected render(): void {
    const items = this.json<string[]>('items', [
      'React 19',
      'Vue 3',
      'Web Components',
      '@magic-scope/mcp',
      'Aurora Craft',
    ]);
    const mk = () =>
      hEl(
        'div',
        { class: 'ms-marquee__group' },
        items.map((t) => hEl('span', { class: 'ms-badge ms-badge--soft ms-tone-primary' }, t)),
      );
    this.replaceChildren(
      hEl('div', { class: 'ms-marquee ms-marquee--pause-hover ms-marquee--gradient' }, [
        hEl('div', { class: 'ms-marquee__track' }, [mk(), mk()]),
      ]),
    );
  }
}

export class MsToolbarElement extends MsElement {
  private _active = 'bold';
  protected render(): void {
    const items = [
      { id: 'bold', label: '加粗' },
      { id: 'italic', label: '斜体' },
      { id: 'code', label: '代码' },
    ];
    this.replaceChildren(
      hEl(
        'div',
        { class: 'ms-toolbar ms-toolbar--outline', role: 'toolbar' },
        items.map((it) => {
          const btn = hEl(
            'button',
            {
              type: 'button',
              class: `ms-toolbar__button ${this._active === it.id ? 'ms-toolbar__button--soft' : 'ms-toolbar__button--ghost'}`,
            },
            it.label,
          );
          btn.addEventListener('click', () => {
            this._active = it.id;
            this.emit('ms-select', { id: it.id });
            this.render();
          });
          return btn;
        }),
      ),
    );
  }
}

export function registerParityLayoutElements(): void {
  defineElement('ms-text', MsTextElement);
  defineElement('ms-heading', MsHeadingElement);
  defineElement('ms-paragraph', MsParagraphElement);
  defineElement('ms-code', MsCodeElement);
  defineElement('ms-blockquote', MsBlockquoteElement);
  defineElement('ms-mark', MsMarkElement);
  defineElement('ms-label', MsLabelElement);
  defineElement('ms-list', MsListElement);
  defineElement('ms-prose', MsProseElement);
  defineElement('ms-stack', MsStackElement);
  defineElement('ms-flex', MsFlexElement);
  defineElement('ms-grid', MsGridElement);
  defineElement('ms-container', MsContainerElement);
  defineElement('ms-center', MsCenterElement);
  defineElement('ms-aspect-ratio', MsAspectRatioElement);
  defineElement('ms-scroll-area', MsScrollAreaElement);
  defineElement('ms-splitter', MsSplitterElement);
  defineElement('ms-visually-hidden', MsVisuallyHiddenElement);
  defineElement('ms-watermark', MsWatermarkElement);
  defineElement('ms-marquee', MsMarqueeElement);
  defineElement('ms-toolbar', MsToolbarElement);
}

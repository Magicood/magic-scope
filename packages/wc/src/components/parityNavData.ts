import { defineElement, hEl, MsElement } from '../base';

export class MsTableElement extends MsElement {
  static observedAttributes = ['stripe', 'hoverable', 'tone', 'size'];

  protected render(): void {
    const stripe = this.bool('stripe');
    const hoverable = this.hasAttribute('hoverable')
      ? this.getAttribute('hoverable') !== 'false'
      : true;
    const tone = this.str('tone', 'primary');
    const size = this.str('size', 'md');
    const headers = ['成员', '团队', '任务数'];
    const rows = [
      ['Mira Chen', '产品', '3'],
      ['Jonas Park', '研发', '7'],
      ['Ann Lee', '设计', '5'],
    ];
    const wrapClass = [
      'ms-table-wrap',
      `ms-tone-${tone}`,
      size !== 'md' ? `ms-table-wrap--${size}` : '',
      stripe ? 'ms-table-wrap--stripe' : '',
      hoverable ? 'ms-table-wrap--hoverable' : '',
    ]
      .filter(Boolean)
      .join(' ');
    this.replaceChildren(
      hEl('div', { class: wrapClass }, [
        hEl('table', { class: 'ms-table' }, [
          hEl('thead', { class: 'ms-table__head' }, [
            hEl('tr', { class: 'ms-table__row' }, [
              hEl('th', { class: 'ms-table__th' }, headers[0]),
              hEl('th', { class: 'ms-table__th' }, headers[1]),
              hEl('th', { class: 'ms-table__th ms-table__th--end' }, headers[2]),
            ]),
          ]),
          hEl(
            'tbody',
            { class: 'ms-table__body' },
            rows.map((r) =>
              hEl(
                'tr',
                { class: 'ms-table__row ms-table__row--data' },
                r.map((c, idx) =>
                  hEl(
                    'td',
                    {
                      class: idx === 2 ? 'ms-table__td ms-table__td--end' : 'ms-table__td',
                      'data-label': headers[idx] ?? '',
                    },
                    c,
                  ),
                ),
              ),
            ),
          ),
        ]),
      ]),
    );
  }
}

export class MsTreeElement extends MsElement {
  private _open = true;
  protected render(): void {
    const toggle = hEl(
      'button',
      { type: 'button', class: 'ms-tree__toggle' },
      this._open ? '▾' : '▸',
    );
    toggle.addEventListener('click', () => {
      this._open = !this._open;
      this.render();
    });
    const kids: HTMLElement[] = [
      hEl('div', { class: 'ms-tree__node ms-tree__node--selected' }, [
        toggle,
        hEl('span', null, 'packages/'),
      ]),
    ];
    if (this._open) {
      for (const name of ['tokens', 'core', 'browser', 'server', 'mcp']) {
        kids.push(
          hEl(
            'div',
            { class: 'ms-tree__node', style: 'padding-inline-start:1.25rem' },
            `• ${name}`,
          ),
        );
      }
    }
    this.replaceChildren(hEl('div', { class: 'ms-tree ms-tree--line', role: 'tree' }, kids));
  }
}

export class MsCarouselElement extends MsElement {
  private _idx = 0;
  private _slides = [
    'Aurora Craft 极光工艺',
    'React · Vue 3 · WC 94/94 全对齐',
    '全栈后端与独立 MCP 协议',
  ];
  protected render(): void {
    const prev = hEl(
      'button',
      { type: 'button', class: 'ms-carousel__arrow ms-carousel__arrow--prev' },
      '‹',
    );
    const next = hEl(
      'button',
      { type: 'button', class: 'ms-carousel__arrow ms-carousel__arrow--next' },
      '›',
    );
    prev.addEventListener('click', () => {
      this._idx = (this._idx - 1 + this._slides.length) % this._slides.length;
      this.render();
    });
    next.addEventListener('click', () => {
      this._idx = (this._idx + 1) % this._slides.length;
      this.render();
    });
    this.replaceChildren(
      hEl('div', { class: 'ms-carousel ms-carousel--slide' }, [
        hEl(
          'div',
          { class: 'ms-carousel__viewport', style: 'padding:1.8rem 3rem;text-align:center' },
          [
            hEl('div', { class: 'ms-carousel__slide' }, [
              hEl('strong', null, this._slides[this._idx] ?? ''),
            ]),
          ],
        ),
        prev,
        next,
      ]),
    );
  }
}

export class MsImageElement extends MsElement {
  static observedAttributes = ['src', 'alt'];
  protected render(): void {
    const fallback =
      'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="320" height="170"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%25" stop-color="%238B5CF6"/><stop offset="100%25" stop-color="%2310B981"/></linearGradient></defs><rect width="320" height="170" fill="url(%23g)"/><text x="24" y="94" fill="white" font-size="18" font-family="sans-serif">magic-scope WC Image</text></svg>';
    this.replaceChildren(
      hEl('div', { class: 'ms-image ms-image--rounded-lg' }, [
        hEl('img', {
          src: this.str('src', fallback),
          alt: this.str('alt', '极光图片'),
          class: 'ms-image__img ms-image__img--loaded ms-image__img--fit-cover',
        }),
      ]),
    );
  }
}

export class MsSpinElement extends MsElement {
  static observedAttributes = ['tip', 'spinning', 'size', 'tone'];
  protected render(): void {
    const spinning = this.hasAttribute('spinning')
      ? this.getAttribute('spinning') !== 'false'
      : true;
    const size = this.str('size', 'md');
    const tone = this.str('tone', 'primary');
    const tip = this.str('tip', '加载中…');
    this.replaceChildren(
      hEl(
        'div',
        {
          class: spinning ? 'ms-spin ms-spin--spinning' : 'ms-spin',
          style:
            'min-block-size:5rem;padding:1rem;border:1px solid var(--ms-color-border);border-radius:var(--ms-radius-md)',
        },
        [
          hEl('div', null, '受保护的数据面板内容'),
          ...(spinning
            ? [
                hEl('div', { class: 'ms-spin__overlay' }, [
                  hEl(
                    'span',
                    { class: `ms-spinner ms-spinner--${size} ms-spinner--ring ms-tone-${tone}` },
                    [
                      hEl('span', { class: 'ms-spinner__indicator' }),
                      tip ? hEl('span', { class: 'ms-spin__tip' }, tip) : null,
                    ],
                  ),
                ]),
              ]
            : []),
        ],
      ),
    );
  }
}

export class MsTourElement extends MsElement {
  private _step = 0;
  private _steps = [
    ['第 1 步 · 选择框架', 'React / Vue 3 / Web Components 全量 94 组件对齐'],
    ['第 2 步 · 启用全栈与 MCP', '零依赖 Node 后端与独立 AI 协议服务开箱即用'],
  ];
  protected render(): void {
    const next = hEl(
      'button',
      { type: 'button', class: 'ms-button ms-button--solid ms-button--sm ms-tone-primary' },
      '下一步',
    );
    next.addEventListener('click', () => {
      this._step = (this._step + 1) % this._steps.length;
      this.render();
    });
    const cur = this._steps[this._step] ?? ['', ''];
    this.replaceChildren(
      hEl('div', { class: 'ms-tour__card', style: 'position:relative;max-inline-size:20rem' }, [
        hEl('div', { class: 'ms-tour__title' }, cur[0] ?? ''),
        hEl('p', { class: 'ms-tour__desc' }, cur[1] ?? ''),
        hEl('div', { class: 'ms-tour__footer' }, [
          hEl('span', { class: 'ms-tour__counter' }, `${this._step + 1} / ${this._steps.length}`),
          next,
        ]),
      ]),
    );
  }
}

export class MsCollapsibleElement extends MsElement {
  private _open = true;
  protected render(): void {
    const btn = hEl(
      'button',
      { type: 'button', class: 'ms-collapsible__trigger', 'aria-expanded': String(this._open) },
      '点击展开 / 收起折叠面板',
    );
    btn.addEventListener('click', () => {
      this._open = !this._open;
      this.render();
    });
    const kids: HTMLElement[] = [btn];
    if (this._open) {
      kids.push(
        hEl(
          'div',
          { class: 'ms-collapsible__content' },
          this.slotText() || '零框架依赖原生折叠内容区。',
        ),
      );
    }
    this.replaceChildren(
      hEl('div', { class: `ms-collapsible ${this._open ? 'ms-collapsible--open' : ''}` }, kids),
    );
  }
}

export class MsAffixElement extends MsElement {
  protected render(): void {
    this.replaceChildren(
      hEl('div', { class: 'ms-affix', style: 'position:sticky;inset-block-start:12px' }, [
        hEl('div', { class: 'ms-affix__content' }, [
          hEl(
            'span',
            { class: 'ms-badge ms-badge--solid ms-tone-primary' },
            this.slotText() || '固钉吸附 Affix',
          ),
        ]),
      ]),
    );
  }
}

export class MsAnchorElement extends MsElement {
  private _active = '#tokens';
  protected render(): void {
    const links: ReadonlyArray<[string, string]> = [
      ['#tokens', 'OKLCH 令牌'],
      ['#browser', '现代浏览器 API'],
      ['#mcp', 'MCP 协议服务'],
    ];
    this.replaceChildren(
      hEl('nav', { class: 'ms-anchor ms-anchor--md' }, [
        hEl(
          'ul',
          { class: 'ms-anchor__list' },
          links.map(([href, text]) => {
            const a = hEl(
              'a',
              {
                href,
                class: `ms-anchor__link ${this._active === href ? 'ms-anchor__link--active' : ''}`,
              },
              text,
            );
            a.addEventListener('click', (e) => {
              e.preventDefault();
              this._active = href;
              this.render();
            });
            return hEl('li', { class: 'ms-anchor__item' }, [a]);
          }),
        ),
      ]),
    );
  }
}

export class MsBackTopElement extends MsElement {
  protected render(): void {
    const btn = hEl(
      'button',
      { type: 'button', class: 'ms-back-top', style: 'position:static', 'aria-label': '返回顶部' },
      [hEl('span', { class: 'ms-back-top__icon' }, '↑')],
    );
    btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
    this.replaceChildren(btn);
  }
}

export class MsFloatButtonElement extends MsElement {
  protected render(): void {
    const btn = hEl(
      'button',
      {
        type: 'button',
        class: 'ms-float-button ms-float-button--primary ms-tone-primary',
        style: 'position:static',
      },
      [
        hEl('span', { class: 'ms-float-button__body' }, [
          hEl('span', { class: 'ms-float-button__icon' }, '✦'),
        ]),
      ],
    );
    this.replaceChildren(btn);
  }
}

export class MsCommandElement extends MsElement {
  private _q = '';
  protected render(): void {
    const items = ['切换极光暗色主题', '调用 MCP 工具', '演练分片秒传'];
    const ipt = hEl('input', {
      type: 'search',
      class: 'ms-command__input',
      value: this._q,
      placeholder: '输入命令过滤…',
    }) as HTMLInputElement;
    ipt.addEventListener('input', () => {
      this._q = ipt.value;
      this.render();
    });
    const list = items.filter((i) => i.includes(this._q));
    this.replaceChildren(
      hEl('div', { class: 'ms-command' }, [
        hEl('div', { class: 'ms-command__input-row' }, [ipt]),
        hEl(
          'div',
          { class: 'ms-command__list' },
          list.map((it) => hEl('button', { type: 'button', class: 'ms-command__item' }, it)),
        ),
      ]),
    );
  }
}

export class MsMenuElement extends MsElement {
  protected render(): void {
    this.replaceChildren(
      hEl('div', { class: 'ms-menu', role: 'menu' }, [
        hEl('button', { type: 'button', class: 'ms-menu__item' }, '编辑节点'),
        hEl('button', { type: 'button', class: 'ms-menu__item' }, '导出配置'),
        hEl('button', { type: 'button', class: 'ms-menu__item ms-menu__item--danger' }, '移除实例'),
      ]),
    );
  }
}

export class MsDropdownElement extends MsElement {
  private _open = false;
  protected render(): void {
    const btn = hEl(
      'button',
      { type: 'button', class: 'ms-button ms-button--outline ms-button--md' },
      '操作菜单 ▾',
    );
    btn.addEventListener('click', () => {
      this._open = !this._open;
      this.render();
    });
    const kids: HTMLElement[] = [btn];
    if (this._open) {
      kids.push(
        hEl('div', { class: 'ms-dropdown__panel', style: 'margin-block-start:0.4rem' }, [
          hEl('div', { class: 'ms-dropdown__menu' }, [
            hEl('button', { type: 'button', class: 'ms-dropdown__item' }, '复制三框架代码'),
            hEl('button', { type: 'button', class: 'ms-dropdown__item' }, '执行 MCP 审计'),
          ]),
        ]),
      );
    }
    this.replaceChildren(hEl('div', { class: 'ms-dropdown' }, kids));
  }
}

export class MsMenubarElement extends MsElement {
  private _open = '';
  protected render(): void {
    const groups = [
      ['文件', ['新建页面', '导出蓝图']],
      ['视图', ['暗色主题', '亮色主题']],
    ] as const;
    this.replaceChildren(
      hEl(
        'div',
        { class: 'ms-menubar', role: 'menubar' },
        groups.map(([label, items]) => {
          const trig = hEl(
            'button',
            {
              type: 'button',
              class: `ms-menubar__trigger ${this._open === label ? 'ms-menubar__trigger--open' : ''}`,
            },
            label,
          );
          trig.addEventListener('click', () => {
            this._open = this._open === label ? '' : label;
            this.render();
          });
          const kids: HTMLElement[] = [trig];
          if (this._open === label) {
            kids.push(
              hEl('div', { class: 'ms-menubar__panel' }, [
                hEl(
                  'div',
                  { class: 'ms-menubar__list' },
                  items.map((x) => hEl('button', { type: 'button', class: 'ms-menubar__item' }, x)),
                ),
              ]),
            );
          }
          return hEl('div', { class: 'ms-menubar__menu ms-menubar__menu--top' }, kids);
        }),
      ),
    );
  }
}

export class MsNavigationMenuElement extends MsElement {
  protected render(): void {
    this.replaceChildren(
      hEl('nav', { class: 'ms-navmenu' }, [
        hEl('ul', { class: 'ms-navmenu__list' }, [
          hEl('li', { class: 'ms-navmenu__item' }, [
            hEl('a', { href: '#/~studio', class: 'ms-navmenu__link' }, '工作台'),
          ]),
          hEl('li', { class: 'ms-navmenu__item' }, [
            hEl('a', { href: '#/~browser', class: 'ms-navmenu__link' }, '浏览器能力'),
          ]),
          hEl('li', { class: 'ms-navmenu__item' }, [
            hEl('a', { href: '#/~fullstack', class: 'ms-navmenu__link' }, '全栈与 MCP'),
          ]),
        ]),
      ]),
    );
  }
}

export class MsAlertDialogElement extends MsElement {
  private _open = false;
  protected render(): void {
    const trigger = hEl(
      'button',
      { type: 'button', class: 'ms-button ms-button--solid ms-button--sm ms-tone-danger' },
      '打开高危确认弹窗',
    );
    trigger.addEventListener('click', () => {
      this._open = true;
      this.render();
    });
    const kids: HTMLElement[] = [trigger];
    if (this._open) {
      const cancel = hEl(
        'button',
        { type: 'button', class: 'ms-button ms-button--outline ms-button--sm' },
        '取消',
      );
      const ok = hEl(
        'button',
        { type: 'button', class: 'ms-button ms-button--solid ms-button--sm ms-tone-danger' },
        '确认执行',
      );
      cancel.addEventListener('click', () => {
        this._open = false;
        this.render();
      });
      ok.addEventListener('click', () => {
        this._open = false;
        this.emit('ms-confirm', {});
        this.render();
      });
      kids.push(
        hEl(
          'div',
          {
            class: 'ms-alert-dialog__panel',
            role: 'alertdialog',
            style: 'margin-block-start:0.5rem',
          },
          [
            hEl('div', { class: 'ms-alert-dialog__body' }, [
              hEl('h4', { class: 'ms-alert-dialog__title' }, '确认清空服务端临时分片？'),
              hEl('div', { class: 'ms-alert-dialog__actions' }, [cancel, ok]),
            ]),
          ],
        ),
      );
    }
    this.replaceChildren(hEl('div', null, kids));
  }
}

export class MsContextMenuElement extends MsElement {
  private _open = false;
  protected render(): void {
    const area = hEl(
      'div',
      {
        style:
          'padding:1rem;border:1px dashed var(--ms-color-border);border-radius:10px;text-align:center',
      },
      '在此区域右键唤起原生 ContextMenu',
    );
    area.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      this._open = true;
      this.render();
    });
    const kids: HTMLElement[] = [area];
    if (this._open) {
      kids.push(
        hEl('div', { class: 'ms-menu ms-context-menu', style: 'margin-block-start:0.45rem' }, [
          hEl('button', { type: 'button', class: 'ms-menu__item' }, '复制元素路径'),
          hEl('button', { type: 'button', class: 'ms-menu__item' }, '打开 MCP 检查'),
        ]),
      );
    }
    this.replaceChildren(hEl('div', { class: 'ms-context-menu-area' }, kids));
  }
}

export class MsHoverCardElement extends MsElement {
  private _open = false;
  protected render(): void {
    const btn = hEl(
      'button',
      { type: 'button', class: 'ms-button ms-button--ghost ms-button--sm ms-tone-primary' },
      '@magic-scope/wc',
    );
    btn.addEventListener('click', () => {
      this._open = !this._open;
      this.render();
    });
    const kids: HTMLElement[] = [btn];
    if (this._open) {
      kids.push(
        hEl(
          'div',
          { class: 'ms-hover-card__panel', style: 'margin-block-start:0.4rem' },
          '零框架依赖原生自定义元素，全量覆盖 94 个核心组件。',
        ),
      );
    }
    this.replaceChildren(hEl('span', { class: 'ms-hover-card' }, kids));
  }
}

export class MsPopconfirmElement extends MsElement {
  private _open = false;
  protected render(): void {
    const trigger = hEl(
      'button',
      { type: 'button', class: 'ms-button ms-button--outline ms-button--sm ms-tone-danger' },
      '删除条目',
    );
    trigger.addEventListener('click', () => {
      this._open = !this._open;
      this.render();
    });
    const kids: HTMLElement[] = [trigger];
    if (this._open) {
      const ok = hEl(
        'button',
        { type: 'button', class: 'ms-button ms-button--solid ms-button--sm ms-tone-danger' },
        '确定',
      );
      ok.addEventListener('click', () => {
        this._open = false;
        this.emit('ms-confirm', {});
        this.render();
      });
      kids.push(
        hEl(
          'div',
          {
            class: 'ms-popconfirm__body',
            style:
              'padding:0.7rem;border:1px solid var(--ms-color-border);border-radius:10px;margin-block-start:0.45rem',
          },
          [
            hEl('div', { class: 'ms-popconfirm__title' }, '确认删除这条记录？'),
            hEl('div', { class: 'ms-popconfirm__actions' }, [ok]),
          ],
        ),
      );
    }
    this.replaceChildren(hEl('div', null, kids));
  }
}

export function registerParityNavDataElements(): void {
  defineElement('ms-table', MsTableElement);
  defineElement('ms-tree', MsTreeElement);
  defineElement('ms-carousel', MsCarouselElement);
  defineElement('ms-image', MsImageElement);
  defineElement('ms-spin', MsSpinElement);
  defineElement('ms-tour', MsTourElement);
  defineElement('ms-collapsible', MsCollapsibleElement);
  defineElement('ms-affix', MsAffixElement);
  defineElement('ms-anchor', MsAnchorElement);
  defineElement('ms-back-top', MsBackTopElement);
  defineElement('ms-float-button', MsFloatButtonElement);
  defineElement('ms-command', MsCommandElement);
  defineElement('ms-menu', MsMenuElement);
  defineElement('ms-dropdown', MsDropdownElement);
  defineElement('ms-menubar', MsMenubarElement);
  defineElement('ms-navigation-menu', MsNavigationMenuElement);
  defineElement('ms-alert-dialog', MsAlertDialogElement);
  defineElement('ms-context-menu', MsContextMenuElement);
  defineElement('ms-hover-card', MsHoverCardElement);
  defineElement('ms-popconfirm', MsPopconfirmElement);
}

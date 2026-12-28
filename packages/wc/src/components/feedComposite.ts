import {
  type ChatMessage,
  clampSwipeOffset,
  computePullResistance,
  countOrgNodes,
  countUnreadNotifications,
  distributeMasonry,
  type FilterFieldDef,
  type FilterValues,
  filterNotifications,
  type NotificationCategory,
  type NotificationItem,
  type OrgNode,
  type PullRefreshState,
  resolveSwipeSnap,
  type SwipeActionItem,
  toggleOrgNodeCollapse,
} from '@magic-scope/core';
import { defineElement, hEl, MsElement } from '../base';

/* —— <ms-pull-to-refresh> —— */
export class MsPullToRefreshElement extends MsElement {
  static observedAttributes = ['hint', 'threshold'];
  private _state: PullRefreshState = 'idle';
  private _distance = 0;
  private _items = ['集群日志同步 #104', '网关熔断恢复 #103', '构建产物归档 #102'];

  private _trigger(): void {
    if (this._state === 'refreshing') return;
    this._state = 'refreshing';
    this._distance = 48;
    this.render();
    this.emit('ms-refresh', {});
    setTimeout(() => {
      const nextId = 105 + this._items.length;
      this._items = [`实时事件流 #${nextId} (${new Date().toLocaleTimeString()})`, ...this._items];
      this._state = 'idle';
      this._distance = 0;
      this.render();
    }, 450);
  }

  protected render(): void {
    const btn = hEl(
      'button',
      {
        type: 'button',
        class: 'ms-ptr__trigger',
        disabled: this._state === 'refreshing' ? '' : null,
      },
      this._state === 'refreshing' ? '刷新中…' : '↻ 立即刷新',
    );
    btn.addEventListener('click', () => this._trigger());

    const body = hEl('div', { class: 'ms-ptr__body' });
    let startY: number | null = null;
    body.addEventListener('pointerdown', (e) => {
      if (e.button === 0) startY = e.clientY;
    });
    body.addEventListener('pointermove', (e) => {
      if (startY === null || this._state === 'refreshing') return;
      const p = computePullResistance(e.clientY - startY, this.num('threshold', 64));
      this._distance = p.distance;
      this._state = p.state;
      this.render();
    });
    body.addEventListener('pointerup', () => {
      if (startY === null) return;
      startY = null;
      if (this._state === 'ready') this._trigger();
      else {
        this._distance = 0;
        this._state = 'idle';
        this.render();
      }
    });

    for (const row of this._items) {
      body.appendChild(
        hEl(
          'div',
          { style: 'padding:0.45rem 0;border-bottom:1px solid var(--ms-color-border)' },
          row,
        ),
      );
    }

    this.replaceChildren(
      hEl('section', { class: 'ms-ptr', 'data-state': this._state }, [
        hEl('div', { class: 'ms-ptr__bar' }, [
          hEl('span', {}, this.str('hint', '向下拖拽或点击刷新最新记录')),
          btn,
        ]),
        hEl(
          'div',
          { class: 'ms-ptr__indicator', style: `block-size:${this._distance}px` },
          this._distance > 10
            ? [hEl('span', {}, this._state === 'refreshing' ? '◌ 同步中…' : '↓ 松开刷新')]
            : [],
        ),
        body,
      ]),
    );
  }
}

/* —— <ms-infinite-scroll> —— */
export class MsInfiniteScrollElement extends MsElement {
  static observedAttributes = ['total', 'page-size'];
  private _loaded = 4;
  private _loading = false;

  protected render(): void {
    const total = this.num('total', 12);
    const pageSize = this.num('page-size', 4);
    const hasMore = this._loaded < total;

    const list = hEl('div', { class: 'ms-inf__content' });
    for (let i = 1; i <= this._loaded; i++) {
      list.appendChild(
        hEl(
          'div',
          {
            style:
              'padding:0.5rem 0.7rem;border:1px solid var(--ms-color-border);border-radius:var(--ms-radius-md)',
          },
          `流式分页数据记录 #${i}`,
        ),
      );
    }

    const footer = hEl('div', { class: 'ms-inf__footer' });
    if (this._loading) {
      footer.appendChild(hEl('span', {}, '◌ 正在加载下一批…'));
    } else if (hasMore) {
      const btn = hEl('button', { type: 'button', class: 'ms-inf__btn' }, '↓ 加载更多');
      btn.addEventListener('click', () => {
        this._loading = true;
        this.render();
        setTimeout(() => {
          this._loaded = Math.min(total, this._loaded + pageSize);
          this._loading = false;
          this.emit('ms-load-more', { loaded: this._loaded, total });
          this.render();
        }, 300);
      });
      footer.appendChild(btn);
    } else {
      footer.appendChild(hEl('span', {}, '✓ 已加载全部内容'));
    }
    footer.appendChild(
      hEl('span', { class: 'ms-inf__meta' }, `已展示 ${this._loaded} / ${total} 项`),
    );

    this.replaceChildren(hEl('div', { class: 'ms-inf' }, [list, footer]));
  }
}

/* —— <ms-swipe-action> —— */
export class MsSwipeActionElement extends MsElement {
  static observedAttributes = ['label'];
  private _offset = 0;
  private _actions: SwipeActionItem[] = [
    { key: 'pin', label: '置顶', tone: 'primary' },
    { key: 'delete', label: '删除', tone: 'danger' },
  ];

  protected render(): void {
    const rightWidth = this._actions.length * 74;
    const tray = hEl('div', {
      class: 'ms-swipe__tray ms-swipe__tray--right',
      style: `inline-size:${rightWidth}px`,
    });
    for (const act of this._actions) {
      const btn = hEl(
        'button',
        {
          type: 'button',
          class: `ms-swipe__act ${act.tone ? `ms-swipe__act--${act.tone}` : ''}`,
          style: 'inline-size:74px',
        },
        act.label,
      );
      btn.addEventListener('click', () => {
        this.emit('ms-action', { key: act.key });
        this._offset = 0;
        this.render();
      });
      tray.appendChild(btn);
    }

    const content = hEl(
      'div',
      { class: 'ms-swipe__content', style: `transform:translate3d(${this._offset}px,0,0)` },
      this.str('label', '← 向左滑动查看快捷操作（支持鼠标拖动）'),
    );
    let startX: number | null = null;
    const base = this._offset;
    content.addEventListener('pointerdown', (e) => {
      if (e.button === 0) startX = e.clientX;
    });
    content.addEventListener('pointermove', (e) => {
      if (startX === null) return;
      this._offset = clampSwipeOffset(base + (e.clientX - startX), 0, rightWidth);
      content.style.transform = `translate3d(${this._offset}px,0,0)`;
    });
    content.addEventListener('pointerup', () => {
      if (startX === null) return;
      startX = null;
      this._offset = resolveSwipeSnap(this._offset, 0, rightWidth).targetOffset;
      this.render();
    });

    this.replaceChildren(hEl('div', { class: 'ms-swipe' }, [tray, content]));
  }
}

/* —— <ms-masonry> —— */
export class MsMasonryElement extends MsElement {
  static observedAttributes = ['columns'];
  private _items = [
    { title: '极光设计系统 Token', h: 120 },
    { title: 'OKLCH 广色域派生', h: 165 },
    { title: '万级虚拟表格引擎', h: 135 },
    { title: 'WebGPU 算力探测', h: 150 },
    { title: 'OPFS 沙箱文件系统', h: 115 },
    { title: '原生 Web Components', h: 160 },
  ];

  protected render(): void {
    const cols = distributeMasonry(this._items, this.num('columns', 3), (it) => it.h);
    const grid = hEl('div', {
      class: 'ms-masonry',
      style: `grid-template-columns:repeat(${cols.length},minmax(0,1fr));gap:12px`,
    });
    for (const col of cols) {
      const colEl = hEl('div', { class: 'ms-masonry__col', style: 'gap:12px' });
      for (const { item } of col.items) {
        colEl.appendChild(
          hEl(
            'div',
            {
              class: 'ms-masonry__item',
              style: `min-block-size:${item.h}px;padding:0.85rem;border:1px solid var(--ms-color-border);border-radius:var(--ms-radius-md);background:var(--ms-color-surface)`,
            },
            item.title,
          ),
        );
      }
      grid.appendChild(colEl);
    }
    this.replaceChildren(grid);
  }
}

/* —— <ms-notification-center> —— */
export class MsNotificationCenterElement extends MsElement {
  static observedAttributes = ['title'];
  private _cat: NotificationCategory = 'all';
  private _items: NotificationItem[] = [
    {
      id: 'n1',
      title: '边缘节点 P99 延迟升高',
      message: 'sg-edge-04 在过去 2 分钟延迟超过 180ms。',
      category: 'alert',
      time: '刚刚',
      read: false,
      tone: 'danger',
    },
    {
      id: 'n2',
      title: '金丝雀灰度放量至 50%',
      message: '核心网关 v4.2.1 零报错通过自动健康检查。',
      category: 'system',
      time: '4 分钟前',
      read: false,
      tone: 'success',
    },
  ];

  protected render(): void {
    const unread = countUnreadNotifications(this._items);
    const visible = filterNotifications(this._items, this._cat);

    const markAll = hEl('button', { type: 'button', class: 'ms-notif__tool-btn' }, '全部已读');
    markAll.addEventListener('click', () => {
      this._items = this._items.map((i) => ({ ...i, read: true }));
      this.render();
    });

    const tabs = hEl('div', { class: 'ms-notif__tabs' });
    for (const [k, label] of [
      ['all', '全部'],
      ['unread', '未读'],
      ['alert', '告警'],
      ['system', '系统'],
    ] as const) {
      const t = hEl(
        'button',
        { type: 'button', class: 'ms-notif__tab', 'data-active': this._cat === k ? '' : null },
        label,
      );
      t.addEventListener('click', () => {
        this._cat = k;
        this.render();
      });
      tabs.appendChild(t);
    }

    const list = hEl('div', { class: 'ms-notif__list' });
    for (const item of visible) {
      const readBtn = hEl('button', { type: 'button', class: 'ms-notif__mini-btn' }, '已读');
      readBtn.addEventListener('click', () => {
        this._items = this._items.map((x) => (x.id === item.id ? { ...x, read: true } : x));
        this.render();
      });
      list.appendChild(
        hEl('article', { class: 'ms-notif__item', 'data-unread': !item.read ? '' : null }, [
          hEl('span', { class: `ms-notif__dot ${item.tone ? `ms-notif__dot--${item.tone}` : ''}` }),
          hEl('div', { class: 'ms-notif__body' }, [
            hEl('div', { class: 'ms-notif__item-head' }, [
              hEl('span', { class: 'ms-notif__item-title' }, item.title),
              hEl('span', { class: 'ms-notif__time' }, item.time),
            ]),
            hEl('p', { class: 'ms-notif__msg' }, item.message),
          ]),
          !item.read ? readBtn : hEl('span', {}, ''),
        ]),
      );
    }

    this.replaceChildren(
      hEl('section', { class: 'ms-notif' }, [
        hEl('div', { class: 'ms-notif__head' }, [
          hEl('div', { class: 'ms-notif__title-row' }, [
            hEl('h3', { class: 'ms-notif__title' }, this.str('title', '消息通知中心')),
            hEl('span', { class: 'ms-notif__badge' }, String(unread)),
          ]),
          markAll,
        ]),
        tabs,
        list,
      ]),
    );
  }
}

/* —— <ms-chat-thread> —— */
export class MsChatThreadElement extends MsElement {
  static observedAttributes = ['title'];
  private _messages: ChatMessage[] = [
    {
      id: 'm1',
      role: 'assistant',
      author: 'MagicScope 助手',
      content: '已就绪。点击下方快捷指令或直接发送消息体验原生 Web Components 对话流。',
      time: '14:20',
    },
  ];

  protected render(): void {
    const stream = hEl('div', { class: 'ms-chat__stream' });
    for (const msg of this._messages) {
      stream.appendChild(
        hEl('div', { class: `ms-chat__msg ms-chat__msg--${msg.role}` }, [
          hEl('div', { class: 'ms-chat__meta' }, `${msg.author} · ${msg.time}`),
          hEl('div', { class: 'ms-chat__bubble' }, msg.content),
        ]),
      );
    }

    const input = hEl('input', {
      type: 'text',
      class: 'ms-chat__input',
      placeholder: '输入消息后回车发送…',
    }) as HTMLInputElement;
    const sendBtn = hEl('button', { type: 'submit', class: 'ms-chat__send' }, '发送');
    const form = hEl('form', { class: 'ms-chat__composer' }, [input, sendBtn]);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      this._messages = [
        ...this._messages,
        { id: `u-${Date.now()}`, role: 'user', author: '我', content: text, time: '刚刚' },
        {
          id: `a-${Date.now() + 1}`,
          role: 'assistant',
          author: 'MagicScope 助手',
          content: `已收到指令「${text}」，正在同步状态。`,
          time: '刚刚',
        },
      ];
      this.emit('ms-send', { text });
      this.render();
    });

    this.replaceChildren(
      hEl('section', { class: 'ms-chat' }, [
        hEl('div', { class: 'ms-chat__head' }, [
          hEl('h3', { class: 'ms-chat__title' }, this.str('title', '智能协同对话流')),
        ]),
        stream,
        form,
      ]),
    );
  }
}

/* —— <ms-pro-filter-bar> —— */
export class MsProFilterBarElement extends MsElement {
  private _keyword = '';
  private _values: FilterValues = {};
  private _fields: readonly FilterFieldDef[] = [
    {
      key: 'region',
      label: '区域',
      type: 'select',
      options: [
        { value: 'all', label: '全部区域' },
        { value: 'ap-east', label: '亚太东' },
        { value: 'eu-west', label: '欧洲西' },
      ],
    },
  ];

  protected render(): void {
    const search = hEl('input', {
      type: 'search',
      class: 'ms-filterbar__search',
      value: this._keyword,
      placeholder: '输入关键词实时过滤…',
    }) as HTMLInputElement;
    search.addEventListener('input', () => {
      this._keyword = search.value;
      this.emit('ms-filter', { keyword: this._keyword, values: this._values });
    });

    const row = hEl('div', { class: 'ms-filterbar__row' }, [search]);
    for (const f of this._fields) {
      const sel = hEl('select', { class: 'ms-filterbar__control' }) as HTMLSelectElement;
      for (const opt of f.options ?? []) {
        const o = hEl('option', { value: opt.value }, opt.label) as HTMLOptionElement;
        o.selected = (this._values[f.key] ?? 'all') === opt.value;
        sel.appendChild(o);
      }
      sel.addEventListener('change', () => {
        this._values = { ...this._values, [f.key]: sel.value };
        this.emit('ms-filter', { keyword: this._keyword, values: this._values });
      });
      row.appendChild(
        hEl('label', { class: 'ms-filterbar__field' }, [
          hEl('span', { class: 'ms-filterbar__label' }, f.label),
          sel,
        ]),
      );
    }
    this.replaceChildren(hEl('section', { class: 'ms-filterbar' }, [row]));
  }
}

/* —— <ms-org-chart> —— */
export class MsOrgChartElement extends MsElement {
  static observedAttributes = ['title'];
  private _collapsed = new Set<string>();
  private _root: OrgNode = {
    id: 'root',
    name: '林远 · 值班指挥官',
    title: 'SRE Principal',
    status: 'oncall',
    children: [
      { id: 'c1', name: '周宁', title: '边缘网关负责人', status: 'online' },
      { id: 'c2', name: '陈澈', title: '存储与队列值班', status: 'busy' },
    ],
  };

  private _renderBranch(node: OrgNode): HTMLElement {
    const branch = hEl('div', { class: 'ms-org__branch' });
    const card = hEl('button', { type: 'button', class: 'ms-org__node' }, [
      hEl('div', { class: 'ms-org__node-head' }, [
        hEl('span', { class: 'ms-org__node-name' }, node.name),
        hEl('span', {
          class: `ms-org__status ${node.status ? `ms-org__status--${node.status}` : ''}`,
        }),
      ]),
      hEl('span', { class: 'ms-org__node-title' }, node.title),
    ]);
    card.addEventListener('click', () => this.emit('ms-select', { node }));
    branch.appendChild(card);

    const children = node.children ?? [];
    if (children.length > 0) {
      const isCol = this._collapsed.has(node.id);
      const toggle = hEl(
        'button',
        { type: 'button', class: 'ms-org__toggle' },
        isCol ? `展开 ${children.length}` : '收起',
      );
      toggle.addEventListener('click', () => {
        this._collapsed = toggleOrgNodeCollapse(this._collapsed, node.id);
        this.render();
      });
      branch.appendChild(toggle);
      if (!isCol) {
        const kids = hEl('div', { class: 'ms-org__children' });
        for (const child of children) kids.appendChild(this._renderBranch(child));
        branch.appendChild(kids);
      }
    }
    return branch;
  }

  protected render(): void {
    this.replaceChildren(
      hEl('section', { class: 'ms-org' }, [
        hEl('div', { class: 'ms-org__toolbar' }, [
          hEl(
            'h3',
            { class: 'ms-org__title' },
            `${this.str('title', '组织架构图')} · ${countOrgNodes(this._root)} 节点`,
          ),
        ]),
        hEl('div', { class: 'ms-org__canvas' }, [
          hEl('div', { class: 'ms-org__tree' }, [this._renderBranch(this._root)]),
        ]),
      ]),
    );
  }
}

export function registerFeedCompositeElements(): void {
  defineElement('ms-pull-to-refresh', MsPullToRefreshElement);
  defineElement('ms-infinite-scroll', MsInfiniteScrollElement);
  defineElement('ms-swipe-action', MsSwipeActionElement);
  defineElement('ms-masonry', MsMasonryElement);
  defineElement('ms-notification-center', MsNotificationCenterElement);
  defineElement('ms-chat-thread', MsChatThreadElement);
  defineElement('ms-pro-filter-bar', MsProFilterBarElement);
  defineElement('ms-org-chart', MsOrgChartElement);
}

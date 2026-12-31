import {
  type ChatMessage,
  clampSwipeOffset,
  computePullResistance,
  countActiveFilters,
  countOrgNodes,
  countUnreadNotifications,
  distributeMasonry,
  type FilterFieldDef,
  type FilterValues,
  filterNotifications,
  getActiveFilterTags,
  type NotificationCategory,
  type NotificationItem,
  type OrgNode,
  type PullRefreshState,
  resolveSwipeSnap,
  type SavedFilterView,
  type SwipeActionItem,
  type SwipeSide,
  toggleOrgNodeCollapse,
} from '@magic-scope/core';
import { defineElement, hEl, MsElement } from '../base';

/* —— <ms-pull-to-refresh> —— */
export class MsPullToRefreshElement extends MsElement {
  static observedAttributes = ['hint', 'threshold'];
  private _state: PullRefreshState = 'idle';
  private _distance = 0;
  private _startY: number | null = null;
  private _dragging = false;
  private _items = [
    { id: '1', text: '网关节点 #108 延迟 11ms · 同步成功', meta: '华东-上海' },
    { id: '2', text: '灰度策略 #REL-432 健康检查通过', meta: '亚太-新加坡' },
    { id: '3', text: '审计日志已完成增量归档', meta: '华北-北京' },
  ];

  private _trigger(): void {
    if (this._state === 'refreshing') return;
    this._state = 'refreshing';
    this._distance = Math.min(this.num('threshold', 68), 54);
    this._dragging = false;
    this._startY = null;
    this.render();
    this.emit('ms-refresh', {});
    setTimeout(() => {
      const nextId = 109 + this._items.length;
      this._items = [
        {
          id: `${Date.now()}`,
          text: `实时增量拉取 #${nextId} · ${new Date().toLocaleTimeString()}`,
          meta: '刚刚同步',
        },
        ...this._items.slice(0, 5),
      ];
      this._state = 'idle';
      this._distance = 0;
      if (this.isConnected) this.render();
    }, 420);
  }

  protected render(): void {
    const threshold = this.num('threshold', 68);
    const maxPull = 124;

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

    const spinner = hEl(
      'span',
      { class: 'ms-ptr__spinner', 'aria-hidden': 'true' },
      this._state === 'refreshing' ? '◌' : '↓',
    );
    const statusLabel = hEl(
      'span',
      {},
      this._state === 'refreshing'
        ? '正在同步最新数据…'
        : this._state === 'ready'
          ? '松开立即刷新'
          : '下拉即可刷新',
    );
    const indicator = hEl(
      'div',
      { class: 'ms-ptr__indicator', style: `block-size:${this._distance}px` },
      this._distance > 12 ? [spinner, statusLabel] : [],
    );

    const list = hEl(
      'div',
      { class: 'ms-feed-list' },
      this._items.map((row) =>
        hEl('div', { class: 'ms-feed-item' }, [
          hEl('span', {}, row.text),
          hEl('span', { class: 'ms-feed-item__meta' }, row.meta),
        ]),
      ),
    );
    const body = hEl('div', { class: 'ms-ptr__body' }, [list]);

    const section = hEl(
      'section',
      {
        class: 'ms-ptr',
        'data-state': this._state,
        'data-dragging': this._dragging ? '' : null,
      },
      [
        hEl('div', { class: 'ms-ptr__bar' }, [
          hEl('span', {}, this.str('hint', '在列表区域向下拖拽，或点击右侧按钮刷新')),
          btn,
        ]),
        indicator,
        body,
      ],
    );

    const updateIndicatorInPlace = () => {
      section.setAttribute('data-state', this._state);
      if (this._dragging) section.setAttribute('data-dragging', '');
      else section.removeAttribute('data-dragging');
      indicator.style.blockSize = `${this._distance}px`;
      if (this._distance > 12) {
        spinner.textContent = this._state === 'refreshing' ? '◌' : '↓';
        statusLabel.textContent =
          this._state === 'refreshing'
            ? '正在同步最新数据…'
            : this._state === 'ready'
              ? '松开立即刷新'
              : '下拉即可刷新';
        if (!indicator.contains(spinner)) indicator.replaceChildren(spinner, statusLabel);
      } else {
        indicator.replaceChildren();
      }
    };

    const beginDrag = (clientY: number, target: EventTarget | null) => {
      if (this._state === 'refreshing') return;
      if (target instanceof HTMLElement && target.closest('button, a, input, select, textarea')) {
        return;
      }
      if (body.scrollTop > 2) return;
      this._startY = clientY;
      this._dragging = true;
      updateIndicatorInPlace();
    };

    const moveDrag = (clientY: number) => {
      if (!this._dragging || this._startY === null || this._state === 'refreshing') return;
      const rawDelta = clientY - this._startY;
      if (rawDelta <= 0) {
        this._distance = 0;
        this._state = 'idle';
      } else {
        const p = computePullResistance(rawDelta, threshold, maxPull);
        this._distance = p.distance;
        this._state = p.state;
      }
      updateIndicatorInPlace();
    };

    const endDrag = () => {
      if (!this._dragging) return;
      this._dragging = false;
      this._startY = null;
      if (this._state === 'ready') {
        this._trigger();
      } else if (this._state !== 'refreshing') {
        this._distance = 0;
        this._state = 'idle';
        updateIndicatorInPlace();
      }
    };

    body.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      beginDrag(e.clientY, e.target);
      if (this._dragging) {
        try {
          body.setPointerCapture(e.pointerId);
        } catch {
          /* noop */
        }
      }
    });
    body.addEventListener('pointermove', (e) => moveDrag(e.clientY));
    body.addEventListener('pointerup', (e) => {
      try {
        if (body.hasPointerCapture(e.pointerId)) body.releasePointerCapture(e.pointerId);
      } catch {
        /* noop */
      }
      endDrag();
    });
    body.addEventListener('pointercancel', endDrag);
    body.addEventListener(
      'touchstart',
      (e) => {
        const t = e.touches[0];
        if (t) beginDrag(t.clientY, e.target);
      },
      { passive: true },
    );
    body.addEventListener(
      'touchmove',
      (e) => {
        const t = e.touches[0];
        if (t) moveDrag(t.clientY);
      },
      { passive: true },
    );
    body.addEventListener('touchend', endDrag);

    this.replaceChildren(section);
  }
}

/* —— <ms-infinite-scroll> —— */
const WC_SERVICES = ['核心网关', '令牌引擎', '实时信令', '数据归档', '边缘缓存', '审计总线'];
const WC_REGIONS = ['华东-上海', '华北-北京', '华南-深圳', '亚太-新加坡', '欧洲-法兰克福'];

export class MsInfiniteScrollElement extends MsElement {
  static observedAttributes = ['total', 'page-size', 'max-height'];
  private _loaded = 6;
  private _loading = false;
  private _observer: IntersectionObserver | null = null;
  private _scrollTop = 0;

  override disconnectedCallback(): void {
    this._observer?.disconnect();
    this._observer = null;
    super.disconnectedCallback();
  }

  private _loadMore(): void {
    const total = this.num('total', 24);
    const pageSize = this.num('page-size', 6);
    if (this._loading || this._loaded >= total) return;
    this._loading = true;
    const vp = this.querySelector<HTMLElement>('.ms-inf__viewport');
    if (vp) this._scrollTop = vp.scrollTop;
    this.render();
    setTimeout(() => {
      this._loaded = Math.min(total, this._loaded + pageSize);
      this._loading = false;
      this.emit('ms-load-more', { loaded: this._loaded, total });
      if (this.isConnected) this.render();
    }, 340);
  }

  protected render(): void {
    this._observer?.disconnect();
    this._observer = null;

    const total = this.num('total', 24);
    const maxHeight = this.str('max-height', '21rem');
    const hasMore = this._loaded < total;

    const list = hEl('div', { class: 'ms-inf__content' });
    for (let i = 0; i < this._loaded; i++) {
      const id = `SRV-${String(i + 1).padStart(5, '0')}`;
      const service = `${WC_SERVICES[i % WC_SERVICES.length]}-${(i % 48) + 1}`;
      const region = WC_REGIONS[i % WC_REGIONS.length] ?? '华东-上海';
      const p99 = 4 + ((i * 19) % 185);
      list.appendChild(
        hEl('div', { class: 'ms-feed-item' }, [
          hEl('span', {}, [hEl('strong', {}, id), ` · ${service} · ${region}`]),
          hEl('span', { class: 'ms-feed-item__meta' }, `P99 ${p99}ms`),
        ]),
      );
    }

    const sentinel = hEl('div', { class: 'ms-inf__sentinel', 'aria-hidden': 'true' });
    const footer = hEl('div', { class: 'ms-inf__footer', 'aria-live': 'polite' });
    if (this._loading) {
      footer.appendChild(hEl('span', {}, '◌ 正在加载下一批…'));
    } else if (hasMore) {
      const btn = hEl('button', { type: 'button', class: 'ms-inf__btn' }, '↓ 加载更多');
      btn.addEventListener('click', () => this._loadMore());
      footer.appendChild(btn);
    } else {
      footer.appendChild(hEl('span', {}, '✓ 已加载全部内容'));
    }
    footer.appendChild(
      hEl('span', { class: 'ms-inf__meta' }, `已展示 ${this._loaded} / ${total} 项`),
    );

    const viewport = hEl(
      'div',
      { class: 'ms-inf__viewport', style: `max-block-size:${maxHeight}` },
      [list, sentinel, footer],
    );
    viewport.addEventListener('scroll', () => {
      this._scrollTop = viewport.scrollTop;
      if (viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight <= 64) {
        this._loadMore();
      }
    });

    this.replaceChildren(hEl('div', { class: 'ms-inf ms-inf--framed' }, [viewport]));
    viewport.scrollTop = this._scrollTop;

    if (hasMore && !this._loading && typeof IntersectionObserver !== 'undefined') {
      this._observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            this._loadMore();
          }
        },
        { root: viewport, rootMargin: '60px' },
      );
      this._observer.observe(sentinel);
    }
  }
}

/* —— <ms-swipe-action> —— */
export class MsSwipeActionElement extends MsElement {
  static observedAttributes = ['label', 'pinned'];
  private _offset = 0;
  private _side: SwipeSide = 'closed';
  private _dragging = false;
  private _startX: number | null = null;
  private _base = 0;
  private _startTime = 0;
  private _pinned = false;
  private _leftActions: SwipeActionItem[] = [{ key: 'pin', label: '置顶', tone: 'primary' }];
  private _rightActions: SwipeActionItem[] = [
    { key: 'read', label: '标已读', tone: 'success' },
    { key: 'delete', label: '删除', tone: 'danger' },
  ];

  override connectedCallback(): void {
    this._pinned = this.bool('pinned');
    super.connectedCallback();
  }

  protected render(): void {
    const leftWidth = this._leftActions.length * 76;
    const rightWidth = this._rightActions.length * 76;

    const buildTray = (side: 'left' | 'right', actions: SwipeActionItem[], width: number) => {
      const tray = hEl('div', {
        class: `ms-swipe__tray ms-swipe__tray--${side}`,
        style: `inline-size:${width}px`,
      });
      for (const act of actions) {
        const label = act.key === 'pin' && this._pinned ? '取消置顶' : act.label;
        const btn = hEl(
          'button',
          {
            type: 'button',
            class: `ms-swipe__act ${act.tone ? `ms-swipe__act--${act.tone}` : ''}`,
            style: 'inline-size:76px',
          },
          label,
        );
        btn.addEventListener('click', () => {
          if (act.key === 'pin') this._pinned = !this._pinned;
          this.emit('ms-action', { key: act.key, pinned: this._pinned });
          this._offset = 0;
          this._side = 'closed';
          this.render();
        });
        tray.appendChild(btn);
      }
      return tray;
    };

    const content = hEl(
      'div',
      { class: 'ms-swipe__content', style: `transform:translate3d(${this._offset}px,0,0)` },
      [
        hEl(
          'div',
          { style: 'display:flex;justify-content:space-between;align-items:center;gap:0.5rem' },
          [
            hEl(
              'strong',
              {},
              `${this._pinned ? '📌 ' : ''}${this.str('label', '高优告警 · 华东边缘节点连接数 > 85%')}`,
            ),
            hEl('span', { class: 'ms-browser-sub' }, '← 左右拖拽操作 →'),
          ],
        ),
      ],
    );

    const root = hEl(
      'div',
      {
        class: 'ms-swipe',
        'data-side': this._side,
        'data-dragging': this._dragging ? '' : null,
      },
      [
        buildTray('left', this._leftActions, leftWidth),
        buildTray('right', this._rightActions, rightWidth),
        content,
      ],
    );

    const startSwipe = (clientX: number) => {
      this._startX = clientX;
      this._base = this._offset;
      this._startTime = Date.now();
      this._dragging = true;
      root.setAttribute('data-dragging', '');
    };
    const moveSwipe = (clientX: number) => {
      if (!this._dragging || this._startX === null) return;
      this._offset = clampSwipeOffset(this._base + (clientX - this._startX), leftWidth, rightWidth);
      content.style.transform = `translate3d(${this._offset}px,0,0)`;
    };
    const endSwipe = () => {
      if (!this._dragging) return;
      this._dragging = false;
      this._startX = null;
      root.removeAttribute('data-dragging');
      const moved = Math.abs(this._offset - this._base);
      if (moved < 4 && this._side !== 'closed') {
        this._side = 'closed';
        this._offset = 0;
      } else {
        const dt = Math.max(16, Date.now() - this._startTime);
        const velocity = (this._offset - this._base) / dt;
        const snapped = resolveSwipeSnap(this._offset, leftWidth, rightWidth, velocity);
        this._side = snapped.side;
        this._offset = snapped.targetOffset;
      }
      root.setAttribute('data-side', this._side);
      content.style.transform = `translate3d(${this._offset}px,0,0)`;
    };

    content.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      startSwipe(e.clientX);
      try {
        content.setPointerCapture(e.pointerId);
      } catch {
        /* noop */
      }
    });
    content.addEventListener('pointermove', (e) => moveSwipe(e.clientX));
    content.addEventListener('pointerup', (e) => {
      try {
        if (content.hasPointerCapture(e.pointerId)) content.releasePointerCapture(e.pointerId);
      } catch {
        /* noop */
      }
      endSwipe();
    });
    content.addEventListener('pointercancel', endSwipe);
    content.addEventListener(
      'touchstart',
      (e) => {
        const t = e.touches[0];
        if (t) startSwipe(t.clientX);
      },
      { passive: true },
    );
    content.addEventListener(
      'touchmove',
      (e) => {
        const t = e.touches[0];
        if (t) moveSwipe(t.clientX);
      },
      { passive: true },
    );
    content.addEventListener('touchend', endSwipe);

    this.replaceChildren(root);
  }
}

/* —— <ms-masonry> —— */
export class MsMasonryElement extends MsElement {
  static observedAttributes = ['columns'];
  private _items = [
    {
      title: 'OKLCH 28 套主题',
      tag: 'Tokens',
      h: 120,
      desc: '全色域感知均匀派生，暗亮无缝切换。',
    },
    {
      title: '弹性下拉刷新物理引擎',
      tag: 'Gesture',
      h: 175,
      desc: '指数阻尼橡胶拉伸手感，桌面鼠标拖拽与移动端触屏同源响应，支持 4 状态机自动回弹。',
    },
    {
      title: 'IntersectionObserver 上拉加载',
      tag: 'Feed',
      h: 140,
      desc: '零滚动事件抖动，自带错误重试与计数底栏。',
    },
    {
      title: '滑动操作项 SwipeAction',
      tag: 'Touch',
      h: 155,
      desc: '支持左右双侧动作槽、速度惯性吸附与防误触点击关闭。',
    },
    {
      title: '万级虚拟 DataGrid',
      tag: 'Data',
      h: 130,
      desc: 'O(1) 视口裁剪，万行筛选丝滑零掉帧。',
    },
    {
      title: 'AI 协同对话流 ChatThread',
      tag: 'Composite',
      h: 165,
      desc: '流式输入光标、一键复制代码段与行内业务执行按钮。',
    },
  ];

  protected render(): void {
    const cols = distributeMasonry(this._items, this.num('columns', 3), (it) => it.h);
    const grid = hEl('div', {
      class: 'ms-masonry',
      style: `grid-template-columns:repeat(${cols.length},minmax(0,1fr));gap:14px`,
    });
    for (const col of cols) {
      const colEl = hEl('div', { class: 'ms-masonry__col', style: 'gap:14px' });
      for (const { item } of col.items) {
        colEl.appendChild(
          hEl('div', { class: 'ms-masonry__item' }, [
            hEl(
              'div',
              {
                class: 'ms-cap-matrix',
                style: `min-block-size:${item.h}px;justify-content:space-between`,
              },
              [
                hEl('div', {}, [
                  hEl('span', { class: 'ms-browser-sub' }, item.tag),
                  hEl('h3', { class: 'ms-browser-title' }, item.title),
                  hEl(
                    'p',
                    { class: 'ms-browser-sub', style: 'margin-block-start:0.35rem' },
                    item.desc,
                  ),
                ]),
              ],
            ),
          ]),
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
  private _dnd = false;
  private _items: NotificationItem[] = [
    {
      id: 'n1',
      title: '新加坡边缘集群延迟波动',
      message: 'sg-edge-04 过去 2 分钟 P99 升至 192ms，建议切换备用回源节点。',
      category: 'alert',
      time: '刚刚',
      read: false,
      tone: 'danger',
      actionLabel: '一键切换',
    },
    {
      id: 'n2',
      title: '金丝雀灰度 50% 健康检查通过',
      message: '核心网关 v4.3.0 零 5xx 报错，等待审批放量至 100%。',
      category: 'system',
      time: '5 分钟前',
      read: false,
      tone: 'success',
    },
    {
      id: 'n3',
      title: '@林澈 在发布单中提及了你',
      message: '请复核本次 OKLCH 28 套主题的移动端对比度报告。',
      category: 'mention',
      time: '22 分钟前',
      read: true,
      tone: 'info',
    },
  ];

  protected render(): void {
    const unread = countUnreadNotifications(this._items);
    const visible = filterNotifications(this._items, this._cat);

    const dndBtn = hEl(
      'button',
      {
        type: 'button',
        class: 'ms-notif__tool-btn',
        'data-active': this._dnd ? '' : null,
      },
      this._dnd ? '已免打扰' : '免打扰',
    );
    dndBtn.addEventListener('click', () => {
      this._dnd = !this._dnd;
      this.render();
    });

    const markAll = hEl(
      'button',
      {
        type: 'button',
        class: 'ms-notif__tool-btn',
        disabled: unread === 0 ? '' : null,
      },
      '全部已读',
    );
    markAll.addEventListener('click', () => {
      this._items = this._items.map((i) => ({ ...i, read: true }));
      this.render();
    });

    const tabs = hEl('div', { class: 'ms-notif__tabs', role: 'tablist' });
    for (const [k, label] of [
      ['all', '全部'],
      ['unread', '未读'],
      ['alert', '告警'],
      ['system', '系统'],
      ['mention', '提及'],
    ] as const) {
      const t = hEl(
        'button',
        {
          type: 'button',
          role: 'tab',
          class: 'ms-notif__tab',
          'data-active': this._cat === k ? '' : null,
        },
        label,
      );
      t.addEventListener('click', () => {
        this._cat = k;
        this.render();
      });
      tabs.appendChild(t);
    }

    const list = hEl('div', { class: 'ms-notif__list' });
    if (visible.length === 0) {
      list.appendChild(hEl('div', { class: 'ms-notif__empty' }, '当前分类下暂无待处理消息'));
    } else {
      for (const item of visible) {
        const ops = hEl('div', { class: 'ms-notif__item-ops' });
        if (item.actionLabel) {
          const actBtn = hEl(
            'button',
            { type: 'button', class: 'ms-notif__mini-btn' },
            item.actionLabel,
          );
          actBtn.addEventListener('click', () => {
            this._items = this._items.map((x) => (x.id === item.id ? { ...x, read: true } : x));
            this.emit('ms-action', { item });
            this.render();
          });
          ops.appendChild(actBtn);
        }
        if (!item.read) {
          const readBtn = hEl('button', { type: 'button', class: 'ms-notif__mini-btn' }, '已读');
          readBtn.addEventListener('click', () => {
            this._items = this._items.map((x) => (x.id === item.id ? { ...x, read: true } : x));
            this.render();
          });
          ops.appendChild(readBtn);
        }
        const delBtn = hEl('button', { type: 'button', class: 'ms-notif__mini-btn' }, '×');
        delBtn.addEventListener('click', () => {
          this._items = this._items.filter((x) => x.id !== item.id);
          this.render();
        });
        ops.appendChild(delBtn);

        list.appendChild(
          hEl('article', { class: 'ms-notif__item', 'data-unread': !item.read ? '' : null }, [
            hEl('span', {
              class: `ms-notif__dot ${item.tone ? `ms-notif__dot--${item.tone}` : ''}`,
            }),
            hEl('div', { class: 'ms-notif__body' }, [
              hEl('div', { class: 'ms-notif__item-head' }, [
                hEl('span', { class: 'ms-notif__item-title' }, item.title),
                hEl('span', { class: 'ms-notif__time' }, item.time),
              ]),
              hEl('p', { class: 'ms-notif__msg' }, item.message),
            ]),
            ops,
          ]),
        );
      }
    }

    this.replaceChildren(
      hEl('section', { class: 'ms-notif' }, [
        hEl('div', { class: 'ms-notif__head' }, [
          hEl('div', { class: 'ms-notif__title-row' }, [
            hEl('h3', { class: 'ms-notif__title' }, this.str('title', '消息通知中心')),
            hEl('span', { class: 'ms-notif__badge' }, String(unread)),
          ]),
          hEl('div', { class: 'ms-notif__actions' }, [dndBtn, markAll]),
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
      author: 'MagicScope Ops Copilot',
      content: '已接入集群实时遥测。你可以点击下方快捷指令或直接提问，支持输出代码段与行内动作。',
      time: '14:30',
      actions: [{ id: 'check', label: '巡检延迟最高节点', tone: 'primary' }],
    },
  ];
  private _prompts = ['排查 P99 最高的服务节点', '生成下拉刷新接入代码'];

  private _sendText(text: string): void {
    const now = new Date().toLocaleTimeString();
    this._messages = [
      ...this._messages,
      { id: `u-${Date.now()}`, role: 'user', author: '工程师', content: text, time: now },
      {
        id: `a-${Date.now() + 1}`,
        role: 'assistant',
        author: 'MagicScope Ops Copilot',
        content: `已分析「${text}」：当前 22 项复合引擎在原生 Web Components 下运行正常。`,
        time: now,
        code: `<ms-pull-to-refresh></ms-pull-to-refresh>\n<ms-infinite-scroll total="24" page-size="6"></ms-infinite-scroll>`,
        actions: [{ id: 'apply', label: '立即执行巡检', tone: 'success' }],
      },
    ];
    this.emit('ms-send', { text });
    this.render();
  }

  protected render(): void {
    const stream = hEl('div', { class: 'ms-chat__stream' });
    for (const msg of this._messages) {
      const kids: HTMLElement[] = [];
      if (msg.role !== 'system') {
        kids.push(
          hEl('div', { class: 'ms-chat__meta' }, [
            hEl('span', {}, msg.author),
            hEl('span', {}, msg.time),
          ]),
        );
      }
      kids.push(hEl('div', { class: 'ms-chat__bubble' }, msg.content));
      if (msg.code) {
        const copyBtn = hEl('button', { type: 'button', class: 'ms-notif__mini-btn' }, '复制代码');
        copyBtn.addEventListener('click', () => {
          void navigator.clipboard?.writeText(msg.code ?? '');
          copyBtn.textContent = '已复制';
          setTimeout(() => {
            copyBtn.textContent = '复制代码';
          }, 1200);
        });
        kids.push(
          hEl('div', { class: 'ms-chat__code-wrap' }, [
            hEl('div', { class: 'ms-chat__code-bar' }, [hEl('span', {}, 'snippet'), copyBtn]),
            hEl('pre', { class: 'ms-chat__code' }, [hEl('code', {}, msg.code)]),
          ]),
        );
      }
      if (msg.actions?.length) {
        const chips = hEl('div', { class: 'ms-chat__chips' });
        for (const act of msg.actions) {
          const btn = hEl(
            'button',
            {
              type: 'button',
              class: `ms-chat__chip ${act.tone ? `ms-chat__chip--${act.tone}` : ''}`,
            },
            act.label,
          );
          btn.addEventListener('click', () => {
            this._messages = [
              ...this._messages,
              {
                id: `sys-${Date.now()}`,
                role: 'system',
                author: 'system',
                content: `✓ 已执行行内指令「${act.label}」`,
                time: new Date().toLocaleTimeString(),
              },
            ];
            this.render();
          });
          chips.appendChild(btn);
        }
        kids.push(chips);
      }
      stream.appendChild(hEl('div', { class: `ms-chat__msg ms-chat__msg--${msg.role}` }, kids));
    }

    const promptBar = hEl(
      'div',
      { class: 'ms-chat__chips' },
      this._prompts.map((p) => {
        const b = hEl('button', { type: 'button', class: 'ms-chat__chip' }, `✦ ${p}`);
        b.addEventListener('click', () => this._sendText(p));
        return b;
      }),
    );

    const input = hEl('input', {
      type: 'text',
      class: 'ms-chat__input',
      placeholder: '输入指令、排障问题或业务需求…',
    }) as HTMLInputElement;
    const sendBtn = hEl('button', { type: 'submit', class: 'ms-chat__send' }, '发送');
    const form = hEl('form', { class: 'ms-chat__composer' }, [input, sendBtn]);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      this._sendText(text);
    });

    this.replaceChildren(
      hEl('section', { class: 'ms-chat' }, [
        hEl('div', { class: 'ms-chat__head' }, [
          hEl('div', {}, [
            hEl('h3', { class: 'ms-chat__title' }, this.str('title', '智能协同对话流')),
            hEl('p', { class: 'ms-chat__sub' }, '支持快捷指令、代码片段一键复制与行内动作执行'),
          ]),
        ]),
        stream,
        promptBar,
        form,
      ]),
    );
  }
}

/* —— <ms-pro-filter-bar> —— */
const WC_SAMPLE_NODES = [
  { id: 'SRV-00001', service: '核心网关-1', region: '华东-上海', status: '健康', owner: '林澈' },
  { id: 'SRV-00002', service: '令牌引擎-2', region: '华北-北京', status: '健康', owner: '周屿' },
  { id: 'SRV-00003', service: '实时信令-3', region: '亚太-新加坡', status: '波动', owner: '苏衡' },
  { id: 'SRV-00004', service: '边缘缓存-4', region: '亚太-新加坡', status: '降级', owner: '陈墨' },
  {
    id: 'SRV-00005',
    service: '审计总线-5',
    region: '欧洲-法兰克福',
    status: '健康',
    owner: '陆远',
  },
  { id: 'SRV-00006', service: '调度中心-6', region: '华东-上海', status: '波动', owner: '沈宁' },
];

export class MsProFilterBarElement extends MsElement {
  static observedAttributes = ['placeholder'];
  private _keyword = '';
  private _values: FilterValues = {};
  private _savedViews: SavedFilterView[] = [
    {
      id: 'v1',
      name: '亚太降级节点',
      keyword: '',
      values: { region: '亚太-新加坡', status: '降级' },
    },
  ];
  private _fields: readonly FilterFieldDef[] = [
    {
      key: 'region',
      label: '区域',
      type: 'select',
      options: [
        { value: 'all', label: '全部区域' },
        { value: '华东-上海', label: '华东-上海' },
        { value: '华北-北京', label: '华北-北京' },
        { value: '亚太-新加坡', label: '亚太-新加坡' },
        { value: '欧洲-法兰克福', label: '欧洲-法兰克福' },
      ],
    },
    {
      key: 'status',
      label: '运行态',
      type: 'select',
      options: [
        { value: 'all', label: '全部状态' },
        { value: '健康', label: '健康' },
        { value: '波动', label: '波动' },
        { value: '降级', label: '降级' },
      ],
    },
    { key: 'owner', label: '负责人', type: 'text', placeholder: '如：林澈' },
  ];

  protected render(): void {
    const filtered = WC_SAMPLE_NODES.filter((r) => {
      if (this._keyword.trim()) {
        const q = this._keyword.trim().toLowerCase();
        if (!`${r.id} ${r.service} ${r.region} ${r.owner}`.toLowerCase().includes(q)) return false;
      }
      if (this._values.region && this._values.region !== 'all' && r.region !== this._values.region)
        return false;
      if (this._values.status && this._values.status !== 'all' && r.status !== this._values.status)
        return false;
      if (this._values.owner && !r.owner.includes(this._values.owner)) return false;
      return true;
    });

    const tags = getActiveFilterTags(this._keyword, this._values, this._fields);
    const active = countActiveFilters(this._keyword, this._values);

    const search = hEl('input', {
      type: 'search',
      class: 'ms-filterbar__search',
      value: this._keyword,
      placeholder: '输入关键词实时过滤…',
    }) as HTMLInputElement;
    search.addEventListener('change', () => {
      this._keyword = search.value;
      this.emit('ms-filter', { keyword: this._keyword, values: this._values });
      this.render();
    });

    const row = hEl('div', { class: 'ms-filterbar__row' }, [search]);
    for (const f of this._fields) {
      if (f.type === 'text') {
        const inp = hEl('input', {
          type: 'text',
          class: 'ms-filterbar__control',
          value: this._values[f.key] ?? '',
          placeholder: f.placeholder ?? '',
        }) as HTMLInputElement;
        inp.addEventListener('change', () => {
          this._values = { ...this._values, [f.key]: inp.value };
          this.render();
        });
        row.appendChild(
          hEl('label', { class: 'ms-filterbar__field' }, [
            hEl('span', { class: 'ms-filterbar__label' }, f.label),
            inp,
          ]),
        );
      } else {
        const sel = hEl('ms-select', {
          size: 'sm',
          value: this._values[f.key] ?? 'all',
          options: JSON.stringify(
            (f.options ?? []).map((opt) => ({ value: opt.value, label: opt.label })),
          ),
        });
        sel.addEventListener('ms-change', (e: Event) => {
          const val = (e as CustomEvent<{ value: string }>).detail.value;
          this._values = { ...this._values, [f.key]: val };
          this.emit('ms-filter', { keyword: this._keyword, values: this._values });
          this.render();
        });
        row.appendChild(
          hEl('div', { class: 'ms-filterbar__field' }, [
            hEl('span', { class: 'ms-filterbar__label' }, f.label),
            sel,
          ]),
        );
      }
    }

    if (active > 0) {
      const resetBtn = hEl(
        'button',
        { type: 'button', class: 'ms-filterbar__btn' },
        `重置 (${active})`,
      );
      resetBtn.addEventListener('click', () => {
        this._keyword = '';
        this._values = {};
        this.render();
      });
      row.appendChild(resetBtn);
    }
    const saveBtn = hEl('button', { type: 'button', class: 'ms-filterbar__btn' }, '＋ 保存视图');
    saveBtn.addEventListener('click', () => {
      this._savedViews = [
        ...this._savedViews,
        {
          id: `sv-${Date.now()}`,
          name: `视图 #${this._savedViews.length + 1}`,
          keyword: this._keyword,
          values: { ...this._values },
        },
      ];
      this.render();
    });
    row.appendChild(saveBtn);
    row.appendChild(hEl('span', { class: 'ms-filterbar__count' }, `命中 ${filtered.length} 项`));

    const children: HTMLElement[] = [row];
    if (tags.length) {
      children.push(
        hEl(
          'div',
          { class: 'ms-filterbar__tags' },
          tags.map((t) =>
            hEl('span', { class: 'ms-filterbar__tag' }, `${t.label}: ${t.valueLabel}`),
          ),
        ),
      );
    }
    if (this._savedViews.length) {
      children.push(
        hEl('div', { class: 'ms-filterbar__views' }, [
          hEl('span', { class: 'ms-filterbar__label' }, '快捷视图：'),
          ...this._savedViews.map((v) => {
            const pill = hEl(
              'button',
              { type: 'button', class: 'ms-filterbar__view-pill' },
              `★ ${v.name}`,
            );
            pill.addEventListener('click', () => {
              this._keyword = v.keyword;
              this._values = { ...v.values };
              this.render();
            });
            return pill;
          }),
        ]),
      );
    }

    const preview = hEl(
      'div',
      { class: 'ms-feed-list', style: 'margin-block-start:0.75rem' },
      filtered.map((r) =>
        hEl('div', { class: 'ms-feed-item' }, [
          hEl('span', {}, [hEl('strong', {}, r.id), ` · ${r.service} · ${r.region} · ${r.status}`]),
          hEl('span', { class: 'ms-feed-item__meta' }, `负责人 ${r.owner}`),
        ]),
      ),
    );

    this.replaceChildren(
      hEl('div', {}, [hEl('section', { class: 'ms-filterbar' }, children), preview]),
    );
  }
}

/* —— <ms-org-chart> —— */
export class MsOrgChartElement extends MsElement {
  static observedAttributes = ['title'];
  private _collapsed = new Set<string>();
  private _selectedId = 'org-vp';
  private _selectedNode: OrgNode | null = null;
  private _root: OrgNode = {
    id: 'org-vp',
    name: '林远 · 平台架构总监',
    title: 'VP of Infrastructure',
    department: '基础架构部',
    status: 'oncall',
    badge: 'L1 值班',
    children: [
      {
        id: 'org-fe',
        name: '苏衡 · 设计系统负责人',
        title: 'Staff UI Architect',
        department: '体验工程组',
        status: 'online',
        badge: '3 框架',
        children: [
          { id: 'org-tok', name: '陈墨', title: 'Tokens & OKLCH 引擎', status: 'online' },
          { id: 'org-mot', name: '沈宁', title: '动效与物理手势', status: 'busy' },
        ],
      },
      {
        id: 'org-sre',
        name: '周宁 · 稳定性总控',
        title: 'Principal SRE',
        department: '边缘网关组',
        status: 'oncall',
        badge: '99.99%',
      },
    ],
  };

  private _renderBranch(node: OrgNode): HTMLElement {
    const branch = hEl('div', { class: 'ms-org__branch' });
    const cardKids: HTMLElement[] = [
      hEl('div', { class: 'ms-org__node-head' }, [
        hEl('span', { class: 'ms-org__node-name' }, node.name),
        hEl('span', {
          class: `ms-org__status ${node.status ? `ms-org__status--${node.status}` : ''}`,
        }),
      ]),
      hEl('span', { class: 'ms-org__node-title' }, node.title),
    ];
    if (node.department || node.badge) {
      cardKids.push(
        hEl('div', { class: 'ms-org__node-meta' }, [
          node.department ? hEl('span', {}, node.department) : null,
          node.badge ? hEl('span', { class: 'ms-org__badge' }, node.badge) : null,
        ]),
      );
    }
    const card = hEl(
      'button',
      {
        type: 'button',
        class: 'ms-org__node',
        'data-selected': this._selectedId === node.id ? '' : null,
      },
      cardKids,
    );
    card.addEventListener('click', () => {
      this._selectedId = node.id;
      this._selectedNode = node;
      this.emit('ms-select', { node });
      this.render();
    });
    branch.appendChild(card);

    const children = node.children ?? [];
    if (children.length > 0) {
      const isCol = this._collapsed.has(node.id);
      const toggle = hEl(
        'button',
        { type: 'button', class: 'ms-org__toggle' },
        isCol ? `展开 ${children.length}` : `收起 (${children.length})`,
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
    const sel = this._selectedNode ?? this._root;
    this.replaceChildren(
      hEl('div', {}, [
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
        hEl(
          'p',
          { class: 'ms-browser-sub', style: 'margin-block-start:0.5rem' },
          `当前选中节点：${sel.name}（${sel.title}）`,
        ),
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

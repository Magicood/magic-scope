import { createSyntheticSampleImageBlob } from '@magic-scope/browser';
import {
  blocksToMarkdown,
  CROP_FILTER_CSS,
  type CropAspectPreset,
  type CropFilterPreset,
  type CropRect,
  computeBezierEdge,
  computeGanttLayout,
  createFlowStore,
  createRichEditorStore,
  createUploadQueueStore,
  createWorkbenchStore,
  DEFAULT_NODE_HEIGHT,
  DEFAULT_NODE_WIDTH,
  type EditorBlockType,
  type FlowEdge,
  type FlowNode,
  filterCommands,
  fitCropRectToAspect,
  type GanttTask,
  type GanttZoomScale,
  planFileChunks,
  rotateClockwise,
  type WorkbenchLayoutNode,
} from '@magic-scope/core';
import { defineElement, hEl, hSvg, MsElement } from '../base';

/* —— <ms-flow-canvas> —— */
export class MsFlowCanvasElement extends MsElement {
  static observedAttributes = ['title'];
  private _store = createFlowStore({
    nodes: [
      { id: 'n1', title: '事件入口', subtitle: 'WebHook / 手势', kind: 'trigger', x: 28, y: 120 },
      { id: 'n2', title: '契约校验', subtitle: '类型守卫与限流', kind: 'condition', x: 270, y: 48 },
      {
        id: 'n3',
        title: '令牌派生',
        subtitle: 'OKLCH 对比度校准',
        kind: 'process',
        x: 270,
        y: 196,
      },
      {
        id: 'n4',
        title: '多端同步渲染',
        subtitle: 'React · Vue · WC',
        kind: 'output',
        x: 520,
        y: 120,
      },
    ],
    edges: [
      { id: 'e1', source: 'n1', target: 'n2', animated: true },
      { id: 'e2', source: 'n1', target: 'n3', animated: true },
      { id: 'e3', source: 'n2', target: 'n4', animated: true },
      { id: 'e4', source: 'n3', target: 'n4', animated: true },
    ],
  });

  protected render(): void {
    const state = this._store.getState();
    const nodes: readonly FlowNode[] = state.nodes;
    const edges: readonly FlowEdge[] = state.edges;
    const zoomIn = hEl('button', { type: 'button', class: 'ms-flow__btn' }, '＋');
    zoomIn.addEventListener('click', () => {
      this._store.zoomBy(1.15);
      this.render();
    });
    const zoomOut = hEl('button', { type: 'button', class: 'ms-flow__btn' }, '－');
    zoomOut.addEventListener('click', () => {
      this._store.zoomBy(0.85);
      this.render();
    });
    const autoBtn = hEl('button', { type: 'button', class: 'ms-flow__btn' }, '自动布局');
    autoBtn.addEventListener('click', () => {
      this._store.autoLayout();
      this.render();
    });
    const addBtn = hEl('button', { type: 'button', class: 'ms-flow__btn' }, '+ 添加节点');
    addBtn.addEventListener('click', () => {
      const idx = nodes.length + 1;
      this._store.addNode({
        id: `wc-n-${idx}`,
        title: `新节点 #${idx}`,
        subtitle: 'Web Components DAG',
        kind: 'process',
        x: 60 + ((idx * 130) % 480),
        y: 50 + ((idx * 60) % 180),
      });
      this.render();
    });

    const svg = hSvg('svg', { class: 'ms-flow__edges', width: '1600', height: '800' });
    for (const edge of edges) {
      const s = nodes.find((n) => n.id === edge.source);
      const t = nodes.find((n) => n.id === edge.target);
      if (!s || !t) continue;
      const { path } = computeBezierEdge(
        { x: s.x + DEFAULT_NODE_WIDTH, y: s.y + DEFAULT_NODE_HEIGHT / 2 },
        { x: t.x, y: t.y + DEFAULT_NODE_HEIGHT / 2 },
      );
      svg.appendChild(
        hSvg('path', {
          d: path,
          class: edge.animated
            ? 'ms-flow__edge-path ms-flow__edge-path--animated'
            : 'ms-flow__edge-path',
        }),
      );
    }

    const world = hEl(
      'div',
      {
        class: 'ms-flow__world',
        style: `transform:translate(${state.viewport.x}px,${state.viewport.y}px) scale(${state.viewport.zoom})`,
      },
      [svg],
    );
    for (const node of nodes) {
      world.appendChild(
        hEl(
          'div',
          {
            class: `ms-flow__node ms-flow__node--${node.kind ?? 'process'}`,
            style: `transform:translate3d(${node.x}px,${node.y}px,0)`,
          },
          [
            hEl('div', { class: 'ms-flow__node-head' }, [
              hEl('span', { class: 'ms-flow__node-title' }, node.title),
              hEl('span', { class: 'ms-flow__node-kind' }, node.kind ?? 'process'),
            ]),
            node.subtitle ? hEl('div', { class: 'ms-flow__node-sub' }, node.subtitle) : null,
          ],
        ),
      );
    }
    const stage = hEl('div', { class: 'ms-flow__stage' }, [world]);

    this.replaceChildren(
      hEl('section', { class: 'ms-flow' }, [
        hEl('div', { class: 'ms-flow__toolbar' }, [zoomIn, zoomOut, autoBtn, addBtn]),
        stage,
      ]),
    );
  }
}

/* —— <ms-rich-text-composer> —— */
export class MsRichTextComposerElement extends MsElement {
  static observedAttributes = ['placeholder'];
  private _showMd = false;
  private _store = createRichEditorStore([
    { id: 'b1', type: 'heading1', text: 'magic-scope Web Components 块级文档编辑器' },
    {
      id: 'b2',
      type: 'paragraph',
      text: '支持块类型实时切换、待办勾选、撤销重做与 Markdown 预览。',
    },
    { id: 'b3', type: 'callout', text: '零框架依赖原生运行，与 React / Vue 3 共享无头内核。' },
    { id: 'b4', type: 'todo', text: '完成三框架 22 大复杂场景对齐', checked: true },
    { id: 'b5', type: 'code', text: '<ms-rich-text-composer></ms-rich-text-composer>' },
  ]);

  protected render(): void {
    const state = this._store.getState();
    const blocks = state.blocks;
    const blockTypes: readonly { value: EditorBlockType; label: string }[] = [
      { value: 'heading1', label: 'H1' },
      { value: 'heading2', label: 'H2' },
      { value: 'paragraph', label: '正文' },
      { value: 'quote', label: '引用' },
      { value: 'callout', label: '提示' },
      { value: 'todo', label: '待办' },
      { value: 'code', label: '代码' },
    ];

    const addPara = hEl('button', { type: 'button', class: 'ms-editor__btn' }, '+ 段落');
    addPara.addEventListener('click', () => {
      this._store.insertAfter(state.activeBlockId, {
        id: `wb-${Date.now()}`,
        type: 'paragraph',
        text: '新增正文块…',
      });
      this.render();
    });
    const addTodo = hEl('button', { type: 'button', class: 'ms-editor__btn' }, '+ 待办');
    addTodo.addEventListener('click', () => {
      this._store.insertAfter(state.activeBlockId, {
        id: `wb-${Date.now()}`,
        type: 'todo',
        text: '新增待办任务项',
        checked: false,
      });
      this.render();
    });
    const undoBtn = hEl(
      'button',
      { type: 'button', class: 'ms-editor__btn', disabled: !state.canUndo },
      '↶ 撤销',
    );
    undoBtn.addEventListener('click', () => {
      this._store.undo();
      this.render();
    });
    const mdBtn = hEl(
      'button',
      { type: 'button', class: 'ms-editor__btn', 'data-active': this._showMd ? '' : null },
      this._showMd ? '返回编辑' : 'Markdown 预览',
    );
    mdBtn.addEventListener('click', () => {
      this._showMd = !this._showMd;
      this.render();
    });

    const body = this._showMd
      ? hEl(
          'pre',
          { class: 'ms-mcp-console__pre', style: 'margin:0.75rem' },
          blocksToMarkdown(blocks),
        )
      : (() => {
          const list = hEl('div', { class: 'ms-editor__canvas' });
          for (const b of blocks) {
            const typeSel = hEl('ms-select', {
              size: 'sm',
              class: 'ms-editor__type-select',
              value: b.type,
              options: JSON.stringify(
                blockTypes.map((bt) => ({ value: bt.value, label: bt.label })),
              ),
            });
            typeSel.addEventListener('ms-change', (e: Event) => {
              const next = (e as CustomEvent<{ value: string }>).detail.value as EditorBlockType;
              this._store.updateBlock(b.id, { type: next });
              this.render();
            });
            const inp = hEl('input', {
              type: 'text',
              class: 'ms-editor__input',
              value: b.text,
            }) as HTMLInputElement;
            inp.addEventListener('input', () => {
              this._store.updateBlock(b.id, { text: inp.value });
            });
            const midKids: HTMLElement[] = [];
            if (b.type === 'todo') {
              const chk = hEl('ms-checkbox', {
                size: 'sm',
                checked: b.checked ? '' : null,
              });
              chk.addEventListener('ms-change', (e: Event) => {
                this._store.updateBlock(b.id, {
                  checked: (e as CustomEvent<{ checked: boolean }>).detail.checked,
                });
              });
              midKids.push(chk);
            }
            midKids.push(inp);
            const delBtn = hEl('button', { type: 'button', class: 'ms-editor__btn' }, '×');
            delBtn.addEventListener('click', () => {
              this._store.removeBlock(b.id);
              this.render();
            });
            list.appendChild(
              hEl('div', { class: `ms-editor__block ms-editor__block--${b.type}` }, [
                typeSel,
                hEl('div', { style: 'display:flex;align-items:center;gap:0.4rem' }, midKids),
                delBtn,
              ]),
            );
          }
          return list;
        })();

    this.replaceChildren(
      hEl('section', { class: 'ms-editor' }, [
        hEl('div', { class: 'ms-editor__bar' }, [
          hEl('div', { class: 'ms-editor__tools' }, [addPara, addTodo, undoBtn]),
          mdBtn,
        ]),
        body,
        hEl('div', { class: 'ms-editor__footer' }, [
          hEl(
            'span',
            {},
            `${blocks.length} 个结构块 · Markdown ${blocksToMarkdown(blocks).length} 字符`,
          ),
        ]),
      ]),
    );
  }
}

/* —— <ms-gantt-timeline> —— */
export class MsGanttTimelineElement extends MsElement {
  static observedAttributes = ['scale'];
  private _scale: GanttZoomScale = 'day';
  private _tasks: GanttTask[] = [
    {
      id: 'g1',
      title: '极光令牌与材质引擎',
      group: '基础层',
      startDay: 0,
      durationDays: 5,
      progress: 100,
      tone: 'success',
    },
    {
      id: 'g2',
      title: '无头核心状态机抽离',
      group: '内核层',
      startDay: 3,
      durationDays: 5,
      progress: 100,
      tone: 'primary',
      dependsOn: ['g1'],
    },
    {
      id: 'g3',
      title: '28 项现代 Web API 封装',
      group: '能力层',
      startDay: 6,
      durationDays: 6,
      progress: 95,
      tone: 'info',
      dependsOn: ['g2'],
    },
    {
      id: 'g4',
      title: '22 大复杂复合场景组件',
      group: '场景层',
      startDay: 9,
      durationDays: 7,
      progress: 92,
      tone: 'accent',
      dependsOn: ['g2'],
    },
    {
      id: 'g5',
      title: '全栈后端与独立 MCP 交付',
      group: 'AI 基础设施',
      startDay: 14,
      durationDays: 5,
      progress: 85,
      tone: 'warning',
      dependsOn: ['g3', 'g4'],
    },
  ];

  protected render(): void {
    const totalDays = 20;
    const layout = computeGanttLayout(this._tasks, this._scale, totalDays);
    const dayBtn = hEl(
      'button',
      { type: 'button', class: 'ms-gantt__btn', 'data-active': this._scale === 'day' ? '' : null },
      '按天',
    );
    dayBtn.addEventListener('click', () => {
      this._scale = 'day';
      this.render();
    });
    const weekBtn = hEl(
      'button',
      { type: 'button', class: 'ms-gantt__btn', 'data-active': this._scale === 'week' ? '' : null },
      '按周',
    );
    weekBtn.addEventListener('click', () => {
      this._scale = 'week';
      this.render();
    });

    const sidebar = hEl('div', { class: 'ms-gantt__sidebar' }, [
      hEl('div', { class: 'ms-gantt__side-head' }, '里程碑任务'),
      ...layout.bars.map((item) =>
        hEl('div', { class: 'ms-gantt__side-row' }, [
          hEl('span', { class: 'ms-gantt__task-name' }, item.task.title),
          hEl(
            'span',
            { class: 'ms-gantt__task-meta' },
            `${item.task.group ?? '主干'} · ${item.task.progress}%`,
          ),
        ]),
      ),
    ]);
    const dayHead = hEl(
      'div',
      { class: 'ms-gantt__timeline-head', style: `inline-size:${layout.totalWidth}px` },
      Array.from({ length: totalDays }, (_, i) =>
        hEl(
          'div',
          { class: 'ms-gantt__day-cell', style: `inline-size:${layout.dayWidth}px` },
          `D${i + 1}`,
        ),
      ),
    );
    const grid = hEl(
      'div',
      {
        class: 'ms-gantt__grid',
        style: `inline-size:${layout.totalWidth}px;block-size:${layout.bars.length * 42}px;background-size:${layout.dayWidth}px 100%`,
      },
      layout.bars.map((item, idx) =>
        hEl(
          'div',
          {
            class: 'ms-gantt__task-bar',
            style: `inset-block-start:${idx * 42 + 8}px;inset-inline-start:${item.leftPx}px;inline-size:${Math.max(56, item.widthPx)}px`,
          },
          [
            hEl('div', {
              class: 'ms-gantt__task-progress',
              style: `inline-size:${item.task.progress}%`,
            }),
            hEl(
              'span',
              { class: 'ms-gantt__task-label' },
              `${item.task.title} · ${item.task.progress}%`,
            ),
          ],
        ),
      ),
    );
    this.replaceChildren(
      hEl('section', { class: 'ms-gantt' }, [
        hEl('div', { class: 'ms-gantt__bar' }, [
          hEl('strong', {}, `Web Components 甘特排期轴 · ${this._tasks.length} 项里程碑`),
          hEl('div', { class: 'ms-gantt__controls' }, [dayBtn, weekBtn]),
        ]),
        hEl('div', { class: 'ms-gantt__body' }, [
          sidebar,
          hEl('div', { class: 'ms-gantt__scroll' }, [dayHead, grid]),
        ]),
      ]),
    );
  }
}

/* —— <ms-split-workbench> —— */
export class MsSplitWorkbenchElement extends MsElement {
  static observedAttributes = ['title'];
  private _store = createWorkbenchStore({
    kind: 'split',
    id: 'wc-wb-root',
    direction: 'horizontal',
    ratio: 0.56,
    first: {
      kind: 'pane',
      id: 'wc-left',
      activeTabId: 't-arch',
      tabs: [
        { id: 't-arch', title: 'architecture.ts', contentKey: 'arch' },
        { id: 't-tokens', title: 'aurora.tokens.json', contentKey: 'tokens' },
      ],
    },
    second: {
      kind: 'split',
      id: 'wc-right',
      direction: 'vertical',
      ratio: 0.52,
      first: {
        kind: 'pane',
        id: 'wc-top-right',
        activeTabId: 't-preview',
        tabs: [{ id: 't-preview', title: '实时预览', contentKey: 'preview' }],
      },
      second: {
        kind: 'pane',
        id: 'wc-bottom-right',
        activeTabId: 't-logs',
        tabs: [{ id: 't-logs', title: '构建遥测日志', contentKey: 'logs' }],
      },
    },
  });

  private _renderNode(node: WorkbenchLayoutNode): HTMLElement {
    const maximized = this._store.getState().maximizedPaneId;
    if (node.kind === 'split') {
      return hEl('div', { class: `ms-workbench__split ms-workbench__split--${node.direction}` }, [
        hEl('div', { class: 'ms-workbench__branch', style: `flex:${node.ratio} 1 0` }, [
          this._renderNode(node.first),
        ]),
        hEl('div', { class: 'ms-workbench__divider' }),
        hEl('div', { class: 'ms-workbench__branch', style: `flex:${1 - node.ratio} 1 0` }, [
          this._renderNode(node.second),
        ]),
      ]);
    }
    const active = node.tabs.find((t) => t.id === node.activeTabId) ?? node.tabs[0];
    const tabsEl = hEl(
      'div',
      { class: 'ms-workbench__tabs' },
      node.tabs.map((tab) => {
        const b = hEl(
          'button',
          {
            type: 'button',
            class: 'ms-workbench__tab',
            'data-active': tab.id === active?.id ? '' : null,
          },
          tab.title,
        );
        b.addEventListener('click', () => {
          this._store.selectTab(node.id, tab.id);
          this.render();
        });
        return b;
      }),
    );
    const splitH = hEl('button', { type: 'button', class: 'ms-workbench__icon-btn' }, '左右拆');
    splitH.addEventListener('click', () => {
      this._store.splitPane(node.id, 'horizontal', {
        id: `wt-${Date.now()}`,
        title: '新左右面板',
        contentKey: 'new',
      });
      this.render();
    });
    const splitV = hEl('button', { type: 'button', class: 'ms-workbench__icon-btn' }, '上下拆');
    splitV.addEventListener('click', () => {
      this._store.splitPane(node.id, 'vertical', {
        id: `wt-${Date.now()}`,
        title: '新上下面板',
        contentKey: 'new',
      });
      this.render();
    });
    const maxBtn = hEl(
      'button',
      { type: 'button', class: 'ms-workbench__icon-btn' },
      maximized === node.id ? '还原' : '最大化',
    );
    maxBtn.addEventListener('click', () => {
      this._store.toggleMaximize(node.id);
      this.render();
    });

    return hEl('section', { class: 'ms-workbench__pane' }, [
      hEl('div', { class: 'ms-workbench__tabbar' }, [
        tabsEl,
        hEl('div', { class: 'ms-workbench__pane-actions' }, [splitH, splitV, maxBtn]),
      ]),
      hEl('div', { class: 'ms-workbench__content' }, [
        hEl(
          'pre',
          { class: 'sc-code' },
          `// Web Components 二叉树递归分屏：${active?.title ?? ''}\n// 支持任意左右/上下拆分、标签切换与最大化聚焦`,
        ),
      ]),
    ]);
  }

  protected render(): void {
    this.replaceChildren(
      hEl('div', { class: 'ms-workbench' }, [this._renderNode(this._store.getState().root)]),
    );
  }
}

/* —— <ms-image-cropper> —— */
export class MsImageCropperElement extends MsElement {
  static observedAttributes = ['aspect', 'src'];
  private _aspect: CropAspectPreset = '16:9';
  private _rect: CropRect = { x: 0.12, y: 0.12, width: 0.76, height: 0.72 };
  private _rotation: 0 | 90 | 180 | 270 = 0;
  private _filter: CropFilterPreset = 'none';
  private _srcUrl = '';
  private _status = '内置 1200×720 合成样图，支持比例裁切、旋转与滤镜实时预览';

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this._srcUrl) {
      void createSyntheticSampleImageBlob(1200, 720)
        .then((blob) => {
          this._srcUrl = URL.createObjectURL(blob);
          if (this.isConnected) this.render();
        })
        .catch(() => {
          /* jsdom */
        });
    }
  }

  override disconnectedCallback(): void {
    if (this._srcUrl) {
      URL.revokeObjectURL(this._srcUrl);
      this._srcUrl = '';
    }
    super.disconnectedCallback();
  }

  protected render(): void {
    const aspectGroup = hEl('div', { class: 'ms-cropper__group' });
    for (const a of ['free', '1:1', '16:9', '4:3'] as const) {
      const b = hEl(
        'button',
        { type: 'button', class: 'ms-cropper__btn', 'data-active': this._aspect === a ? '' : null },
        a,
      );
      b.addEventListener('click', () => {
        this._aspect = a;
        this._rect = fitCropRectToAspect(a, 1200, 720);
        this.render();
      });
      aspectGroup.appendChild(b);
    }
    const rot = hEl(
      'button',
      { type: 'button', class: 'ms-cropper__btn' },
      `旋转 ${this._rotation}°`,
    );
    rot.addEventListener('click', () => {
      this._rotation = rotateClockwise(this._rotation);
      this.render();
    });
    aspectGroup.appendChild(rot);

    const filterGroup = hEl('div', { class: 'ms-cropper__group' });
    for (const f of [
      { id: 'none', label: '原片' },
      { id: 'vivid', label: '鲜明' },
      { id: 'mono', label: '黑白' },
      { id: 'warm', label: '暖调' },
      { id: 'cool', label: '冷调' },
    ] as const) {
      const b = hEl(
        'button',
        {
          type: 'button',
          class: 'ms-cropper__btn',
          'data-active': this._filter === f.id ? '' : null,
        },
        f.label,
      );
      b.addEventListener('click', () => {
        this._filter = f.id;
        this.render();
      });
      filterGroup.appendChild(b);
    }
    const expBtn = hEl(
      'button',
      { type: 'button', class: 'ms-cropper__btn ms-cropper__btn--primary' },
      '导出裁剪图',
    );
    expBtn.addEventListener('click', () => {
      this._status = `已导出裁剪参数：比例 ${this._aspect} · 旋转 ${this._rotation}° · 滤镜 ${this._filter}`;
      this.emit('ms-export', {
        aspect: this._aspect,
        rotation: this._rotation,
        filter: this._filter,
      });
      this.render();
    });
    filterGroup.appendChild(expBtn);

    const stageKids: HTMLElement[] = [];
    if (this._srcUrl) {
      stageKids.push(
        hEl('img', {
          src: this._srcUrl,
          alt: 'Web Components 裁剪画布',
          class: 'ms-cropper__source-img',
          style: `transform:rotate(${this._rotation}deg);filter:${CROP_FILTER_CSS[this._filter]}`,
        }),
      );
    }
    stageKids.push(
      hEl('div', {
        class: 'ms-cropper__box',
        style: `inset-inline-start:${this._rect.x * 100}%;inset-block-start:${this._rect.y * 100}%;inline-size:${this._rect.width * 100}%;block-size:${this._rect.height * 100}%`,
      }),
    );

    this.replaceChildren(
      hEl('section', { class: 'ms-cropper' }, [
        hEl('div', { class: 'ms-cropper__toolbar' }, [aspectGroup, filterGroup]),
        hEl('div', { class: 'ms-cropper__stage' }, stageKids),
        hEl('p', { class: 'ms-browser-sub' }, this._status),
      ]),
    );
  }
}

/* —— <ms-file-upload-manager> —— */
export class MsFileUploadManagerElement extends MsElement {
  static observedAttributes = ['api-base', 'max-concurrent'];
  private _store = createUploadQueueStore();

  private _startUpload(name: string, size: number, instant = false): void {
    const chunkSize = 256 * 1024;
    const slices = planFileChunks(size, chunkSize);
    const id = `ut-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    this._store.addTask({
      id,
      name,
      size,
      mimeType: 'application/octet-stream',
      chunkSize,
      totalChunks: slices.length,
      uploadedChunks: [],
      status: 'uploading',
      progress: 0,
      mode: 'local-sim',
    });
    if (instant) {
      for (let i = 0; i < slices.length; i++) this._store.markChunkUploaded(id, i);
      this._store.patchTask(id, { status: 'instant', progress: 100 });
      this.render();
      return;
    }
    this.render();
    slices.forEach((_, idx) => {
      setTimeout(
        () => {
          this._store.markChunkUploaded(id, idx);
          if (this.isConnected) this.render();
        },
        (idx + 1) * 180,
      );
    });
  }

  protected render(): void {
    const tasks = this._store.getState().tasks;
    const addBtn = hEl(
      'button',
      { type: 'button', class: 'ms-uploader__btn ms-uploader__btn--primary' },
      '+ 模拟 1.5MB 分片上传',
    );
    addBtn.addEventListener('click', () => {
      this._startUpload(`release-bundle-${tasks.length + 1}.tar.gz`, 1536 * 1024);
    });
    const instantBtn = hEl(
      'button',
      { type: 'button', class: 'ms-uploader__btn' },
      '⚡ 演练 SHA-256 秒传',
    );
    instantBtn.addEventListener('click', () => {
      this._startUpload('aurora-tokens-v4.zip', 1024 * 1024, true);
    });

    const list = hEl('div', { class: 'ms-uploader__list' });
    if (tasks.length === 0) {
      list.appendChild(
        hEl('p', { class: 'ms-browser-sub' }, '暂无任务，点击上方按钮体验分片上传或秒传命中'),
      );
    } else {
      for (const it of tasks) {
        const chunks = hEl(
          'div',
          { class: 'ms-uploader__chunks' },
          Array.from({ length: it.totalChunks }, (_, idx) =>
            hEl('span', {
              class: 'ms-uploader__chunk',
              'data-done': it.uploadedChunks.includes(idx) ? '' : null,
              'data-instant': it.status === 'instant' ? '' : null,
            }),
          ),
        );
        list.appendChild(
          hEl('div', { class: 'ms-uploader__item' }, [
            hEl('div', { class: 'ms-uploader__item-top' }, [
              hEl('span', { class: 'ms-uploader__name' }, it.name),
              hEl(
                'span',
                {
                  class: `ms-uploader__badge${it.status === 'instant' ? ' ms-uploader__badge--instant' : ''}`,
                },
                it.status === 'instant' ? '⚡ 秒传命中 100%' : `${it.progress}%`,
              ),
            ]),
            hEl(
              'span',
              { class: 'ms-uploader__meta' },
              `${(it.size / 1024).toFixed(0)} KB · ${it.uploadedChunks.length}/${it.totalChunks} 分片已上传`,
            ),
            chunks,
          ]),
        );
      }
    }

    this.replaceChildren(
      hEl('section', { class: 'ms-uploader' }, [
        hEl('div', { class: 'ms-uploader__head' }, [
          hEl('h3', { class: 'ms-browser-title' }, 'Web Components 分片秒传与断点续传队列'),
          hEl('span', { class: 'ms-uploader__status', 'data-online': '' }, '本地模拟队列就绪'),
        ]),
        hEl('div', { class: 'ms-uploader__dropzone' }, [
          hEl(
            'span',
            { class: 'ms-browser-sub' },
            '支持大文件分片上传、进度可视化与 SHA-256 秒传命中',
          ),
          hEl('div', { class: 'ms-uploader__actions' }, [addBtn, instantBtn]),
        ]),
        list,
      ]),
    );
  }
}

/* —— <ms-command-workbench> —— */
export class MsCommandWorkbenchElement extends MsElement {
  static observedAttributes = ['placeholder'];
  private _query = '';
  private _lastHit = '输入关键词体验字符级模糊匹配（如 grid / theme / ai）';
  private _items = [
    { id: 'c1', label: '打开万级虚拟 DataGrid', group: '场景引擎' },
    { id: 'c2', label: '切换 28 套 OKLCH 主题', group: '设计令牌' },
    { id: 'c3', label: '体验下拉刷新与滑动操作', group: '手势物理' },
    { id: 'c4', label: '探测 28 项浏览器 Web API', group: '端侧能力' },
  ];

  protected render(): void {
    const matched = filterCommands(this._items, this._query);
    const input = hEl('input', {
      type: 'search',
      class: 'ms-cmd-wb__input',
      value: this._query,
      placeholder: '⌘K 检索组件、主题家族或场景命令…',
    }) as HTMLInputElement;
    input.addEventListener('change', () => {
      this._query = input.value;
      this.render();
    });

    const list = hEl('div', { class: 'ms-cmd-wb__list' });
    matched.forEach((m, i) => {
      const btn = hEl(
        'button',
        {
          type: 'button',
          class: 'ms-cmd-wb__item',
          'data-active': i === 0 ? '' : null,
        },
        [
          hEl('div', { class: 'ms-cmd-wb__item-main' }, [
            hEl('span', { class: 'ms-cmd-wb__item-label' }, m.item.label),
            m.item.group ? hEl('span', { class: 'ms-cmd-wb__item-desc' }, m.item.group) : null,
          ]),
          hEl('span', { class: 'ms-cmd-wb__keys' }, '↵'),
        ],
      );
      btn.addEventListener('click', () => {
        this._lastHit = `已触发：${m.item.label}`;
        this.emit('ms-select', { item: m.item });
        this.render();
      });
      list.appendChild(btn);
    });

    this.replaceChildren(
      hEl('section', { class: 'ms-cmd-wb', style: 'inline-size:100%' }, [
        hEl('div', { class: 'ms-cmd-wb__header' }, [
          input,
          hEl('span', { class: 'ms-browser-sub' }, this._lastHit),
        ]),
        list,
      ]),
    );
  }
}

export function registerScenarioParityElements(): void {
  defineElement('ms-flow-canvas', MsFlowCanvasElement);
  defineElement('ms-rich-text-composer', MsRichTextComposerElement);
  defineElement('ms-gantt-timeline', MsGanttTimelineElement);
  defineElement('ms-split-workbench', MsSplitWorkbenchElement);
  defineElement('ms-image-cropper', MsImageCropperElement);
  defineElement('ms-file-upload-manager', MsFileUploadManagerElement);
  defineElement('ms-command-workbench', MsCommandWorkbenchElement);
}

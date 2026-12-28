import {
  blocksToMarkdown,
  computeBezierEdge,
  computeGanttLayout,
  createFlowStore,
  createRichEditorStore,
  createUploadQueueStore,
  createWorkbenchStore,
  DEFAULT_NODE_HEIGHT,
  DEFAULT_NODE_WIDTH,
  type FlowEdge,
  type FlowNode,
  filterCommands,
  type GanttTask,
  planFileChunks,
  type WorkbenchLayoutNode,
} from '@magic-scope/core';
import { defineElement, hEl, hSvg, MsElement } from '../base';

/* —— <ms-flow-canvas> —— */
export class MsFlowCanvasElement extends MsElement {
  private _store = createFlowStore({
    nodes: [
      { id: 'n1', title: 'HTTP 入口', subtitle: 'Edge Gateway', kind: 'trigger', x: 28, y: 110 },
      { id: 'n2', title: '规则鉴权', subtitle: 'BYOK / 限流', kind: 'condition', x: 250, y: 40 },
      {
        id: 'n3',
        title: '多框架渲染',
        subtitle: 'React / Vue / WC',
        kind: 'output',
        x: 470,
        y: 110,
      },
    ],
    edges: [
      { id: 'e1', source: 'n1', target: 'n2', animated: true },
      { id: 'e2', source: 'n2', target: 'n3', animated: true },
    ],
  });

  protected render(): void {
    const state = this._store.getState();
    const nodes: readonly FlowNode[] = state.nodes;
    const edges: readonly FlowEdge[] = state.edges;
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

    const svg = hSvg('svg', { class: 'ms-flow__edges', width: '760', height: '320' });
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

    const world = hEl('div', { class: 'ms-flow__world' }, [svg]);
    for (const node of nodes) {
      world.appendChild(
        hEl(
          'div',
          {
            class: `ms-flow__node ms-flow__node--${node.kind ?? 'process'}`,
            style: `transform:translate3d(${node.x}px,${node.y}px,0)`,
          },
          [
            hEl('strong', { class: 'ms-flow__node-title' }, node.title),
            hEl('span', { class: 'ms-flow__node-sub' }, node.subtitle ?? ''),
          ],
        ),
      );
    }
    const stage = hEl('div', { class: 'ms-flow__stage' }, [world]);

    this.replaceChildren(
      hEl('section', { class: 'ms-flow' }, [
        hEl('div', { class: 'ms-flow__toolbar' }, [
          hEl(
            'span',
            { class: 'ms-flow__meta' },
            `Web Components 节点流 · ${nodes.length} 节点 · ${edges.length} 连线`,
          ),
          addBtn,
        ]),
        stage,
      ]),
    );
  }
}

/* —— <ms-rich-text-composer> —— */
export class MsRichTextComposerElement extends MsElement {
  private _store = createRichEditorStore([
    { id: 'b1', type: 'heading2', text: 'Web Components 块级文档编辑器' },
    {
      id: 'b2',
      type: 'paragraph',
      text: '与 React / Vue 3 共享 @magic-scope/core 块级 Markdown 无损解析内核。',
    },
    { id: 'b3', type: 'todo', text: '零框架依赖原生运行', checked: true },
  ]);

  protected render(): void {
    const blocks = this._store.getState().blocks;
    const addBtn = hEl('button', { type: 'button', class: 'ms-editor__btn' }, '+ 新增待办块');
    addBtn.addEventListener('click', () => {
      const last = blocks[blocks.length - 1];
      this._store.insertAfter(last?.id ?? null, {
        id: `wb-${Date.now()}`,
        type: 'todo',
        text: '新待办任务项',
        checked: false,
      });
      this.render();
    });

    const list = hEl('div', { class: 'ms-editor__canvas' });
    for (const b of blocks) {
      const inp = hEl('input', {
        type: 'text',
        class: 'ms-editor__input',
        value: b.text,
      }) as HTMLInputElement;
      inp.addEventListener('input', () => {
        this._store.updateBlock(b.id, { text: inp.value });
      });
      list.appendChild(
        hEl('div', { class: 'ms-editor__block' }, [
          hEl('span', { class: 'ms-editor__type-select' }, b.type),
          inp,
        ]),
      );
    }

    const md = hEl(
      'pre',
      {
        class: 'ms-mcp-console__pre',
        style: 'margin:0.5rem 0.75rem 0.75rem',
      },
      blocksToMarkdown(blocks),
    );
    this.replaceChildren(
      hEl('section', { class: 'ms-editor' }, [
        hEl('div', { class: 'ms-editor__bar' }, [
          hEl('span', { class: 'ms-browser-sub' }, 'Web Components 块级编辑器'),
          hEl('div', { class: 'ms-editor__tools' }, [addBtn]),
        ]),
        list,
        md,
      ]),
    );
  }
}

/* —— <ms-gantt-timeline> —— */
export class MsGanttTimelineElement extends MsElement {
  private _tasks: GanttTask[] = [
    {
      id: 'g1',
      title: 'OKLCH 28 主题引擎',
      group: '设计体系',
      startDay: 0,
      durationDays: 5,
      progress: 100,
      tone: 'primary',
    },
    {
      id: 'g2',
      title: '三框架 22 场景对齐',
      group: '组件内核',
      startDay: 4,
      durationDays: 6,
      progress: 92,
      tone: 'success',
      dependsOn: ['g1'],
    },
    {
      id: 'g3',
      title: 'CI + Pages 全链路验证',
      group: '发布交付',
      startDay: 9,
      durationDays: 4,
      progress: 80,
      tone: 'info',
      dependsOn: ['g2'],
    },
  ];

  protected render(): void {
    const layout = computeGanttLayout(this._tasks, 'day', 18);
    const sidebar = hEl('div', { class: 'ms-gantt__sidebar' }, [
      hEl('div', { class: 'ms-gantt__side-head' }, '里程碑任务'),
      ...layout.bars.map((item) =>
        hEl('div', { class: 'ms-gantt__side-row' }, [
          hEl('span', { class: 'ms-gantt__task-name' }, item.task.title),
          hEl('span', { class: 'ms-gantt__task-meta' }, item.task.group ?? '主干'),
        ]),
      ),
    ]);
    const dayHead = hEl(
      'div',
      { class: 'ms-gantt__timeline-head', style: `inline-size:${layout.totalWidth}px` },
      Array.from({ length: 18 }, (_, i) =>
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
  private _store = createWorkbenchStore({
    kind: 'split',
    id: 'wc-wb-root',
    direction: 'horizontal',
    ratio: 0.5,
    first: {
      kind: 'pane',
      id: 'wc-p1',
      activeTabId: 't1',
      tabs: [{ id: 't1', title: 'tokens.ts', contentKey: 'tokens' }],
    },
    second: {
      kind: 'pane',
      id: 'wc-p2',
      activeTabId: 't2',
      tabs: [{ id: 't2', title: 'preview.html', contentKey: 'preview' }],
    },
  });

  private _renderNode(node: WorkbenchLayoutNode): HTMLElement {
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
    const splitH = hEl('button', { type: 'button', class: 'ms-workbench__icon-btn' }, '左右拆');
    splitH.addEventListener('click', () => {
      this._store.splitPane(node.id, 'horizontal', {
        id: `wt-${Date.now()}`,
        title: '新分屏面板',
        contentKey: 'new',
      });
      this.render();
    });
    const active = node.tabs.find((t) => t.id === node.activeTabId) ?? node.tabs[0];
    return hEl('section', { class: 'ms-workbench__pane' }, [
      hEl('div', { class: 'ms-workbench__tabbar' }, [
        hEl('div', { class: 'ms-workbench__tabs' }, [
          hEl('span', { class: 'ms-workbench__tab', 'data-active': '' }, active?.title ?? '面板'),
        ]),
        hEl('div', { class: 'ms-workbench__pane-actions' }, [splitH]),
      ]),
      hEl(
        'div',
        { class: 'ms-workbench__content' },
        `Web Components 递归分屏视图：${active?.title ?? ''}`,
      ),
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
  private _aspect = '16:9';
  private _rotation = 0;

  protected render(): void {
    const group = hEl('div', { class: 'ms-cropper__group' });
    for (const a of ['free', '1:1', '16:9', '4:3']) {
      const b = hEl(
        'button',
        { type: 'button', class: 'ms-cropper__btn', 'data-active': this._aspect === a ? '' : null },
        a,
      );
      b.addEventListener('click', () => {
        this._aspect = a;
        this.render();
      });
      group.appendChild(b);
    }
    const rot = hEl(
      'button',
      { type: 'button', class: 'ms-cropper__btn' },
      `旋转 ${this._rotation}°`,
    );
    rot.addEventListener('click', () => {
      this._rotation = (this._rotation + 90) % 360;
      this.render();
    });
    group.appendChild(rot);
    const bar = hEl('div', { class: 'ms-cropper__toolbar' }, [group]);

    this.replaceChildren(
      hEl('section', { class: 'ms-cropper' }, [
        bar,
        hEl(
          'div',
          {
            class: 'ms-cropper__stage',
            style: 'display:flex;align-items:center;justify-content:center;min-block-size:180px',
          },
          [
            hEl(
              'div',
              {
                style: `padding:1.5rem 2.2rem;border:2px dashed var(--ms-color-primary);border-radius:var(--ms-radius-md);transform:rotate(${this._rotation}deg)`,
              },
              `Web Components 裁剪预览 · 比例 ${this._aspect} · ${this._rotation}°`,
            ),
          ],
        ),
      ]),
    );
  }
}

/* —— <ms-file-upload-manager> —— */
export class MsFileUploadManagerElement extends MsElement {
  private _store = createUploadQueueStore();

  protected render(): void {
    const tasks = this._store.getState().tasks;
    const addBtn = hEl(
      'button',
      { type: 'button', class: 'ms-browser-btn ms-browser-btn--primary' },
      '+ 模拟添加分片文件',
    );
    addBtn.addEventListener('click', () => {
      const size = 256 * 1024;
      const chunkSize = 64 * 1024;
      const slices = planFileChunks(size, chunkSize);
      const id = `ut-${Date.now()}`;
      this._store.addTask({
        id,
        name: `bundle-${tasks.length + 1}.tar.gz`,
        size,
        mimeType: 'application/gzip',
        chunkSize,
        totalChunks: slices.length,
        uploadedChunks: [],
        status: 'uploading',
        progress: 0,
        mode: 'local-sim',
      });
      this._store.markChunkUploaded(id, 0);
      this._store.markChunkUploaded(id, 1);
      this.render();
    });

    const list = hEl('div', { class: 'ms-uploader__list' });
    if (tasks.length === 0) {
      list.appendChild(
        hEl(
          'p',
          { class: 'ms-browser-sub' },
          '点击上方按钮添加测试文件体验 Web Components 分片上传状态机。',
        ),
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
            }),
          ),
        );
        list.appendChild(
          hEl('div', { class: 'ms-uploader__item' }, [
            hEl('div', { class: 'ms-uploader__item-top' }, [
              hEl('span', { class: 'ms-uploader__name' }, it.name),
              hEl('span', { class: 'ms-uploader__badge' }, `${it.progress}%`),
            ]),
            hEl(
              'span',
              { class: 'ms-uploader__meta' },
              `${it.uploadedChunks.length}/${it.totalChunks} 分片已上传`,
            ),
            chunks,
          ]),
        );
      }
    }

    this.replaceChildren(
      hEl('section', { class: 'ms-uploader' }, [
        hEl('div', { class: 'ms-uploader__head' }, [
          hEl('h3', { class: 'ms-browser-title' }, 'Web Components 分片上传队列引擎'),
          hEl('span', { class: 'ms-uploader__status', 'data-online': '' }, '本地模拟队列就绪'),
        ]),
        hEl('div', { class: 'ms-uploader__dropzone' }, [
          hEl('span', { class: 'ms-browser-sub' }, '支持 SHA-256 秒传规划与断点续传分片状态机'),
          hEl('div', { class: 'ms-uploader__actions' }, [addBtn]),
        ]),
        list,
      ]),
    );
  }
}

/* —— <ms-command-workbench> —— */
export class MsCommandWorkbenchElement extends MsElement {
  private _query = '';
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
      class: 'ms-filterbar__search',
      value: this._query,
      placeholder: '输入关键词实时模糊检索…',
    }) as HTMLInputElement;
    input.addEventListener('input', () => {
      this._query = input.value;
      this.render();
    });

    const list = hEl('div', { style: 'display:grid;gap:0.35rem' });
    for (const m of matched) {
      list.appendChild(
        hEl('div', { class: 'ms-fs-explorer__node' }, `[${m.item.group ?? ''}] ${m.item.label}`),
      );
    }

    this.replaceChildren(
      hEl('section', { class: 'ms-cap-matrix' }, [
        hEl('h3', { class: 'ms-browser-title' }, 'Web Components 模糊命令工作台 (⌘K)'),
        input,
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

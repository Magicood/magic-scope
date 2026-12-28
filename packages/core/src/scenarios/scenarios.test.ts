import { describe, expect, it } from 'vitest';
import {
  blocksToMarkdown,
  buildSplitRows,
  clampScheduledEvent,
  compileGroupToSql,
  computeBezierEdge,
  computeCropSourceRect,
  computeDependencyPath,
  computeGanttLayout,
  computeInlineDiff,
  computeLineDiff,
  computeVirtualWindow,
  createFlowStore,
  createFormDesignerStore,
  createKanbanStore,
  createRichEditorStore,
  createUploadQueueStore,
  createWorkbenchStore,
  evaluateQueryGroup,
  exportFormJsonSchema,
  exportRowsToCsv,
  filterCommands,
  fitCropRectToAspect,
  flattenJsonTree,
  formatMinutesLabel,
  fuzzyMatch,
  getDiffStats,
  getDocumentStats,
  layoutDayEvents,
  markdownToBlocks,
  parseSmartJsonScalar,
  planFileChunks,
  processGridRows,
  rescheduleGanttTask,
  rotateClockwise,
  screenToCanvas,
  setJsonAtPath,
  validateFormValues,
  wouldCreateCycle,
  zoomAtPoint,
} from './index';

describe('DataGrid scenario engine', () => {
  it('O(1) 虚拟窗口正确切片 100,000 行数据', () => {
    const win = computeVirtualWindow({
      totalRows: 100_000,
      rowHeight: 40,
      viewportHeight: 400,
      scrollTop: 40_000,
      overscan: 5,
    });
    expect(win.startIndex).toBe(995);
    expect(win.endIndex).toBe(1015);
    expect(win.offsetTop).toBe(995 * 40);
    expect(win.totalHeight).toBe(4_000_000);
  });

  it('过滤、数值排序与 RFC-4180 CSV 导出', () => {
    const cols = [
      { key: 'name', title: '名称', sortable: true },
      { key: 'latency', title: '延迟', sortable: true },
    ];
    const rows = [
      { name: 'Node "A"', latency: 120 },
      { name: 'Node B', latency: 15 },
      { name: 'Edge, C', latency: 42 },
    ];
    const sorted = processGridRows(rows, cols, { sort: { key: 'latency', dir: 'asc' } });
    expect(sorted.map((r) => r.latency)).toEqual([15, 42, 120]);
    const filtered = processGridRows(rows, cols, { query: 'edge' });
    expect(filtered.length).toBe(1);
    const csv = exportRowsToCsv(rows, cols);
    expect(csv).toContain('"Node ""A"""');
    expect(csv).toContain('"Edge, C"');
  });
});

describe('Kanban scenario engine', () => {
  it('跨列移动、WIP 超限告警与 Undo/Redo 历史栈', () => {
    const store = createKanbanStore([
      { id: 'todo', title: '待办', cards: [{ id: 'c1', title: '卡片一' }] },
      { id: 'doing', title: '进行中', wipLimit: 1, cards: [{ id: 'c2', title: '卡片二' }] },
    ]);
    expect(store.isOverWip('doing')).toBe(false);
    expect(store.moveCard('c1', 'doing', 0)).toBe(true);
    expect(store.isOverWip('doing')).toBe(true);
    expect(store.getState().canUndo).toBe(true);
    expect(store.undo()).toBe(true);
    expect(store.isOverWip('doing')).toBe(false);
    expect(store.redo()).toBe(true);
    expect(store.getState().columns[1]?.cards.map((c) => c.id)).toEqual(['c1', 'c2']);
  });
});

describe('FlowCanvas scenario engine', () => {
  it('贝塞尔曲线、坐标映射、防环检测与自动拓扑布局', () => {
    const bz = computeBezierEdge({ x: 0, y: 50 }, { x: 200, y: 150 });
    expect(bz.path).toContain('M 0 50 C');
    expect(bz.midX).toBe(100);

    const vp = zoomAtPoint({ x: 0, y: 0, zoom: 1 }, 2, { x: 100, y: 100 });
    expect(vp.zoom).toBe(2);
    expect(screenToCanvas({ x: 100, y: 100 }, vp)).toEqual({ x: 100, y: 100 });

    const flow = createFlowStore({
      nodes: [
        { id: 'n1', title: 'Trigger', x: 0, y: 0 },
        { id: 'n2', title: 'Process', x: 0, y: 0 },
      ],
      edges: [{ id: 'e1', source: 'n1', target: 'n2' }],
    });
    expect(wouldCreateCycle(flow.getState().edges, 'n2', 'n1')).toBe(true);
    expect(flow.connect('n2', 'n1')).toBe(false);
    flow.autoLayout();
    expect(flow.getState().nodes[1]?.x).toBeGreaterThan(flow.getState().nodes[0]?.x ?? 0);
  });
});

describe('DiffViewer scenario engine', () => {
  it('LCS 行级 Diff、词级高亮与 Split 视图配对', () => {
    const lines = computeLineDiff(
      'const a = 1;\nconst b = 2;',
      'const a = 1;\nconst b = 99;\nconst c = 3;',
    );
    const stats = getDiffStats(lines);
    expect(stats).toEqual({ added: 2, removed: 1, unchanged: 1 });
    const split = buildSplitRows(lines);
    expect(split.length).toBe(3);
    expect(split[1]?.left.type).toBe('delete');
    expect(split[1]?.right.type).toBe('insert');

    const inline = computeInlineDiff('const b = 2;', 'const b = 99;');
    expect(inline.right.some((s) => s.changed && s.text.includes('99'))).toBe(true);
  });
});

describe('CommandWorkbench fuzzy engine', () => {
  it('模糊匹配下标高亮与相关性排序', () => {
    const hit = fuzzyMatch('edp', 'EyeDropper Picker');
    expect(hit.matched).toBe(true);
    expect(hit.indices.length).toBe(3);

    const list = filterCommands(
      [
        { id: 'a', label: 'Open Settings', group: 'System' },
        { id: 'b', label: 'EyeDropper Color Picker', group: 'Browser APIs' },
      ],
      'eye',
    );
    expect(list.length).toBe(1);
    expect(list[0]?.item.id).toBe('b');
  });
});

describe('Batch 2 Composite Engines (RichEditor / QueryBuilder / Gantt / JsonInspector / SplitWorkbench)', () => {
  it('RichTextComposer 双向 Markdown 序列化/解析与撤销重做', () => {
    const md = '# 极光架构\n\n- [x] 完成引擎\n\n> 核心引用';
    const blocks = markdownToBlocks(md);
    expect(blocks.length).toBe(3);
    expect(blocks[1]?.checked).toBe(true);
    expect(blocksToMarkdown(blocks)).toContain('# 极光架构');
    expect(getDocumentStats(blocks).todoDone).toBe(1);

    const store = createRichEditorStore(blocks);
    store.updateBlock(blocks[0]?.id ?? 'blk-1', { text: '极光架构 2.0' });
    expect(store.getState().canUndo).toBe(true);
    expect(store.undo()).toBe(true);
    expect(store.getState().blocks[0]?.text).toBe('极光架构');
  });

  it('QueryBuilder 嵌套逻辑树编译 SQL 与实时记录求值', () => {
    const fields = [
      { key: 'region', label: '区域', type: 'enum' as const },
      { key: 'latency', label: '延迟', type: 'number' as const },
    ];
    const group = {
      kind: 'group' as const,
      id: 'root',
      combinator: 'AND' as const,
      children: [
        {
          kind: 'rule' as const,
          id: 'r1',
          field: 'region',
          operator: 'equals' as const,
          value: '上海',
        },
        { kind: 'rule' as const, id: 'r2', field: 'latency', operator: 'lt' as const, value: '50' },
      ],
    };
    const sql = compileGroupToSql(group, fields);
    expect(sql).toBe("region = '上海' AND latency < 50");
    expect(evaluateQueryGroup(group, { region: '上海', latency: 24 })).toBe(true);
    expect(evaluateQueryGroup(group, { region: '上海', latency: 80 })).toBe(false);
  });

  it('GanttTimeline 坐标投影、拖拽排期平移缩放与依赖折线', () => {
    const tasks = [
      { id: 't1', title: '设计令牌', group: '内核', startDay: 0, durationDays: 4, progress: 100 },
      {
        id: 't2',
        title: '组件开发',
        group: '内核',
        startDay: 4,
        durationDays: 6,
        progress: 50,
        dependsOn: ['t1'],
      },
    ];
    const layout = computeGanttLayout(tasks, 'day', 20);
    expect(layout.bars.length).toBe(2);
    const [b0, b1] = layout.bars;
    expect(b0 && b1 ? computeDependencyPath(b0, b1) : '').toContain('M ');

    const shifted = rescheduleGanttTask(tasks, 't2', 'move', 2);
    expect(shifted[1]?.startDay).toBe(6);
    const resized = rescheduleGanttTask(shifted, 't2', 'resize-start', 2);
    expect(resized[1]?.durationDays).toBe(4);
  });

  it('JsonInspector 树展开检索与不可变 JSONPath 更新', () => {
    const doc = { theme: { primary: '#8B5CF6', scheme: 'dark' }, count: 12 };
    const { rows, matchCount } = flattenJsonTree(doc, new Set(['$']), '8B5CF6');
    expect(matchCount).toBe(1);
    expect(rows.some((r) => r.path === '$.theme.primary' && r.matched)).toBe(true);

    const updated = setJsonAtPath(doc, '$.count', parseSmartJsonScalar('42')) as typeof doc;
    expect(updated.count).toBe(42);
    expect(doc.count).toBe(12);
  });

  it('SplitWorkbench 二叉树拆分面板、调整比例与最大化', () => {
    const wb = createWorkbenchStore({
      kind: 'pane',
      id: 'p1',
      tabs: [{ id: 't1', title: 'index.ts', contentKey: 'code' }],
      activeTabId: 't1',
    });
    wb.splitPane('p1', 'horizontal', { id: 't2', title: 'preview', contentKey: 'preview' });
    const root = wb.getState().root;
    expect(root.kind).toBe('split');
    if (root.kind === 'split') {
      wb.setSplitRatio(root.id, 0.65);
      expect((wb.getState().root as typeof root).ratio).toBe(0.65);
    }
    wb.toggleMaximize('p1');
    expect(wb.getState().maximizedPaneId).toBe('p1');
  });
});

describe('Batch 3 Composite Engines (CalendarScheduler / ImageCropper / FileUploadManager / FormDesigner)', () => {
  it('CalendarScheduler 扫描线重叠分列算法避免并发日程遮挡', () => {
    const positioned = layoutDayEvents(
      [
        { id: 'e1', title: '架构评审', dayIndex: 0, startMinute: 9 * 60, durationMinutes: 90 },
        { id: 'e2', title: '设计走查', dayIndex: 0, startMinute: 9 * 60 + 30, durationMinutes: 60 },
        { id: 'e3', title: '午后复盘', dayIndex: 0, startMinute: 14 * 60, durationMinutes: 60 },
      ],
      8,
      20,
    );
    expect(positioned.length).toBe(3);
    const e1 = positioned.find((p) => p.event.id === 'e1');
    const e2 = positioned.find((p) => p.event.id === 'e2');
    const e3 = positioned.find((p) => p.event.id === 'e3');
    expect(e1?.laneCount).toBe(2);
    expect(e2?.laneCount).toBe(2);
    expect(e1?.lane).not.toBe(e2?.lane);
    expect(e3?.laneCount).toBe(1);
    expect(formatMinutesLabel(9 * 60 + 30)).toBe('09:30');
    expect(
      clampScheduledEvent({
        id: 'x',
        title: 'x',
        dayIndex: 9,
        startMinute: 50,
        durationMinutes: 10,
      }).dayIndex,
    ).toBe(4);
  });

  it('ImageCropper 纵横比约束、旋转与源像素矩形映射', () => {
    const rect = fitCropRectToAspect('1:1', 1200, 600);
    const px = computeCropSourceRect(rect, 1200, 600);
    expect(Math.abs(px.sw - px.sh)).toBeLessThanOrEqual(2);
    expect(rotateClockwise(270)).toBe(0);
    expect(rotateClockwise(90)).toBe(180);
  });

  it('FileUploadManager 分片规划与上传队列位图进度追踪', () => {
    const chunks = planFileChunks(600 * 1024, 256 * 1024);
    expect(chunks.length).toBe(3);
    expect(chunks[2]?.size).toBe(600 * 1024 - 512 * 1024);

    const queue = createUploadQueueStore();
    queue.addTask({
      id: 'u1',
      name: 'release.bin',
      size: 600 * 1024,
      mimeType: 'application/octet-stream',
      chunkSize: 256 * 1024,
      totalChunks: 3,
      uploadedChunks: [],
      status: 'uploading',
      progress: 0,
      mode: 'server',
    });
    queue.markChunkUploaded('u1', 0);
    queue.markChunkUploaded('u1', 1);
    expect(queue.getState().tasks[0]?.progress).toBe(67);
    queue.patchTask('u1', { status: 'instant' });
    expect(queue.getState().tasks[0]?.progress).toBe(100);
  });

  it('FormDesigner 字段编排、校验与 JSON Schema 导出', () => {
    const store = createFormDesignerStore();
    const initialCount = store.getState().fields.length;
    const added = store.addField('date');
    expect(store.getState().fields.length).toBe(initialCount + 1);
    store.moveField(added.id, -1);
    store.duplicateField(added.id);
    expect(store.getState().fields.length).toBe(initialCount + 2);

    const errors = validateFormValues(store.getState().fields, { projectName: '', seats: 0 });
    expect(errors.projectName).toBeDefined();
    expect(errors.seats).toBeDefined();

    const schema = exportFormJsonSchema('立项表', store.getState().fields);
    expect(schema.$schema).toContain('2020-12');
    expect((schema.required as string[]).includes('projectName')).toBe(true);
  });
});

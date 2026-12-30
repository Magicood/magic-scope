import type { UsageGuideSpec } from '../ui/UsageGuidePanel';
import { SCENARIO_DEMO_SOURCES_A } from './scenarioDemoSources';
import { SCENARIO_DEMO_SOURCES_B } from './scenarioDemoSourcesExtra';
import { SCENARIO_IMPL_REGISTRY } from './scenarioSourceRegistry';

const MERGED_DEMO_SOURCES = {
  ...SCENARIO_DEMO_SOURCES_A,
  ...SCENARIO_DEMO_SOURCES_B,
};

function attachRealSources<T extends Record<string, UsageGuideSpec>>(
  raw: T,
  implKeys?: Partial<Record<keyof T, string>>,
): Record<string, UsageGuideSpec> {
  const out: Record<string, UsageGuideSpec> = {};
  for (const [key, spec] of Object.entries(raw)) {
    const implKey = (implKeys?.[key as keyof T] ?? key) as string;
    const demoSources = MERGED_DEMO_SOURCES[key];
    const impl = SCENARIO_IMPL_REGISTRY[implKey];
    out[key] = {
      ...spec,
      sources: demoSources ?? spec.sources,
      ...(impl ? { impl } : {}),
    };
  }
  return out;
}

const RAW_SCENARIO_GUIDES: Record<string, UsageGuideSpec> = {
  datagrid: {
    id: 'guide-datagrid',
    title: 'DataGrid · 万级数据虚拟滚动网格',
    summary:
      '基于 O(1) 视口切片（computeVirtualWindow）实现万级行零卡顿滚动，支持左列冻结、多列排序、全文检索、双击单元格行内编辑与 RFC-4180 CSV 导出。',
    requirement: '纯客户端 0 依赖；十万级以上建议结合全栈实验室 ServerDataGrid',
    apis: [
      {
        name: 'columns / rows',
        type: 'GridColumnDef[] / T[]',
        desc: '列定义（支持 pinned/sortable/editable）与行数据源',
      },
      { name: 'height / rowHeight', type: 'number', desc: '可视区域高度与单行高度（像素）' },
      {
        name: 'onCellEdit',
        type: '(rowId, colKey, nextVal) => void',
        desc: '双击单元格提交编辑回调',
      },
    ],
    sources: {
      react: `import { DataGrid } from '@magic-scope/react/scenarios';
import '@magic-scope/react/styles.css';

<DataGrid
  columns={[
    { key: 'id', title: '编号', width: 120, pinned: 'left', sortable: true },
    { key: 'service', title: '服务节点', width: 180, editable: true },
  ]}
  rows={rows}
  rowKey={(r) => r.id}
  height={420}
  onCellEdit={(id, key, val) => updateRow(id, key, val)}
/>`,
      vue: `<script setup lang="ts">
import { DataGrid } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';
</script>

<template>
  <DataGrid :columns="columns" :rows="rows" :height="360" />
</template>`,
      wc: `<ms-data-grid columns='[{"key":"id","title":"编号"}]' rows='[{"id":"SRV-01"}]' height="320"></ms-data-grid>`,
      headless: `import { computeVirtualWindow, processGridRows, exportRowsToCsv } from '@magic-scope/core';

const filtered = processGridRows(rows, columns, { query: '上海', sort: { key: 'p99Ms', dir: 'asc' } });
const win = computeVirtualWindow({ totalRows: filtered.length, rowHeight: 38, viewportHeight: 420, scrollTop });`,
    },
  },

  kanban: {
    id: 'guide-kanban',
    title: 'KanbanBoard · WIP 限流与撤销重做敏捷看板',
    summary:
      '支持泳道 WIP（在制品上限）超限视觉告警、跨列移动、卡片新建与无限步命令栈 Undo/Redo，并在支持 View Transitions 的浏览器中平滑过渡卡片位移动画。',
    apis: [
      {
        name: 'initialColumns',
        type: 'KanbanColumnData[]',
        desc: '泳道列表（含 wipLimit 与 cards）',
      },
      {
        name: 'createKanbanStore(cols)',
        type: 'KanbanStore',
        desc: '无头看板状态机（moveCard / undo / redo / isOverWip）',
      },
    ],
    sources: {
      react: `import { KanbanBoard } from '@magic-scope/react/scenarios';

<KanbanBoard initialColumns={columns} />`,
      vue: `<script setup lang="ts">
import { KanbanBoard } from '@magic-scope/vue';
</script>

<template>
  <KanbanBoard :initial-columns="columns" />
</template>`,
      wc: `<ms-kanban-board columns='[{"id":"todo","title":"待办","wipLimit":3,"cards":[{"id":"1","title":"任务"}]}]'></ms-kanban-board>`,
      headless: `import { createKanbanStore } from '@magic-scope/core';

const store = createKanbanStore(columns);
store.moveCard('k1', 'progress');
store.undo();`,
    },
  },

  flow: {
    id: 'guide-flow',
    title: 'FlowCanvas · DAG 防环拓扑节点流画布',
    summary:
      '内置节点拖拽、画布平移缩放、三次贝塞尔流光连线、防环拓扑校验（wouldCreateCycle）与自动分层排版，适用于审批流、AI Agent 编排与数据管道设计。',
    apis: [
      {
        name: 'initialNodes / initialEdges',
        type: 'FlowNode[] / FlowEdge[]',
        desc: '初始节点坐标与有向连线',
      },
      {
        name: 'createFlowStore / wouldCreateCycle',
        type: 'Core Flow API',
        desc: '无头拓扑图状态机与有向无环图检测',
      },
    ],
    sources: {
      react: `import { FlowCanvas } from '@magic-scope/react/scenarios';

<FlowCanvas initialNodes={nodes} initialEdges={edges} />`,
      vue: `<script setup lang="ts">
import { FlowCanvas } from '@magic-scope/vue';
</script>

<template>
  <FlowCanvas :initial-nodes="nodes" :initial-edges="edges" />
</template>`,
      wc: `<ms-flow-canvas></ms-flow-canvas>`,
      headless: `import { createFlowStore, wouldCreateCycle } from '@magic-scope/core';

const flow = createFlowStore({ nodes, edges });
if (!wouldCreateCycle(flow.getState().edges, 'n2', 'n1')) {
  flow.connect('n2', 'n1');
}`,
    },
  },

  diff: {
    id: 'guide-diff',
    title: 'DiffViewer · LCS 行级与词级代码对比',
    summary:
      '100% 手写最长公共子序列（LCS）行级 + 行内词级差异算法，支持 Split 分栏与 Unified 统一视图切换，适合代码评审、配置变更核对与文档版本对比。',
    apis: [
      { name: 'oldText / newText', type: 'string', desc: '变更前与变更后的完整文本' },
      { name: 'filename', type: 'string', desc: '顶栏展示的文件路径名' },
      {
        name: 'computeLineDiff / computeInlineDiff',
        type: 'Core Diff API',
        desc: '无头行级与行内词级差异计算函数',
      },
    ],
    sources: {
      react: `import { DiffViewer } from '@magic-scope/react/scenarios';

<DiffViewer oldText={oldCode} newText={newCode} filename="theme.ts" />`,
      vue: `<script setup lang="ts">
import { DiffViewer } from '@magic-scope/vue';
</script>

<template>
  <DiffViewer :old-text="oldCode" :new-text="newCode" filename="theme.ts" />
</template>`,
      wc: `<ms-diff-viewer old-text="const a = 1;" new-text="const a = 2;" filename="theme.ts"></ms-diff-viewer>`,
      headless: `import { computeLineDiff, getDiffStats } from '@magic-scope/core';

const lines = computeLineDiff(oldCode, newCode);
console.log(getDiffStats(lines));`,
    },
  },

  editor: {
    id: 'guide-editor',
    title: 'RichTextComposer · 块级 Markdown 双向编辑器',
    summary:
      '结构化块级文档编辑器（标题、段落、待办勾选、引用、代码块），内置零依赖 Markdown 双向无损解析与导出以及多步撤销重做栈。',
    apis: [
      { name: 'initialBlocks', type: 'EditorBlock[]', desc: '初始块列表' },
      {
        name: 'markdownToBlocks / blocksToMarkdown',
        type: 'Core Editor API',
        desc: 'Markdown 与结构化块数组双向转换',
      },
    ],
    sources: {
      react: `import { RichTextComposer } from '@magic-scope/react/scenarios';

<RichTextComposer />`,
      vue: `<script setup lang="ts">
import { RichTextComposer } from '@magic-scope/vue';
</script>

<template>
  <RichTextComposer />
</template>`,
      wc: `<ms-rich-text-composer></ms-rich-text-composer>`,
      headless: `import { createRichEditorStore, blocksToMarkdown } from '@magic-scope/core';

const store = createRichEditorStore();
console.log(blocksToMarkdown(store.getState().blocks));`,
    },
  },

  query: {
    id: 'guide-query',
    title: 'QueryBuilder · 嵌套规则树与实时 SQL 编译器',
    summary:
      '支持任意层级 AND / OR 条件组嵌套，实时将可视化规则树编译为可读 SQL WHERE 语句并在本地数据集上执行即时过滤命中。',
    apis: [
      { name: 'fields', type: 'QueryFieldDef[]', desc: '可筛选字段定义（string/number/enum）' },
      { name: 'initialGroup', type: 'QueryRuleGroup', desc: '初始嵌套条件树' },
      {
        name: 'compileGroupToSql / evaluateQueryGroup',
        type: 'Core Query API',
        desc: 'SQL 编译与记录求值引擎',
      },
    ],
    sources: {
      react: `import { QueryBuilder } from '@magic-scope/react/scenarios';

<QueryBuilder fields={fields} initialGroup={group} sampleRecords={records} />`,
      vue: `<script setup lang="ts">
import { QueryBuilder } from '@magic-scope/vue';
</script>

<template>
  <QueryBuilder :fields="fields" :initial-group="group" :sample-records="records" />
</template>`,
      wc: `<ms-query-builder fields='[...]' group='{...}'></ms-query-builder>`,
      headless: `import { compileGroupToSql, evaluateQueryGroup } from '@magic-scope/core';

const sql = compileGroupToSql(group, fields);
const matched = records.filter((r) => evaluateQueryGroup(group, r));`,
    },
  },

  gantt: {
    id: 'guide-gantt',
    title: 'GanttTimeline · 甘特排期与任务依赖折线轴',
    summary:
      '支持时间轴缩放、任务条平移与工期伸缩，自动绘制前置依赖折线，适合研发排期、供应链计划与里程碑管理。',
    apis: [
      {
        name: 'initialTasks',
        type: 'GanttTask[]',
        desc: '任务清单（含 startDay / durationDays / dependsOn）',
      },
      {
        name: 'computeGanttLayout / rescheduleGanttTask',
        type: 'Core Gantt API',
        desc: '无头坐标投影与排期重算函数',
      },
    ],
    sources: {
      react: `import { GanttTimeline } from '@magic-scope/react/scenarios';

<GanttTimeline initialTasks={tasks} />`,
      vue: `<script setup lang="ts">
import { GanttTimeline } from '@magic-scope/vue';
</script>

<template>
  <GanttTimeline :initial-tasks="tasks" />
</template>`,
      wc: `<ms-gantt-timeline></ms-gantt-timeline>`,
      headless: `import { computeGanttLayout, rescheduleGanttTask } from '@magic-scope/core';

const next = rescheduleGanttTask(tasks, 'g2', 'move', 2);
const layout = computeGanttLayout(next, 'day', 20);`,
    },
  },

  json: {
    id: 'guide-json',
    title: 'JsonInspector · JSONPath 树审查与行内编辑',
    summary:
      '展开/折叠任意嵌套深度 JSON 对象与数组，支持关键词高亮检索、精准复制 JSONPath 以及不可变行内值修改。',
    apis: [
      { name: 'initialValue', type: 'unknown', desc: '待审查的任意 JSON 数据' },
      {
        name: 'flattenJsonTree / setJsonAtPath',
        type: 'Core JSON API',
        desc: '扁平树展开检索与不可变路径写入',
      },
    ],
    sources: {
      react: `import { JsonInspector } from '@magic-scope/react/scenarios';

<JsonInspector initialValue={payload} />`,
      vue: `<script setup lang="ts">
import { JsonInspector } from '@magic-scope/vue';
</script>

<template>
  <JsonInspector :initial-value="payload" />
</template>`,
      wc: `<ms-json-inspector data='{"workspace":"magic-scope","ok":true}'></ms-json-inspector>`,
      headless: `import { flattenJsonTree, setJsonAtPath } from '@magic-scope/core';

const { rows } = flattenJsonTree(doc, new Set(['$']), 'primary');
const updated = setJsonAtPath(doc, '$.theme.scheme', 'light');`,
    },
  },

  workbench: {
    id: 'guide-workbench',
    title: 'SplitWorkbench · 二叉树递归 IDE 分屏工作区',
    summary:
      '用纯递归二叉树管理任意层级的水平/垂直分屏、标签页增删、拖拽比例调节与单屏最大化，适合 Web IDE、监控多屏与低代码编排器。',
    apis: [
      { name: 'initialRoot', type: 'WorkbenchLayoutNode', desc: '初始分屏树节点（split 或 pane）' },
      {
        name: 'renderTabContent',
        type: '(tab) => ReactNode',
        desc: '按 tab.contentKey 渲染面板内容',
      },
      {
        name: 'createWorkbenchStore',
        type: 'Core Workbench API',
        desc: '无头分屏树状态机（splitPane / setSplitRatio / toggleMaximize）',
      },
    ],
    sources: {
      react: `import { SplitWorkbench } from '@magic-scope/react/scenarios';

<SplitWorkbench initialRoot={rootNode} renderTabContent={(tab) => <div>{tab.title}</div>} />`,
      vue: `<script setup lang="ts">
import { SplitWorkbench } from '@magic-scope/vue';
</script>

<template>
  <SplitWorkbench :initial-root="rootNode" />
</template>`,
      wc: `<ms-split-workbench></ms-split-workbench>`,
      headless: `import { createWorkbenchStore } from '@magic-scope/core';

const wb = createWorkbenchStore(rootNode);
wb.setSplitRatio('wb-root', 0.65);`,
    },
  },

  scheduler: {
    id: 'guide-scheduler',
    title: 'CalendarScheduler · 扫描线防重叠周视图排程器',
    summary:
      '内置扫描线分簇与贪心分泳道算法（layoutDayEvents），同一时间段并发多个日程时自动等宽分列展示，点击空白格即可新建排程并支持跨日平移与延长时间。',
    apis: [
      {
        name: 'initialEvents',
        type: 'CalendarEventItem[]',
        desc: '日程数组（dayIndex / startMinute / durationMinutes）',
      },
      {
        name: 'layoutDayEvents(events, startH, endH)',
        type: 'PositionedCalendarEvent[]',
        desc: '纯自研无重叠泳道定位计算函数',
      },
    ],
    sources: {
      react: `import { CalendarScheduler } from '@magic-scope/react/scenarios';

<CalendarScheduler startHour={8} endHour={18} onChange={(list) => console.log(list)} />`,
      vue: `<script setup lang="ts">
import { CalendarScheduler } from '@magic-scope/vue';
</script>

<template>
  <CalendarScheduler />
</template>`,
      wc: `<ms-calendar-scheduler></ms-calendar-scheduler>`,
      headless: `import { layoutDayEvents } from '@magic-scope/core';

const positioned = layoutDayEvents(dayEvents, 8, 18);`,
    },
  },

  cropper: {
    id: 'guide-cropper',
    title: 'ImageCropper · Canvas 图像裁剪与滤镜工作台',
    summary:
      '纯 Canvas 2D 实现的零依赖裁图工作台：支持 free / 1:1 / 16:9 / 4:3 比例锁定、90° 连续旋转、水平/垂直翻转、5 种滤镜预设与即时 PNG 导出下载。',
    apis: [
      {
        name: 'initialImageUrl',
        type: 'string',
        desc: '初始待裁图片 URL（省略时自动绘制极光测试画布）',
      },
      {
        name: 'onExport',
        type: '(dataUrl: string) => void',
        desc: '点击生成成片后的 PNG DataURL 回调',
      },
    ],
    sources: {
      react: `import { ImageCropper } from '@magic-scope/react/scenarios';

<ImageCropper onExport={(pngDataUrl) => setAvatar(pngDataUrl)} />`,
      vue: `<script setup lang="ts">
import { ImageCropper } from '@magic-scope/vue';
</script>

<template>
  <ImageCropper @export="(url) => console.log(url)" />
</template>`,
      wc: `<ms-image-cropper></ms-image-cropper>`,
      headless: `import { fitCropRectToAspect, computeCropSourceRect, rotateClockwise } from '@magic-scope/core';

const rect = fitCropRectToAspect('1:1', img.width, img.height);
const { sx, sy, sw, sh } = computeCropSourceRect(rect, img.width, img.height);`,
    },
  },

  uploader: {
    id: 'guide-uploader',
    title: 'FileUploadManager · 分片上传 / 断点续传 / SHA-256 秒传',
    summary:
      '浏览器端用 Web Crypto 计算文件 SHA-256 指纹并按 256KB 切分：后端在线时走真实分片上传、断点续传与同指纹零流量秒传；无后端时自动降级本地分片模拟。',
    requirement: '搭配 @magic-scope/server 解锁真实秒传与断点续传；离线自动降级',
    apis: [
      { name: 'apiBase', type: 'string', desc: '配套后端前缀（默认 /api/ms）' },
      { name: 'chunkSize', type: 'number', desc: '单个分片字节大小（默认 256KB）' },
      { name: 'onComplete', type: '(task: UploadTaskItem) => void', desc: '上传或秒传完成回调' },
    ],
    sources: {
      react: `import { FileUploadManager } from '@magic-scope/react/scenarios';

<FileUploadManager apiBase="/api/ms" chunkSize={256 * 1024} />`,
      vue: `<script setup lang="ts">
import { FileUploadManager } from '@magic-scope/vue';
</script>

<template>
  <FileUploadManager />
</template>`,
      wc: `<ms-file-upload-manager></ms-file-upload-manager>`,
      server: `import { createMagicScopeHandler } from '@magic-scope/server';

const backend = createMagicScopeHandler({ prefix: '/api/ms' });
// 自动暴露:
// POST /api/ms/uploads/init
// PUT  /api/ms/uploads/:uploadId/chunk/:index
// POST /api/ms/uploads/:uploadId/complete`,
    },
  },

  formdesigner: {
    id: 'guide-formdesigner',
    title: 'FormDesigner · 低代码可视化表单设计器',
    summary:
      '集控件箱编排、属性检查器、在线填写校验、Draft 2020-12 JSON Schema 导出与后端持久化提交于一体，适配审批单、动态问卷与配置化运营表单。',
    apis: [
      {
        name: 'apiBase',
        type: 'string',
        desc: '配套后端前缀（默认 /api/ms，离线自动降级本地预览）',
      },
      { name: 'onSaved / onSubmitted', type: 'Callback', desc: 'Schema 保存与表单填写提交回调' },
    ],
    sources: {
      react: `import { FormDesigner } from '@magic-scope/react/scenarios';

<FormDesigner apiBase="/api/ms" onSaved={(schema) => console.log(schema)} />`,
      vue: `<script setup lang="ts">
import { FormDesigner } from '@magic-scope/vue';
</script>

<template>
  <FormDesigner />
</template>`,
      wc: `<ms-form-designer></ms-form-designer>`,
      headless: `import { createFormDesignerStore, exportFormJsonSchema, validateFormValues } from '@magic-scope/core';

const store = createFormDesignerStore();
const schema = exportFormJsonSchema(store.getState().title, store.getState().fields);`,
    },
  },

  pullrefresh: {
    id: 'guide-pullrefresh',
    title: 'PullToRefresh · 橡皮筋阻尼下拉刷新引擎',
    summary:
      '基于指数阻尼物理曲线（computePullResistance）实现 4 态下拉刷新，同时支持移动端触屏与桌面端鼠标向下拖拽，并内置无障碍快捷刷新按钮。',
    apis: [
      { name: 'onRefresh', type: '() => Promise<void> | void', desc: '松开后触发的异步刷新回调' },
      { name: 'threshold / maxPull', type: 'number', desc: '触发阈值（默认 68px）与最大阻尼距离' },
    ],
    sources: {
      react: `import { PullToRefresh } from '@magic-scope/react/scenarios';

<PullToRefresh onRefresh={async () => await fetchLatest()}>
  {items.map((item) => <Row key={item.id} data={item} />)}
</PullToRefresh>`,
      vue: `<script setup lang="ts">
import { PullToRefresh } from '@magic-scope/vue';
</script>
<template>
  <PullToRefresh :on-refresh="fetchLatest"><RowList /></PullToRefresh>
</template>`,
      wc: `<ms-pull-to-refresh hint="下拉同步最新日志"></ms-pull-to-refresh>`,
      headless: `import { computePullResistance } from '@magic-scope/core';
const physics = computePullResistance(140, 68, 124);`,
    },
  },

  infinitescroll: {
    id: 'guide-infinitescroll',
    title: 'InfiniteScroll · 上拉加载更多（哨兵观测 + 错误重试）',
    summary:
      '利用 IntersectionObserver 监听底部哨兵自动加载下一页，彻底避免 scroll 事件高频重排；内置加载中、网络失败一键重试与已加载计数。',
    apis: [
      { name: 'hasMore / loading / error', type: 'boolean / string', desc: '分页状态与错误态' },
      { name: 'onLoadMore', type: '() => Promise<void> | void', desc: '加载下一页回调' },
    ],
    sources: {
      react: `import { InfiniteScroll } from '@magic-scope/react/scenarios';

<InfiniteScroll hasMore={hasMore} loading={loading} itemCount={items.length} onLoadMore={loadNext}>
  {items.map((item) => <Card key={item.id}>{item.title}</Card>)}
</InfiniteScroll>`,
      vue: `<InfiniteScroll :has-more="hasMore" :loading="loading" :on-load-more="loadNext"><List /></InfiniteScroll>`,
      wc: `<ms-infinite-scroll total="24" page-size="6"></ms-infinite-scroll>`,
    },
  },

  swipeaction: {
    id: 'guide-swipeaction',
    title: 'SwipeAction · 左右滑动操作项（阻尼吸附）',
    summary:
      '支持左右双侧动作槽、橡皮筋越界阻尼与速度惯性吸附，适配触屏与桌面端指针水平滑动，常用于告警处置、消息归档与购物车快操。',
    apis: [
      {
        name: 'leftActions / rightActions',
        type: 'SwipeActionItem[]',
        desc: '左右两侧操作按钮定义',
      },
      { name: 'onAction', type: '(key: string) => void', desc: '点击某项操作后的回调' },
    ],
    sources: {
      react: `import { SwipeAction } from '@magic-scope/react/scenarios';

<SwipeAction rightActions={[{ key: 'delete', label: '删除', tone: 'danger' }]} onAction={handleAction}>
  <div>滑动我试试</div>
</SwipeAction>`,
      vue: `<SwipeAction :right-actions="actions" @action="handleAction"><div>滑动项</div></SwipeAction>`,
      wc: `<ms-swipe-action label="向左滑动执行操作"></ms-swipe-action>`,
    },
  },

  entform: {
    id: 'guide-entform',
    title: 'EnterpriseForm · 企业级多步联动与明细子表表单引擎',
    summary:
      '针对 ERP / 采购 / 报销等重度复杂表单：内置字段显隐联动（visibleWhen）、级联动态选项（optionsWhen）、派生金额计算（compute）、可重复增删复制的明细子表、跨字段联合校验、防竞态异步校验、外部 Zod/Valibot 校验钩子以及 localStorage 本地草稿恢复。',
    apis: [
      {
        name: 'steps / fields',
        type: 'EnterpriseFormStep[] / EnterpriseFieldSchema[]',
        desc: '分步向导与联动 Schema 定义',
      },
      {
        name: 'crossRules / externalValidator',
        type: 'EnterpriseCrossRule[] / Fn',
        desc: '跨字段联合校验与外部 Schema 适配器',
      },
      { name: 'draftStorageKey', type: 'string', desc: '本地草稿自动暂存与恢复键名' },
    ],
    sources: {
      react: `import { EnterpriseForm } from '@magic-scope/react/scenarios';

<EnterpriseForm
  draftStorageKey="po-draft-v1"
  externalValidator={(vals) => (Number(vals.grandTotal) > 500000 ? { grandTotal: '超出年度上限' } : {})}
  onSubmit={(vals) => console.log('已通过全部联动与跨字段校验:', vals)}
/>`,
      vue: `<EnterpriseForm title="采购多步联动审批单" />`,
      wc: `<ms-enterprise-form title="采购多步联动审批单"></ms-enterprise-form>`,
      headless: `import { createEnterpriseFormEngine } from '@magic-scope/core';

const form = createEnterpriseFormEngine({ steps, fields, crossRules, draftStorageKey: 'po-draft' });
await form.nextStep();`,
    },
  },

  enttable: {
    id: 'guide-enttable',
    title: 'EnterpriseTable · 企业重度表格（多级表头 / 树形懒加载 / 固定列 / 汇总）',
    summary:
      '突破基础表格瓶颈：N 级嵌套分组表头自动编译 rowSpan/colSpan、左右 sticky 固定列偏移计算、表头拖拽调列宽与显隐偏好持久化到 localStorage、树形层级异步懒加载子节点、行内编辑与底部 SUM/AVG/COUNT 汇总行，支持一键 CSV 导出。',
    apis: [
      {
        name: 'columns / rows',
        type: 'EnterpriseColumnNode[] / EnterpriseTreeRow[]',
        desc: '支持嵌套 children 分组列与树形行数据',
      },
      {
        name: 'loadChildren',
        type: '(row) => Promise<Row[]>',
        desc: '点击展开树节点时的异步懒加载钩子',
      },
      {
        name: 'storageKey',
        type: 'string',
        desc: '用户拖拽列宽、显隐与固定列偏好的本地持久化键名',
      },
    ],
    sources: {
      react: `import { EnterpriseTable } from '@magic-scope/react/scenarios';

<EnterpriseTable storageKey="finance-grid-prefs" loadChildren={fetchSubUnits} />`,
      vue: `<EnterpriseTable title="财务多级表头与树形表格" />`,
      wc: `<ms-enterprise-table title="财务多级表头与树形表格"></ms-enterprise-table>`,
      headless: `import { buildGroupedHeaderRows, createEnterpriseTableEngine } from '@magic-scope/core';

const table = createEnterpriseTableEngine({ columns, rows, storageKey: 'grid-v1' });
await table.toggleExpand('bu-ai');`,
    },
  },

  approval: {
    id: 'guide-approval',
    title: 'ApprovalWorkflow · 多分支条件审批流与路径仿真沙箱',
    summary:
      '支持会签（AND）/ 或签（OR）、抄送节点、SLA 超时升级规则以及多条件分支路由；右侧内置实时路径推演沙箱，管理员改金额/部门/加急态即可即时预览完整命中链路与预计总 SLA。',
    apis: [
      { name: 'initialNodes', type: 'ApprovalStageNode[]', desc: '审批节点、条件谓词与 SLA 配置' },
      {
        name: 'simulateApprovalFlow(nodes, input)',
        type: 'ApprovalSimResult',
        desc: '纯函数无头推演引擎，可前后端复用',
      },
    ],
    sources: {
      react: `import { ApprovalWorkflow } from '@magic-scope/react/scenarios';

<ApprovalWorkflow />`,
      vue: `<ApprovalWorkflow title="采购审批流配置台" />`,
      wc: `<ms-approval-workflow title="采购审批流配置台"></ms-approval-workflow>`,
      headless: `import { simulateApprovalFlow } from '@magic-scope/core';

const sim = simulateApprovalFlow(stages, { amount: 150000, department: 'rd', category: 'cloud', urgent: true });`,
    },
  },

  rbac: {
    id: 'guide-rbac',
    title: 'PermissionMatrix · 企业 RBAC 权限矩阵与字段级脱敏台',
    summary:
      '面向多角色企业后台：支持角色继承链（防环检测）、模块×动作（view/create/edit/delete/export/approve）级联勾选、双角色权限差异对比、数据范围（all/department/self）与手机号/证件号字段脱敏实时预览。',
    apis: [
      {
        name: 'initialRoles / modules',
        type: 'RbacRoleDef[] / RbacModuleDef[]',
        desc: '角色继承与模块动作清单',
      },
      {
        name: 'applyFieldMask(val, mode)',
        type: 'string',
        desc: '纯函数脱敏工具（none / partial / hidden）',
      },
    ],
    sources: {
      react: `import { PermissionMatrix } from '@magic-scope/react/scenarios';

<PermissionMatrix />`,
      vue: `<PermissionMatrix title="角色权限与数据脱敏" />`,
      wc: `<ms-permission-matrix title="角色权限与数据脱敏"></ms-permission-matrix>`,
      headless: `import { createPermissionMatrixEngine } from '@magic-scope/core';

const rbac = createPermissionMatrixEngine(roles, modules);
rbac.can('manager', 'orders', 'approve'); // true`,
    },
  },

  importwiz: {
    id: 'guide-importwiz',
    title: 'ImportWizard · 企业 4 步批量 CSV/TSV 清洗与纠错导入向导',
    summary:
      '零第三方依赖纯自研 RFC 4180 解析器：支持粘贴/上传 CSV/TSV、智能模糊列头映射、逐行类型校验与唯一键判重、一键「仅看错误行」行内修复以及「一键自动清洗」（去空格/统一小写邮箱/规范手机号与金额符号）。',
    apis: [
      {
        name: 'schema / initialCsv',
        type: 'ImportTargetField[] / string',
        desc: '目标表字段规则、别名与初始样例数据',
      },
      { name: 'onCommit', type: '(validRows) => void', desc: '校验通过的干净数据集入库回调' },
    ],
    sources: {
      react: `import { ImportWizard } from '@magic-scope/react/scenarios';

<ImportWizard onCommit={(rows) => submitBatch(rows)} />`,
      vue: `<ImportWizard title="批量客户导入清洗" />`,
      wc: `<ms-import-wizard title="批量客户导入清洗"></ms-import-wizard>`,
      headless: `import { createImportWizardEngine } from '@magic-scope/core';

const wiz = createImportWizardEngine(schema, csvText);
wiz.autoCleanAll();
const cleanRows = wiz.commitValidRows();`,
    },
  },

  audit: {
    id: 'guide-audit',
    title: 'AuditTrail · 企业合规审计追踪与字段级快照回滚台',
    summary:
      '内置多维风险级别筛选（critical/high/medium/low）、自动计算任意对象 before → after 字段级结构化 Diff，以及追加式不可篡改快照回滚（生成带追溯 ID 的补偿审计条目）与合规报告导出。',
    apis: [
      { name: 'initialEntries', type: 'AuditLogEntry[]', desc: '带前后状态快照的审计日志流' },
      {
        name: 'computeRecordFieldDiffs(before, after)',
        type: 'AuditFieldDiff[]',
        desc: '结构化字段差异算法',
      },
    ],
    sources: {
      react: `import { AuditTrail } from '@magic-scope/react/scenarios';

<AuditTrail />`,
      vue: `<AuditTrail title="安全合规审计台" />`,
      wc: `<ms-audit-trail title="安全合规审计台"></ms-audit-trail>`,
      headless: `import { createAuditTrailEngine } from '@magic-scope/core';

const audit = createAuditTrailEngine(entries);
audit.rollbackEntry('AUD-0001', 'Security Admin');`,
    },
  },

  masonry: {
    id: 'guide-masonry',
    title: 'Masonry · 响应式最短列均衡瀑布流',
    summary:
      '基于 ResizeObserver 自适应计算列数，并采用最短列贪心分桶算法（distributeMasonry）均衡各列视觉高度，杜绝瀑布流高低失衡。',
    apis: [
      {
        name: 'items / renderItem',
        type: 'T[] / (item, i) => ReactNode',
        desc: '数据源与卡片渲染器',
      },
      { name: 'minColumnWidth / maxColumns', type: 'number', desc: '响应式最小列宽与最大列数' },
    ],
    sources: {
      react: `import { Masonry } from '@magic-scope/react/scenarios';

<Masonry items={cards} minColumnWidth={260} maxColumns={4} renderItem={(c) => <Card>{c.title}</Card>} />`,
      vue: `<Masonry :items="cards" :columns="3" />`,
      wc: `<ms-masonry columns="3"></ms-masonry>`,
    },
  },

  notifications: {
    id: 'guide-notifications',
    title: 'NotificationCenter · 消息通知中心',
    summary:
      '内置未读角标实时统计、分类标签过滤（全部/未读/告警/系统/提及）、免打扰开关、单条/批量已读与业务直达动作按钮。',
    apis: [
      { name: 'items', type: 'NotificationItem[]', desc: '通知列表数据' },
      {
        name: 'onMarkRead / onMarkAllRead / onAction',
        type: 'Callback',
        desc: '状态流转与业务联动回调',
      },
    ],
    sources: {
      react: `import { NotificationCenter } from '@magic-scope/react/scenarios';

<NotificationCenter items={items} onMarkRead={markRead} onMarkAllRead={markAll} />`,
      vue: `<NotificationCenter :items="items" @mark-read="markRead" @mark-all-read="markAll" />`,
      wc: `<ms-notification-center title="告警通知中心"></ms-notification-center>`,
    },
  },

  chat: {
    id: 'guide-chat',
    title: 'ChatThread · AI 与协同业务对话流',
    summary:
      '面向 AI 副驾驶与运维/客服协同场景，内置多角色气泡、流式输入光标、代码块一键复制、快捷提示词与可触发真实业务状态变更的行内动作按钮。',
    apis: [
      {
        name: 'messages / onSend',
        type: 'ChatMessage[] / (text) => void',
        desc: '消息流与发送回调',
      },
      { name: 'onActionClick', type: '(msg, action) => void', desc: '点击消息内嵌业务按钮回调' },
    ],
    sources: {
      react: `import { ChatThread } from '@magic-scope/react/scenarios';

<ChatThread messages={messages} quickPrompts={['诊断延迟']} onSend={send} onActionClick={execAction} />`,
      vue: `<ChatThread :messages="messages" @send="send" />`,
      wc: `<ms-chat-thread title="运维对话流"></ms-chat-thread>`,
    },
  },

  filterbar: {
    id: 'guide-filterbar',
    title: 'ProFilterBar · 高级多维筛选与自定义视图保存',
    summary:
      '集实时关键词检索、多维下拉条件、可折叠高级筛选项、已选标签一键清除与用户自定义筛选视图保存/切换于一体。',
    apis: [
      {
        name: 'fields / keyword / values',
        type: 'FilterFieldDef[] / string / Record',
        desc: '受控筛选条件',
      },
      {
        name: 'savedViews / onSaveView / onApplyView',
        type: 'SavedFilterView[]',
        desc: '自定义快捷视图持久化能力',
      },
    ],
    sources: {
      react: `import { ProFilterBar } from '@magic-scope/react/scenarios';

<ProFilterBar fields={fields} keyword={kw} values={vals} onKeywordChange={setKw} onValuesChange={setVals} />`,
      vue: `<ProFilterBar :fields="fields" v-model:keyword="kw" v-model:values="vals" />`,
      wc: `<ms-pro-filter-bar></ms-pro-filter-bar>`,
    },
  },

  orgchart: {
    id: 'guide-orgchart',
    title: 'OrgChart · 交互式组织架构与值班决策树',
    summary:
      '支持任意层级树形折叠展开、缩放画布、在线/值班/忙碌状态指示与节点选中详情联动，适用于组织架构与 SRE 升级链路展示。',
    apis: [
      { name: 'root / selectedId / onSelect', type: 'OrgNode', desc: '根节点树与节点点击联动' },
    ],
    sources: {
      react: `import { OrgChart } from '@magic-scope/react/scenarios';

<OrgChart root={orgRoot} selectedId={sel?.id} onSelect={setSel} />`,
      vue: `<OrgChart :root="orgRoot" @select="onSelect" />`,
      wc: `<ms-org-chart title="值班升级链路"></ms-org-chart>`,
    },
  },

  command: {
    id: 'guide-command',
    title: 'CommandWorkbench · 全局 ⌘K 多层级模糊命令台',
    summary:
      '支持全局快捷键 ⌘K / Ctrl+K 唤起、字符级模糊打分高亮匹配与无限级子菜单钻取，全站 94 个组件与所有实验室均已接入。',
    apis: [
      {
        name: 'open / onOpenChange',
        type: 'boolean / (next: boolean) => void',
        desc: '受控显隐状态',
      },
      { name: 'items', type: 'CommandWorkbenchItem[]', desc: '支持 children 嵌套钻取的命令列表' },
    ],
    sources: {
      react: `import { CommandWorkbench } from '@magic-scope/react/scenarios';

<CommandWorkbench open={open} onOpenChange={setOpen} items={items} />`,
      vue: `<script setup lang="ts">
import { CommandWorkbench } from '@magic-scope/vue';
</script>

<template>
  <CommandWorkbench :items="items" @select="(item) => console.log(item)" />
</template>`,
      wc: `<ms-command-workbench></ms-command-workbench>`,
      headless: `import { filterCommands, fuzzyMatch } from '@magic-scope/core';

const ranked = filterCommands(items, 'grid');`,
    },
  },
};

export const SCENARIO_GUIDES: Record<string, UsageGuideSpec> =
  attachRealSources(RAW_SCENARIO_GUIDES);

const RAW_FULLSTACK_GUIDES: Record<string, UsageGuideSpec> = {
  blueprint: {
    id: 'fs-blueprint',
    title: 'IntentBlueprintStudio · AI 业务意图 → 三框架蓝图编排',
    summary:
      '向 POST /api/ms/ai/compose 提交自然语言需求，零 Key 下由本地 MCP 引擎确定性编排组件树与三框架脚手架，并自动调 audit_ui_code 核验合规分；配置环境变量 MS_AI_API_KEY + MS_AI_BASE_URL 后可无缝接入外部大模型。',
    requirement: '依赖 @magic-scope/server（零 API Key 即可本地运行）',
    apis: [
      {
        name: 'POST /api/ms/ai/compose',
        type: '{ requirement, framework, scheme }',
        desc: '生成组件编排清单、推荐包与脚手架代码',
      },
      {
        name: 'POST /api/ms/mcp (audit_ui_code)',
        type: 'JSON-RPC 2.0',
        desc: '对生成源码执行 --ms-* 令牌与样式契约静态审计',
      },
    ],
    sources: {
      react: `import { IntentBlueprintStudio } from '@magic-scope/react/scenarios';

<IntentBlueprintStudio apiBase="/api/ms" />`,
      server: `import { createMagicScopeHandler } from '@magic-scope/server';

// 可选：在启动环境中注入 MS_AI_API_KEY + MS_AI_BASE_URL + MS_AI_MODEL 启用外部大模型
const backend = createMagicScopeHandler({
  prefix: '/api/ms',
  dataDir: './.magic-scope-data', // 开启本地 JSON 原子落盘
});`,
      headless: `const res = await fetch('/api/ms/ai/compose', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ requirement: '需要分片上传和十万级表格', framework: 'vue' }),
});
console.log(await res.json());`,
    },
  },

  mcp: {
    id: 'fs-mcp',
    title: '@magic-scope/mcp · 独立 MCP 服务端接入指南',
    summary:
      '零第三方依赖实现标准 Model Context Protocol (JSON-RPC 2.0)，外部 AI 编程工具可直接通过 stdio CLI 或 Streamable HTTP 查询全库 120+ 组件规范、派生主题与审计代码，无需 API Key。',
    requirement: 'Node.js >= 20（stdio 模式或挂载 HTTP 端点）',
    apis: [
      {
        name: 'npx -y @magic-scope/mcp',
        type: 'stdio JSON-RPC 2.0',
        desc: '供本地 AI IDE / 命令行代理直接挂载',
      },
      {
        name: 'POST /api/ms/mcp',
        type: 'Streamable HTTP',
        desc: '供远程 Agent 与浏览器控制台在线调用',
      },
    ],
    sources: {
      server: `// 客户端 MCP 配置示例（mcp.json）
{
  "mcpServers": {
    "magic-scope-stdio": {
      "command": "npx",
      "args": ["-y", "@magic-scope/mcp"]
    },
    "magic-scope-http": {
      "url": "http://localhost:5179/api/ms/mcp"
    }
  }
}`,
      react: `import { McpStudioConsole } from '@magic-scope/react/scenarios';

<McpStudioConsole apiBase="/api/ms" />`,
      headless: `const rpc = await fetch('/api/ms/mcp', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    jsonrpc: '2.0',
    id: 1,
    method: 'tools/call',
    params: { name: 'derive_aurora_theme', arguments: { primary: '#0EA5E9', scheme: 'dark' } },
  }),
});
console.log(await rpc.json());`,
    },
  },

  realtime: {
    id: 'fs-realtime',
    title: 'RealtimeCollabHub · SSE 实时遥测与跨标签页协同',
    summary:
      '前端通过原生 EventSource 订阅 /api/ms/events，实时接收服务端内存/连接数心跳以及多端提交的版本号变更，适合运营看板、实时告警与多人协同编辑。',
    apis: [
      {
        name: 'GET /api/ms/events',
        type: 'text/event-stream (SSE)',
        desc: '推送 telemetry / collab / upload / form / mcp 事件',
      },
      {
        name: 'POST /api/ms/collab/:room',
        type: '{ actor, patch }',
        desc: '版本号递增更新并向同房间全部客户端广播',
      },
    ],
    sources: {
      react: `import { RealtimeCollabHub } from '@magic-scope/react/scenarios';

<RealtimeCollabHub apiBase="/api/ms" roomId="aurora-studio" />`,
      vue: `<script setup lang="ts">
import { RealtimeCollabHub } from '@magic-scope/vue';
</script>

<template>
  <RealtimeCollabHub api-base="/api/ms" room-id="aurora-studio" />
</template>`,
      headless: `const es = new EventSource('/api/ms/events');
es.addEventListener('telemetry', (e) => console.log('服务端指标:', JSON.parse(e.data)));
es.addEventListener('collab', (e) => console.log('房间同步:', JSON.parse(e.data)));`,
    },
  },

  upload: SCENARIO_GUIDES.uploader,

  grid: {
    id: 'fs-grid',
    title: 'ServerDataGrid · 十万级服务端真查询与 CSV 流式导出',
    summary:
      '将全文检索、多字段排序、分页切片与 CSV 导出全部下沉到 @magic-scope/server，前端仅渲染当前窗口数据并回显服务端真实毫秒级耗时。',
    apis: [
      {
        name: 'GET /api/ms/grid/query',
        type: '?q=&sortKey=&sortDir=&offset=&limit=',
        desc: '返回 total / filtered / elapsedMs / rows',
      },
      {
        name: 'GET /api/ms/grid/export.csv',
        type: '?q=',
        desc: '按当前检索词导出 UTF-8 BOM CSV 文件下载',
      },
    ],
    sources: {
      react: `import { ServerDataGrid } from '@magic-scope/react/scenarios';

<ServerDataGrid apiBase="/api/ms" pageSize={15} />`,
      server: `import { createMagicScopeHandler } from '@magic-scope/server';

const backend = createMagicScopeHandler({
  prefix: '/api/ms',
  gridTotalRows: 100_000,
});`,
      headless: `const res = await fetch('/api/ms/grid/query?q=上海&sortKey=p99Ms&sortDir=asc&offset=0&limit=20');
const { total, filtered, elapsedMs, rows } = await res.json();`,
    },
  },

  forms: SCENARIO_GUIDES.formdesigner,
};

export const FULLSTACK_GUIDES: Record<string, UsageGuideSpec> = attachRealSources(
  RAW_FULLSTACK_GUIDES,
  {
    upload: 'uploader',
    forms: 'formdesigner',
  },
);

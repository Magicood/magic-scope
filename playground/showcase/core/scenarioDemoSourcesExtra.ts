import type { CodeTabId } from '../ui/CodeBlock';

/**
 * 复杂场景示例完整可运行源码（Part B：组织架构/看板/节点流/对比/块编辑/查询/甘特/JSON/分屏/日程/裁剪/上传/表单设计/命令台，共 14 项）。
 * 与 ScenariosLab 实景演示 100% 对齐，可直接拷贝运行，零占位省略号。
 */
export const SCENARIO_DEMO_SOURCES_B: Record<string, Partial<Record<CodeTabId, string>>> = {
  orgchart: {
    react: `import type { OrgNode } from '@magic-scope/core';
import { OrgChart } from '@magic-scope/react/scenarios';
import '@magic-scope/react/styles.css';
import { useState } from 'react';

const ORG_ROOT: OrgNode = {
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
      status: 'online',
      badge: '3 框架',
      children: [
        { id: 'org-tok', name: '陈墨', title: 'Tokens & OKLCH 引擎', status: 'online' },
        { id: 'org-mot', name: '沈宁', title: '动效与物理手势', status: 'busy' },
      ],
    },
    { id: 'org-sre', name: '周宁 · 稳定性总控', title: 'Principal SRE', status: 'oncall', badge: '99.99%' },
  ],
};

export default function OrgChartDemo() {
  const [selected, setSelected] = useState<OrgNode>(ORG_ROOT);

  return (
    <div>
      <OrgChart root={ORG_ROOT} selectedId={selected.id} onSelect={setSelected} />
      <p>当前选中：{selected.name}（{selected.title}）</p>
    </div>
  );
}`,
    vue: `<script setup lang="ts">
import type { OrgNode } from '@magic-scope/core';
import { OrgChart } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';
import { ref } from 'vue';

const root: OrgNode = {
  id: 'org-vp',
  name: '林远 · 平台架构总监',
  title: 'VP of Infrastructure',
  status: 'oncall',
  children: [
    { id: 'org-fe', name: '苏衡 · 设计系统负责人', title: 'Staff UI Architect', status: 'online' },
    { id: 'org-sre', name: '周宁 · 稳定性总控', title: 'Principal SRE', status: 'oncall' },
  ],
};
const selected = ref<OrgNode>(root);
</script>

<template>
  <OrgChart :root="root" :selected-id="selected.id" title="Vue 3 组织架构图" @select="(n) => (selected = n)" />
</template>`,
    wc: `<script type="module">
  import { registerAllElements } from '@magic-scope/wc';
  import '@magic-scope/wc/styles.css';
  registerAllElements();
</script>

<ms-org-chart title="Web Components 组织架构与值班树"></ms-org-chart>`,
  },

  kanban: {
    react: `import type { KanbanColumnData } from '@magic-scope/core';
import { KanbanBoard } from '@magic-scope/react/scenarios';
import '@magic-scope/react/styles.css';

const COLUMNS: KanbanColumnData[] = [
  {
    id: 'backlog',
    title: '需求池',
    wipLimit: 5,
    cards: [
      { id: 'k1', title: '容器查询自适应排版守卫', description: '窄容器自动切换竖排', priority: 'high', tags: ['样式引擎'] },
      { id: 'k2', title: 'Document PiP 样式表同步', description: '完整克隆 OKLCH 主题变量', priority: 'medium', tags: ['浏览器能力'] },
    ],
  },
  {
    id: 'progress',
    title: '研发中',
    wipLimit: 2,
    cards: [
      { id: 'k3', title: '万级虚拟滚动 DataGrid', description: 'O(1) 视口裁剪 + CSV 导出', priority: 'urgent', tags: ['性能'] },
      { id: 'k4', title: '独立零依赖 MCP 服务端', description: 'stdio CLI + Streamable HTTP', priority: 'high', tags: ['AI'] },
    ],
  },
  {
    id: 'done',
    title: '已完成',
    cards: [{ id: 'k6', title: '极光 OKLCH 28 套主题', description: '明暗无级派生', priority: 'low', tags: ['Tokens'] }],
  },
];

export default function KanbanBoardDemo() {
  return <KanbanBoard initialColumns={COLUMNS} />;
}`,
    vue: `<script setup lang="ts">
import type { KanbanColumnData } from '@magic-scope/core';
import { KanbanBoard } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';

const columns: KanbanColumnData[] = [
  { id: 'backlog', title: '需求池', wipLimit: 5, cards: [{ id: 'k1', title: '容器查询守卫', priority: 'high', tags: ['样式'] }] },
  { id: 'progress', title: '研发中', wipLimit: 2, cards: [{ id: 'k3', title: '万级 DataGrid', priority: 'urgent', tags: ['性能'] }] },
];
</script>

<template>
  <KanbanBoard :initial-columns="columns" />
</template>`,
    wc: `<ms-kanban-board id="kb"></ms-kanban-board>

<script type="module">
  import { registerAllElements } from '@magic-scope/wc';
  import '@magic-scope/wc/styles.css';
  registerAllElements();

  document.getElementById('kb').setAttribute(
    'columns',
    JSON.stringify([
      { id: 'backlog', title: '需求池', wipLimit: 5, cards: [{ id: 'k1', title: '容器查询守卫', priority: 'high' }] },
      { id: 'progress', title: '研发中', wipLimit: 2, cards: [{ id: 'k3', title: '万级 DataGrid', priority: 'urgent' }] },
    ]),
  );
</script>`,
    headless: `import { createKanbanStore } from '@magic-scope/core';

const store = createKanbanStore([
  { id: 'backlog', title: '待办', wipLimit: 3, cards: [{ id: 'k1', title: '任务一', priority: 'high' }] },
  { id: 'progress', title: '进行中', wipLimit: 2, cards: [] },
]);
store.moveCard('k1', 'progress');
store.undo();`,
  },

  flow: {
    react: `import type { FlowEdge, FlowNode } from '@magic-scope/core';
import { FlowCanvas } from '@magic-scope/react/scenarios';
import '@magic-scope/react/styles.css';

const NODES: FlowNode[] = [
  { id: 'trigger', title: '事件入口', subtitle: 'WebHook / 手势', kind: 'trigger', x: 32, y: 120 },
  { id: 'validate', title: '契约校验', subtitle: '类型守卫与限流', kind: 'condition', x: 290, y: 48 },
  { id: 'enrich', title: '令牌派生', subtitle: 'OKLCH 对比度校准', kind: 'process', x: 290, y: 196 },
  { id: 'render', title: '多端同步渲染', subtitle: 'React · Vue 3 · WC', kind: 'output', x: 560, y: 120 },
];

const EDGES: FlowEdge[] = [
  { id: 'e1', source: 'trigger', target: 'validate', animated: true },
  { id: 'e2', source: 'trigger', target: 'enrich', animated: true },
  { id: 'e3', source: 'validate', target: 'render', animated: true },
  { id: 'e4', source: 'enrich', target: 'render', animated: true },
];

export default function FlowCanvasDemo() {
  return <FlowCanvas initialNodes={NODES} initialEdges={EDGES} />;
}`,
    vue: `<script setup lang="ts">
import type { FlowEdge, FlowNode } from '@magic-scope/core';
import { FlowCanvas } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';

const nodes: FlowNode[] = [
  { id: 'trigger', title: '事件入口', kind: 'trigger', x: 32, y: 120 },
  { id: 'validate', title: '契约校验', kind: 'condition', x: 290, y: 80 },
  { id: 'render', title: '多端同步渲染', kind: 'output', x: 540, y: 120 },
];
const edges: FlowEdge[] = [
  { id: 'e1', source: 'trigger', target: 'validate', animated: true },
  { id: 'e2', source: 'validate', target: 'render', animated: true },
];
</script>

<template>
  <FlowCanvas :initial-nodes="nodes" :initial-edges="edges" />
</template>`,
    wc: `<script type="module">
  import { registerAllElements } from '@magic-scope/wc';
  import '@magic-scope/wc/styles.css';
  registerAllElements();
</script>

<ms-flow-canvas></ms-flow-canvas>`,
    headless: `import { createFlowStore, wouldCreateCycle } from '@magic-scope/core';

const flow = createFlowStore({
  nodes: [
    { id: 'n1', title: '入口', kind: 'trigger', x: 20, y: 80 },
    { id: 'n2', title: '输出', kind: 'output', x: 280, y: 80 },
  ],
  edges: [{ id: 'e1', source: 'n1', target: 'n2' }],
});
console.log('连回 n1 会成环:', wouldCreateCycle(flow.getState().edges, 'n2', 'n1'));`,
  },

  diff: {
    react: `import { DiffViewer } from '@magic-scope/react/scenarios';
import '@magic-scope/react/styles.css';

const OLD_CODE = \`export const auroraTokens = {
  family: 'arcane',
  scheme: 'dark',
  surfaceBg: '#0b0a14',
  primary: '#8B5CF6',
  motionEase: 'ease-out',
};\`;

const NEW_CODE = \`export const auroraTokens = {
  family: 'arcane',
  scheme: 'dark',
  surfaceBg: '#09090F',
  surfaceRaised: '#141422',
  primary: '#8B5CF6',
  motionEase: 'cubic-bezier(0.16, 1, 0.3, 1)',
};\`;

export default function DiffViewerDemo() {
  return <DiffViewer oldText={OLD_CODE} newText={NEW_CODE} filename="packages/tokens/src/themes/arcane.ts" />;
}`,
    vue: `<script setup lang="ts">
import { DiffViewer } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';

const oldCode = "export const scheme = 'dark';\\nexport const ease = 'ease-out';";
const newCode = "export const scheme = 'dark';\\nexport const ease = 'cubic-bezier(0.16, 1, 0.3, 1)';";
</script>

<template>
  <DiffViewer :old-text="oldCode" :new-text="newCode" filename="packages/tokens/src/themes/arcane.ts" />
</template>`,
    wc: `<script type="module">
  import { registerAllElements } from '@magic-scope/wc';
  import '@magic-scope/wc/styles.css';
  registerAllElements();
</script>

<ms-diff-viewer
  old-text="export const ease = 'ease-out';"
  new-text="export const ease = 'cubic-bezier(0.16, 1, 0.3, 1)';"
  filename="packages/tokens/src/themes/arcane.ts"
></ms-diff-viewer>`,
    headless: `import { computeLineDiff, getDiffStats } from '@magic-scope/core';

const lines = computeLineDiff('const a = 1;\\nconst b = 2;', 'const a = 1;\\nconst b = 3;');
console.log(getDiffStats(lines), lines);`,
  },

  editor: {
    react: `import type { EditorBlock } from '@magic-scope/core';
import { RichTextComposer } from '@magic-scope/react/scenarios';
import '@magic-scope/react/styles.css';

const INITIAL_BLOCKS: EditorBlock[] = [
  { id: 'b1', type: 'heading', text: 'Aurora 设计系统架构备忘' },
  { id: 'b2', type: 'paragraph', text: '支持块级编辑与 Markdown 源码无损双向同步。' },
  { id: 'b3', type: 'todo', text: '全仓库三框架与 9 语种国际化验收', checked: true },
  { id: 'b4', type: 'code', text: 'pnpm -r build && pnpm test' },
];

export default function RichTextComposerDemo() {
  return (
    <RichTextComposer
      initialBlocks={INITIAL_BLOCKS}
      onChange={(markdown) => console.log('最新 Markdown:', markdown)}
    />
  );
}`,
    vue: `<script setup lang="ts">
import { RichTextComposer } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';
</script>

<template>
  <RichTextComposer />
</template>`,
    wc: `<script type="module">
  import { registerAllElements } from '@magic-scope/wc';
  import '@magic-scope/wc/styles.css';
  registerAllElements();
</script>

<ms-rich-text-composer></ms-rich-text-composer>`,
    headless: `import { blocksToMarkdown, createRichEditorStore } from '@magic-scope/core';

const store = createRichEditorStore([
  { id: 'b1', type: 'heading', text: '发布清单' },
  { id: 'b2', type: 'todo', text: '核验体积门禁', checked: true },
]);
console.log(blocksToMarkdown(store.getState().blocks));`,
  },

  query: {
    react: `import type { QueryFieldDef, QueryRuleGroup } from '@magic-scope/core';
import { QueryBuilder } from '@magic-scope/react/scenarios';
import '@magic-scope/react/styles.css';

const FIELDS: QueryFieldDef[] = [
  { key: 'region', label: '所属区域', type: 'enum', options: ['华东-上海', '华北-北京', '华南-深圳', '亚太-新加坡'] },
  { key: 'status', label: '健康状态', type: 'enum', options: ['健康', '波动', '降级'] },
  { key: 'p99Ms', label: 'P99 延迟(ms)', type: 'number' },
  { key: 'service', label: '服务名称', type: 'string' },
];

const INITIAL_GROUP: QueryRuleGroup = {
  kind: 'group',
  id: 'q-root',
  combinator: 'AND',
  children: [
    { kind: 'rule', id: 'q-1', field: 'status', operator: 'equals', value: '健康' },
    {
      kind: 'group',
      id: 'q-sub',
      combinator: 'OR',
      children: [
        { kind: 'rule', id: 'q-2', field: 'region', operator: 'equals', value: '华东-上海' },
        { kind: 'rule', id: 'q-3', field: 'p99Ms', operator: 'lt', value: '45' },
      ],
    },
  ],
};

const SAMPLES = [
  { name: '核心网关-SH (上海 / 健康 / 18ms)', service: '核心网关-SH', region: '华东-上海', status: '健康', p99Ms: 18 },
  { name: '令牌引擎-BJ (北京 / 健康 / 32ms)', service: '令牌引擎-BJ', region: '华北-北京', status: '健康', p99Ms: 32 },
  { name: '实时信令-SZ (深圳 / 波动 / 96ms)', service: '实时信令-SZ', region: '华南-深圳', status: '波动', p99Ms: 96 },
];

export default function QueryBuilderDemo() {
  return <QueryBuilder fields={FIELDS} initialGroup={INITIAL_GROUP} sampleRecords={SAMPLES} />;
}`,
    vue: `<script setup lang="ts">
import type { QueryFieldDef, QueryRuleGroup } from '@magic-scope/core';
import { QueryBuilder } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';

const fields: QueryFieldDef[] = [
  { key: 'region', label: '所属区域', type: 'enum', options: ['华东-上海', '华北-北京'] },
  { key: 'status', label: '健康状态', type: 'enum', options: ['健康', '波动', '降级'] },
  { key: 'p99Ms', label: 'P99 延迟(ms)', type: 'number' },
];

const initialGroup: QueryRuleGroup = {
  kind: 'group',
  id: 'q-root',
  combinator: 'AND',
  children: [{ kind: 'rule', id: 'q-1', field: 'status', operator: 'equals', value: '健康' }],
};

const sampleRecords = [
  { name: '核心网关-SH', region: '华东-上海', status: '健康', p99Ms: 18 },
  { name: '实时信令-SZ', region: '华北-北京', status: '波动', p99Ms: 96 },
];
</script>

<template>
  <QueryBuilder :fields="fields" :initial-group="initialGroup" :sample-records="sampleRecords" />
</template>`,
    wc: `<ms-query-builder id="qb"></ms-query-builder>

<script type="module">
  import { registerAllElements } from '@magic-scope/wc';
  import '@magic-scope/wc/styles.css';
  registerAllElements();

  const qb = document.getElementById('qb');
  qb.setAttribute(
    'fields',
    JSON.stringify([
      { key: 'region', label: '所属区域', type: 'enum', options: ['华东-上海', '华北-北京'] },
      { key: 'status', label: '健康状态', type: 'enum', options: ['健康', '波动', '降级'] },
      { key: 'p99Ms', label: 'P99 延迟(ms)', type: 'number' },
    ]),
  );
  qb.setAttribute(
    'group',
    JSON.stringify({
      kind: 'group',
      id: 'q-root',
      combinator: 'AND',
      children: [{ kind: 'rule', id: 'q-1', field: 'status', operator: 'equals', value: '健康' }],
    }),
  );
</script>`,
    headless: `import { compileGroupToSql, evaluateQueryGroup } from '@magic-scope/core';

const fields = [{ key: 'status', label: '状态', type: 'enum' as const, options: ['健康', '波动'] }];
const group = {
  kind: 'group' as const,
  id: 'root',
  combinator: 'AND' as const,
  children: [{ kind: 'rule' as const, id: 'r1', field: 'status', operator: 'equals' as const, value: '健康' }],
};
console.log(compileGroupToSql(group, fields));
console.log(evaluateQueryGroup(group, { status: '健康' }));`,
  },

  gantt: {
    react: `import type { GanttTask } from '@magic-scope/core';
import { GanttTimeline } from '@magic-scope/react/scenarios';
import '@magic-scope/react/styles.css';

const TASKS: GanttTask[] = [
  { id: 'g1', title: '极光令牌与材质引擎', group: '基础层', startDay: 0, durationDays: 5, progress: 100, tone: 'success' },
  { id: 'g2', title: '无头核心状态机抽离', group: '内核层', startDay: 3, durationDays: 5, progress: 100, tone: 'primary', dependsOn: ['g1'] },
  { id: 'g3', title: '34 项现代 Web API 封装', group: '能力层', startDay: 6, durationDays: 6, progress: 95, tone: 'info', dependsOn: ['g2'] },
  { id: 'g4', title: '28 大复杂复合场景组件', group: '场景层', startDay: 9, durationDays: 7, progress: 90, tone: 'accent', dependsOn: ['g2'] },
];

export default function GanttTimelineDemo() {
  return <GanttTimeline initialTasks={TASKS} />;
}`,
    vue: `<script setup lang="ts">
import type { GanttTask } from '@magic-scope/core';
import { GanttTimeline } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';

const tasks: GanttTask[] = [
  { id: 'g1', title: '令牌与材质引擎', group: '基础层', startDay: 0, durationDays: 5, progress: 100, tone: 'success' },
  { id: 'g2', title: '无头状态机', group: '内核层', startDay: 3, durationDays: 5, progress: 95, tone: 'primary', dependsOn: ['g1'] },
];
</script>

<template>
  <GanttTimeline :initial-tasks="tasks" />
</template>`,
    wc: `<script type="module">
  import { registerAllElements } from '@magic-scope/wc';
  import '@magic-scope/wc/styles.css';
  registerAllElements();
</script>

<ms-gantt-timeline></ms-gantt-timeline>`,
    headless: `import { computeGanttLayout, rescheduleGanttTask } from '@magic-scope/core';

const tasks = [
  { id: 'g1', title: '基础层', startDay: 0, durationDays: 4, progress: 100 },
  { id: 'g2', title: '内核层', startDay: 3, durationDays: 5, progress: 80, dependsOn: ['g1'] },
];
const shifted = rescheduleGanttTask(tasks, 'g2', 'move', 2);
console.log(computeGanttLayout(shifted, 'day', 20));`,
  },

  json: {
    react: `import { JsonInspector } from '@magic-scope/react/scenarios';
import '@magic-scope/react/styles.css';

const PAYLOAD = {
  workspace: 'magic-scope',
  theme: { family: 'arcane', scheme: 'dark', primary: '#8B5CF6', contrastRatio: 14.8 },
  packages: [
    { name: '@magic-scope/tokens', sizeKb: 0.8, status: 'stable' },
    { name: '@magic-scope/core', scenarioEngines: 28, status: 'stable' },
    { name: '@magic-scope/mcp', tools: 7, status: 'stable' },
  ],
};

export default function JsonInspectorDemo() {
  return <JsonInspector initialValue={PAYLOAD} />;
}`,
    vue: `<script setup lang="ts">
import { JsonInspector } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';

const payload = {
  workspace: 'magic-scope',
  theme: { family: 'arcane', scheme: 'dark', primary: '#8B5CF6' },
  packages: ['@magic-scope/tokens', '@magic-scope/core', '@magic-scope/vue'],
};
</script>

<template>
  <JsonInspector :initial-value="payload" />
</template>`,
    wc: `<script type="module">
  import { registerAllElements } from '@magic-scope/wc';
  import '@magic-scope/wc/styles.css';
  registerAllElements();
</script>

<ms-json-inspector data='{"workspace":"magic-scope","theme":{"family":"arcane","scheme":"dark"},"ok":true}'></ms-json-inspector>`,
    headless: `import { flattenJsonTree, setJsonAtPath } from '@magic-scope/core';

const doc = { theme: { scheme: 'dark', primary: '#8B5CF6' } };
const { rows } = flattenJsonTree(doc, new Set(['$', '$.theme']), 'primary');
const updated = setJsonAtPath(doc, '$.theme.scheme', 'light');
console.log(rows.length, updated);`,
  },

  workbench: {
    react: `import type { WorkbenchLayoutNode } from '@magic-scope/core';
import { SplitWorkbench } from '@magic-scope/react/scenarios';
import '@magic-scope/react/styles.css';

const ROOT_LAYOUT: WorkbenchLayoutNode = {
  kind: 'split',
  id: 'wb-root',
  direction: 'horizontal',
  ratio: 0.56,
  first: {
    kind: 'pane',
    id: 'wb-left',
    activeTabId: 't-arch',
    tabs: [
      { id: 't-arch', title: 'architecture.ts', contentKey: 'arch' },
      { id: 't-tokens', title: 'aurora.tokens.json', contentKey: 'tokens' },
    ],
  },
  second: {
    kind: 'split',
    id: 'wb-right-split',
    direction: 'vertical',
    ratio: 0.54,
    first: { kind: 'pane', id: 'wb-top-right', activeTabId: 't-preview', tabs: [{ id: 't-preview', title: '实时预览', contentKey: 'preview' }] },
    second: { kind: 'pane', id: 'wb-bottom-right', activeTabId: 't-console', tabs: [{ id: 't-console', title: '构建日志', contentKey: 'logs' }] },
  },
};

export default function SplitWorkbenchDemo() {
  return (
    <SplitWorkbench
      initialRoot={ROOT_LAYOUT}
      renderTabContent={(tab) => <pre>当前激活面板：{tab.title} ({tab.contentKey})</pre>}
    />
  );
}`,
    vue: `<script setup lang="ts">
import type { WorkbenchLayoutNode } from '@magic-scope/core';
import { SplitWorkbench } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';

const rootLayout: WorkbenchLayoutNode = {
  kind: 'split',
  id: 'wb-root',
  direction: 'horizontal',
  ratio: 0.56,
  first: { kind: 'pane', id: 'wb-left', activeTabId: 't1', tabs: [{ id: 't1', title: 'architecture.ts', contentKey: 'arch' }] },
  second: { kind: 'pane', id: 'wb-right', activeTabId: 't2', tabs: [{ id: 't2', title: '实时预览', contentKey: 'preview' }] },
};
</script>

<template>
  <SplitWorkbench :initial-root="rootLayout" />
</template>`,
    wc: `<script type="module">
  import { registerAllElements } from '@magic-scope/wc';
  import '@magic-scope/wc/styles.css';
  registerAllElements();
</script>

<ms-split-workbench></ms-split-workbench>`,
    headless: `import { createWorkbenchStore } from '@magic-scope/core';

const wb = createWorkbenchStore({
  kind: 'split',
  id: 'wb-root',
  direction: 'horizontal',
  ratio: 0.5,
  first: { kind: 'pane', id: 'p1', activeTabId: 't1', tabs: [{ id: 't1', title: 'Code', contentKey: 'code' }] },
  second: { kind: 'pane', id: 'p2', activeTabId: 't2', tabs: [{ id: 't2', title: 'Preview', contentKey: 'preview' }] },
});
wb.setSplitRatio('wb-root', 0.65);`,
  },

  scheduler: {
    react: `import type { CalendarEventItem } from '@magic-scope/core';
import { CalendarScheduler } from '@magic-scope/react/scenarios';
import '@magic-scope/react/styles.css';

const EVENTS: CalendarEventItem[] = [
  { id: 'ev-1', title: '架构评审会', dayIndex: 0, startMinute: 9 * 60 + 30, durationMinutes: 90, tone: 'primary' },
  { id: 'ev-2', title: '组件库无障碍走查', dayIndex: 0, startMinute: 10 * 60, durationMinutes: 60, tone: 'accent' },
  { id: 'ev-3', title: '边缘网关压测复盘', dayIndex: 2, startMinute: 14 * 60, durationMinutes: 120, tone: 'info' },
];

export default function CalendarSchedulerDemo() {
  return (
    <CalendarScheduler
      initialEvents={EVENTS}
      startHour={8}
      endHour={18}
      onChange={(nextList) => console.log('更新排程数:', nextList.length)}
    />
  );
}`,
    vue: `<script setup lang="ts">
import { CalendarScheduler } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';
</script>

<template>
  <CalendarScheduler />
</template>`,
    wc: `<script type="module">
  import { registerAllElements } from '@magic-scope/wc';
  import '@magic-scope/wc/styles.css';
  registerAllElements();
</script>

<ms-calendar-scheduler></ms-calendar-scheduler>`,
    headless: `import { layoutDayEvents } from '@magic-scope/core';

const positioned = layoutDayEvents(
  [
    { id: 'e1', title: '站会', dayIndex: 0, startMinute: 570, durationMinutes: 60 },
    { id: 'e2', title: '评审', dayIndex: 0, startMinute: 600, durationMinutes: 60 },
  ],
  8,
  18,
);
console.log(positioned);`,
  },

  cropper: {
    react: `import { ImageCropper } from '@magic-scope/react/scenarios';
import '@magic-scope/react/styles.css';
import { useState } from 'react';

export default function ImageCropperDemo() {
  const [exportedPng, setExportedPng] = useState<string | null>(null);

  return (
    <div>
      <ImageCropper onExport={(pngDataUrl) => setExportedPng(pngDataUrl)} />
      {exportedPng && <p>已生成 PNG（{Math.round(exportedPng.length / 1024)} KB）</p>}
    </div>
  );
}`,
    vue: `<script setup lang="ts">
import { ImageCropper } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';
import { ref } from 'vue';

const lastPng = ref('');
</script>

<template>
  <ImageCropper @export="(url) => (lastPng = url)" />
</template>`,
    wc: `<ms-image-cropper id="cropper"></ms-image-cropper>

<script type="module">
  import { registerAllElements } from '@magic-scope/wc';
  import '@magic-scope/wc/styles.css';
  registerAllElements();

  document.getElementById('cropper').addEventListener('ms-export', (e) => {
    console.log('导出 PNG:', e.detail?.dataUrl?.slice(0, 64));
  });
</script>`,
    headless: `import { computeCropSourceRect, fitCropRectToAspect } from '@magic-scope/core';

const rect = fitCropRectToAspect('1:1', 1200, 800);
const sourceRect = computeCropSourceRect(rect, 1200, 800);
console.log(sourceRect);`,
  },

  uploader: {
    react: `import { FileUploadManager } from '@magic-scope/react/scenarios';
import '@magic-scope/react/styles.css';

export default function FileUploadManagerDemo() {
  return (
    <FileUploadManager
      apiBase="/api/ms"
      chunkSize={256 * 1024}
      onComplete={(task) => console.log('上传完成:', task.name, task.instantHit ? '秒传命中' : '分片合并')}
    />
  );
}`,
    vue: `<script setup lang="ts">
import { FileUploadManager } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';
</script>

<template>
  <FileUploadManager />
</template>`,
    wc: `<script type="module">
  import { registerAllElements } from '@magic-scope/wc';
  import '@magic-scope/wc/styles.css';
  registerAllElements();
</script>

<ms-file-upload-manager></ms-file-upload-manager>`,
    server: `import { createMagicScopeHandler } from '@magic-scope/server';

export const backend = createMagicScopeHandler({
  prefix: '/api/ms',
  dataDir: './.magic-scope-data',
});
// 自动挂载：POST /uploads/init · PUT /uploads/:id/chunk/:idx · POST /uploads/:id/complete`,
  },

  formdesigner: {
    react: `import { FormDesigner } from '@magic-scope/react/scenarios';
import '@magic-scope/react/styles.css';

export default function FormDesignerDemo() {
  return (
    <FormDesigner
      apiBase="/api/ms"
      onSaved={(schema) => console.log('已导出 JSON Schema:', schema)}
      onSubmitted={(values) => console.log('预览表单提交值:', values)}
    />
  );
}`,
    vue: `<script setup lang="ts">
import { FormDesigner } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';
</script>

<template>
  <FormDesigner />
</template>`,
    wc: `<script type="module">
  import { registerAllElements } from '@magic-scope/wc';
  import '@magic-scope/wc/styles.css';
  registerAllElements();
</script>

<ms-form-designer></ms-form-designer>`,
    headless: `import { createFormDesignerStore, exportFormJsonSchema } from '@magic-scope/core';

const store = createFormDesignerStore();
const schema = exportFormJsonSchema(store.getState().title, store.getState().fields);
console.log(JSON.stringify(schema, null, 2));`,
  },

  command: {
    react: `import type { CommandWorkbenchItem } from '@magic-scope/core';
import { Button } from '@magic-scope/react';
import { CommandWorkbench } from '@magic-scope/react/scenarios';
import '@magic-scope/react/styles.css';
import { useEffect, useState } from 'react';

const ITEMS: CommandWorkbenchItem[] = [
  { id: 'grid', label: '万级虚拟 DataGrid', group: '复杂场景', shortcut: 'G' },
  { id: 'theme', label: '28 套 OKLCH 主题画廊', group: '设计令牌', shortcut: 'T' },
  {
    id: 'env',
    label: '切换主题明暗模式',
    group: '系统操作',
    children: [
      { id: 'dark', label: '深色极光 Dark' },
      { id: 'light', label: '浅色晨曦 Light' },
    ],
  },
];

export default function CommandWorkbenchDemo() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <>
      <Button onClick={() => setOpen(true)}>立即唤起命令工作台 (⌘K)</Button>
      <CommandWorkbench open={open} onOpenChange={setOpen} items={ITEMS} />
    </>
  );
}`,
    vue: `<script setup lang="ts">
import { CommandWorkbench } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';

const items = [
  { id: 'v1', label: '万级虚拟 DataGrid', group: 'Vue 3 场景' },
  { id: 'v2', label: '下拉刷新 PullToRefresh', group: 'Vue 3 手势' },
  { id: 'v3', label: '28 套 OKLCH 主题画廊', group: '设计令牌' },
  { id: 'v4', label: '34 项浏览器前沿能力', group: '端侧 API' },
];
</script>

<template>
  <CommandWorkbench :items="items" @select="(item) => console.log('执行:', item.label)" />
</template>`,
    wc: `<script type="module">
  import { registerAllElements } from '@magic-scope/wc';
  import '@magic-scope/wc/styles.css';
  registerAllElements();
</script>

<ms-command-workbench></ms-command-workbench>`,
    headless: `import { filterCommands } from '@magic-scope/core';

const items = [
  { id: 'grid', label: '万级虚拟 DataGrid', group: '场景' },
  { id: 'theme', label: '主题画廊', group: '令牌' },
];
console.log(filterCommands(items, 'grid'));`,
  },
};

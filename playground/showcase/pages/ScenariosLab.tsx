import type {
  FlowEdge,
  FlowNode,
  GanttTask,
  GridColumnDef,
  KanbanColumnData,
  QueryFieldDef,
  QueryRuleGroup,
  WorkbenchLayoutNode,
} from '@magic-scope/core';
import {
  CalendarScheduler,
  DataGrid,
  DiffViewer,
  FileUploadManager,
  FlowCanvas,
  FormDesigner,
  GanttTimeline,
  ImageCropper,
  JsonInspector,
  KanbanBoard,
  QueryBuilder,
  RichTextComposer,
  SplitWorkbench,
} from '@magic-scope/react/scenarios';
import * as MsVue from '@magic-scope/vue';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createApp, defineComponent, h } from 'vue';
import { SCENARIO_GUIDES } from '../core/scenarioGuides';
import type { FrameworkId } from '../core/types';
import { UsageGuidePanel } from '../ui/UsageGuidePanel';

type ScenarioTab =
  | 'datagrid'
  | 'kanban'
  | 'flow'
  | 'diff'
  | 'editor'
  | 'query'
  | 'gantt'
  | 'json'
  | 'workbench'
  | 'scheduler'
  | 'cropper'
  | 'uploader'
  | 'formdesigner'
  | 'command';

interface TelemetryRow extends Record<string, unknown> {
  id: string;
  service: string;
  region: string;
  status: string;
  p99Ms: number;
  qps: number;
  owner: string;
}

const REGIONS = ['华东-上海', '华北-北京', '华南-深圳', '亚太-新加坡', '欧洲-法兰克福'];
const SERVICES = [
  '核心网关',
  '令牌引擎',
  '实时信令',
  '数据归档',
  '边缘缓存',
  '审计总线',
  '调度中心',
];
const STATUSES = ['健康', '健康', '健康', '波动', '降级'];
const OWNERS = ['林澈', '周屿', '苏衡', '陈墨', '陆远', '沈宁'];

function buildTenThousandRows(): TelemetryRow[] {
  return Array.from({ length: 10000 }, (_, i) => ({
    id: `SRV-${String(i + 1).padStart(5, '0')}`,
    service: `${SERVICES[i % SERVICES.length]}-${(i % 48) + 1}`,
    region: REGIONS[i % REGIONS.length] ?? '华东-上海',
    status: STATUSES[i % STATUSES.length] ?? '健康',
    p99Ms: 4 + ((i * 19) % 185),
    qps: 120 + ((i * 73) % 9800),
    owner: OWNERS[i % OWNERS.length] ?? '林澈',
  }));
}

const GRID_COLUMNS: GridColumnDef<TelemetryRow>[] = [
  { key: 'id', title: '实例编号', width: 126, pinned: 'left', sortable: true },
  { key: 'service', title: '服务节点（双击编辑）', width: 190, sortable: true, editable: true },
  { key: 'region', title: '所属区域', width: 132, sortable: true },
  { key: 'status', title: '运行态', width: 92, sortable: true },
  { key: 'p99Ms', title: 'P99 延迟(ms)', width: 126, sortable: true },
  { key: 'qps', title: '吞吐 QPS', width: 118, sortable: true },
  { key: 'owner', title: '负责人', width: 110, sortable: true, editable: true },
];

const KANBAN_COLUMNS: KanbanColumnData[] = [
  {
    id: 'backlog',
    title: '需求池',
    wipLimit: 5,
    cards: [
      {
        id: 'k1',
        title: '容器查询自适应排版守卫',
        description: '窄容器下自动切换竖排与单列，根治重叠',
        priority: 'high',
        tags: ['样式引擎'],
      },
      {
        id: 'k2',
        title: 'Document PiP 样式表同步',
        description: '完整克隆 OKLCH 主题变量到独立置顶窗口',
        priority: 'medium',
        tags: ['浏览器能力'],
      },
    ],
  },
  {
    id: 'progress',
    title: '研发中',
    wipLimit: 2,
    cards: [
      {
        id: 'k3',
        title: '万级虚拟滚动 DataGrid',
        description: 'O(1) 视口裁剪 + 列宽拖拽 + RFC-4180 CSV 导出',
        priority: 'urgent',
        tags: ['复杂场景', '性能'],
      },
      {
        id: 'k4',
        title: '独立零依赖 MCP 协议服务端',
        description: '支持 stdio CLI 与 HTTP JSON-RPC 2.0 双向接入',
        priority: 'high',
        tags: ['AI 基础设施'],
      },
    ],
  },
  {
    id: 'review',
    title: '验证中',
    wipLimit: 3,
    cards: [
      {
        id: 'k5',
        title: '三框架示例源码与事件全对齐',
        description: 'React / Vue 3 / Web Components 演示、示例与事件全打通',
        priority: 'high',
        tags: ['展示站'],
      },
    ],
  },
  {
    id: 'done',
    title: '已完成',
    cards: [
      {
        id: 'k6',
        title: '极光工艺材质令牌体系',
        description: '12 套 OKLCH 明暗主题与微高光棱线',
        priority: 'low',
        tags: ['Tokens'],
      },
    ],
  },
];

const FLOW_NODES: FlowNode[] = [
  {
    id: 'trigger',
    title: '事件入口',
    subtitle: '浏览器 WebHook / 手势',
    kind: 'trigger',
    x: 32,
    y: 120,
  },
  {
    id: 'validate',
    title: '契约校验',
    subtitle: '类型守卫与限流保护',
    kind: 'condition',
    x: 290,
    y: 48,
  },
  {
    id: 'enrich',
    title: '令牌派生',
    subtitle: 'OKLCH 实时对比度校准',
    kind: 'process',
    x: 290,
    y: 196,
  },
  {
    id: 'render',
    title: '多端同步渲染',
    subtitle: 'React · Vue 3 · Native WC',
    kind: 'output',
    x: 560,
    y: 120,
  },
];

const FLOW_EDGES: FlowEdge[] = [
  { id: 'e1', source: 'trigger', target: 'validate', animated: true },
  { id: 'e2', source: 'trigger', target: 'enrich', animated: true },
  { id: 'e3', source: 'validate', target: 'render', animated: true },
  { id: 'e4', source: 'enrich', target: 'render', animated: true },
];

const OLD_CODE = `export const auroraTokens = {
  family: 'arcane',
  scheme: 'dark',
  fontDisplay: 'Serif Fallback',
  surfaceBg: '#0b0a14',
  primary: '#8B5CF6',
  borderOpacity: 0.12,
  motionEase: 'ease-out',
};`;

const NEW_CODE = `export const auroraTokens = {
  family: 'arcane',
  scheme: 'dark',
  fontDisplay: 'Plus Jakarta Sans, Inter, sans-serif',
  surfaceBg: '#09090F',
  surfaceRaised: '#141422',
  primary: '#8B5CF6',
  specularLine: 'rgb(255 255 255 / 0.11)',
  borderOpacity: 0.14,
  motionEase: 'cubic-bezier(0.16, 1, 0.3, 1)',
};`;

const QUERY_FIELDS: QueryFieldDef[] = [
  {
    key: 'region',
    label: '所属区域',
    type: 'enum',
    options: ['华东-上海', '华北-北京', '华南-深圳', '亚太-新加坡'],
  },
  { key: 'status', label: '健康状态', type: 'enum', options: ['健康', '波动', '降级'] },
  { key: 'p99Ms', label: 'P99 延迟(ms)', type: 'number' },
  { key: 'service', label: '服务名称', type: 'string' },
];

const INITIAL_QUERY_GROUP: QueryRuleGroup = {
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

const QUERY_SAMPLES = [
  {
    name: '核心网关-SH (上海 / 健康 / 18ms)',
    service: '核心网关-SH',
    region: '华东-上海',
    status: '健康',
    p99Ms: 18,
  },
  {
    name: '令牌引擎-BJ (北京 / 健康 / 32ms)',
    service: '令牌引擎-BJ',
    region: '华北-北京',
    status: '健康',
    p99Ms: 32,
  },
  {
    name: '实时信令-SZ (深圳 / 波动 / 96ms)',
    service: '实时信令-SZ',
    region: '华南-深圳',
    status: '波动',
    p99Ms: 96,
  },
  {
    name: '边缘缓存-SG (新加坡 / 健康 / 112ms)',
    service: '边缘缓存-SG',
    region: '亚太-新加坡',
    status: '健康',
    p99Ms: 112,
  },
];

const GANTT_TASKS: GanttTask[] = [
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
    title: '25 项现代 Web API 封装',
    group: '能力层',
    startDay: 6,
    durationDays: 6,
    progress: 95,
    tone: 'info',
    dependsOn: ['g2'],
  },
  {
    id: 'g4',
    title: '14 大复杂复合场景组件',
    group: '场景层',
    startDay: 9,
    durationDays: 7,
    progress: 90,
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

const SAMPLE_JSON_DOC = {
  workspace: 'magic-scope',
  philosophy: '100% self-authored multi-framework UI + fullstack + MCP architecture',
  theme: {
    family: 'arcane',
    scheme: 'dark',
    primary: '#8B5CF6',
    specular: true,
    contrastRatio: 14.8,
  },
  packages: [
    { name: '@magic-scope/tokens', sizeKb: 0.7, status: 'stable' },
    { name: '@magic-scope/browser', capabilities: 25, status: 'stable' },
    { name: '@magic-scope/core', scenarioEngines: 14, status: 'stable' },
    { name: '@magic-scope/server', endpoints: 9, status: 'new' },
    { name: '@magic-scope/mcp', tools: 7, status: 'new' },
  ],
  checks: { cssContracts: 13, overlappingComponents: 0 },
};

const WORKBENCH_ROOT: WorkbenchLayoutNode = {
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
    first: {
      kind: 'pane',
      id: 'wb-top-right',
      activeTabId: 't-preview',
      tabs: [{ id: 't-preview', title: '实时预览', contentKey: 'preview' }],
    },
    second: {
      kind: 'pane',
      id: 'wb-bottom-right',
      activeTabId: 't-console',
      tabs: [{ id: 't-console', title: '构建遥测日志', contentKey: 'logs' }],
    },
  },
};

function VueScenariosStage({ rows }: { rows: TelemetryRow[] }) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const Panel = defineComponent({
      name: 'VueScenariosPanel',
      setup() {
        return () =>
          h('div', { class: 'sc-lab-stack' }, [
            h(MsVue.DataGrid, { columns: GRID_COLUMNS, rows: rows.slice(0, 600), height: 320 }),
            h(MsVue.KanbanBoard, { initialColumns: KANBAN_COLUMNS }),
            h(MsVue.CalendarScheduler),
            h(MsVue.FormDesigner),
            h(MsVue.DiffViewer, { oldText: OLD_CODE, newText: NEW_CODE, filename: 'arcane.ts' }),
            h(MsVue.QueryBuilder, {
              fields: QUERY_FIELDS,
              initialGroup: INITIAL_QUERY_GROUP,
              sampleRecords: QUERY_SAMPLES,
            }),
            h(MsVue.GanttTimeline, { initialTasks: GANTT_TASKS }),
            h(MsVue.JsonInspector, { initialValue: SAMPLE_JSON_DOC }),
          ]);
      },
    });
    const app = createApp(Panel);
    app.mount(el);
    return () => {
      app.unmount();
      el.innerHTML = '';
    };
  }, [rows]);
  return <div ref={hostRef} />;
}

function WcScenariosStage({ rows }: { rows: TelemetryRow[] }) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    el.innerHTML = '';
    const stack = document.createElement('div');
    stack.className = 'sc-lab-stack';

    const grid = document.createElement('ms-data-grid');
    grid.setAttribute('columns', JSON.stringify(GRID_COLUMNS.slice(0, 5)));
    grid.setAttribute('rows', JSON.stringify(rows.slice(0, 200)));
    grid.setAttribute('height', '280');
    stack.appendChild(grid);

    const kb = document.createElement('ms-kanban-board');
    kb.setAttribute('columns', JSON.stringify(KANBAN_COLUMNS));
    stack.appendChild(kb);

    const cal = document.createElement('ms-calendar-scheduler');
    stack.appendChild(cal);

    const form = document.createElement('ms-form-designer');
    stack.appendChild(form);

    const diff = document.createElement('ms-diff-viewer');
    diff.setAttribute('old-text', OLD_CODE);
    diff.setAttribute('new-text', NEW_CODE);
    diff.setAttribute('filename', 'arcane.ts');
    stack.appendChild(diff);

    const qb = document.createElement('ms-query-builder');
    qb.setAttribute('fields', JSON.stringify(QUERY_FIELDS));
    qb.setAttribute('group', JSON.stringify(INITIAL_QUERY_GROUP));
    stack.appendChild(qb);

    const jsonEl = document.createElement('ms-json-inspector');
    jsonEl.setAttribute('data', JSON.stringify(SAMPLE_JSON_DOC));
    stack.appendChild(jsonEl);

    el.appendChild(stack);
    return () => {
      el.innerHTML = '';
    };
  }, [rows]);
  return <div ref={hostRef} />;
}

export function ScenariosLab({ onOpenCommand }: { onOpenCommand: () => void }) {
  const [fw, setFw] = useState<FrameworkId>('react');
  const [tab, setTab] = useState<ScenarioTab>('datagrid');
  const initialRows = useMemo(() => buildTenThousandRows(), []);
  const [rows, setRows] = useState<TelemetryRow[]>(initialRows);

  return (
    <article className="sc-view sc-lab">
      <header className="sc-studio-hero">
        <div className="sc-studio-hero__badge">
          <span className="sc-studio-hero__dot" aria-hidden="true" />
          @magic-scope/core/scenarios · 14 大纯自研复合场景引擎
        </div>
        <h1 className="sc-studio-hero__title">
          不止基础控件，
          <span className="sc-studio-hero__accent">覆盖 14 大高复杂度复合工程场景</span>
        </h1>
        <p className="sc-studio-hero__desc">
          全部虚拟滚动切片、DAG 防环拓扑图、LCS 词级 Diff、块级 Markdown 编辑器、嵌套 SQL
          查询器、甘特排期、JSONPath 审查、IDE 分屏、周视图防重叠排程、Canvas
          图片裁剪、分片秒传与低代码表单设计器均 100% 逐行手写于 <code>@magic-scope/core</code>
          ，零第三方包装并同步提供 React / Vue 3 / Web Components 三框架适配。
        </p>

        <div className="sc-studio-bar">
          <fieldset className="sc-studio-modes" aria-label="场景实验室框架切换">
            {(
              [
                ['react', 'React 完整实验室 (14)'],
                ['vue', 'Vue 3 原生版'],
                ['wc', 'Web Components 原生版'],
              ] as const
            ).map(([k, lab]) => (
              <button
                key={k}
                type="button"
                className="sc-mode-btn"
                data-active={fw === k ? '' : undefined}
                onClick={() => setFw(k)}
              >
                {lab}
              </button>
            ))}
          </fieldset>

          {fw === 'react' && (
            <fieldset className="sc-studio-modes sc-studio-modes--wrap" aria-label="复杂场景切换">
              {(
                [
                  ['datagrid', '万级网格'],
                  ['kanban', '敏捷看板'],
                  ['flow', '节点流'],
                  ['diff', '代码对比'],
                  ['editor', '块级编辑'],
                  ['query', '查询构建'],
                  ['gantt', '甘特排期'],
                  ['json', 'JSON 树'],
                  ['workbench', 'IDE 分屏'],
                  ['scheduler', '日程排班'],
                  ['cropper', '图像裁剪'],
                  ['uploader', '分片秒传'],
                  ['formdesigner', '表单设计'],
                  ['command', '⌘K 命令台'],
                ] as const
              ).map(([k, lab]) => (
                <button
                  key={k}
                  type="button"
                  className="sc-mode-btn"
                  data-active={tab === k ? '' : undefined}
                  onClick={() => setTab(k)}
                >
                  {lab}
                </button>
              ))}
            </fieldset>
          )}
        </div>
      </header>

      {fw === 'vue' ? (
        <VueScenariosStage rows={rows} />
      ) : fw === 'wc' ? (
        <WcScenariosStage rows={rows} />
      ) : (
        <>
          {tab === 'datagrid' && (
            <div className="sc-lab-stack">
              <DataGrid
                columns={GRID_COLUMNS}
                rows={rows}
                rowKey={(r) => r.id}
                height={440}
                onCellEdit={(rowId, colKey, nextVal) => {
                  setRows((prev) =>
                    prev.map((r) => (r.id === rowId ? { ...r, [colKey]: nextVal } : r)),
                  );
                }}
              />
            </div>
          )}

          {tab === 'kanban' && (
            <div className="sc-lab-stack">
              <KanbanBoard initialColumns={KANBAN_COLUMNS} />
            </div>
          )}

          {tab === 'flow' && (
            <div className="sc-lab-stack">
              <FlowCanvas initialNodes={FLOW_NODES} initialEdges={FLOW_EDGES} />
            </div>
          )}

          {tab === 'diff' && (
            <div className="sc-lab-stack">
              <DiffViewer
                oldText={OLD_CODE}
                newText={NEW_CODE}
                filename="packages/tokens/src/themes/arcane.ts"
              />
            </div>
          )}

          {tab === 'editor' && (
            <div className="sc-lab-stack">
              <RichTextComposer />
            </div>
          )}

          {tab === 'query' && (
            <div className="sc-lab-stack">
              <QueryBuilder
                fields={QUERY_FIELDS}
                initialGroup={INITIAL_QUERY_GROUP}
                sampleRecords={QUERY_SAMPLES}
              />
            </div>
          )}

          {tab === 'gantt' && (
            <div className="sc-lab-stack">
              <GanttTimeline initialTasks={GANTT_TASKS} />
            </div>
          )}

          {tab === 'json' && (
            <div className="sc-lab-stack">
              <JsonInspector initialValue={SAMPLE_JSON_DOC} />
            </div>
          )}

          {tab === 'workbench' && (
            <div className="sc-lab-stack">
              <SplitWorkbench
                initialRoot={WORKBENCH_ROOT}
                renderTabContent={(item) => {
                  if (item.contentKey === 'arch') {
                    return (
                      <pre className="sc-code">
                        <code>{`// 二叉树递归分屏布局引擎（拖拽分割条可无级调比例，右上角支持任意继续拆屏与最大化）
export const packages = ['tokens', 'styles', 'core', 'browser', 'server', 'mcp', 'react', 'vue', 'wc'];`}</code>
                      </pre>
                    );
                  }
                  if (item.contentKey === 'tokens') {
                    return (
                      <pre className="sc-code">
                        <code>{JSON.stringify(SAMPLE_JSON_DOC.theme, null, 2)}</code>
                      </pre>
                    );
                  }
                  if (item.contentKey === 'preview') {
                    return (
                      <p className="ms-browser-sub">
                        此面板演示独立标签视图：可点击右上角「左右拆 /
                        上下拆」无限嵌套分屏，或点「最大化」聚焦当前面板。
                      </p>
                    );
                  }
                  if (item.contentKey === 'logs') {
                    return (
                      <pre className="sc-code">
                        <code>{`[09:10:02] ✓ @magic-scope/browser  25 Web APIs ready
[09:10:03] ✓ @magic-scope/core     14 composite engines compiled
[09:10:04] ✓ @magic-scope/server   SSE + chunk upload + 100k grid online
[09:10:05] ✓ @magic-scope/mcp      7 tools · 3 resources · 2 prompts ready`}</code>
                      </pre>
                    );
                  }
                  return <p className="ms-browser-sub">新建自定义面板：{item.title}</p>;
                }}
              />
            </div>
          )}

          {tab === 'scheduler' && (
            <div className="sc-lab-stack">
              <CalendarScheduler />
            </div>
          )}

          {tab === 'cropper' && (
            <div className="sc-lab-stack">
              <ImageCropper />
            </div>
          )}

          {tab === 'uploader' && (
            <div className="sc-lab-stack">
              <FileUploadManager apiBase="/api/ms" />
            </div>
          )}

          {tab === 'formdesigner' && (
            <div className="sc-lab-stack">
              <FormDesigner apiBase="/api/ms" />
            </div>
          )}

          {tab === 'command' && (
            <section className="ms-cap-matrix">
              <div className="ms-browser-head">
                <div>
                  <h3 className="ms-browser-title">多层级全局命令工作台（⌘K / Ctrl+K）</h3>
                  <p className="ms-browser-sub">
                    支持全库 94 个组件、6 大主题家族、明暗模式与全栈/MCP 实验室的字符级模糊高亮检索
                  </p>
                </div>
                <button
                  type="button"
                  className="ms-browser-btn ms-browser-btn--primary"
                  onClick={onOpenCommand}
                >
                  立即唤起命令工作台 (⌘K)
                </button>
              </div>
            </section>
          )}
        </>
      )}

      {SCENARIO_GUIDES[tab] && (
        <UsageGuidePanel
          key={`${tab}-${fw}`}
          guide={SCENARIO_GUIDES[tab]}
          preferredFramework={fw}
          defaultOpen
        />
      )}
    </article>
  );
}

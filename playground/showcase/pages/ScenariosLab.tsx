import type {
  ChatMessage,
  FilterFieldDef,
  FilterValues,
  FlowEdge,
  FlowNode,
  GanttTask,
  GridColumnDef,
  KanbanColumnData,
  NotificationItem,
  OrgNode,
  QueryFieldDef,
  QueryRuleGroup,
  SavedFilterView,
  WorkbenchLayoutNode,
} from '@magic-scope/core';
import {
  ApprovalWorkflow,
  AuditTrail,
  CalendarScheduler,
  ChatThread,
  DataGrid,
  DiffViewer,
  EnterpriseForm,
  EnterpriseTable,
  FileUploadManager,
  FlowCanvas,
  FormDesigner,
  GanttTimeline,
  ImageCropper,
  ImportWizard,
  InfiniteScroll,
  JsonInspector,
  KanbanBoard,
  Masonry,
  NotificationCenter,
  OrgChart,
  PermissionMatrix,
  ProFilterBar,
  PullToRefresh,
  QueryBuilder,
  RichTextComposer,
  SplitWorkbench,
  SwipeAction,
} from '@magic-scope/react/scenarios';
import * as MsVue from '@magic-scope/vue';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createApp, defineComponent, h, ref } from 'vue';
import { SCENARIO_GUIDES } from '../core/scenarioGuides';
import type { FrameworkId } from '../core/types';
import { UsageGuidePanel } from '../ui/UsageGuidePanel';

type ScenarioTab =
  | 'entform'
  | 'enttable'
  | 'approval'
  | 'rbac'
  | 'importwiz'
  | 'audit'
  | 'datagrid'
  | 'pullrefresh'
  | 'infinitescroll'
  | 'swipeaction'
  | 'masonry'
  | 'notifications'
  | 'chat'
  | 'filterbar'
  | 'orgchart'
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
        description: '28 套 OKLCH 明暗主题与微高光棱线',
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
    title: '34 项现代 Web API 封装',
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

function VueScenariosStage({ tab, rows }: { tab: ScenarioTab; rows: TelemetryRow[] }) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const Panel = defineComponent({
      name: 'VueScenarioItemPanel',
      setup() {
        const ptrItems = ref([
          { id: '1', text: '网关节点 #108 延迟 11ms · 同步成功', meta: '华东-上海' },
          { id: '2', text: '灰度策略 #REL-432 健康检查通过', meta: '亚太-新加坡' },
          { id: '3', text: '审计日志已完成增量归档', meta: '华北-北京' },
        ]);
        const infCount = ref(6);
        const infLoading = ref(false);
        const swipeItems = ref([
          { id: 'sw1', title: '高优告警 · 华东边缘节点连接数 > 85%', pinned: false },
          { id: 'sw2', title: '发布审批 · 极光设计系统 v0.4.0 变更清单', pinned: true },
          { id: 'sw3', title: '性能报告 · 首屏 LCP 降至 480ms', pinned: false },
        ]);
        const notifs = ref<NotificationItem[]>([...DEMO_NOTIFICATIONS]);
        const dnd = ref(false);
        const chatList = ref<ChatMessage[]>([
          {
            id: 'vc1',
            role: 'assistant',
            author: 'Vue 3 Ops Copilot',
            content:
              '已接入集群实时遥测。你可以点击下方快捷指令或直接提问，我支持输出代码并提供行内一键执行动作。',
            time: '14:30',
            actions: [{ id: 'ping', label: '巡检延迟最高节点', tone: 'primary' }],
          },
        ]);
        const filterKw = ref('');
        const filterVals = ref<FilterValues>({});
        const savedViews = ref<SavedFilterView[]>([
          {
            id: 'v1',
            name: '亚太降级节点',
            keyword: '',
            values: { region: '亚太-新加坡', status: '降级' },
          },
        ]);
        const selectedOrg = ref<OrgNode>(DEMO_ORG_ROOT);

        return () => {
          switch (tab) {
            case 'datagrid':
              return h(MsVue.DataGrid, {
                columns: GRID_COLUMNS,
                rows,
                height: 440,
              });
            case 'pullrefresh':
              return h(
                MsVue.PullToRefresh,
                {
                  onRefresh: async () => {
                    await new Promise((r) => setTimeout(r, 360));
                    ptrItems.value = [
                      {
                        id: `${Date.now()}`,
                        text: `实时增量拉取 · ${new Date().toLocaleTimeString()}`,
                        meta: '刚刚同步',
                      },
                      ...ptrItems.value.slice(0, 5),
                    ];
                  },
                },
                () =>
                  h(
                    'div',
                    { class: 'ms-feed-list' },
                    ptrItems.value.map((entry) =>
                      h('div', { key: entry.id, class: 'ms-feed-item' }, [
                        h('span', entry.text),
                        h('span', { class: 'ms-feed-item__meta' }, entry.meta),
                      ]),
                    ),
                  ),
              );
            case 'infinitescroll':
              return h(
                MsVue.InfiniteScroll,
                {
                  hasMore: infCount.value < 24,
                  loading: infLoading.value,
                  itemCount: infCount.value,
                  totalCount: 24,
                  maxHeight: '21rem',
                  onLoadMore: async () => {
                    infLoading.value = true;
                    await new Promise((r) => setTimeout(r, 340));
                    infCount.value = Math.min(24, infCount.value + 6);
                    infLoading.value = false;
                  },
                },
                () =>
                  rows
                    .slice(0, infCount.value)
                    .map((r) =>
                      h('div', { key: r.id, class: 'ms-feed-item' }, [
                        h('span', [h('strong', r.id), ` · ${r.service} · ${r.region}`]),
                        h('span', { class: 'ms-feed-item__meta' }, `P99 ${r.p99Ms}ms`),
                      ]),
                    ),
              );
            case 'swipeaction':
              return h(
                'div',
                { class: 'sc-lab-stack' },
                swipeItems.value.map((item) =>
                  h(
                    MsVue.SwipeAction,
                    {
                      key: item.id,
                      leftActions: [
                        { key: 'pin', label: item.pinned ? '取消置顶' : '置顶', tone: 'primary' },
                      ],
                      rightActions: [
                        { key: 'read', label: '标已读', tone: 'success' },
                        { key: 'delete', label: '删除', tone: 'danger' },
                      ],
                      onAction: (key: string) => {
                        if (key === 'delete') {
                          swipeItems.value = swipeItems.value.filter((x) => x.id !== item.id);
                        } else if (key === 'pin') {
                          swipeItems.value = swipeItems.value.map((x) =>
                            x.id === item.id ? { ...x, pinned: !x.pinned } : x,
                          );
                        }
                      },
                    },
                    () =>
                      h(
                        'div',
                        {
                          style: {
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '0.5rem',
                          },
                        },
                        [
                          h('strong', `${item.pinned ? '📌 ' : ''}${item.title}`),
                          h('span', { class: 'ms-browser-sub' }, '← 左右拖拽操作 →'),
                        ],
                      ),
                  ),
                ),
              );
            case 'masonry':
              return h(
                MsVue.Masonry,
                {
                  items: DEMO_MASONRY_CARDS as unknown as Record<string, unknown>[],
                  columns: 3,
                },
                {
                  item: ({ item }: { item: (typeof DEMO_MASONRY_CARDS)[number] }) =>
                    h(
                      'div',
                      {
                        class: 'ms-cap-matrix',
                        style: { minBlockSize: `${item.h}px`, justifyContent: 'space-between' },
                      },
                      [
                        h('div', [
                          h('span', { class: 'sc-motion-card__cat' }, item.tag),
                          h('h3', { class: 'ms-browser-title' }, item.title),
                          h(
                            'p',
                            { class: 'ms-browser-sub', style: { marginBlockStart: '0.35rem' } },
                            item.desc,
                          ),
                        ]),
                      ],
                    ),
                },
              );
            case 'notifications':
              return h(MsVue.NotificationCenter, {
                items: notifs.value,
                title: 'Vue 3 消息通知中心',
                dnd: dnd.value,
                onToggleDnd: (v: boolean) => {
                  dnd.value = v;
                },
                onMarkRead: (id: string) => {
                  notifs.value = notifs.value.map((n) => (n.id === id ? { ...n, read: true } : n));
                },
                onMarkAllRead: () => {
                  notifs.value = notifs.value.map((n) => ({ ...n, read: true }));
                },
                onDelete: (id: string) => {
                  notifs.value = notifs.value.filter((n) => n.id !== id);
                },
                onAction: (item: NotificationItem) => {
                  notifs.value = notifs.value.map((n) =>
                    n.id === item.id ? { ...n, read: true } : n,
                  );
                },
              });
            case 'chat':
              return h(MsVue.ChatThread, {
                title: 'Vue 3 智能协同对话流',
                messages: chatList.value,
                quickPrompts: ['排查 P99 最高的服务节点', '生成下拉刷新接入代码'],
                onSend: (text: string) => {
                  const t = new Date().toLocaleTimeString();
                  chatList.value = [
                    ...chatList.value,
                    {
                      id: `u-${Date.now()}`,
                      role: 'user',
                      author: '工程师',
                      content: text,
                      time: t,
                    },
                    {
                      id: `a-${Date.now() + 1}`,
                      role: 'assistant',
                      author: 'Vue 3 Ops Copilot',
                      content: `已分析「${text}」：当前集群共 ${rows.length.toLocaleString()} 个节点在线，推荐开启边缘弹性扩容策略。`,
                      time: t,
                      code: `<PullToRefresh :on-refresh="syncNodes">\n  <InfiniteScroll :has-more="hasMore" :on-load-more="nextPage">\n    <div v-for="item in items" :key="item.id">{{ item.name }}</div>\n  </InfiniteScroll>\n</PullToRefresh>`,
                      actions: [{ id: 'apply', label: '立即执行巡检', tone: 'success' }],
                    },
                  ];
                },
                onActionClick: (_m: ChatMessage, act: { label: string }) => {
                  chatList.value = [
                    ...chatList.value,
                    {
                      id: `sys-${Date.now()}`,
                      role: 'system',
                      author: 'system',
                      content: `✓ 已执行行内指令「${act.label}」`,
                      time: new Date().toLocaleTimeString(),
                    },
                  ];
                },
              });
            case 'filterbar': {
              const filtered = rows.slice(0, 120).filter((r) => {
                if (filterKw.value.trim()) {
                  const q = filterKw.value.trim().toLowerCase();
                  if (!`${r.id} ${r.service} ${r.region} ${r.owner}`.toLowerCase().includes(q)) {
                    return false;
                  }
                }
                if (
                  filterVals.value.region &&
                  filterVals.value.region !== 'all' &&
                  r.region !== filterVals.value.region
                ) {
                  return false;
                }
                if (
                  filterVals.value.status &&
                  filterVals.value.status !== 'all' &&
                  r.status !== filterVals.value.status
                ) {
                  return false;
                }
                if (filterVals.value.owner && !r.owner.includes(filterVals.value.owner)) {
                  return false;
                }
                return true;
              });
              return h('div', { class: 'sc-lab-stack' }, [
                h(MsVue.ProFilterBar, {
                  fields: DEMO_FILTER_FIELDS,
                  keyword: filterKw.value,
                  values: filterVals.value,
                  savedViews: savedViews.value,
                  resultCount: filtered.length,
                  'onUpdate:keyword': (v: string) => {
                    filterKw.value = v;
                  },
                  'onUpdate:values': (v: FilterValues) => {
                    filterVals.value = v;
                  },
                  onSaveView: (name: string) => {
                    savedViews.value = [
                      ...savedViews.value,
                      {
                        id: `sv-${Date.now()}`,
                        name,
                        keyword: filterKw.value,
                        values: { ...filterVals.value },
                      },
                    ];
                  },
                  onApplyView: (v: SavedFilterView) => {
                    filterKw.value = v.keyword;
                    filterVals.value = { ...v.values };
                  },
                }),
                h(
                  'div',
                  { class: 'ms-feed-list' },
                  filtered
                    .slice(0, 6)
                    .map((r) =>
                      h('div', { key: r.id, class: 'ms-feed-item' }, [
                        h('span', [
                          h('strong', r.id),
                          ` · ${r.service} · ${r.region} · ${r.status}`,
                        ]),
                        h('span', { class: 'ms-feed-item__meta' }, `负责人 ${r.owner}`),
                      ]),
                    ),
                ),
              ]);
            }
            case 'orgchart':
              return h('div', { class: 'sc-lab-stack' }, [
                h(MsVue.OrgChart, {
                  root: DEMO_ORG_ROOT,
                  selectedId: selectedOrg.value.id,
                  title: 'Vue 3 组织架构图',
                  onSelect: (node: OrgNode) => {
                    selectedOrg.value = node;
                  },
                }),
                h('p', { class: 'ms-browser-sub' }, [
                  '当前选中节点：',
                  h('strong', selectedOrg.value.name),
                  `（${selectedOrg.value.title}）`,
                ]),
              ]);
            case 'entform':
              return h(MsVue.EnterpriseForm);
            case 'enttable':
              return h(MsVue.EnterpriseTable);
            case 'approval':
              return h(MsVue.ApprovalWorkflow);
            case 'rbac':
              return h(MsVue.PermissionMatrix);
            case 'importwiz':
              return h(MsVue.ImportWizard);
            case 'audit':
              return h(MsVue.AuditTrail);
            case 'kanban':
              return h(MsVue.KanbanBoard, { initialColumns: KANBAN_COLUMNS });
            case 'flow':
              return h(MsVue.FlowCanvas, { initialNodes: FLOW_NODES, initialEdges: FLOW_EDGES });
            case 'diff':
              return h(MsVue.DiffViewer, {
                oldText: OLD_CODE,
                newText: NEW_CODE,
                filename: 'packages/tokens/src/themes/arcane.ts',
              });
            case 'editor':
              return h(MsVue.RichTextComposer);
            case 'query':
              return h(MsVue.QueryBuilder, {
                fields: QUERY_FIELDS,
                initialGroup: INITIAL_QUERY_GROUP,
                sampleRecords: QUERY_SAMPLES,
              });
            case 'gantt':
              return h(MsVue.GanttTimeline, { initialTasks: GANTT_TASKS });
            case 'json':
              return h(MsVue.JsonInspector, { initialValue: SAMPLE_JSON_DOC });
            case 'workbench':
              return h(MsVue.SplitWorkbench, { initialRoot: WORKBENCH_ROOT });
            case 'scheduler':
              return h(MsVue.CalendarScheduler);
            case 'cropper':
              return h(MsVue.ImageCropper);
            case 'uploader':
              return h(MsVue.FileUploadManager);
            case 'formdesigner':
              return h(MsVue.FormDesigner);
            case 'command':
              return h(MsVue.CommandWorkbench, {
                items: [
                  { id: 'v1', label: '万级虚拟 DataGrid', group: 'Vue 3 场景' },
                  { id: 'v2', label: '下拉刷新 PullToRefresh', group: 'Vue 3 手势' },
                  { id: 'v3', label: '28 套 OKLCH 主题画廊', group: '设计令牌' },
                  { id: 'v4', label: '34 项浏览器前沿能力', group: '端侧 API' },
                ],
              });
          }
        };
      },
    });
    const app = createApp(Panel);
    app.mount(el);
    return () => {
      app.unmount();
      el.innerHTML = '';
    };
  }, [rows, tab]);
  return <div ref={hostRef} className="sc-lab-stack" />;
}

function WcScenariosStage({ tab, rows }: { tab: ScenarioTab; rows: TelemetryRow[] }) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    el.innerHTML = '';
    const stack = document.createElement('div');
    stack.className = 'sc-lab-stack';

    const mount = (tag: string, attrs?: Record<string, string>) => {
      const node = document.createElement(tag);
      if (attrs) {
        for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
      }
      stack.appendChild(node);
    };

    switch (tab) {
      case 'datagrid': {
        const grid = document.createElement('ms-data-grid') as HTMLElement & {
          gridColumns?: GridColumnDef<TelemetryRow>[];
          gridRows?: TelemetryRow[];
        };
        grid.setAttribute('height', '440');
        grid.gridColumns = GRID_COLUMNS;
        grid.gridRows = rows;
        stack.appendChild(grid);
        break;
      }
      case 'pullrefresh':
        mount('ms-pull-to-refresh', { hint: '在列表区域向下拖拽，或点击右侧按钮刷新' });
        break;
      case 'infinitescroll':
        mount('ms-infinite-scroll', { total: '24', 'page-size': '6', 'max-height': '21rem' });
        break;
      case 'swipeaction': {
        const items = [
          { label: '高优告警 · 华东边缘节点连接数 > 85%', pinned: false },
          { label: '发布审批 · 极光设计系统 v0.4.0 变更清单', pinned: true },
          { label: '性能报告 · 首屏 LCP 降至 480ms', pinned: false },
        ];
        for (const it of items) {
          const sw = document.createElement('ms-swipe-action');
          sw.setAttribute('label', it.label);
          if (it.pinned) sw.setAttribute('pinned', '');
          sw.addEventListener('ms-action', (ev) => {
            const detail = (ev as CustomEvent<{ key: string }>).detail;
            if (detail?.key === 'delete') sw.remove();
          });
          stack.appendChild(sw);
        }
        break;
      }
      case 'masonry':
        mount('ms-masonry', { columns: '3' });
        break;
      case 'notifications':
        mount('ms-notification-center', { title: 'Web Components 消息通知中心' });
        break;
      case 'chat':
        mount('ms-chat-thread', { title: 'Web Components 智能协同对话流' });
        break;
      case 'filterbar':
        mount('ms-pro-filter-bar');
        break;
      case 'orgchart':
        mount('ms-org-chart', { title: 'Web Components 组织架构与值班树' });
        break;
      case 'kanban':
        mount('ms-kanban-board', { columns: JSON.stringify(KANBAN_COLUMNS) });
        break;
      case 'flow':
        mount('ms-flow-canvas');
        break;
      case 'diff':
        mount('ms-diff-viewer', {
          'old-text': OLD_CODE,
          'new-text': NEW_CODE,
          filename: 'packages/tokens/src/themes/arcane.ts',
        });
        break;
      case 'editor':
        mount('ms-rich-text-composer');
        break;
      case 'query':
        mount('ms-query-builder', {
          fields: JSON.stringify(QUERY_FIELDS),
          group: JSON.stringify(INITIAL_QUERY_GROUP),
        });
        break;
      case 'gantt':
        mount('ms-gantt-timeline');
        break;
      case 'json':
        mount('ms-json-inspector', { data: JSON.stringify(SAMPLE_JSON_DOC) });
        break;
      case 'workbench':
        mount('ms-split-workbench');
        break;
      case 'scheduler':
        mount('ms-calendar-scheduler');
        break;
      case 'cropper':
        mount('ms-image-cropper');
        break;
      case 'uploader':
        mount('ms-file-upload-manager');
        break;
      case 'formdesigner':
        mount('ms-form-designer');
        break;
      case 'entform':
        mount('ms-enterprise-form');
        break;
      case 'enttable':
        mount('ms-enterprise-table');
        break;
      case 'approval':
        mount('ms-approval-workflow');
        break;
      case 'rbac':
        mount('ms-permission-matrix');
        break;
      case 'importwiz':
        mount('ms-import-wizard');
        break;
      case 'audit':
        mount('ms-audit-trail');
        break;
      case 'command':
        mount('ms-command-workbench');
        break;
    }

    el.appendChild(stack);
    return () => {
      el.innerHTML = '';
    };
  }, [rows, tab]);
  return <div ref={hostRef} />;
}

const DEMO_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'sn-1',
    title: '新加坡边缘集群延迟波动',
    message: 'sg-edge-04 过去 2 分钟 P99 升至 192ms，建议切换备用回源节点。',
    category: 'alert',
    time: '刚刚',
    read: false,
    tone: 'danger',
    actionLabel: '一键切换',
  },
  {
    id: 'sn-2',
    title: '金丝雀灰度 50% 健康检查通过',
    message: '核心网关 v4.3.0 零 5xx 报错，等待审批放量至 100%。',
    category: 'system',
    time: '5 分钟前',
    read: false,
    tone: 'success',
  },
  {
    id: 'sn-3',
    title: '@林澈 在发布单中提及了你',
    message: '请复核本次 OKLCH 28 套主题的移动端对比度报告。',
    category: 'mention',
    time: '22 分钟前',
    read: true,
    tone: 'info',
  },
];

const DEMO_FILTER_FIELDS: FilterFieldDef[] = [
  {
    key: 'region',
    label: '区域',
    type: 'select',
    options: [
      { value: 'all', label: '全部区域' },
      { value: '华东-上海', label: '华东-上海' },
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
  {
    key: 'owner',
    label: '负责人',
    type: 'text',
    placeholder: '如：林澈',
    advanced: true,
  },
];

const DEMO_ORG_ROOT: OrgNode = {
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

const DEMO_MASONRY_CARDS = [
  {
    id: 'm1',
    title: 'OKLCH 28 套主题',
    tag: 'Tokens',
    h: 120,
    desc: '全色域感知均匀派生，暗亮无缝切换。',
  },
  {
    id: 'm2',
    title: '弹性下拉刷新物理引擎',
    tag: 'Gesture',
    h: 175,
    desc: '指数阻尼橡胶拉伸手感，桌面鼠标拖拽与移动端触屏同源响应，支持 4 状态机自动回弹。',
  },
  {
    id: 'm3',
    title: 'IntersectionObserver 上拉加载',
    tag: 'Feed',
    h: 140,
    desc: '零滚动事件抖动，自带错误重试与计数底栏。',
  },
  {
    id: 'm4',
    title: '滑动操作项 SwipeAction',
    tag: 'Touch',
    h: 155,
    desc: '支持左右双侧动作槽、速度惯性吸附与防误触点击关闭。',
  },
  {
    id: 'm5',
    title: '万级虚拟 DataGrid',
    tag: 'Data',
    h: 130,
    desc: 'O(1) 视口裁剪，万行筛选丝滑零掉帧。',
  },
  {
    id: 'm6',
    title: 'AI 协同对话流 ChatThread',
    tag: 'Composite',
    h: 165,
    desc: '流式输入光标、一键复制代码段与行内业务执行按钮。',
  },
];

export function ScenariosLab({ onOpenCommand }: { onOpenCommand: () => void }) {
  const [fw, setFw] = useState<FrameworkId>('react');
  const [tab, setTab] = useState<ScenarioTab>('entform');
  const initialRows = useMemo(() => buildTenThousandRows(), []);
  const [rows, setRows] = useState<TelemetryRow[]>(initialRows);

  // 新增 8 个组件的交互演示态
  const [ptrFeed, setPtrFeed] = useState([
    '网关节点 #108 延迟 11ms · 同步成功',
    '灰度策略 #REL-432 健康检查通过',
    '审计日志已完成增量归档',
  ]);
  const [infCount, setInfCount] = useState(6);
  const [infLoading, setInfLoading] = useState(false);
  const [swipeItems, setSwipeItems] = useState([
    { id: 'sw1', title: '高优告警 · 华东边缘节点连接数 > 85%', pinned: false },
    { id: 'sw2', title: '发布审批 · 极光设计系统 v0.4.0 变更清单', pinned: true },
    { id: 'sw3', title: '性能报告 · 首屏 LCP 降至 480ms', pinned: false },
  ]);
  const [notifications, setNotifications] = useState<NotificationItem[]>(DEMO_NOTIFICATIONS);
  const [dnd, setDnd] = useState(false);
  const [chatMsgs, setChatMsgs] = useState<ChatMessage[]>([
    {
      id: 'cm1',
      role: 'assistant',
      author: 'MagicScope Ops Copilot',
      content:
        '已接入集群实时遥测。你可以点击下方快捷指令或直接提问，我支持输出代码并提供行内一键执行动作。',
      time: '14:30',
      actions: [{ id: 'check', label: '巡检延迟最高节点', tone: 'primary' }],
    },
  ]);
  const [filterKeyword, setFilterKeyword] = useState('');
  const [filterValues, setFilterValues] = useState<FilterValues>({});
  const [savedViews, setSavedViews] = useState<SavedFilterView[]>([
    {
      id: 'v1',
      name: '亚太降级节点',
      keyword: '',
      values: { region: '亚太-新加坡', status: '降级' },
    },
  ]);
  const [selectedOrg, setSelectedOrg] = useState<OrgNode>(DEMO_ORG_ROOT);

  const filteredPreview = useMemo(() => {
    return rows.slice(0, 120).filter((r) => {
      if (filterKeyword.trim()) {
        const q = filterKeyword.trim().toLowerCase();
        if (!`${r.id} ${r.service} ${r.region} ${r.owner}`.toLowerCase().includes(q)) return false;
      }
      if (
        filterValues.region &&
        filterValues.region !== 'all' &&
        r.region !== filterValues.region
      ) {
        return false;
      }
      if (
        filterValues.status &&
        filterValues.status !== 'all' &&
        r.status !== filterValues.status
      ) {
        return false;
      }
      if (filterValues.owner && !r.owner.includes(filterValues.owner)) return false;
      return true;
    });
  }, [filterKeyword, filterValues, rows]);

  return (
    <article className="sc-view sc-lab">
      <header className="sc-studio-hero">
        <div className="sc-studio-hero__badge">
          <span className="sc-studio-hero__dot" aria-hidden="true" />
          @magic-scope/core/scenarios · 28 大纯自研复合与企业级重度场景引擎
        </div>
        <h1 className="sc-studio-hero__title">
          不止基础控件，
          <span className="sc-studio-hero__accent">覆盖 28 大企业重度业务与手势场景</span>
        </h1>
        <p className="sc-studio-hero__desc">
          全新补齐企业重度 6 件套（多步联动子表表单、多级表头树形懒加载表格、多分支审批流仿真、RBAC
          权限与字段脱敏矩阵、CSV 清洗纠错导入向导、合规审计快照回滚），叠加原有 22
          大虚拟网格/手势/画布/编辑引擎，全部 100% 自研并提供 React / Vue 3 / Web Components
          三框架原生适配与 9 语种内置 i18n。
        </p>

        <div className="sc-studio-bar">
          <fieldset className="sc-studio-modes" aria-label="场景实验室框架切换">
            {(
              [
                ['react', 'React 原生版 (28)'],
                ['vue', 'Vue 3 原生版 (28)'],
                ['wc', 'Web Components 原生版 (28)'],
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

          <fieldset className="sc-studio-modes sc-studio-modes--wrap" aria-label="复杂场景切换">
            {(
              [
                ['entform', '✦ 多步联动表单'],
                ['enttable', '✦ 多级树形表格'],
                ['approval', '✦ 条件审批流'],
                ['rbac', '✦ RBAC 权限矩阵'],
                ['importwiz', '✦ CSV 清洗导入'],
                ['audit', '✦ 审计快照回滚'],
                ['datagrid', '万级网格'],
                ['pullrefresh', '下拉刷新'],
                ['infinitescroll', '上拉加载'],
                ['swipeaction', '滑动操作'],
                ['masonry', '瀑布流'],
                ['notifications', '通知中心'],
                ['chat', '对话流'],
                ['filterbar', '高级筛选'],
                ['orgchart', '组织架构'],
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
        </div>
      </header>

      {fw === 'vue' ? (
        <VueScenariosStage tab={tab} rows={rows} />
      ) : fw === 'wc' ? (
        <WcScenariosStage tab={tab} rows={rows} />
      ) : (
        <>
          {tab === 'entform' && (
            <div className="sc-lab-stack">
              <EnterpriseForm />
            </div>
          )}

          {tab === 'enttable' && (
            <div className="sc-lab-stack">
              <EnterpriseTable />
            </div>
          )}

          {tab === 'approval' && (
            <div className="sc-lab-stack">
              <ApprovalWorkflow />
            </div>
          )}

          {tab === 'rbac' && (
            <div className="sc-lab-stack">
              <PermissionMatrix />
            </div>
          )}

          {tab === 'importwiz' && (
            <div className="sc-lab-stack">
              <ImportWizard />
            </div>
          )}

          {tab === 'audit' && (
            <div className="sc-lab-stack">
              <AuditTrail />
            </div>
          )}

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

          {tab === 'pullrefresh' && (
            <div className="sc-lab-stack">
              <PullToRefresh
                onRefresh={async () => {
                  await new Promise((r) => setTimeout(r, 420));
                  setPtrFeed((prev) => [
                    `实时增量拉取 · ${new Date().toLocaleTimeString()}`,
                    ...prev.slice(0, 6),
                  ]);
                }}
              >
                <div className="ms-feed-list">
                  {ptrFeed.map((entry, idx) => (
                    <div key={entry} className="ms-feed-item">
                      <span>{entry}</span>
                      <span className="ms-feed-item__meta">
                        {idx === 0 ? '刚刚同步' : '已校验'}
                      </span>
                    </div>
                  ))}
                </div>
              </PullToRefresh>
            </div>
          )}

          {tab === 'infinitescroll' && (
            <div className="sc-lab-stack">
              <InfiniteScroll
                hasMore={infCount < 24}
                loading={infLoading}
                itemCount={infCount}
                totalCount={24}
                maxHeight="21rem"
                onLoadMore={async () => {
                  setInfLoading(true);
                  await new Promise((r) => setTimeout(r, 380));
                  setInfCount((c) => Math.min(24, c + 6));
                  setInfLoading(false);
                }}
              >
                {rows.slice(0, infCount).map((row) => (
                  <div key={row.id} className="ms-feed-item">
                    <span>
                      <strong>{row.id}</strong> · {row.service} · {row.region}
                    </span>
                    <span className="ms-feed-item__meta">P99 {row.p99Ms}ms</span>
                  </div>
                ))}
              </InfiniteScroll>
            </div>
          )}

          {tab === 'swipeaction' && (
            <div className="sc-lab-stack">
              {swipeItems.map((item) => (
                <SwipeAction
                  key={item.id}
                  leftActions={[
                    { key: 'pin', label: item.pinned ? '取消置顶' : '置顶', tone: 'primary' },
                  ]}
                  rightActions={[
                    { key: 'read', label: '标已读', tone: 'success' },
                    { key: 'delete', label: '删除', tone: 'danger' },
                  ]}
                  onAction={(key) => {
                    if (key === 'delete') {
                      setSwipeItems((prev) => prev.filter((x) => x.id !== item.id));
                    } else if (key === 'pin') {
                      setSwipeItems((prev) =>
                        prev.map((x) => (x.id === item.id ? { ...x, pinned: !x.pinned } : x)),
                      );
                    }
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                    <strong>
                      {item.pinned ? '📌 ' : ''}
                      {item.title}
                    </strong>
                    <span className="ms-browser-sub">← 左右拖拽操作 →</span>
                  </div>
                </SwipeAction>
              ))}
            </div>
          )}

          {tab === 'masonry' && (
            <div className="sc-lab-stack">
              <Masonry
                items={DEMO_MASONRY_CARDS}
                minColumnWidth={240}
                maxColumns={3}
                estimateHeight={(it) => it.h}
                renderItem={(it) => (
                  <div
                    className="ms-cap-matrix"
                    style={{ minBlockSize: `${it.h}px`, justifyContent: 'space-between' }}
                  >
                    <div>
                      <span className="sc-motion-card__cat">{it.tag}</span>
                      <h3 className="ms-browser-title">{it.title}</h3>
                      <p className="ms-browser-sub" style={{ marginBlockStart: '0.35rem' }}>
                        {it.desc}
                      </p>
                    </div>
                  </div>
                )}
              />
            </div>
          )}

          {tab === 'notifications' && (
            <div className="sc-lab-stack">
              <NotificationCenter
                items={notifications}
                dnd={dnd}
                onToggleDnd={setDnd}
                onMarkRead={(id) =>
                  setNotifications((prev) =>
                    prev.map((n) => (n.id === id ? { ...n, read: true } : n)),
                  )
                }
                onMarkAllRead={() =>
                  setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
                }
                onDelete={(id) => setNotifications((prev) => prev.filter((n) => n.id !== id))}
              />
            </div>
          )}

          {tab === 'chat' && (
            <div className="sc-lab-stack">
              <ChatThread
                messages={chatMsgs}
                quickPrompts={['排查 P99 最高的服务节点', '生成下拉刷新接入代码']}
                onSend={(text) => {
                  const now = new Date().toLocaleTimeString();
                  setChatMsgs((prev) => [
                    ...prev,
                    {
                      id: `u-${Date.now()}`,
                      role: 'user',
                      author: '工程师',
                      content: text,
                      time: now,
                    },
                    {
                      id: `a-${Date.now() + 1}`,
                      role: 'assistant',
                      author: 'MagicScope Ops Copilot',
                      content: `已分析「${text}」：当前集群共 ${rows.length.toLocaleString()} 个节点在线，推荐开启边缘弹性扩容策略。`,
                      time: now,
                      code: `<PullToRefresh onRefresh={syncNodes}>\n  <InfiniteScroll hasMore={hasMore} onLoadMore={nextPage}>\n    {items.map(renderRow)}\n  </InfiniteScroll>\n</PullToRefresh>`,
                      actions: [{ id: 'apply', label: '立即执行巡检', tone: 'success' }],
                    },
                  ]);
                }}
                onActionClick={(_msg, act) => {
                  setChatMsgs((prev) => [
                    ...prev,
                    {
                      id: `sys-${Date.now()}`,
                      role: 'system',
                      author: 'system',
                      content: `✓ 已执行行内指令「${act.label}」`,
                      time: new Date().toLocaleTimeString(),
                    },
                  ]);
                }}
              />
            </div>
          )}

          {tab === 'filterbar' && (
            <div className="sc-lab-stack">
              <ProFilterBar
                fields={DEMO_FILTER_FIELDS}
                keyword={filterKeyword}
                values={filterValues}
                resultCount={filteredPreview.length}
                savedViews={savedViews}
                onKeywordChange={setFilterKeyword}
                onValuesChange={setFilterValues}
                onSaveView={(name) =>
                  setSavedViews((prev) => [
                    ...prev,
                    { id: `sv-${Date.now()}`, name, keyword: filterKeyword, values: filterValues },
                  ])
                }
                onApplyView={(v) => {
                  setFilterKeyword(v.keyword);
                  setFilterValues(v.values);
                }}
              />
              <div className="sc-physics-list">
                {filteredPreview.slice(0, 6).map((r) => (
                  <div key={r.id} className="sc-physics-item">
                    <strong>{r.id}</strong> · {r.service} · {r.region} · {r.status} · 负责人{' '}
                    {r.owner}
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'orgchart' && (
            <div className="sc-lab-stack">
              <OrgChart
                root={DEMO_ORG_ROOT}
                selectedId={selectedOrg.id}
                onSelect={(node) => setSelectedOrg(node)}
              />
              <p className="ms-browser-sub">
                当前选中节点：<strong>{selectedOrg.name}</strong>（{selectedOrg.title}）
              </p>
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

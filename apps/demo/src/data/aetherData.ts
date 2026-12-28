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

export interface ClusterNodeRow extends Record<string, unknown> {
  id: string;
  cluster: string;
  region: string;
  tier: string;
  status: string;
  p99Ms: number;
  qps: number;
  cpuPct: number;
  owner: string;
}

const REGIONS = [
  '华东-上海',
  '华北-北京',
  '华南-深圳',
  '亚太-东京',
  '亚太-新加坡',
  '欧洲-法兰克福',
];
const CLUSTERS = [
  'edge-gateway',
  'aurora-tokens',
  'ai-orchestrator',
  'realtime-sse',
  'asset-transcoder',
  'audit-ledger',
  'scheduler-core',
];
const TIERS = ['核心链路', '边缘加速', '批处理', '实验灰度'];
const STATUSES = ['健康', '健康', '健康', '健康', '波动', '降级'];
const OWNERS = ['林澈', '周屿', '苏衡', '陈墨', '陆远', '沈宁'];

export function buildClusterNodes(count = 10000): ClusterNodeRow[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `NODE-${String(i + 1).padStart(5, '0')}`,
    cluster: `${CLUSTERS[i % CLUSTERS.length]}-${(i % 36) + 1}`,
    region: REGIONS[i % REGIONS.length] ?? '华东-上海',
    tier: TIERS[i % TIERS.length] ?? '核心链路',
    status: STATUSES[i % STATUSES.length] ?? '健康',
    p99Ms: 5 + ((i * 17) % 168),
    qps: 180 + ((i * 89) % 12400),
    cpuPct: 14 + ((i * 13) % 79),
    owner: OWNERS[i % OWNERS.length] ?? '林澈',
  }));
}

export const CLUSTER_COLUMNS: GridColumnDef<ClusterNodeRow>[] = [
  { key: 'id', title: '节点 ID', width: 122, pinned: 'left', sortable: true },
  { key: 'cluster', title: '微服务实例（双击改名）', width: 196, sortable: true, editable: true },
  { key: 'region', title: '可用区', width: 126, sortable: true },
  { key: 'tier', title: '链路等级', width: 108, sortable: true },
  { key: 'status', title: '健康态', width: 88, sortable: true },
  { key: 'p99Ms', title: 'P99(ms)', width: 106, sortable: true },
  { key: 'qps', title: '吞吐 QPS', width: 112, sortable: true },
  { key: 'cpuPct', title: 'CPU %', width: 92, sortable: true },
  { key: 'owner', title: '值班人', width: 104, sortable: true, editable: true },
];

export const ALERT_QUERY_FIELDS: QueryFieldDef[] = [
  { key: 'region', label: '可用区', type: 'enum', options: REGIONS },
  { key: 'status', label: '健康态', type: 'enum', options: ['健康', '波动', '降级'] },
  { key: 'p99Ms', label: 'P99 延迟(ms)', type: 'number' },
  { key: 'cpuPct', label: 'CPU 利用率(%)', type: 'number' },
  { key: 'cluster', label: '实例名称', type: 'string' },
];

export const INITIAL_ALERT_RULES: QueryRuleGroup = {
  kind: 'group',
  id: 'ae-q-root',
  combinator: 'AND',
  children: [
    { kind: 'rule', id: 'ae-q-1', field: 'status', operator: 'notEquals', value: '健康' },
    {
      kind: 'group',
      id: 'ae-q-sub',
      combinator: 'OR',
      children: [
        { kind: 'rule', id: 'ae-q-2', field: 'p99Ms', operator: 'gt', value: '95' },
        { kind: 'rule', id: 'ae-q-3', field: 'cpuPct', operator: 'gt', value: '80' },
      ],
    },
  ],
};

export const ALERT_SAMPLE_RECORDS = [
  {
    name: 'edge-gateway-04 (上海 / 降级 / 142ms / CPU 88%)',
    cluster: 'edge-gateway-04',
    region: '华东-上海',
    status: '降级',
    p99Ms: 142,
    cpuPct: 88,
  },
  {
    name: 'realtime-sse-11 (东京 / 波动 / 116ms / CPU 64%)',
    cluster: 'realtime-sse-11',
    region: '亚太-东京',
    status: '波动',
    p99Ms: 116,
    cpuPct: 64,
  },
  {
    name: 'aurora-tokens-02 (新加坡 / 健康 / 14ms / CPU 28%)',
    cluster: 'aurora-tokens-02',
    region: '亚太-新加坡',
    status: '健康',
    p99Ms: 14,
    cpuPct: 28,
  },
  {
    name: 'asset-transcoder-09 (法兰克福 / 波动 / 62ms / CPU 86%)',
    cluster: 'asset-transcoder-09',
    region: '欧洲-法兰克福',
    status: '波动',
    p99Ms: 62,
    cpuPct: 86,
  },
];

export const RELEASE_KANBAN_COLUMNS: KanbanColumnData[] = [
  {
    id: 'queued',
    title: '待排期发布',
    wipLimit: 5,
    cards: [
      {
        id: 'rel-1',
        title: '边缘网关开启 HTTP/3 QUIC 灰度',
        description: '东京与新加坡节点按 15% 流量切流验证 0-RTT 建连收益',
        priority: 'high',
        tags: ['边缘网络', '灰度'],
      },
      {
        id: 'rel-2',
        title: 'OPFS 本地离线日志归档压缩',
        description: '端侧自动将超过 10MB 的诊断流分块落盘浏览器私有磁盘',
        priority: 'medium',
        tags: ['浏览器能力'],
      },
    ],
  },
  {
    id: 'canary',
    title: '金丝雀验证中',
    wipLimit: 2,
    cards: [
      {
        id: 'rel-3',
        title: 'magic-scope v0.3.0 多框架全量对齐',
        description: 'React / Vue 3 / Web Components 共享 OKLCH 引擎与 Apache-2.0 协议',
        priority: 'urgent',
        tags: ['设计系统', '核心'],
      },
      {
        id: 'rel-4',
        title: 'Passkey WebAuthn 发布二次审批',
        description: '生产环境回滚与高危配置下发强制走生物特征无密签名',
        priority: 'high',
        tags: ['零信任安全'],
      },
    ],
  },
  {
    id: 'verify',
    title: 'SLO 观测观察期',
    wipLimit: 3,
    cards: [
      {
        id: 'rel-5',
        title: 'MCP 独立协议服务 stdio/HTTP 双轨',
        description: '零 API Key 供外部编辑器实时读取 94 组件契约与代码审计',
        priority: 'high',
        tags: ['MCP', 'AI 基础设施'],
      },
    ],
  },
  {
    id: 'live',
    title: '已全量上线',
    cards: [
      {
        id: 'rel-6',
        title: '反爬 UA 盾 + 0 SourceMap 构建防线',
        description: 'CI 自动阻断 .map 产物泄露，应用层拦截恶意扫描爬虫',
        priority: 'low',
        tags: ['安全加固'],
      },
    ],
  },
];

export const RELEASE_GANTT_TASKS: GanttTask[] = [
  {
    id: 'gt-1',
    title: '镜像安全扫描 & SBOM 签名',
    group: 'CI 流水线',
    startDay: 0,
    durationDays: 3,
    progress: 100,
    tone: 'success',
  },
  {
    id: 'gt-2',
    title: '预发集群十万级压测回归',
    group: '质量门禁',
    startDay: 2,
    durationDays: 4,
    progress: 100,
    tone: 'primary',
    dependsOn: ['gt-1'],
  },
  {
    id: 'gt-3',
    title: '亚太边缘 10% 金丝雀放量',
    group: '渐进交付',
    startDay: 5,
    durationDays: 5,
    progress: 82,
    tone: 'info',
    dependsOn: ['gt-2'],
  },
  {
    id: 'gt-4',
    title: '多区域全量切换 + P99 巡检',
    group: '渐进交付',
    startDay: 9,
    durationDays: 5,
    progress: 45,
    tone: 'accent',
    dependsOn: ['gt-3'],
  },
  {
    id: 'gt-5',
    title: '复盘报告归档 & SLO 结算',
    group: '运营闭环',
    startDay: 13,
    durationDays: 3,
    progress: 20,
    tone: 'warning',
    dependsOn: ['gt-4'],
  },
];

export const TOPOLOGY_NODES: FlowNode[] = [
  {
    id: 'cdn',
    title: 'Cloudflare Edge WAF',
    subtitle: 'HTTPS / 爬虫拦截 / DDoS 清洗',
    kind: 'trigger',
    x: 24,
    y: 120,
  },
  {
    id: 'gateway',
    title: 'Aether Gateway',
    subtitle: '限流 / 管理员鉴权 / 灰度路由',
    kind: 'condition',
    x: 268,
    y: 44,
  },
  {
    id: 'mcp',
    title: 'MCP Protocol Hub',
    subtitle: 'JSON-RPC 2.0 · 7 Tools · 零 Key',
    kind: 'process',
    x: 268,
    y: 196,
  },
  {
    id: 'cluster',
    title: 'Cloud Run 无服务器集群',
    subtitle: '亚太弹性伸缩 · 自动冷热切流',
    kind: 'output',
    x: 540,
    y: 120,
  },
];

export const TOPOLOGY_EDGES: FlowEdge[] = [
  { id: 'te-1', source: 'cdn', target: 'gateway', animated: true },
  { id: 'te-2', source: 'cdn', target: 'mcp', animated: true },
  { id: 'te-3', source: 'gateway', target: 'cluster', animated: true },
  { id: 'te-4', source: 'mcp', target: 'cluster', animated: true },
];

export const PROD_CONFIG_OLD = `server {
  listen 443 ssl;
  server_name ops.aether.dev;

  # 旧配置：未关闭 SSE 缓冲且未隔离公网 AI 算力
  location /api/ms/ {
    proxy_pass http://127.0.0.1:8080;
    proxy_buffering on;
  }

  # 公开 AI 策略
  # MS_AI_ALLOW_PUBLIC_SERVER_KEY=true
  # MS_BLOCK_SCRAPERS=false
}`;

export const PROD_CONFIG_NEW = `server {
  listen 443 ssl http2;
  server_name ops.aether.dev;

  # 新配置：关闭 SSE 缓冲 + 反爬防刷 + 公开站严格 BYOK-Only
  location /api/ms/events {
    proxy_pass http://127.0.0.1:8080;
    proxy_buffering off;
    proxy_read_timeout 3600s;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  }

  location /api/ms/ {
    limit_req zone=ms_api burst=30 nodelay;
    proxy_pass http://127.0.0.1:8080;
  }

  # 公开 AI 安全合规默认策略
  # MS_AI_ALLOW_PUBLIC_SERVER_KEY=false
  # MS_BLOCK_SCRAPERS=true
}`;

export const CLUSTER_TELEMETRY_JSON = {
  release: 'aether-ops@2026.12.28',
  license: 'Apache-2.0',
  designSystem: {
    scope: '@magic-scope',
    packages: 9,
    frameworks: ['React 19', 'Vue 3', 'Web Components'],
    browserApis: 28,
    scenarioEngines: 14,
  },
  slo: {
    availability30d: '99.984%',
    p99LatencyMs: 24.6,
    errorBudgetRemainingPct: 86.2,
    activeRegions: ['ap-northeast-1', 'ap-southeast-1', 'cn-east-1'],
  },
  security: {
    publicAiMode: 'byok-only',
    sourcemapsPublished: 0,
    antiScrapeShield: true,
    passkeyApprovalRequired: true,
  },
};

export const SPLIT_WORKBENCH_LAYOUT: WorkbenchLayoutNode = {
  kind: 'split',
  id: 'ae-wb-root',
  direction: 'horizontal',
  ratio: 0.54,
  first: {
    kind: 'pane',
    id: 'ae-wb-left',
    activeTabId: 'deploy-yaml',
    tabs: [
      { id: 'deploy-yaml', title: 'cloudrun.service.yaml', contentKey: 'yaml' },
      { id: 'slo-policy', title: 'slo-guardrails.json', contentKey: 'slo' },
    ],
  },
  second: {
    kind: 'split',
    id: 'ae-wb-right',
    direction: 'vertical',
    ratio: 0.52,
    first: {
      kind: 'pane',
      id: 'ae-wb-top',
      activeTabId: 'live-stream',
      tabs: [{ id: 'live-stream', title: '边缘遥测实时流', contentKey: 'stream' }],
    },
    second: {
      kind: 'pane',
      id: 'ae-wb-bottom',
      activeTabId: 'audit-log',
      tabs: [{ id: 'audit-log', title: '发布门禁审计', contentKey: 'audit' }],
    },
  },
};

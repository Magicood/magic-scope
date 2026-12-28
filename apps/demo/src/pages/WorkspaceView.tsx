import {
  Alert,
  Badge,
  Button,
  Card,
  confirm,
  Progress,
  Statistic,
  Timeline,
  TimelineItem,
  toast,
} from '@magic-scope/react';
import {
  BrowserAiProbe,
  CapabilityMatrix,
  DeviceTelemetry,
  EyeDropper,
  HardwareBridge,
  NativeShareButton,
  OpfsDrive,
  PasskeyGuard,
  PipWindow,
  ScreenRecorder,
  TabSyncBadge,
  WakeLockSwitch,
  WebCryptoVault,
  WebGpuBench,
} from '@magic-scope/react/browser';
import {
  CalendarScheduler,
  DataGrid,
  DiffViewer,
  FileUploadManager,
  FlowCanvas,
  FormDesigner,
  GanttTimeline,
  JsonInspector,
  KanbanBoard,
  QueryBuilder,
  RichTextComposer,
  SplitWorkbench,
} from '@magic-scope/react/scenarios';
import { applyTheme, deriveTheme } from '@magic-scope/tokens';
import { useEffect, useMemo, useState } from 'react';
import {
  ALERT_QUERY_FIELDS,
  ALERT_SAMPLE_RECORDS,
  buildClusterNodes,
  CLUSTER_COLUMNS,
  CLUSTER_TELEMETRY_JSON,
  type ClusterNodeRow,
  INITIAL_ALERT_RULES,
  PROD_CONFIG_NEW,
  PROD_CONFIG_OLD,
  RELEASE_GANTT_TASKS,
  RELEASE_KANBAN_COLUMNS,
  SPLIT_WORKBENCH_LAYOUT,
  TOPOLOGY_EDGES,
  TOPOLOGY_NODES,
} from '../data/aetherData';

export type WorkspaceSection = 'telemetry' | 'delivery' | 'topology' | 'edge' | 'incidents';

const NAV_ITEMS: Array<{ id: WorkspaceSection; label: string; tag: string }> = [
  { id: 'telemetry', label: '万级监控与告警规则', tag: '10K' },
  { id: 'delivery', label: '敏捷发布与排期台', tag: '3 引擎' },
  { id: 'topology', label: '拓扑 · Diff · 分屏', tag: '4 引擎' },
  { id: 'edge', label: '浏览器前沿工具箱', tag: 'API' },
  { id: 'incidents', label: '复盘文档与应急工单', tag: '协同' },
];

function LiveAlertPipMonitor() {
  const [qps, setQps] = useState(48210);
  const [p99, setP99] = useState(23);

  useEffect(() => {
    const id = window.setInterval(() => {
      setQps((q) => Math.max(32000, q + Math.round((Math.random() - 0.48) * 1400)));
      setP99(18 + Math.round(Math.random() * 14));
    }, 1800);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="ae-pip-box">
      <div className="ae-card-head">
        <strong>集群实时吞吐监控</strong>
        <Badge tone={p99 > 28 ? 'warning' : 'success'}>{p99 > 28 ? '延迟微升' : 'SLO 正常'}</Badge>
      </div>
      <div className="ae-pip-metric">{qps.toLocaleString()} req/s</div>
      <Progress value={Math.min(100, Math.round((p99 / 40) * 100))} tone="primary" showValue />
      <span className="ae-card-desc">
        当前 P99：{p99} ms · 点击「弹出置顶窗口」可在切去 IDE 或终端时持续悬浮盯盘
      </span>
    </div>
  );
}

export function WorkspaceView({
  section,
  scheme,
}: {
  section: WorkspaceSection;
  scheme: 'dark' | 'light';
}) {
  const initialNodes = useMemo(() => buildClusterNodes(10000), []);
  const [rows, setRows] = useState<ClusterNodeRow[]>(initialNodes);
  const [drillDone, setDrillDone] = useState(false);

  const healthyCount = useMemo(
    () => rows.reduce((acc, r) => acc + (r.status === '健康' ? 1 : 0), 0),
    [rows],
  );

  const handleRollbackDrill = async () => {
    const ok = await confirm(
      '即将对亚太金丝雀集群执行一键流量回切演练（仅前端交互演示，不影响真实线上服务），是否继续？',
      {
        title: '确认执行高危回滚演练',
        confirmText: '确认回滚',
        cancelText: '取消',
        variant: 'danger',
      },
    );
    if (ok) {
      setDrillDone(true);
      toast.success('已触发 100% 流量回切至稳定副本，P99 在 1.2s 内恢复至 19ms');
    }
  };

  return (
    <div className="ae-ws">
      <aside className="ae-side" aria-label="指挥台模块导航">
        <div className="ae-side__group">
          <h2 className="ae-side__title">指挥台工作区</h2>
          {NAV_ITEMS.map((item) => (
            <a
              key={item.id}
              href={`#/app/${item.id}`}
              className="ae-side__item"
              data-active={section === item.id ? '' : undefined}
            >
              <span>{item.label}</span>
              <Badge size="sm" variant="soft" tone={section === item.id ? 'primary' : 'neutral'}>
                {item.tag}
              </Badge>
            </a>
          ))}
        </div>

        <Card variant="outline">
          <div className="ae-card-pad">
            <div className="ae-card-head">
              <strong style={{ fontSize: '0.82rem' }}>SLO 熔断演练</strong>
              <Badge tone={drillDone ? 'success' : 'warning'} size="sm">
                {drillDone ? '已回切' : '待演练'}
              </Badge>
            </div>
            <p className="ae-card-desc">测试命令式 AlertDialog + Toast 联动反馈。</p>
            <Button
              variant="soft"
              tone="danger"
              size="sm"
              fullWidth
              onClick={() => void handleRollbackDrill()}
            >
              演练一键回滚
            </Button>
          </div>
        </Card>
      </aside>

      <main className="ae-ws__main">
        {section === 'telemetry' && (
          <>
            <header className="ae-ws__head">
              <div>
                <h1 className="ae-ws__title">万级节点实时监控与告警规则引擎</h1>
                <p className="ae-ws__sub">
                  组合 <code>DataGrid</code>（10,000 行虚拟滚动 + 双击编辑 + CSV 导出）、
                  <code>QueryBuilder</code> 与 <code>PipWindow</code> 悬浮盯盘小窗。
                </p>
              </div>
              <div className="ae-pill-bar">
                <WakeLockSwitch />
                <TabSyncBadge channel="aether-ops-sync" />
              </div>
            </header>

            <div className="ae-kpi-grid">
              <Card variant="elevated">
                <div className="ae-card-pad">
                  <Statistic title="在线总节点" value={rows.length} />
                </div>
              </Card>
              <Card variant="elevated">
                <div className="ae-card-pad">
                  <Statistic
                    title="健康节点占比"
                    value={Math.round((healthyCount / rows.length) * 100)}
                    suffix="%"
                  />
                </div>
              </Card>
              <Card variant="elevated">
                <div className="ae-card-pad">
                  <Statistic title="全局 P99 延迟" value={24.6} precision={1} suffix="ms" />
                </div>
              </Card>
            </div>

            <DataGrid
              columns={CLUSTER_COLUMNS}
              rows={rows}
              rowKey={(r) => r.id}
              height={420}
              onCellEdit={(rowId, colKey, nextVal) => {
                setRows((prev) =>
                  prev.map((r) => (r.id === rowId ? { ...r, [colKey]: nextVal } : r)),
                );
                toast.info(`已更新 ${rowId} 的 ${colKey} 字段`);
              }}
            />

            <div className="ae-split-2">
              <QueryBuilder
                fields={ALERT_QUERY_FIELDS}
                initialGroup={INITIAL_ALERT_RULES}
                sampleRecords={ALERT_SAMPLE_RECORDS}
              />
              <PipWindow title="Aether 值班实时盯盘 · Document PiP">
                <LiveAlertPipMonitor />
              </PipWindow>
            </div>
          </>
        )}

        {section === 'delivery' && (
          <>
            <header className="ae-ws__head">
              <div>
                <h1 className="ae-ws__title">敏捷发布看板、甘特排期与值班日程</h1>
                <p className="ae-ws__sub">
                  同屏运行 <code>KanbanBoard</code>（WIP 限额 + 撤销栈）、
                  <code>GanttTimeline</code> 依赖排期图与 <code>CalendarScheduler</code>{' '}
                  防重叠日历。
                </p>
              </div>
              <Badge tone="accent">3 套核心排期引擎</Badge>
            </header>

            <KanbanBoard initialColumns={RELEASE_KANBAN_COLUMNS} />
            <GanttTimeline initialTasks={RELEASE_GANTT_TASKS} />
            <CalendarScheduler />
          </>
        )}

        {section === 'topology' && (
          <>
            <header className="ae-ws__head">
              <div>
                <h1 className="ae-ws__title">微服务发布拓扑、配置 Diff 与分屏诊断台</h1>
                <p className="ae-ws__sub">
                  可视化编排 <code>FlowCanvas</code>、审查 <code>DiffViewer</code>（LCS 词级对比）、
                  探索 <code>JsonInspector</code> 与无限拆屏 <code>SplitWorkbench</code>。
                </p>
              </div>
              <Badge tone="info">4 套架构审查引擎</Badge>
            </header>

            <FlowCanvas initialNodes={TOPOLOGY_NODES} initialEdges={TOPOLOGY_EDGES} />

            <DiffViewer
              oldText={PROD_CONFIG_OLD}
              newText={PROD_CONFIG_NEW}
              filename="deploy/nginx.conf"
            />

            <JsonInspector initialValue={CLUSTER_TELEMETRY_JSON} />

            <SplitWorkbench
              initialRoot={SPLIT_WORKBENCH_LAYOUT}
              renderTabContent={(item) => {
                if (item.contentKey === 'yaml') {
                  return (
                    <pre className="ae-code-box">
                      <code>{`apiVersion: serving.knative.dev/v1
kind: Service
metadata:
  name: aether-ops-gateway
spec:
  template:
    spec:
      containers:
        - image: gcr.io/magic-scope/server:0.3.0
          env:
            - name: MS_AI_ALLOW_PUBLIC_SERVER_KEY
              value: "false"`}</code>
                    </pre>
                  );
                }
                if (item.contentKey === 'slo') {
                  return (
                    <pre className="ae-code-box">
                      <code>{JSON.stringify(CLUSTER_TELEMETRY_JSON.slo, null, 2)}</code>
                    </pre>
                  );
                }
                if (item.contentKey === 'stream') {
                  return (
                    <pre className="ae-code-box">
                      <code>{`[16:30:01] INFO edge-gateway-04  200 OK   18ms  ap-northeast-1
[16:30:02] INFO mcp-hub          RPC tools/call audit_ui_code 100/100
[16:30:03] WARN realtime-sse-11  latency spike 116ms → autoscaling +1
[16:30:05] INFO security-shield  blocked scraper UA=GPTBot/1.0 -> 403`}</code>
                    </pre>
                  );
                }
                return (
                  <pre className="ae-code-box">
                    <code>{`✓ biome check . (0 errors)
✓ vitest run (154 suites / 2310 passed)
✓ publint (9/9 @magic-scope/* packages All good!)
✓ sourcemap guard (0 .map files)`}</code>
                  </pre>
                );
              }}
            />
          </>
        )}

        {section === 'edge' && (
          <>
            <header className="ae-ws__head">
              <div>
                <h1 className="ae-ws__title">浏览器前沿底层能力工具箱（零插件）</h1>
                <p className="ae-ws__sub">
                  直接消费 <code>@magic-scope/react/browser</code>
                  ：无需安装客户端，在现代浏览器内完成算力基准、AES 加密、Passkey
                  审批、录屏取证与硬件诊断。
                </p>
              </div>
              <div className="ae-pill-bar">
                <WakeLockSwitch />
                <NativeShareButton
                  title="Aether Ops · magic-scope 实战运维指挥台"
                  text="基于 @magic-scope 打造的纯自研研发运维指挥台"
                />
              </div>
            </header>

            <CapabilityMatrix title="本机浏览器 28 项前沿 Web API 探测矩阵" />

            <div className="ae-split-2">
              <EyeDropper
                defaultColor="#8B5CF6"
                applyLabel="吸色实时重染整站"
                onApplyColor={(c) => {
                  applyTheme(
                    deriveTheme({
                      name: 'aether-eyedropper',
                      scheme,
                      primary: c.hex,
                      neutral: '#64748B',
                    }),
                  );
                  toast.success(`已实时应用吸取品牌色 ${c.hex.toUpperCase()}`);
                }}
              />
              <BrowserAiProbe />
            </div>

            <div className="ae-split-2">
              <WebCryptoVault />
              <PasskeyGuard />
            </div>

            <div className="ae-split-2">
              <WebGpuBench />
              <ScreenRecorder />
            </div>

            <div className="ae-split-2">
              <OpfsDrive />
              <HardwareBridge />
            </div>

            <DeviceTelemetry />
          </>
        )}

        {section === 'incidents' && (
          <>
            <header className="ae-ws__head">
              <div>
                <h1 className="ae-ws__title">故障复盘协作、零代码工单与日志归档</h1>
                <p className="ae-ws__sub">
                  组合 <code>RichTextComposer</code>、<code>FormDesigner</code>、
                  <code>FileUploadManager</code> 与 <code>Timeline</code> 完成事故响应全闭环。
                </p>
              </div>
              <Badge tone="warning">应急协作闭环</Badge>
            </header>

            <Alert variant="success" title="最近一次演练达成 0 数据丢失">
              全流程耗时 4 分 18 秒，自动生成复盘模板并归档诊断分片哈希校验记录。
            </Alert>

            <Card variant="elevated">
              <div className="ae-card-pad">
                <h3 className="ae-card-title">故障响应时间轴（Timeline）</h3>
                <Timeline>
                  <TimelineItem title="边缘延迟告警触发" time="14:02:11" variant="warning">
                    QueryBuilder 命中亚太节点 P99 &gt; 95ms 复合规则，自动推送值班 PiP 浮窗。
                  </TimelineItem>
                  <TimelineItem title="Diff 审查定位异常缓冲配置" time="14:03:45" variant="info">
                    在 DiffViewer 核对 nginx.conf 变更记录，定位到 SSE 路径遗漏 proxy_buffering
                    off。
                  </TimelineItem>
                  <TimelineItem
                    title="Passkey 审批回切并恢复 SLO"
                    time="14:06:29"
                    variant="success"
                  >
                    经 WebAuthn 生物确认完成回切，10,000 节点健康率恢复至 99.98%。
                  </TimelineItem>
                </Timeline>
              </div>
            </Card>

            <RichTextComposer />
            <FormDesigner />
            <FileUploadManager />
          </>
        )}
      </main>
    </div>
  );
}

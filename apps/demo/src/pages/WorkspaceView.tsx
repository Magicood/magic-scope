import {
  Alert,
  Badge,
  Button,
  Card,
  confirm,
  Drawer,
  Progress,
  Statistic,
  Steps,
  Switch,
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
  ChatThread,
  DataGrid,
  DiffViewer,
  FileUploadManager,
  FlowCanvas,
  FormDesigner,
  GanttTimeline,
  InfiniteScroll,
  JsonInspector,
  KanbanBoard,
  OrgChart,
  PullToRefresh,
  QueryBuilder,
  RichTextComposer,
  SplitWorkbench,
  SwipeAction,
} from '@magic-scope/react/scenarios';
import { applyTheme, deriveTheme } from '@magic-scope/tokens';
import { useEffect, useMemo, useState } from 'react';
import {
  ALERT_QUERY_FIELDS,
  CLUSTER_COLUMNS,
  CLUSTER_TELEMETRY_JSON,
  PROD_CONFIG_NEW,
  PROD_CONFIG_OLD,
  RELEASE_GANTT_TASKS,
  SPLIT_WORKBENCH_LAYOUT,
  TOPOLOGY_EDGES,
  TOPOLOGY_NODES,
} from '../data/aetherData';
import { ONCALL_ORG_ROOT, useAetherStore } from '../store/aetherStore';

export type WorkspaceSection = 'telemetry' | 'incidents' | 'topology' | 'delivery' | 'edge';

const NAV_ITEMS: Array<{ id: WorkspaceSection; label: string }> = [
  { id: 'telemetry', label: '万级监控与规则联动' },
  { id: 'incidents', label: '实时告警流 & AI 值班' },
  { id: 'topology', label: '金丝雀灰度 & 拓扑 Diff' },
  { id: 'delivery', label: '敏捷看板与排期' },
  { id: 'edge', label: '浏览器前沿工具箱' },
];

/** 纯自研 SVG 折线微图：在节点诊断抽屉中实时展示节点延迟与 CPU 曲线。 */
function NodeSparklineSvg({ baseLatency, baseCpu }: { baseLatency: number; baseCpu: number }) {
  const latPts = Array.from({ length: 12 }, (_, i) => {
    const wave = Math.sin(i * 0.9) * (baseLatency * 0.14);
    const val = Math.max(4, baseLatency + wave);
    const x = 8 + i * 24;
    const y = 76 - Math.min(64, (val / Math.max(120, baseLatency * 1.25)) * 62);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');

  const cpuPts = Array.from({ length: 12 }, (_, i) => {
    const wave = Math.cos(i * 0.8) * 6;
    const val = Math.max(5, Math.min(100, baseCpu + wave));
    const x = 8 + i * 24;
    const y = 76 - (val / 100) * 62;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');

  return (
    <svg
      viewBox="0 0 280 86"
      className="ae-sparkline"
      role="img"
      aria-label="节点延迟与 CPU 趋势图"
    >
      <line x1="6" y1="76" x2="274" y2="76" stroke="var(--ms-color-border)" strokeWidth="1" />
      <line
        x1="6"
        y1="44"
        x2="274"
        y2="44"
        stroke="var(--ms-color-border)"
        strokeWidth="1"
        strokeDasharray="3 3"
      />
      <polyline
        fill="none"
        stroke="var(--ms-color-primary)"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={latPts}
      />
      <polyline
        fill="none"
        stroke="var(--ms-color-accent)"
        strokeWidth="2"
        strokeDasharray="4 2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={cpuPts}
      />
    </svg>
  );
}

function LiveAlertPipMonitor() {
  const { avgP99, degradedCount, canaryPct } = useAetherStore();
  const [qps, setQps] = useState(48210);

  useEffect(() => {
    const id = window.setInterval(() => {
      setQps((q) => Math.max(32000, q + Math.round((Math.random() - 0.48) * 1400)));
    }, 1800);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="ae-pip-box">
      <div className="ae-card-head">
        <strong>集群实时吞吐盯盘</strong>
        <Badge tone={degradedCount > 0 ? 'warning' : 'success'}>降级 {degradedCount} 台</Badge>
      </div>
      <div className="ae-pip-metric">{qps.toLocaleString()} req/s</div>
      <Progress value={Math.min(100, Math.round((avgP99 / 120) * 100))} tone="primary" showValue />
      <span className="ae-card-desc">
        平均 P99：{avgP99}ms · 当前灰度 {canaryPct}% · 支持独立置顶画中画悬浮盯盘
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
  const store = useAetherStore();
  const [visibleIncCount, setVisibleIncCount] = useState(6);
  const [loadingMoreInc, setLoadingMoreInc] = useState(false);
  const [selectedOrgId, setSelectedOrgId] = useState(ONCALL_ORG_ROOT.id);
  const [selectedOrgName, setSelectedOrgName] = useState(ONCALL_ORG_ROOT.name);

  useEffect(() => {
    if (section) {
      store.selectNodeById(null);
    }
  }, [section, store.selectNodeById]);

  const sampleRecordsForQuery = useMemo(
    () =>
      store.nodes.slice(0, 6).map((n) => ({
        name: `${n.id} · ${n.cluster} (${n.region} / ${n.status} / ${n.p99Ms}ms / CPU ${n.cpuPct}%)`,
        ...n,
      })),
    [store.nodes],
  );

  const handleRollbackDrill = async () => {
    const ok = await confirm(
      '即将把金丝雀灰度流量立即切回 0%（全站状态同步生效并写入通知中心），是否确认？',
      {
        title: '确认执行一键熔断回滚',
        confirmText: '确认回滚',
        cancelText: '取消',
        variant: 'danger',
      },
    );
    if (ok) {
      store.rollbackCanary();
      toast.success('已触发 100% 流量回切至稳定副本，通知中心已记录本次演练');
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
            </a>
          ))}
        </div>

        <Card variant="outline">
          <div className="ae-card-pad">
            <div className="ae-card-head">
              <strong style={{ fontSize: '0.82rem', whiteSpace: 'nowrap' }}>熔断开关</strong>
              <Badge tone={store.canaryPct === 0 ? 'warning' : 'success'} size="sm">
                灰度 {store.canaryPct}%
              </Badge>
            </div>
            <p className="ae-card-desc">一键回滚将实时同步发布向导、PiP 盯盘与通知中心。</p>
            <Button
              variant="soft"
              tone="danger"
              size="sm"
              fullWidth
              onClick={() => void handleRollbackDrill()}
            >
              执行熔断回滚
            </Button>
          </div>
        </Card>
      </aside>

      <main className="ae-ws__main">
        {section === 'telemetry' && (
          <>
            <header className="ae-ws__head">
              <div>
                <h1 className="ae-ws__title">万级节点实时监控 · QueryBuilder 真联动</h1>
                <p className="ae-ws__sub">
                  打开下方「规则过滤开关」后，修改 QueryBuilder 条件树将
                  <strong>实时筛选 10,000 行 DataGrid</strong>
                  ；点击表格任意行打开节点诊断抽屉执行故障注入 / 一键自愈 / 创建看板工单。
                </p>
              </div>
              <div className="ae-pill-bar">
                <WakeLockSwitch />
                <TabSyncBadge channel="aether-ops-sync" />
              </div>
            </header>

            <div className="ae-kpi-grid">
              <Card variant="elevated" className="ae-eq-card">
                <div className="ae-card-pad ae-card-pad--kpi">
                  <Statistic
                    title={store.queryFilterEnabled ? '规则命中节点数' : '在线纳管总节点'}
                    value={store.filteredNodes.length}
                    suffix="台"
                  />
                </div>
              </Card>
              <Card variant="elevated" className="ae-eq-card">
                <div className="ae-card-pad ae-card-pad--kpi">
                  <Statistic
                    title="当前视角健康率"
                    value={Math.round(
                      (store.healthyCount / Math.max(1, store.filteredNodes.length)) * 100,
                    )}
                    suffix="%"
                  />
                </div>
              </Card>
              <Card variant="elevated" className="ae-eq-card">
                <div className="ae-card-pad ae-card-pad--kpi">
                  <Statistic title="当前降级实例" value={store.degradedCount} suffix="台" />
                </div>
              </Card>
              <Card variant="elevated" className="ae-eq-card">
                <div className="ae-card-pad ae-card-pad--kpi">
                  <Statistic title="视角平均 P99" value={store.avgP99} precision={1} suffix="ms" />
                </div>
              </Card>
            </div>

            <Card variant="elevated">
              <div className="ae-card-pad">
                <div className="ae-ws__head">
                  <div>
                    <strong style={{ fontSize: '0.94rem' }}>
                      SQL 规则引擎 ⇄ 10,000 行 DataGrid 实时联动
                    </strong>
                    <p className="ae-card-desc">
                      当前编译表达式：<code>{store.querySql}</code>
                    </p>
                  </div>
                  <div className="ae-pill-bar">
                    <Switch
                      checked={store.queryFilterEnabled}
                      onChange={(e) => store.setQueryFilterEnabled(e.target.checked)}
                    >
                      {store.queryFilterEnabled
                        ? `规则过滤已开启（命中 ${store.filteredNodes.length} / 10,000）`
                        : '开启规则实时过滤 10,000 行'}
                    </Switch>
                  </div>
                </div>
                <QueryBuilder
                  fields={ALERT_QUERY_FIELDS}
                  initialGroup={store.queryGroup}
                  sampleRecords={sampleRecordsForQuery}
                  onChange={(group, sql) => store.updateQuery(group, sql)}
                />
              </div>
            </Card>

            <DataGrid
              columns={CLUSTER_COLUMNS}
              rows={store.filteredNodes}
              rowKey={(r) => r.id}
              height={420}
              batchActionLabel="批量自愈所选节点"
              onBatchAction={(ids) => {
                store.batchHealNodes(ids);
                toast.success(`已批量自愈 ${ids.length} 台节点并写入通知中心`);
              }}
              onRowClick={(row) => store.selectNodeById(row.id)}
              onCellEdit={(rowId, colKey, nextVal) => {
                store.editNodeCell(rowId, colKey, nextVal);
                toast.info(`已更新 ${rowId} 的 ${colKey}`);
              }}
            />

            <PipWindow title="Aether 值班实时盯盘 · Document PiP">
              <LiveAlertPipMonitor />
            </PipWindow>
          </>
        )}

        {section === 'incidents' && (
          <>
            <header className="ae-ws__head">
              <div>
                <h1 className="ae-ws__title">实时告警流 · 滑动应急处置 & AI 值班协同</h1>
                <p className="ae-ws__sub">
                  下拉刷新同步最新告警、滚动/点击上拉加载历史事件、左右滑动任意告警执行「静默 / 恢复
                  / 升级看板工单」，并联动右侧 AI Copilot 与值班架构树。
                </p>
              </div>
              <Badge tone="danger">
                未处理 {store.incidents.filter((i) => i.status === 'open').length} 条
              </Badge>
            </header>

            <div className="ae-balanced-2">
              <PullToRefresh
                hint="向下拖拽同步最新边缘告警（支持鼠标下拉或点右侧按钮）"
                onRefresh={async () => {
                  await store.refreshIncidents();
                  toast.info('已拉取最新一条边缘节点告警事件');
                }}
              >
                <InfiniteScroll
                  hasMore={visibleIncCount < store.incidents.length}
                  loading={loadingMoreInc}
                  itemCount={Math.min(visibleIncCount, store.incidents.length)}
                  totalCount={store.incidents.length}
                  onLoadMore={async () => {
                    setLoadingMoreInc(true);
                    await new Promise((r) => setTimeout(r, 320));
                    setVisibleIncCount((c) => Math.min(store.incidents.length, c + 6));
                    setLoadingMoreInc(false);
                  }}
                >
                  {store.incidents.slice(0, visibleIncCount).map((inc) => (
                    <SwipeAction
                      key={inc.id}
                      leftActions={[{ key: 'escalate', label: '升级工单', tone: 'primary' }]}
                      rightActions={[
                        { key: 'silence', label: '静默', tone: 'warning' },
                        { key: 'resolve', label: '标已恢复', tone: 'success' },
                      ]}
                      onAction={(key) => {
                        if (key === 'silence' || key === 'resolve' || key === 'escalate') {
                          store.actOnIncident(inc.id, key);
                          toast.success(
                            key === 'escalate'
                              ? `已将 ${inc.id} 升级为敏捷看板应急卡片！`
                              : key === 'resolve'
                                ? `${inc.id} 已标记恢复`
                                : `${inc.id} 已静默处理`,
                          );
                        }
                      }}
                    >
                      <div className="ae-inc-row">
                        <div className="ae-card-head">
                          <strong>{inc.title}</strong>
                          <Badge
                            size="sm"
                            tone={
                              inc.status === 'resolved'
                                ? 'success'
                                : inc.status === 'silenced'
                                  ? 'warning'
                                  : inc.severity === 'critical'
                                    ? 'danger'
                                    : 'info'
                            }
                          >
                            {inc.status === 'resolved'
                              ? '已恢复'
                              : inc.status === 'silenced'
                                ? '已静默'
                                : '待处置'}
                          </Badge>
                        </div>
                        <p className="ae-card-desc">{inc.detail}</p>
                        <div className="ae-inc-meta">
                          <span>
                            {inc.nodeId} · {inc.region} · {inc.time}
                          </span>
                          <button
                            type="button"
                            className="ae-inline-link"
                            onClick={() => store.selectNodeById(inc.nodeId)}
                          >
                            诊断该节点 →
                          </button>
                        </div>
                      </div>
                    </SwipeAction>
                  ))}
                </InfiniteScroll>
              </PullToRefresh>

              <ChatThread
                title="Aether Ops Copilot（实时执行指令）"
                subtitle="直接读取 10,000 台节点状态，点击回复中的按钮即可真自愈或回滚"
                messages={store.copilotMessages}
                quickPrompts={['扫描当前降级节点并给出修复命令', '立即回滚金丝雀灰度']}
                onSend={store.sendCopilotPrompt}
                onActionClick={(_msg, act) => {
                  store.executeCopilotAction(act.id);
                  toast.success(`已执行 Copilot 指令：${act.label}`);
                }}
              />
            </div>

            <OrgChart
              title={`SRE 值班升级决策树（当前选中：${selectedOrgName}）`}
              root={ONCALL_ORG_ROOT}
              selectedId={selectedOrgId}
              onSelect={(node) => {
                setSelectedOrgId(node.id);
                setSelectedOrgName(node.name);
                toast.info(`已切换升级联络人：${node.name}（${node.title}）`);
              }}
            />

            <div className="ae-balanced-2">
              <RichTextComposer />
              <FileUploadManager />
            </div>
          </>
        )}

        {section === 'topology' && (
          <>
            <header className="ae-ws__head">
              <div>
                <h1 className="ae-ws__title">多阶段金丝雀灰度向导 · 拓扑与配置 Diff</h1>
                <p className="ae-ws__sub">
                  按步骤核验架构拓扑与 Nginx 词级 Diff，实时推进 10% → 50% → 100%
                  流量切分或一键熔断回滚。
                </p>
              </div>
              <Badge tone="info">当前流量 {store.canaryPct}%</Badge>
            </header>

            <Card variant="elevated">
              <div className="ae-card-pad">
                <Steps
                  current={store.canaryStep}
                  items={[
                    { title: 'Diff 审查', description: '校验 nginx.conf 变更' },
                    { title: '10% 金丝雀', description: '亚太边缘小流量验证' },
                    { title: '50% 扩量', description: '双可用区 SLO 对比' },
                    { title: '100% 全量', description: '全网切换完成' },
                  ]}
                />
                <Progress value={store.canaryPct} tone="primary" showValue />
                <div className="ae-pill-bar">
                  <Button
                    tone="primary"
                    disabled={store.canaryStep >= 3}
                    onClick={() => {
                      store.advanceCanary();
                      toast.success('已推进金丝雀灰度至下一放量阶段');
                    }}
                  >
                    {store.canaryStep >= 3 ? '已完成 100% 全量发布' : '推进下一灰度阶段 →'}
                  </Button>
                  <Button
                    variant="outline"
                    tone="danger"
                    onClick={() => void handleRollbackDrill()}
                  >
                    一键回滚至 0%
                  </Button>
                </div>
              </div>
            </Card>

            <FlowCanvas initialNodes={TOPOLOGY_NODES} initialEdges={TOPOLOGY_EDGES} />

            <DiffViewer
              oldText={PROD_CONFIG_OLD}
              newText={PROD_CONFIG_NEW}
              filename="deploy/nginx.conf"
            />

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
  traffic:
    - revisionName: v0-4-0-canary
      percent: ${store.canaryPct}
    - revisionName: v0-3-0-stable
      percent: ${100 - store.canaryPct}`}</code>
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
                return (
                  <pre className="ae-code-box">
                    <code>{`[LIVE] healthy=${store.healthyCount} degraded=${store.degradedCount} avgP99=${store.avgP99}ms canary=${store.canaryPct}%`}</code>
                  </pre>
                );
              }}
            />

            <JsonInspector initialValue={CLUSTER_TELEMETRY_JSON} />
          </>
        )}

        {section === 'delivery' && (
          <>
            <header className="ae-ws__head">
              <div>
                <h1 className="ae-ws__title">敏捷发布看板、甘特排期与值班日程</h1>
                <p className="ae-ws__sub">
                  所有从节点诊断抽屉或告警流左滑升级的应急工单均实时同步至此{' '}
                  <code>KanbanBoard</code>。
                </p>
              </div>
              <Badge tone="accent">与告警总线实时联动</Badge>
            </header>

            <KanbanBoard key={`kb-${store.kanbanVersion}`} initialColumns={store.kanbanColumns} />
            <GanttTimeline initialTasks={RELEASE_GANTT_TASKS} />
            <CalendarScheduler />
            <FormDesigner />
          </>
        )}

        {section === 'edge' && (
          <>
            <header className="ae-ws__head">
              <div>
                <h1 className="ae-ws__title">浏览器前沿底层能力工具箱（全宽均衡排版）</h1>
                <p className="ae-ws__sub">
                  28 项现代 Web Platform API 全宽多列密集矩阵 + 成对等高端侧工具卡，零留白空洞。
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

            <CapabilityMatrix title="本机浏览器 28 项前沿 Web API 实时探测矩阵" />

            <div className="ae-balanced-2">
              <EyeDropper
                defaultColor="#0EA5E9"
                applyLabel="吸取灵感色并重染整座指挥台"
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

            <div className="ae-balanced-2">
              <WebCryptoVault />
              <PasskeyGuard />
            </div>

            <div className="ae-balanced-2">
              <WebGpuBench />
              <ScreenRecorder />
            </div>

            <div className="ae-balanced-2">
              <OpfsDrive />
              <HardwareBridge />
            </div>

            <DeviceTelemetry />
          </>
        )}
      </main>

      {/* —— 点击任意表格行或告警节点打开的实时节点诊断抽屉 —— */}
      <Drawer
        open={store.selectedNode !== null}
        onOpenChange={(open) => {
          if (!open) store.selectNodeById(null);
        }}
        title={`节点实时诊断 · ${store.selectedNode?.id ?? ''}`}
        side="end"
        size="md"
      >
        {store.selectedNode ? (
          <div className="ae-diag-stack">
            <div className="ae-card-head">
              <strong>{store.selectedNode.cluster}</strong>
              <Badge
                tone={
                  store.selectedNode.status === '健康'
                    ? 'success'
                    : store.selectedNode.status === '降级'
                      ? 'danger'
                      : 'warning'
                }
                variant="solid"
              >
                {store.selectedNode.status}
              </Badge>
            </div>
            <p className="ae-card-desc">
              可用区：{store.selectedNode.region} · 链路等级：{store.selectedNode.tier} · 值班人：
              {store.selectedNode.owner}
            </p>

            <div className="ae-diag-metrics">
              <Card variant="outline">
                <div className="ae-card-pad">
                  <Statistic title="P99 延迟" value={store.selectedNode.p99Ms} suffix="ms" />
                </div>
              </Card>
              <Card variant="outline">
                <div className="ae-card-pad">
                  <Statistic title="CPU 占用" value={store.selectedNode.cpuPct} suffix="%" />
                </div>
              </Card>
            </div>

            <div className="ae-spark-card">
              <div className="ae-card-head">
                <span style={{ fontSize: '0.78rem', fontWeight: 600 }}>
                  实时 P99（实线）& CPU（虚线）趋势
                </span>
              </div>
              <NodeSparklineSvg
                baseLatency={store.selectedNode.p99Ms}
                baseCpu={store.selectedNode.cpuPct}
              />
            </div>

            <Alert variant="info">
              在此执行的操作会实时同步到 10,000 行 DataGrid、告警事件流、敏捷看板与顶栏通知中心。
            </Alert>

            <div className="ae-diag-actions">
              <Button
                tone="danger"
                variant="soft"
                onClick={() => {
                  if (!store.selectedNode) return;
                  store.injectFault(store.selectedNode.id);
                  toast.warning(`已对 ${store.selectedNode.id} 注入模拟故障`);
                }}
              >
                ⚡ 注入模拟故障
              </Button>
              <Button
                tone="success"
                onClick={() => {
                  if (!store.selectedNode) return;
                  store.healNode(store.selectedNode.id);
                  toast.success(`${store.selectedNode.id} 已自愈恢复健康`);
                }}
              >
                ✓ 一键自愈恢复
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  if (!store.selectedNode) return;
                  store.escalateToKanban(
                    `排查 ${store.selectedNode.id} (${store.selectedNode.cluster})`,
                    `${store.selectedNode.region} · 当前 P99 ${store.selectedNode.p99Ms}ms / CPU ${store.selectedNode.cpuPct}%`,
                    'urgent',
                  );
                  toast.info('已创建应急卡片并同步至敏捷发布看板');
                }}
              >
                + 创建应急看板工单
              </Button>
            </div>

            <pre className="ae-code-box">
              <code>{JSON.stringify(store.selectedNode, null, 2)}</code>
            </pre>
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}

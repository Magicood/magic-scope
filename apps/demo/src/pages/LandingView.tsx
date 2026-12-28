import {
  Badge,
  Button,
  Card,
  Marquee,
  Progress,
  Reveal,
  RevealGroup,
  Statistic,
  toast,
} from '@magic-scope/react';
import { getTheme, presetFamilies, setTheme, withViewTransition } from '@magic-scope/tokens';
import { useAetherStore } from '../store/aetherStore';

const MODULE_CARDS = [
  {
    href: '#/app/telemetry',
    badge: 'QueryBuilder ⇄ 10K DataGrid',
    tone: 'primary' as const,
    title: '规则联动万级监控网格',
    desc: '在 QueryBuilder 修改任意嵌套规则即可实时过滤 10,000 台集群节点；点击任意行打开节点诊断抽屉，注入故障或一键自愈并实时同步告警中心。',
  },
  {
    href: '#/app/incidents',
    badge: 'PullToRefresh · Swipe · AI Copilot',
    tone: 'danger' as const,
    title: '实时事件流与值班协同',
    desc: '下拉刷新拉取最新告警、上拉无限分页加载历史记录、左滑静默或一键升级为看板工单，右侧联动值班 OrgChart 与可执行真自愈的 AI Copilot。',
  },
  {
    href: '#/app/topology',
    badge: 'Steps · Flow · Diff · Rollback',
    tone: 'info' as const,
    title: '多阶段金丝雀灰度发布向导',
    desc: '通过可视化 DAG 拓扑与 LCS 词级配置 Diff 审批变更，在向导中逐步推进 10%→50%→100% 放量或秒级回滚至稳定副本。',
  },
  {
    href: '#/app/delivery',
    badge: 'Kanban · Gantt · Scheduler',
    tone: 'accent' as const,
    title: '敏捷看板与防重叠排期台',
    desc: '与告警流、诊断抽屉共享实时数据总线——所有升级工单自动落入看板泳道，同步联动甘特依赖排期与值班排程日历。',
  },
  {
    href: '#/app/edge',
    badge: '28 项端侧 Web Platform API',
    tone: 'success' as const,
    title: '浏览器前沿工具箱与算力诊断',
    desc: '全宽 5 列实时探测 28 项浏览器 API，内置 WebGPU 压测、AES-256-GCM 密钥库、Passkey 审批、屏幕录屏、OPFS 沙箱磁盘与硬件桥接。',
  },
  {
    href: '../shop/',
    badge: '跨样板全链路联动',
    tone: 'warning' as const,
    title: 'Lumina Studio 创作者电商台',
    desc: '前往另一套复杂业务样板：体验买家瀑布流逛店、端侧图片裁剪定制、真实下单扣库存与商家履约后台跨页面状态同步。',
  },
];

const TICKER_ITEMS = [
  '✦ 10,000 行 DataGrid 与 QueryBuilder 真数据联动',
  '⚡ 下拉刷新 + 上拉加载 + 左滑应急升级全链路打通',
  '◈ 14 大 OKLCH 主题家族（28 预设）+ 实时圆角/材质自定义',
  '⬡ 圆形波纹 View Transitions 全屏流畅换肤',
  '🔐 公开站 BYOK-Only · 0 SourceMap · 纯自研零包装',
];

export function LandingView({
  scheme,
  family,
  onSelectFamily,
  onOpenCommand,
}: {
  scheme: 'dark' | 'light';
  family: string;
  onSelectFamily: (name: string) => void;
  onOpenCommand: () => void;
}) {
  const {
    nodes,
    healthyCount,
    degradedCount,
    avgP99,
    unreadCount,
    canaryPct,
    incidents,
    injectFault,
  } = useAetherStore();

  const healthyRatio = Math.round((healthyCount / Math.max(1, nodes.length)) * 100);

  return (
    <main className="ae-landing">
      <Reveal variant="up" trigger="mount">
        <section className="ae-hero">
          <div className="ae-hero__top">
            <span className="ae-hero__eyebrow">
              ✦ Aether Ops · 全链路联动研发运维指挥台（@magic-scope 实景产品）
            </span>
            <Badge tone={degradedCount > 0 ? 'warning' : 'success'} variant="solid">
              当前灰度 {canaryPct}% · 未读告警 {unreadCount} 条
            </Badge>
          </div>

          <h1 className="ae-hero__title">
            拒绝拼贴卡片，
            <span className="ae-hero__accent">全链路真实状态驱动的运维指挥中枢</span>
          </h1>
          <p className="ae-hero__desc">
            Aether Ops 将万级虚拟表格、嵌套规则查询、下拉刷新告警流、滑动应急处置、AI Copilot
            自愈指令、金丝雀分步放量向导与 14 套 OKLCH
            实时主题系统融为一体——你在任意页面注入故障、升级工单或推进灰度，全站数据与通知中心实时同步。
          </p>

          <div className="ae-hero__actions">
            <Button
              variant="solid"
              tone="primary"
              size="lg"
              shine
              onClick={() => {
                window.location.hash = '#/app/telemetry';
              }}
            >
              进入万级监控台 →
            </Button>
            <Button
              variant="soft"
              tone="danger"
              size="lg"
              onClick={() => {
                injectFault('NODE-00001');
                toast.warning('已向 NODE-00001 注入模拟高延迟故障，右上角通知与告警流已同步！');
                window.location.hash = '#/app/incidents';
              }}
            >
              ⚡ 一键模拟故障演练
            </Button>
            <Button variant="outline" size="lg" onClick={onOpenCommand}>
              唤起 ⌘K 命令台
            </Button>
          </div>
        </section>
      </Reveal>

      <Marquee pauseOnHover speed={34}>
        {TICKER_ITEMS.map((item) => (
          <span key={item} className="ae-marquee-pill">
            {item}
          </span>
        ))}
      </Marquee>

      <RevealGroup variant="up" stagger={60} className="ae-kpi-grid">
        <Card variant="elevated" className="ae-eq-card">
          <div className="ae-card-pad ae-card-pad--kpi">
            <Statistic title="实时纳管集群节点" value={nodes.length} suffix="台" animateOnMount />
            <Progress value={healthyRatio} tone="primary" showValue />
          </div>
        </Card>
        <Card variant="elevated" className="ae-eq-card">
          <div className="ae-card-pad ae-card-pad--kpi">
            <Statistic title="全局平均 P99 延迟" value={avgP99} precision={1} suffix="ms" />
            <Progress
              value={Math.min(100, Math.round((avgP99 / 120) * 100))}
              tone="success"
              showValue
            />
          </div>
        </Card>
        <Card variant="elevated" className="ae-eq-card">
          <div className="ae-card-pad ae-card-pad--kpi">
            <Statistic
              title="活跃待处理事件"
              value={incidents.filter((i) => i.status === 'open').length}
              suffix="条"
            />
            <Progress value={Math.min(100, degradedCount > 0 ? 72 : 12)} tone="warning" showValue />
          </div>
        </Card>
        <Card variant="elevated" className="ae-eq-card">
          <div className="ae-card-pad ae-card-pad--kpi">
            <Statistic title="当前金丝雀放量" value={canaryPct} suffix="%" />
            <Progress value={canaryPct} tone="info" showValue />
          </div>
        </Card>
      </RevealGroup>

      <section className="ae-section">
        <div className="ae-ws__head">
          <div>
            <h2 className="ae-ws__title">六大真联动业务工作区</h2>
            <p className="ae-ws__sub">
              所有模块共享同一份集群实时状态树——等高栅格对齐，零空白断层，即点即用。
            </p>
          </div>
        </div>
        <div className="ae-feature-grid">
          {MODULE_CARDS.map((card) => (
            <Card
              key={card.href}
              variant="elevated"
              interactive
              spotlight
              tilt
              className="ae-eq-card"
            >
              <div className="ae-card-pad ae-card-pad--feature">
                <div className="ae-card-head">
                  <Badge tone={card.tone}>{card.badge}</Badge>
                </div>
                <h3 className="ae-card-title">{card.title}</h3>
                <p className="ae-card-desc">{card.desc}</p>
                <div className="ae-card-foot">
                  <Button
                    variant="soft"
                    tone={card.tone}
                    size="sm"
                    onClick={() => {
                      if (card.href.startsWith('#')) {
                        window.location.hash = card.href;
                      } else {
                        window.location.href = card.href;
                      }
                    }}
                  >
                    进入工作区 →
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* —— 对称双栏：14 家族圆形波纹换肤墙 + 实时集群告警摘要 —— */}
      <section className="ae-balanced-2">
        <Card variant="elevated" className="ae-eq-card">
          <div className="ae-card-pad ae-card-pad--stretch">
            <div className="ae-card-head">
              <div>
                <h3 className="ae-card-title">14 大 OKLCH 极光配色实时切换</h3>
                <p className="ae-card-desc">
                  点击任意主题色块，从点击位置触发全屏圆形波纹过渡重染整座指挥台。
                </p>
              </div>
              <Badge tone="primary">28 预设</Badge>
            </div>
            <div className="ae-theme-strip">
              {presetFamilies.map((f) => {
                const t = getTheme(f.name, scheme);
                return (
                  <button
                    key={f.name}
                    type="button"
                    className="ae-theme-pill"
                    data-active={family === f.name ? '' : undefined}
                    onClick={(e) => {
                      withViewTransition(
                        () => {
                          setTheme(f.name, scheme);
                          onSelectFamily(f.name);
                        },
                        { x: e.clientX, y: e.clientY },
                      );
                    }}
                  >
                    <span
                      className="ae-theme-pill__dot"
                      style={{ background: t?.color.primary ?? 'var(--ms-color-primary)' }}
                    />
                    <span>{f.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </Card>

        <Card variant="elevated" className="ae-eq-card">
          <div className="ae-card-pad ae-card-pad--stretch">
            <div className="ae-card-head">
              <div>
                <h3 className="ae-card-title">实时告警态势快照</h3>
                <p className="ae-card-desc">
                  最新 4 条未关闭事件——点击右侧进入完整可下拉刷新 / 左滑处置的协同告警流。
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  window.location.hash = '#/app/incidents';
                }}
              >
                全部事件 →
              </Button>
            </div>
            <div className="ae-mini-incidents">
              {incidents.slice(0, 4).map((inc) => (
                <div key={inc.id} className="ae-mini-inc">
                  <Badge
                    tone={
                      inc.severity === 'critical'
                        ? 'danger'
                        : inc.severity === 'warning'
                          ? 'warning'
                          : 'info'
                    }
                    size="sm"
                  >
                    {inc.nodeId}
                  </Badge>
                  <span className="ae-mini-inc__title">{inc.title}</span>
                  <span className="ae-mini-inc__time">{inc.time}</span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </section>
    </main>
  );
}

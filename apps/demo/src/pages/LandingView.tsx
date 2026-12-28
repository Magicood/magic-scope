import {
  Alert,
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
import { CapabilityMatrix, EyeDropper } from '@magic-scope/react/browser';
import { applyTheme, deriveTheme } from '@magic-scope/tokens';

const MODULE_CARDS = [
  {
    href: '#/app/telemetry',
    badge: 'DataGrid + QueryBuilder + PiP',
    tone: 'primary' as const,
    title: '万级节点监控与规则引擎',
    desc: '10,000 行 O(1) 虚拟滚动网格支持列排序/双击行内编辑/CSV 导出，联动嵌套 AND/OR 告警规则器与桌面悬浮置顶监控小窗。',
  },
  {
    href: '#/app/delivery',
    badge: 'Kanban + Gantt + Scheduler',
    tone: 'accent' as const,
    title: '敏捷发布看板与防重叠排期',
    desc: '内置 WIP 在制品限额与撤销栈的发布看板、带依赖连线的迭代甘特图，以及周视图防重叠值班窗口排程台。',
  },
  {
    href: '#/app/topology',
    badge: 'Flow + Diff + Json + Split',
    tone: 'info' as const,
    title: '微服务拓扑与生产配置 Diff',
    desc: 'DAG 防环发布拓扑画布、LCS 行级/词级 Nginx 配置审查 Diff、JSONPath 遥测树与二叉树无限嵌套分屏终端。',
  },
  {
    href: '#/app/edge',
    badge: 'WebGPU + Crypto + Passkey',
    tone: 'success' as const,
    title: '端侧浏览器前沿能力工具箱',
    desc: '把端侧内置 AI、WebGPU 算力测试、AES-256-GCM 密钥保险箱、Passkey 生物审批、屏幕录屏与防休眠锁装进运维台。',
  },
  {
    href: '#/app/incidents',
    badge: 'RichText + FormDesigner + Upload',
    tone: 'warning' as const,
    title: '故障复盘文档与零代码工单',
    desc: '块级 Markdown 复盘编辑器、拖拽可视化应急表单设计器、分片校验诊断包上传以及完整故障响应时间轴。',
  },
  {
    href: '../shop/',
    badge: '跨站联动样板',
    tone: 'primary' as const,
    title: 'Lumina Studio 极光造物馆',
    desc: '查看另一套全新重构的创作者电商与数字音频/图像端侧工作站样板，体验同一套组件库截然不同的视觉气质。',
  },
];

const TICKER_ITEMS = [
  '✦ 99.984% 30日核心可用率',
  '⚡ 10,000 行 DataGrid 60fps 虚拟滚动',
  '◈ 28 项现代 Web Platform API 即插即用',
  '⬡ 14 大纯自研复合场景引擎零第三方包装',
  '🎨 OKLCH 实时色彩派生 · WCAG AA 自校准',
  '🔐 公开站 BYOK-Only · 0 SourceMap 构建',
];

export function LandingView({
  scheme,
  onOpenCommand,
}: {
  scheme: 'dark' | 'light';
  onOpenCommand: () => void;
}) {
  return (
    <main className="ae-landing">
      <Reveal variant="up" trigger="mount">
        <section className="ae-hero">
          <span className="ae-hero__eyebrow">
            ✦ Aether Ops · 全栈研发与智能运维样板（基于 @magic-scope v0.3）
          </span>
          <h1 className="ae-hero__title">
            把组件库、复杂场景引擎与浏览器前沿能力，
            <span className="ae-hero__accent">熔进一座真实运维指挥台</span>
          </h1>
          <p className="ae-hero__desc">
            这不是静态营销页，而是直接消费 <code>@magic-scope/react</code>、
            <code>@magic-scope/react/scenarios</code>、<code>@magic-scope/react/browser</code> 与{' '}
            <code>@magic-scope/tokens</code> 构建的可交互工程平台——每一块监控表、拓扑流、Diff
            审查器、WebGPU / Passkey 工具与 OKLCH 实时主题均可直接上手操作。
          </p>
          <div className="ae-hero__actions">
            <Button
              variant="solid"
              tone="primary"
              size="lg"
              onClick={() => {
                window.location.hash = '#/app/telemetry';
              }}
            >
              进入完整指挥台 →
            </Button>
            <Button
              variant="soft"
              tone="accent"
              size="lg"
              onClick={() => {
                window.location.hash = '#/app/edge';
              }}
            >
              体验浏览器前沿工具箱
            </Button>
            <Button variant="outline" size="lg" onClick={onOpenCommand}>
              唤起 ⌘K 命令面板
            </Button>
          </div>
        </section>
      </Reveal>

      <Marquee pauseOnHover speed={32}>
        {TICKER_ITEMS.map((item) => (
          <span key={item} className="ae-marquee-pill">
            {item}
          </span>
        ))}
      </Marquee>

      <RevealGroup variant="up" stagger={60} className="ae-kpi-grid">
        <Card variant="elevated">
          <div className="ae-card-pad">
            <Statistic title="纳管虚拟滚动节点" value={10000} suffix="台" />
            <Progress value={96} tone="primary" showValue />
          </div>
        </Card>
        <Card variant="elevated">
          <div className="ae-card-pad">
            <Statistic title="核心链路 P99 延迟" value={24.6} precision={1} suffix="ms" />
            <Progress value={84} tone="success" showValue />
          </div>
        </Card>
        <Card variant="elevated">
          <div className="ae-card-pad">
            <Statistic title="端侧探测 Web API" value={28} suffix="项" />
            <Progress value={100} tone="info" showValue />
          </div>
        </Card>
        <Card variant="elevated">
          <div className="ae-card-pad">
            <Statistic title="复合工程场景引擎" value={14} suffix="套" />
            <Progress value={100} tone="accent" showValue />
          </div>
        </Card>
      </RevealGroup>

      <section style={{ display: 'grid', gap: '1rem' }}>
        <div className="ae-ws__head">
          <div>
            <h2 className="ae-ws__title">六大实景交互模块（点击直达）</h2>
            <p className="ae-ws__sub">
              全部零第三方 UI/算法包装，支持按顶栏「主题与外观」或下方屏幕取色器实时重染全站。
            </p>
          </div>
        </div>
        <div className="ae-feature-grid">
          {MODULE_CARDS.map((card) => (
            <Card key={card.href} variant="elevated" interactive>
              <div className="ae-card-pad">
                <div className="ae-card-head">
                  <Badge tone={card.tone}>{card.badge}</Badge>
                </div>
                <h3 className="ae-card-title">{card.title}</h3>
                <p className="ae-card-desc">{card.desc}</p>
                <div>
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
                    立即进入 →
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </section>

      <section className="ae-split-2">
        <EyeDropper
          defaultColor="#0EA5E9"
          applyLabel="吸取灵感色并重染整座指挥台"
          onApplyColor={(c) => {
            const derived = deriveTheme({
              name: 'aether-custom',
              scheme,
              primary: c.hex,
              neutral: '#64748B',
            });
            applyTheme(derived);
            toast.success(`已经 OKLCH 引擎实时重染整站主色为 ${c.hex.toUpperCase()}`);
          }}
        />
        <CapabilityMatrix title="当前浏览器实时能力探测（28 项 API）" />
      </section>

      <Alert variant="info" title="纯静态零后端亦可完整畅玩">
        当前样板站部署在纯静态 CDN 上，所有虚拟滚动、看板拖拽、拓扑连线、代码 Diff、AES-256-GCM
        端侧加密、WebGPU 压测与 OKLCH 换肤均在你的浏览器中 100% 真实运行。
      </Alert>
    </main>
  );
}

import type { RevealVariant } from '@magic-scope/react';
import {
  Badge,
  Button,
  Card,
  List,
  Reveal,
  RevealGroup,
  ScrollArea,
  Slider,
  Statistic,
} from '@magic-scope/react';
import { withViewTransition } from '@magic-scope/tokens';
import { useState } from 'react';
import { setPrefs, type Tri, useThemePrefs } from '../core/themeState';
import { CodeBlock } from '../ui/CodeBlock';

interface MotionDemoSpec {
  readonly variant: RevealVariant;
  readonly label: string;
  readonly category: '位移' | '透视缩放' | '遮罩裁切' | '光影文字';
  readonly sampleText?: string;
}

const MOTION_DEMOS: readonly MotionDemoSpec[] = [
  { variant: 'up', label: '上浮淡入 up', category: '位移' },
  { variant: 'down', label: '下沉淡入 down', category: '位移' },
  { variant: 'left', label: '左滑淡入 left', category: '位移' },
  { variant: 'right', label: '右滑淡入 right', category: '位移' },
  { variant: 'up-left', label: '对角上左 up-left', category: '位移' },
  { variant: 'up-right', label: '对角上右 up-right', category: '位移' },
  { variant: 'zoom-in', label: '弹性放大 zoom-in', category: '透视缩放' },
  { variant: 'zoom-out', label: '聚拢缩小 zoom-out', category: '透视缩放' },
  { variant: 'flip-x', label: '3D 纵轴翻转 flip-x', category: '透视缩放' },
  { variant: 'flip-y', label: '3D 横轴翻转 flip-y', category: '透视缩放' },
  { variant: 'rotate', label: '旋入呈现 rotate', category: '透视缩放' },
  { variant: 'blur', label: '景深去模糊 blur', category: '透视缩放' },
  { variant: 'clip-up', label: '幕布上揭 clip-up', category: '遮罩裁切' },
  { variant: 'clip-down', label: '幕布下揭 clip-down', category: '遮罩裁切' },
  { variant: 'clip-left', label: '幕布左揭 clip-left', category: '遮罩裁切' },
  { variant: 'clip-right', label: '幕布右揭 clip-right', category: '遮罩裁切' },
  { variant: 'mask-up', label: '轨道升起 mask-up', category: '遮罩裁切' },
  { variant: 'shine', label: '极光扫光 shine', category: '光影文字' },
  {
    variant: 'text-chars',
    label: '逐字波浪 text-chars',
    category: '光影文字',
    sampleText: '极光动效逐字呈现',
  },
  {
    variant: 'text-words',
    label: '逐词编排 text-words',
    category: '光影文字',
    sampleText: 'Aurora Motion System Live',
  },
];

const EASING_OPTIONS = [
  { label: '弹性跃出 Spring', value: 'cubic-bezier(0.22, 1.25, 0.36, 1)' },
  { label: '平滑减速 Expo Out', value: 'cubic-bezier(0.16, 1, 0.3, 1)' },
  { label: '标准过渡 Standard', value: 'cubic-bezier(0.2, 0, 0, 1)' },
  { label: '线性等速 Linear', value: 'linear' },
] as const;

/** 动效与物理交互实验室：所有动效与物理能力已原生融入 Card / Button / ScrollArea / List 等基础组件，每节附 React / Vue 3 / Web Components 可直接复制的接入代码。 */
export function MotionStudio() {
  const prefs = useThemePrefs();
  const [duration, setDuration] = useState(720);
  const [distance, setDistance] = useState(40);
  const [stagger, setStagger] = useState(75);
  const [ease, setEase] = useState<string>(EASING_OPTIONS[0].value);
  const [globalEpoch, setGlobalEpoch] = useState(1);
  const [itemEpochs, setItemEpochs] = useState<Record<string, number>>({});
  const [groupOrder, setGroupOrder] = useState<'forward' | 'center' | 'reverse'>('center');
  const [groupEpoch, setGroupEpoch] = useState(1);
  const [statEpoch, setStatEpoch] = useState(1);
  const [scrollItems, setScrollItems] = useState([
    '网关节点 #108 · 延迟 12ms',
    'OKLCH 28 套主题引擎就绪',
    'ScrollArea 内置阻尼下拉刷新激活',
    'Button 内置点击水波纹与扫光生效',
    'Card 内置 3D 光学微倾与聚光灯生效',
  ]);
  const [swipeLog, setSwipeLog] = useState('左右拖拽下方 List.Item 列表项体验内置滑动操作');

  const replayOne = (v: RevealVariant) => {
    setItemEpochs((prev) => ({ ...prev, [v]: (prev[v] ?? 0) + 1 }));
  };

  const replayAll = () => {
    setGlobalEpoch((e) => e + 1);
  };

  const revealCode = {
    react: `import { Reveal, Card } from '@magic-scope/react';

// 1) 包裹任意内容使用 20 种入场动效
<Reveal
  variant="up"
  duration={${duration}}
  distance={${distance}}
  ease="${ease}"
>
  <Card>入场卡片</Card>
</Reveal>

// 2) 或者直接在基础 Card 上开启内置 reveal prop
<Card reveal="zoom-in" spotlight tilt>
  一行代码同时拥有入场 + 聚光灯 + 3D 微倾
</Card>`,
    vue: `<script setup lang="ts">
import { Reveal, Card } from '@magic-scope/vue';
</script>

<template>
  <Reveal variant="up" :duration="${duration}" :distance="${distance}">
    <Card spotlight tilt>Vue 3 动效卡片</Card>
  </Reveal>
</template>`,
    wc: `<ms-reveal variant="up" duration="${duration}" distance="${distance}">
  <ms-card spotlight tilt title="Web Components 动效卡片">
    原生 Custom Element 直接支持动效与光学质感
  </ms-card>
</ms-reveal>`,
  };

  const groupCode = {
    react: `import { RevealGroup, Card, Statistic } from '@magic-scope/react';

<RevealGroup variant="up" order="${groupOrder}" stagger={${stagger}}>
  <Card>STEP 01 · OKLCH 令牌</Card>
  <Card>STEP 02 · 容器查询</Card>
  <Card>STEP 03 · 虚拟万行</Card>
</RevealGroup>

<Statistic title="组件与引擎总数" value={124} suffix="个" animateOnMount />`,
    vue: `<script setup lang="ts">
import { Reveal, Card, Statistic } from '@magic-scope/vue';
</script>

<template>
  <Reveal variant="up" :stagger="${stagger}">
    <Card>错峰入场卡片</Card>
  </Reveal>
  <Statistic title="组件与引擎总数" :value="124" suffix="个" />
</template>`,
    wc: `<ms-reveal variant="up" stagger="${stagger}">
  <ms-card title="STEP 01">错峰入场内容</ms-card>
</ms-reveal>
<ms-statistic title="组件与引擎总数" value="124" suffix="个"></ms-statistic>`,
  };

  const opticalCode = {
    react: `import { Card, Button } from '@magic-scope/react';

// 动效与光学能力已直接融入基础组件，开箱即用：
<Card variant="elevated" tone="primary" interactive spotlight tilt>
  <h3>移动鼠标感受 3D 光学微倾 + 指针聚光灯</h3>
  <Button shine ripple>带悬停扫光与点击水波纹的按钮</Button>
</Card>`,
    vue: `<script setup lang="ts">
import { Card, Button } from '@magic-scope/vue';
</script>

<template>
  <Card variant="elevated" tone="primary" interactive spotlight tilt>
    <Button shine ripple>带扫光与点击水波纹</Button>
  </Card>
</template>`,
    wc: `<ms-card variant="elevated" tone="primary" interactive spotlight tilt title="光学微倾卡片">
  <ms-button shine ripple>带扫光与点击水波纹</ms-button>
</ms-card>`,
  };

  const scrollSwipeCode = {
    react: `import { ScrollArea, List } from '@magic-scope/react';

// 1) 基础 ScrollArea 直接内置下拉刷新 (onRefresh) + 上拉加载更多 (onLoadMore)
<ScrollArea
  style={{ blockSize: 220 }}
  onRefresh={async () => await fetchLatest()}
  hasMore={items.length < 20}
  onLoadMore={async () => await loadNextPage()}
>
  {items.map((item) => <div key={item}>{item}</div>)}
</ScrollArea>

// 2) 基础 List.Item 直接内置左右滑动操作栏
<List marker="none">
  <List.Item
    leftActions={[{ key: 'pin', label: '置顶', tone: 'primary' }]}
    rightActions={[{ key: 'delete', label: '删除', tone: 'danger' }]}
    onSwipeAction={(key) => console.log('触发滑动动作:', key)}
  >
    告警事件 #INC-4092 · 向左/右滑动体验阻尼吸附
  </List.Item>
</List>`,
    vue: `<script setup lang="ts">
import { PullToRefresh, InfiniteScroll, SwipeAction } from '@magic-scope/vue';
</script>

<template>
  <PullToRefresh :on-refresh="fetchLatest">
    <InfiniteScroll :has-more="hasMore" :on-load-more="loadNext">
      <SwipeAction :right-actions="[{ key: 'del', label: '删除', tone: 'danger' }]">
        <div>滑动条目</div>
      </SwipeAction>
    </InfiniteScroll>
  </PullToRefresh>
</template>`,
    wc: `<ms-pull-to-refresh hint="下拉刷新最新数据"></ms-pull-to-refresh>
<ms-infinite-scroll total="20" page-size="5"></ms-infinite-scroll>
<ms-swipe-action label="← 左滑操作"></ms-swipe-action>`,
  };

  return (
    <article className="sc-view sc-motion-studio">
      <header className="sc-studio-hero">
        <div className="sc-studio-hero__badge">
          <span className="sc-studio-hero__dot" aria-hidden="true" />
          原生融入基础组件 · Card / Button / ScrollArea / List / Reveal
        </div>
        <h1 className="sc-studio-hero__title">
          动效与物理交互总览
          <span className="sc-studio-hero__accent"> · 所见即所得，三框架代码直接复制</span>
        </h1>
        <p className="sc-studio-hero__desc">
          所有 3D 光学微倾、指针聚光灯、按钮水波纹与扫光、下拉刷新、上拉加载与滑动操作均已直接融入{' '}
          <code>Card</code>、<code>Button</code>、<code>ScrollArea</code>、<code>List</code>{' '}
          等基础组件，统一受全局 <code>data-ms-motion</code> / <code>data-ms-fx</code>{' '}
          调制，下方每节均提供 React / Vue 3 / Web Components 接入代码。
        </p>

        <div className="sc-motion-hero-actions">
          <Button shine onClick={replayAll}>
            ▶ 全部重播 20 种动效
          </Button>
          <Button
            variant="outline"
            onClick={(e) => {
              const next = prefs.scheme === 'dark' ? 'light' : 'dark';
              withViewTransition(() => setPrefs({ scheme: next }), {
                x: e.clientX,
                y: e.clientY,
              });
            }}
          >
            ◎ 从鼠标处触发圆形波纹切换{prefs.scheme === 'dark' ? '亮色' : '暗色'}
          </Button>
          <fieldset className="sc-seg2" aria-label="全局动效档位">
            <span className="sc-gallery__diallabel">全局动效</span>
            {(
              [
                ['full', '全速 1x'],
                ['subtle', '克制 0.5x'],
                ['off', '关闭 0x'],
              ] as [Tri, string][]
            ).map(([val, lab]) => (
              <button
                key={val}
                type="button"
                className="sc-seg2__btn"
                data-active={prefs.motion === val ? '' : undefined}
                onClick={() => {
                  setPrefs({ motion: val });
                  setGlobalEpoch((e) => e + 1);
                }}
              >
                {lab}
              </button>
            ))}
          </fieldset>
        </div>
      </header>

      <section className="sc-section">
        <div className="sc-section__head">
          <h2 className="sc-h2">1. 20 种 Reveal 入场动效与实时曲线参数</h2>
          <Button size="sm" variant="outline" onClick={replayAll}>
            ↻ 同步重播全部卡片
          </Button>
        </div>

        <div className="sc-motion-controls">
          <div className="sc-motion-ctrl">
            <div className="sc-motion-ctrl__top">
              <span>时长 Duration</span>
              <code>{duration}ms</code>
            </div>
            <Slider
              min={220}
              max={1500}
              step={40}
              value={duration}
              onValueChange={(v) => setDuration(v)}
              aria-label="动效时长"
            />
          </div>

          <div className="sc-motion-ctrl">
            <div className="sc-motion-ctrl__top">
              <span>位移幅度 Distance</span>
              <code>{distance}px</code>
            </div>
            <Slider
              min={12}
              max={84}
              step={4}
              value={distance}
              onValueChange={(v) => setDistance(v)}
              aria-label="位移幅度"
            />
          </div>

          <div className="sc-motion-ctrl">
            <div className="sc-motion-ctrl__top">
              <span>错峰步长 Stagger</span>
              <code>{stagger}ms</code>
            </div>
            <Slider
              min={25}
              max={150}
              step={5}
              value={stagger}
              onValueChange={(v) => setStagger(v)}
              aria-label="错峰步长"
            />
          </div>

          <div className="sc-motion-ctrl">
            <div className="sc-motion-ctrl__top">
              <span>缓动曲线 Easing</span>
            </div>
            <div className="sc-motion-eases">
              {EASING_OPTIONS.map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  className="sc-seg2__btn"
                  data-active={ease === opt.value ? '' : undefined}
                  onClick={() => {
                    setEase(opt.value);
                    setGlobalEpoch((e) => e + 1);
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="sc-motion-grid">
          {MOTION_DEMOS.map((demo) => {
            const key = `${demo.variant}-${globalEpoch}-${itemEpochs[demo.variant] ?? 0}`;
            return (
              <div key={demo.variant} className="sc-motion-card">
                <div className="sc-motion-card__head">
                  <div>
                    <span className="sc-motion-card__cat">{demo.category}</span>
                    <strong className="sc-motion-card__label">{demo.label}</strong>
                  </div>
                  <button
                    type="button"
                    className="sc-motion-replay"
                    onClick={() => replayOne(demo.variant)}
                  >
                    ▶ 重播
                  </button>
                </div>
                <div className="sc-motion-card__stage">
                  <Reveal
                    key={key}
                    variant={demo.variant}
                    trigger="mount"
                    duration={duration}
                    distance={distance}
                    stagger={stagger}
                    ease={ease}
                  >
                    {demo.sampleText ? (
                      demo.sampleText
                    ) : (
                      <div className="sc-motion-pill">
                        <span>✦</span>
                        <span>{demo.variant}</span>
                      </div>
                    )}
                  </Reveal>
                </div>
              </div>
            );
          })}
        </div>

        <div className="sc-motion-code">
          <CodeBlock sources={revealCode} defaultOpen />
        </div>
      </section>

      <section className="sc-section">
        <div className="sc-section__head">
          <h2 className="sc-h2">2. 波浪错峰编排 RevealGroup & 数字递增动效</h2>
          <div className="sc-section__tools">
            <fieldset className="sc-seg2" aria-label="波浪方向">
              {(
                [
                  ['forward', '顺序 →'],
                  ['center', '中心扩散 ↔'],
                  ['reverse', '倒序 ←'],
                ] as const
              ).map(([ord, lab]) => (
                <button
                  key={ord}
                  type="button"
                  className="sc-seg2__btn"
                  data-active={groupOrder === ord ? '' : undefined}
                  onClick={() => {
                    setGroupOrder(ord);
                    setGroupEpoch((e) => e + 1);
                  }}
                >
                  {lab}
                </button>
              ))}
            </fieldset>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setGroupEpoch((e) => e + 1);
                setStatEpoch((e) => e + 1);
              }}
            >
              ▶ 重播波浪与计数
            </Button>
          </div>
        </div>

        <RevealGroup
          key={`grp-${groupOrder}-${groupEpoch}`}
          variant="up"
          trigger="mount"
          order={groupOrder}
          stagger={stagger}
          className="sc-wave-grid"
        >
          {['OKLCH 令牌', '容器查询', '虚拟万行', 'DAG 拓扑', 'OPFS 磁盘', 'WebGPU 算力'].map(
            (item, idx) => (
              <Card key={item} variant="elevated" spotlight>
                <span className="sc-motion-card__cat">STEP 0{idx + 1}</span>
                <strong>{item}</strong>
              </Card>
            ),
          )}
        </RevealGroup>

        <div key={`stat-${statEpoch}`} className="sc-motion-stats">
          <Card variant="outline">
            <Statistic title="组件与引擎总数" value={124} suffix="个" animateOnMount />
          </Card>
          <Card variant="outline">
            <Statistic title="OKLCH 预设主题" value={28} suffix="套" animateOnMount />
          </Card>
          <Card variant="outline">
            <Statistic title="帧率目标" value={120} suffix="FPS" animateOnMount />
          </Card>
        </div>

        <div className="sc-motion-code">
          <CodeBlock sources={groupCode} />
        </div>
      </section>

      <section className="sc-section">
        <div className="sc-section__head">
          <h2 className="sc-h2">3. 基础 Card 光学微倾 & 聚光灯 + Button 水波纹与扫光</h2>
        </div>
        <div className="sc-tilt-grid">
          <Card variant="elevated" tone="primary" interactive spotlight tilt>
            <div style={{ display: 'grid', gap: '0.6rem', position: 'relative', zIndex: 1 }}>
              <Badge tone="primary" variant="subtle">
                Card spotlight + tilt
              </Badge>
              <h3 className="sc-tilt-card__title">基础 Card 原生支持 3D 微倾</h3>
              <p className="sc-tilt-card__desc">
                无需手写容器坐标和径向光晕，给 <code>&lt;Card spotlight tilt&gt;</code> 传两个 prop
                即可直接拥有极光聚光灯与 3D 光学微倾。
              </p>
              <div>
                <Button size="sm" shine>
                  点击体验水波纹 + 扫光
                </Button>
              </div>
            </div>
          </Card>

          <Card variant="elevated" tone="accent" interactive spotlight tilt>
            <div style={{ display: 'grid', gap: '0.6rem', position: 'relative', zIndex: 1 }}>
              <Badge tone="accent" variant="subtle">
                Button ripple + shine
              </Badge>
              <h3 className="sc-tilt-card__title">零额外 DOM 合成层渲染</h3>
              <p className="sc-tilt-card__desc">
                水波纹与扫光全部用 CSS 伪元素 <code>::before / ::after</code> 驱动，React / Vue 3 /
                Web Components 三框架行为完全一致。
              </p>
              <div>
                <Button size="sm" tone="accent" shine>
                  悬停看斜向扫光
                </Button>
              </div>
            </div>
          </Card>

          <Card variant="elevated" tone="success" interactive spotlight tilt>
            <div style={{ display: 'grid', gap: '0.6rem', position: 'relative', zIndex: 1 }}>
              <Badge tone="success" variant="subtle">
                ACCESSIBILITY FIRST
              </Badge>
              <h3 className="sc-tilt-card__title">统一遵循无障碍总闸</h3>
              <p className="sc-tilt-card__desc">
                自动响应系统 <code>prefers-reduced-motion</code> 与顶栏 <code>动效 / 光影</code>{' '}
                开关，关断后瞬间归零不产生眩晕。
              </p>
              <div>
                <Button size="sm" tone="success" variant="soft">
                  柔色水波纹反馈
                </Button>
              </div>
            </div>
          </Card>
        </div>

        <div className="sc-motion-code">
          <CodeBlock sources={opticalCode} defaultOpen />
        </div>
      </section>

      <section className="sc-section">
        <div className="sc-section__head">
          <h2 className="sc-h2">
            4. 基础 ScrollArea（下拉刷新 + 上拉加载）& List.Item（滑动操作）
          </h2>
        </div>
        <div className="sc-physics-grid">
          <ScrollArea
            style={{
              blockSize: '260px',
              border: '1px solid var(--ms-color-border)',
              borderRadius: 'var(--ms-radius-lg)',
              background: 'var(--ms-color-surface)',
            }}
            refreshHint="向下拖拽或点击右侧刷新"
            onRefresh={async () => {
              await new Promise((r) => setTimeout(r, 380));
              setScrollItems((prev) => [
                `新鲜同步快照 · ${new Date().toLocaleTimeString()}`,
                ...prev,
              ]);
            }}
            hasMore={scrollItems.length < 15}
            onLoadMore={async () => {
              await new Promise((r) => setTimeout(r, 350));
              setScrollItems((prev) => [
                ...prev,
                `历史归档记录 #${prev.length + 1}`,
                `历史归档记录 #${prev.length + 2}`,
              ]);
            }}
          >
            <div style={{ display: 'grid', gap: '0.5rem', padding: '0.75rem' }}>
              {scrollItems.map((line) => (
                <div key={line} className="sc-physics-item">
                  {line}
                </div>
              ))}
            </div>
          </ScrollArea>

          <div className="sc-physics-swipe-box">
            <p className="ms-browser-sub">{swipeLog}</p>
            <List marker="none" spacing="sm">
              <List.Item
                leftActions={[{ key: 'pin', label: '置顶', tone: 'primary' }]}
                rightActions={[
                  { key: 'mute', label: '静默', tone: 'warning' },
                  { key: 'delete', label: '删除', tone: 'danger' },
                ]}
                onSwipeAction={(key) =>
                  setSwipeLog(
                    `List.Item 触发滑动动作：${key}（${new Date().toLocaleTimeString()}）`,
                  )
                }
              >
                <div>
                  <strong>告警事件 #INC-4092 · 亚太边缘延迟波动</strong>
                  <p className="ms-browser-sub">
                    ← 按住向左拖出「静默 / 删除」，向右拖出「置顶」 →
                  </p>
                </div>
              </List.Item>
              <List.Item
                leftActions={[{ key: 'star', label: '收藏', tone: 'success' }]}
                rightActions={[{ key: 'archive', label: '归档', tone: 'primary' }]}
                onSwipeAction={(key) =>
                  setSwipeLog(
                    `List.Item 触发滑动动作：${key}（${new Date().toLocaleTimeString()}）`,
                  )
                }
              >
                <div>
                  <strong>发布单 #REL-2026.12 · 极光引擎 v0.4.0</strong>
                  <p className="ms-browser-sub">← 左右拖拽即可体验橡皮筋阻尼与自动吸附 →</p>
                </div>
              </List.Item>
            </List>
          </div>
        </div>

        <div className="sc-motion-code">
          <CodeBlock sources={scrollSwipeCode} defaultOpen />
        </div>
      </section>
    </article>
  );
}

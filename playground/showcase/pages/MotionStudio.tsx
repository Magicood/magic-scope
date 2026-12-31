import {
  SPRING_PRESETS,
  type SpringState,
  sampleSpringCurve,
  springToCssLinear,
  stepSpringRK4,
} from '@magic-scope/core';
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
import * as MsVue from '@magic-scope/vue';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createApp, defineComponent, h, ref } from 'vue';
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

const MORPH_CARDS = [
  {
    id: 'aurora-oklch',
    tag: 'COLOR SCIENCE',
    title: 'OKLCH 28 套感知均匀色域',
    metric: '14 家族 · 28 预设',
    desc: '按亮度和色度均匀派生，保证明暗双模与所有组件对比度稳定通过 WCAG AA/AAA。',
  },
  {
    id: 'rk4-spring',
    tag: 'RK4 PHYSICS',
    title: '四阶龙格-库塔弹簧物理引擎',
    metric: '120 FPS · CSS linear()',
    desc: '从真实物理刚度/阻尼/质量实时求解位移，并可一键编译为浏览器原生 CSS linear() 缓动。',
  },
  {
    id: 'tri-framework',
    tag: 'MULTI FRAMEWORK',
    title: '三框架零偏差同源内核',
    metric: 'React · Vue 3 · WC',
    desc: '94 基础组件 + 22 复合场景 + 26 浏览器能力组件共享同一套无头状态机与 CSS 契约。',
  },
] as const;

function VuePhysicsSandbox() {
  const hostRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const Panel = defineComponent({
      name: 'VueMotionPhysicsSandbox',
      setup() {
        const items = ref([
          'Vue 3 节点 #108 · 延迟 11ms',
          'ScrollArea 内置阻尼下拉刷新激活',
          '滚到底部自动触发上拉加载更多',
          'Button / Card 光学微倾同步生效',
          '原生无头引擎驱动，零外部依赖',
        ]);
        const loading = ref(false);
        const swipeLog = ref('左右拖拽下方 Vue 3 List 列表项体验内置滑动操作');
        return () =>
          h('div', { class: 'sc-physics-grid' }, [
            h(
              MsVue.ScrollArea,
              {
                maxHeight: '250px',
                style: {
                  border: '1px solid var(--ms-color-border)',
                  borderRadius: 'var(--ms-radius-lg)',
                  background: 'var(--ms-color-surface)',
                },
                onRefresh: async () => {
                  await new Promise((r) => setTimeout(r, 340));
                  items.value = [
                    `Vue 3 新鲜同步 · ${new Date().toLocaleTimeString()}`,
                    ...items.value.slice(0, 12),
                  ];
                },
                hasMore: items.value.length < 15,
                loadingMore: loading.value,
                onLoadMore: async () => {
                  loading.value = true;
                  await new Promise((r) => setTimeout(r, 320));
                  const s = items.value.length + 1;
                  items.value = [
                    ...items.value,
                    `Vue 3 历史归档 #${s}`,
                    `Vue 3 历史归档 #${s + 1}`,
                  ].slice(0, 15);
                  loading.value = false;
                },
              },
              () =>
                h(
                  'div',
                  { class: 'ms-feed-list', style: { padding: '0.75rem' } },
                  items.value.map((line) => h('div', { key: line, class: 'ms-feed-item' }, line)),
                ),
            ),
            h('div', { class: 'sc-physics-swipe-box' }, [
              h('p', { class: 'ms-browser-sub' }, swipeLog.value),
              h(MsVue.List, {
                items: [
                  '告警事件 #INC-4092 · 亚太边缘延迟波动（Vue 3）',
                  '发布单 #REL-2026.12 · 极光引擎 v0.4.0（Vue 3）',
                ],
                leftActions: [{ key: 'pin', label: '置顶', tone: 'primary' }],
                rightActions: [
                  { key: 'mute', label: '静默', tone: 'warning' },
                  { key: 'delete', label: '删除', tone: 'danger' },
                ],
                onSwipeAction: (key: string) => {
                  swipeLog.value = `Vue 3 List 触发滑动动作：${key}（${new Date().toLocaleTimeString()}）`;
                },
              }),
            ]),
          ]);
      },
    });
    const app = createApp(Panel);
    app.mount(el);
    return () => {
      app.unmount();
      el.innerHTML = '';
    };
  }, []);
  return <div ref={hostRef} />;
}

function WcPhysicsSandbox() {
  const hostRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    el.innerHTML = `
      <div class="sc-physics-grid">
        <ms-scroll-area refreshable infinite max-height="250px"></ms-scroll-area>
        <div class="sc-physics-swipe-box">
          <p class="ms-browser-sub">左右拖拽下方原生 &lt;ms-list swipeable&gt; 列表项体验阻尼吸附</p>
          <ms-list swipeable items='["告警事件 #INC-4092 · 亚太边缘延迟波动（WC）","发布单 #REL-2026.12 · 极光引擎 v0.4.0（WC）"]'></ms-list>
        </div>
      </div>
    `;
    return () => {
      el.innerHTML = '';
    };
  }, []);
  return <div ref={hostRef} />;
}

/** 动效与物理交互实验室：RK4 实时弹簧模拟器 + View Transitions 变形 + 20 种 Reveal 级联 + 基础组件光学微倾/水波纹 + 三框架下拉刷新/上拉加载/滑动操作。 */
export function MotionStudio() {
  const prefs = useThemePrefs();
  const [stiffness, setStiffness] = useState(320);
  const [damping, setDamping] = useState(16);
  const [mass, setMass] = useState(1);
  const [targetPct, setTargetPct] = useState(78);
  const [puckPct, setPuckPct] = useState(78);
  const puckStateRef = useRef<SpringState>({ position: 78, velocity: 0 });
  const trackRef = useRef<HTMLDivElement | null>(null);
  const draggingPuckRef = useRef(false);

  const [duration, setDuration] = useState(720);
  const [distance, setDistance] = useState(40);
  const [stagger, setStagger] = useState(75);
  const [ease, setEase] = useState<string>(EASING_OPTIONS[0].value);
  const [globalEpoch, setGlobalEpoch] = useState(1);
  const [itemEpochs, setItemEpochs] = useState<Record<string, number>>({});
  const [groupOrder, setGroupOrder] = useState<'forward' | 'center' | 'reverse'>('center');
  const [groupEpoch, setGroupEpoch] = useState(1);
  const [statEpoch, setStatEpoch] = useState(1);
  const [activeMorphId, setActiveMorphId] = useState<string>(MORPH_CARDS[0].id);
  const [physicsFw, setPhysicsFw] = useState<'react' | 'vue' | 'wc'>('react');

  const [scrollItems, setScrollItems] = useState([
    '网关节点 #108 · 延迟 12ms',
    'OKLCH 28 套主题引擎就绪',
    'ScrollArea 内置阻尼下拉刷新激活',
    'Button 内置点击水波纹与扫光生效',
    'Card 内置 3D 光学微倾与聚光灯生效',
  ]);
  const [swipeLog, setSwipeLog] = useState('左右拖拽下方 List.Item 列表项体验内置滑动操作');

  // RK4 实时驱动弹簧滑块动画循环
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000);
      last = now;
      if (!draggingPuckRef.current) {
        const next = stepSpringRK4(
          puckStateRef.current,
          targetPct,
          { stiffness, damping, mass },
          dt,
        );
        puckStateRef.current = next;
        setPuckPct(next.position);
        if (Math.abs(targetPct - next.position) > 0.04 || Math.abs(next.velocity) > 0.08) {
          raf = requestAnimationFrame(tick);
        } else {
          puckStateRef.current = { position: targetPct, velocity: 0 };
          setPuckPct(targetPct);
        }
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [damping, mass, stiffness, targetPct]);

  const springCurve = useMemo(
    () => sampleSpringCurve({ stiffness, damping, mass }, 48),
    [stiffness, damping, mass],
  );
  const springCss = useMemo(
    () => springToCssLinear({ stiffness, damping, mass }, 20),
    [stiffness, damping, mass],
  );

  const svgPath = useMemo(() => {
    const w = 320;
    const ht = 110;
    const pts = springCurve.points.map((v, i) => {
      const x = (i / (springCurve.points.length - 1)) * w;
      const y = ht - 18 - v * 68;
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    });
    return pts.join(' ');
  }, [springCurve.points]);

  const launchSpring = (nextTarget: number) => {
    puckStateRef.current = {
      position: puckStateRef.current.position,
      velocity: nextTarget > puckStateRef.current.position ? 120 : -120,
    };
    setTargetPct(nextTarget);
  };

  const replayOne = (v: RevealVariant) => {
    setItemEpochs((prev) => ({ ...prev, [v]: (prev[v] ?? 0) + 1 }));
  };

  const replayAll = () => {
    setGlobalEpoch((e) => e + 1);
  };

  const springCode = {
    react: `import { springToCssLinear, stepSpringRK4 } from '@magic-scope/core';

// 1) 一键把当前弹簧参数编译为原生 CSS linear() 过渡：
const { cssTransition } = springToCssLinear({
  stiffness: ${stiffness},
  damping: ${damping},
  mass: ${mass},
});
// → "${springCss.cssTransition}"

// 2) 或在 requestAnimationFrame 中实时 RK4 物理步进：
state = stepSpringRK4(state, target, { stiffness: ${stiffness}, damping: ${damping}, mass: ${mass} }, dt);`,
    vue: `<script setup lang="ts">
import { springToCssLinear } from '@magic-scope/core';
const spring = springToCssLinear({ stiffness: ${stiffness}, damping: ${damping}, mass: ${mass} });
</script>

<template>
  <div :style="{ transition: spring.cssTransition }">弹性过渡元素</div>
</template>`,
    wc: `<script type="module">
import { springToCssLinear } from '@magic-scope/core';
const { cssTransition } = springToCssLinear({ stiffness: ${stiffness}, damping: ${damping}, mass: ${mass} });
document.querySelector('.box').style.transition = cssTransition;
</script>`,
  };

  const revealCode = {
    react: `import { Reveal, Card } from '@magic-scope/react';

<Reveal variant="up" duration={${duration}} distance={${distance}} ease="${ease}">
  <Card spotlight tilt>一行代码拥有入场 + 聚光灯 + 3D 微倾</Card>
</Reveal>`,
    vue: `<script setup lang="ts">
import { Reveal, Card } from '@magic-scope/vue';
</script>

<template>
  <Reveal variant="up" :duration="${duration}" :distance="${distance}">
    <Card spotlight tilt>Vue 3 动效卡片</Card>
  </Reveal>
</template>`,
    wc: `<ms-reveal variant="up" duration="${duration}" distance="${distance}">
  <ms-card spotlight tilt title="Web Components 动效卡片">原生自定义元素动效</ms-card>
</ms-reveal>`,
  };

  const opticalCode = {
    react: `import { Card, Button } from '@magic-scope/react';

<Card variant="elevated" tone="primary" interactive spotlight tilt>
  <h3>双层聚光灯 + 高光棱边 + 3D 光学微倾</h3>
  <Button shine ripple>点击看水波纹 · 悬停看镜面扫光</Button>
</Card>`,
    vue: `<script setup lang="ts">
import { Card, Button } from '@magic-scope/vue';
</script>

<template>
  <Card variant="elevated" tone="primary" interactive spotlight tilt>
    <Button shine ripple>点击看水波纹 · 悬停看扫光</Button>
  </Card>
</template>`,
    wc: `<ms-card variant="elevated" tone="primary" interactive spotlight tilt title="光学微倾卡片">
  <ms-button shine ripple>点击看水波纹 · 悬停看扫光</ms-button>
</ms-card>`,
  };

  const scrollSwipeCode = {
    react: `import { ScrollArea, List } from '@magic-scope/react';

<ScrollArea
  style={{ blockSize: 250 }}
  onRefresh={async () => await fetchLatest()}
  hasMore={items.length < 20}
  onLoadMore={async () => await loadNextPage()}
>
  {items.map((item) => <div key={item}>{item}</div>)}
</ScrollArea>

<List marker="none">
  <List.Item
    leftActions={[{ key: 'pin', label: '置顶', tone: 'primary' }]}
    rightActions={[{ key: 'delete', label: '删除', tone: 'danger' }]}
    onSwipeAction={(key) => console.log(key)}
  >
    告警事件 #INC-4092 · 左右滑动体验阻尼吸附
  </List.Item>
</List>`,
    vue: `<script setup lang="ts">
import { ScrollArea, List } from '@magic-scope/vue';
</script>

<template>
  <ScrollArea max-height="250px" :on-refresh="fetchLatest" :has-more="hasMore" :on-load-more="loadNext">
    <div v-for="item in items" :key="item" class="ms-feed-item">{{ item }}</div>
  </ScrollArea>
  <List :items="rows" :left-actions="[{ key: 'pin', label: '置顶', tone: 'primary' }]" :right-actions="[{ key: 'delete', label: '删除', tone: 'danger' }]" />
</template>`,
    wc: `<ms-scroll-area refreshable infinite max-height="250px"></ms-scroll-area>
<ms-list swipeable items='["告警事件 #INC-4092","发布单 #REL-2026.12"]'></ms-list>`,
  };

  return (
    <article className="sc-view sc-motion-studio">
      <header className="sc-studio-hero">
        <div className="sc-studio-hero__badge">
          <span className="sc-studio-hero__dot" aria-hidden="true" />
          RK4 物理弹簧引擎 · View Transitions · 光学微倾 · 三框架同步
        </div>
        <h1 className="sc-studio-hero__title">
          动效与物理交互实验室
          <span className="sc-studio-hero__accent"> · 真实物理手感，三框架同源可复制</span>
        </h1>
        <p className="sc-studio-hero__desc">
          自研四阶龙格-库塔弹簧物理引擎（可直接编译为原生 CSS <code>linear()</code>
          ）、双层聚光灯高光棱边、3D 光学微倾、按钮水波纹扫光与手势阻尼全部内置在基础组件中，受全局{' '}
          <code>data-ms-motion</code> / <code>data-ms-fx</code> 统一调制。
        </p>

        <div className="sc-motion-hero-actions">
          <Button shine onClick={replayAll}>
            ▶ 级联重播 20 种入场动效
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
            ◎ 从鼠标处圆形波纹切换{prefs.scheme === 'dark' ? '亮色' : '暗色'}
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

      {/* 1. 实时 RK4 弹簧物理模拟器 */}
      <section className="sc-section">
        <div className="sc-section__head">
          <h2 className="sc-h2">1. 实时 RK4 弹簧物理模拟器 & CSS linear() 编译器</h2>
          <div className="sc-section__tools">
            {SPRING_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className="sc-seg2__btn"
                data-active={
                  stiffness === p.stiffness && damping === p.damping && mass === p.mass
                    ? ''
                    : undefined
                }
                onClick={() => {
                  setStiffness(p.stiffness);
                  setDamping(p.damping);
                  setMass(p.mass);
                  launchSpring(targetPct > 50 ? 18 : 82);
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="sc-spring-lab">
          <div className="sc-spring-lab__controls">
            <div className="sc-motion-ctrl">
              <div className="sc-motion-ctrl__top">
                <span>刚度 Stiffness (k)</span>
                <code>{stiffness}</code>
              </div>
              <Slider
                min={80}
                max={500}
                step={10}
                value={stiffness}
                onValueChange={setStiffness}
                aria-label="弹簧刚度"
              />
            </div>
            <div className="sc-motion-ctrl">
              <div className="sc-motion-ctrl__top">
                <span>阻尼 Damping (c)</span>
                <code>{damping}</code>
              </div>
              <Slider
                min={6}
                max={42}
                step={1}
                value={damping}
                onValueChange={setDamping}
                aria-label="弹簧阻尼"
              />
            </div>
            <div className="sc-motion-ctrl">
              <div className="sc-motion-ctrl__top">
                <span>质量 Mass (m)</span>
                <code>{mass.toFixed(1)} kg</code>
              </div>
              <Slider
                min={0.5}
                max={3}
                step={0.1}
                value={mass}
                onValueChange={setMass}
                aria-label="质量"
              />
            </div>
            <div className="sc-spring-lab__stats">
              <Badge tone="primary" variant="subtle">
                收敛时长 {springCurve.durationMs}ms
              </Badge>
              <Badge tone="accent" variant="subtle">
                最大过冲 +{springCurve.maxOvershoot}%
              </Badge>
            </div>
          </div>

          <div className="sc-spring-lab__stage">
            <div className="sc-spring-lab__curve-box">
              <svg
                viewBox="0 0 320 110"
                className="sc-spring-lab__svg"
                role="img"
                aria-label="RK4 弹簧位移响应曲线"
              >
                <line
                  x1="0"
                  y1="24"
                  x2="320"
                  y2="24"
                  stroke="var(--ms-color-border-strong)"
                  strokeDasharray="4 4"
                />
                <path
                  d={svgPath}
                  fill="none"
                  stroke="var(--ms-color-primary)"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
              </svg>
              <span className="ms-browser-sub">
                目标平衡线（虚线）与实时过冲振荡曲线 · 点击下方轨道任意位置或拖拽滑块释放体验弹跳
              </span>
            </div>

            <div
              ref={trackRef}
              className="sc-spring-track"
              onPointerDown={(e) => {
                const rect = trackRef.current?.getBoundingClientRect();
                if (!rect) return;
                const pct = Math.max(8, Math.min(92, ((e.clientX - rect.left) / rect.width) * 100));
                draggingPuckRef.current = true;
                puckStateRef.current = { position: pct, velocity: 0 };
                setPuckPct(pct);
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                  /* noop */
                }
              }}
              onPointerMove={(e) => {
                if (!draggingPuckRef.current) return;
                const rect = trackRef.current?.getBoundingClientRect();
                if (!rect) return;
                const pct = Math.max(8, Math.min(92, ((e.clientX - rect.left) / rect.width) * 100));
                const vel = (pct - puckStateRef.current.position) * 35;
                puckStateRef.current = { position: pct, velocity: vel };
                setPuckPct(pct);
              }}
              onPointerUp={(e) => {
                if (!draggingPuckRef.current) return;
                draggingPuckRef.current = false;
                const rect = trackRef.current?.getBoundingClientRect();
                if (!rect) return;
                const pct = Math.max(8, Math.min(92, ((e.clientX - rect.left) / rect.width) * 100));
                setTargetPct(pct);
              }}
            >
              <div
                className="sc-spring-track__target"
                style={{ insetInlineStart: `${targetPct}%` }}
              />
              <div
                className="sc-spring-track__puck"
                style={{ insetInlineStart: `${Math.max(4, Math.min(96, puckPct))}%` }}
              >
                ✦
              </div>
            </div>

            <div className="sc-spring-lab__btns">
              <Button size="sm" variant="outline" onClick={() => launchSpring(16)}>
                ← 弹向左侧
              </Button>
              <Button size="sm" shine onClick={() => launchSpring(targetPct > 50 ? 18 : 82)}>
                ⚡ 来回发射测试
              </Button>
              <Button size="sm" variant="outline" onClick={() => launchSpring(84)}>
                弹向右侧 →
              </Button>
            </div>
          </div>
        </div>

        <div className="sc-motion-code">
          <CodeBlock sources={springCode} defaultOpen />
        </div>
      </section>

      {/* 2. 20 种 Reveal 入场动效与级联波浪 */}
      <section className="sc-section">
        <div className="sc-section__head">
          <h2 className="sc-h2">2. 20 种 Reveal 入场动效与实时曲线参数</h2>
          <Button size="sm" variant="outline" onClick={replayAll}>
            ↻ 级联重播全部 20 项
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
              min={16}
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
          {MOTION_DEMOS.map((demo, idx) => {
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
                    delay={itemEpochs[demo.variant] ? 0 : idx * 28}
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
          <CodeBlock sources={revealCode} />
        </div>
      </section>

      {/* 3. 波浪错峰编排 + View Transition 布局变形 */}
      <section className="sc-section">
        <div className="sc-section__head">
          <h2 className="sc-h2">3. 波浪错峰 RevealGroup & View Transition 布局变形</h2>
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

        <div className="sc-morph-grid">
          {MORPH_CARDS.map((card) => {
            const expanded = activeMorphId === card.id;
            return (
              <Card
                key={card.id}
                variant="elevated"
                tone={expanded ? 'primary' : 'neutral'}
                interactive
                spotlight
                className={expanded ? 'sc-morph-card sc-morph-card--expanded' : 'sc-morph-card'}
                onClick={() =>
                  withViewTransition(() => {
                    setActiveMorphId(card.id);
                  })
                }
              >
                <span className="sc-motion-card__cat">{card.tag}</span>
                <h3 className="sc-tilt-card__title">{card.title}</h3>
                <Badge tone={expanded ? 'primary' : 'neutral'} variant="subtle">
                  {card.metric}
                </Badge>
                <p className="sc-tilt-card__desc">{card.desc}</p>
              </Card>
            );
          })}
        </div>

        <div key={`stat-${statEpoch}`} className="sc-motion-stats">
          <Card variant="outline">
            <Statistic title="三框架对齐组件" value={137} suffix="个" animateOnMount />
          </Card>
          <Card variant="outline">
            <Statistic title="OKLCH 预设主题" value={28} suffix="套" animateOnMount />
          </Card>
          <Card variant="outline">
            <Statistic title="物理求解帧率" value={120} suffix="FPS" animateOnMount />
          </Card>
        </div>
      </section>

      {/* 4. 基础 Card 3D 光学微倾 & 双层聚光灯棱边 + Button 水波纹与扫光 */}
      <section className="sc-section">
        <div className="sc-section__head">
          <h2 className="sc-h2">4. 基础 Card 3D 光学微倾 & 高光棱边 + Button 水波纹扫光</h2>
        </div>
        <div className="sc-tilt-grid">
          <Card variant="elevated" tone="primary" interactive spotlight tilt>
            <div style={{ display: 'grid', gap: '0.6rem' }}>
              <Badge tone="primary" variant="subtle">
                Card spotlight + tilt
              </Badge>
              <h3 className="sc-tilt-card__title">双层聚光灯 + 3D 实时跟随</h3>
              <p className="sc-tilt-card__desc">
                悬停移动指针即可同时驱动内层径向光晕、1px 跟随高光棱边与 65ms 低延迟 3D
                微倾，离开后弹簧回正。
              </p>
              <div>
                <Button size="sm" shine>
                  点击体验水波纹 + 扫光
                </Button>
              </div>
            </div>
          </Card>

          <Card variant="elevated" tone="accent" interactive spotlight tilt>
            <div style={{ display: 'grid', gap: '0.6rem' }}>
              <Badge tone="accent" variant="subtle">
                Button ripple + shine
              </Badge>
              <h3 className="sc-tilt-card__title">零额外 DOM 合成层渲染</h3>
              <p className="sc-tilt-card__desc">
                按钮按压 0.965x 弹性下陷、点击落点扩散水波纹与双道镜面扫光全部纯 CSS
                驱动，三框架一致。
              </p>
              <div>
                <Button size="sm" tone="accent" shine>
                  悬停看斜向扫光
                </Button>
              </div>
            </div>
          </Card>

          <Card variant="elevated" tone="success" interactive spotlight tilt>
            <div style={{ display: 'grid', gap: '0.6rem' }}>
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

      {/* 5. 基础 ScrollArea（下拉刷新 + 上拉加载）& List（滑动操作）三框架同台验证 */}
      <section className="sc-section">
        <div className="sc-section__head">
          <h2 className="sc-h2">
            5. 基础 ScrollArea（下拉刷新 + 上拉加载）& List（滑动操作）三框架实测
          </h2>
          <fieldset className="sc-seg2" aria-label="基础物理组件框架切换">
            {(
              [
                ['react', 'React'],
                ['vue', 'Vue 3'],
                ['wc', 'Web Components'],
              ] as const
            ).map(([k, lab]) => (
              <button
                key={k}
                type="button"
                className="sc-seg2__btn"
                data-active={physicsFw === k ? '' : undefined}
                onClick={() => setPhysicsFw(k)}
              >
                {lab}
              </button>
            ))}
          </fieldset>
        </div>

        {physicsFw === 'vue' ? (
          <VuePhysicsSandbox />
        ) : physicsFw === 'wc' ? (
          <WcPhysicsSandbox />
        ) : (
          <div className="sc-physics-grid">
            <ScrollArea
              style={{
                blockSize: '250px',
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
              <div className="ms-feed-list" style={{ padding: '0.75rem' }}>
                {scrollItems.map((line) => (
                  <div key={line} className="ms-feed-item">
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
        )}

        <div className="sc-motion-code">
          <CodeBlock sources={scrollSwipeCode} preferredFramework={physicsFw} defaultOpen />
        </div>
      </section>

      <section className="ms-biz-card sc-api-spec" aria-label="动效与物理手势核心参数配置表">
        <div className="ms-biz-head">
          <h3 className="ms-biz-title">动效、3D 光学与物理手势 · 核心参数与全局令牌速查</h3>
          <span className="ms-biz-muted">React / Vue 3 / Web Components / CSS Tokens 全覆盖</span>
        </div>
        <div className="sc-api-table-wrap">
          <table className="sc-api-table">
            <thead>
              <tr>
                <th>组件 / 属性 / CSS 变量</th>
                <th>可选值 / 类型</th>
                <th>默认值</th>
                <th>配置说明</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <code>&lt;Reveal variant /&gt;</code>
                </td>
                <td>
                  <code>'fade' | 'slide-up' | 'scale' | 'blur' | 'flip' | 'clip'</code>
                </td>
                <td>
                  <code>'slide-up'</code>
                </td>
                <td>入场动效预设，配合 IntersectionObserver 滚入视口自动触发</td>
              </tr>
              <tr>
                <td>
                  <code>&lt;Reveal delay / duration / once /&gt;</code>
                </td>
                <td>
                  <code>number / number / boolean</code>
                </td>
                <td>
                  <code>0 / 480 / true</code>
                </td>
                <td>错峰延迟（ms）、动画时长（ms）及是否仅播放一次</td>
              </tr>
              <tr>
                <td>
                  <code>&lt;Card tilt / spotlight /&gt;</code>
                </td>
                <td>
                  <code>boolean</code>
                </td>
                <td>
                  <code>false</code>
                </td>
                <td>开启 GPU 合成层 3D 光学倾斜与鼠标径向聚光灯棱线折射</td>
              </tr>
              <tr>
                <td>
                  <code>&lt;ScrollArea onRefresh / onLoadMore /&gt;</code>
                </td>
                <td>
                  <code>() =&gt; Promise&lt;void&gt;</code>
                </td>
                <td>
                  <code>可选</code>
                </td>
                <td>内置橡皮筋阻尼下拉刷新与触底自动分页加载（零外包依赖）</td>
              </tr>
              <tr>
                <td>
                  <code>&lt;List.Item leftActions / rightActions /&gt;</code>
                </td>
                <td>
                  <code>SwipeActionItem[]</code>
                </td>
                <td>
                  <code>[]</code>
                </td>
                <td>为列表条目注入左右滑出操作槽与 onSwipeAction 动作回调</td>
              </tr>
              <tr>
                <td>
                  <code>data-ms-motion / data-ms-fx</code>
                </td>
                <td>
                  <code>'full' | 'subtle' | 'off'</code>
                </td>
                <td>
                  <code>'full'</code>
                </td>
                <td>挂在 html 根节点或 ConfigProvider，全局降级/关闭动效与光效</td>
              </tr>
              <tr>
                <td>
                  <code>--ms-dur-fast / --ms-dur-base / --ms-ease-spring</code>
                </td>
                <td>
                  <code>CSS Custom Properties</code>
                </td>
                <td>
                  <code>140ms / 240ms</code>
                </td>
                <td>可在项目 CSS 中直接覆盖，统一调节全站动效节奏与弹性曲线</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </article>
  );
}

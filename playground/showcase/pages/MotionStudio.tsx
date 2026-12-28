import type { RevealVariant } from '@magic-scope/react';
import { Badge, Button, Card, Reveal, RevealGroup, Slider, Statistic } from '@magic-scope/react';
import { PullToRefresh, SwipeAction } from '@magic-scope/react/scenarios';
import { withViewTransition } from '@magic-scope/tokens';
import { type CSSProperties, type PointerEvent, useState } from 'react';
import { setPrefs, type Tri, useThemePrefs } from '../core/themeState';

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

function TiltSpotlightCard({
  eyebrow,
  title,
  desc,
  tone,
}: {
  eyebrow: string;
  title: string;
  desc: string;
  tone: 'primary' | 'accent' | 'success';
}) {
  const [tiltStyle, setTiltStyle] = useState<CSSProperties>({});

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const px = x / rect.width - 0.5;
    const py = y / rect.height - 0.5;
    setTiltStyle({
      transform: `perspective(820px) rotateX(${(-py * 14).toFixed(2)}deg) rotateY(${(px * 16).toFixed(2)}deg) translateY(-4px)`,
      '--mx': `${x.toFixed(0)}px`,
      '--my': `${y.toFixed(0)}px`,
    } as CSSProperties);
  };

  const onLeave = () => {
    setTiltStyle({
      transform: 'perspective(820px) rotateX(0deg) rotateY(0deg) translateY(0px)',
    });
  };

  return (
    <div className="sc-tilt-card" style={tiltStyle} onPointerMove={onMove} onPointerLeave={onLeave}>
      <div className="sc-tilt-card__spot" aria-hidden="true" />
      <Badge tone={tone} variant="subtle">
        {eyebrow}
      </Badge>
      <h3 className="sc-tilt-card__title">{title}</h3>
      <p className="sc-tilt-card__desc">{desc}</p>
    </div>
  );
}

/** 动效与物理交互实验室：让 20 种 Reveal 动效、编排错峰、3D 光学卡片、圆形波纹换肤与弹性手势肉眼可见、可调参数、一键重播。 */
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
  const [ptrItems, setPtrItems] = useState([
    '网关边缘节点延迟 12ms · 刚刚同步',
    'OKLCH 广色域令牌编译完成 · 28 套主题就绪',
    '弹性下拉阻尼物理引擎已激活',
  ]);
  const [swipeLog, setSwipeLog] = useState('向左或向右滑动下方条目体验阻尼吸附');

  const replayOne = (v: RevealVariant) => {
    setItemEpochs((prev) => ({ ...prev, [v]: (prev[v] ?? 0) + 1 }));
  };

  const replayAll = () => {
    setGlobalEpoch((e) => e + 1);
  };

  return (
    <article className="sc-view sc-motion-studio">
      <header className="sc-studio-hero">
        <div className="sc-studio-hero__badge">
          <span className="sc-studio-hero__dot" aria-hidden="true" />
          @magic-scope/styles/reveal + 物理手势引擎
        </div>
        <h1 className="sc-studio-hero__title">
          动效与物理交互实验室
          <span className="sc-studio-hero__accent"> · 所见即所得，实时调参重播</span>
        </h1>
        <p className="sc-studio-hero__desc">
          所有入场动效、错峰波浪、圆形波纹 View Transition 换肤与橡皮筋手势物理引擎均受全局「动效
          全/弱/关」乘子（<code>--ms-motion-scale</code>
          ）统一调制。拖动下方滑块并点击「全部重播」，即可直观体验每种曲线与物理反馈。
        </p>

        <div className="sc-motion-hero-actions">
          <Button onClick={replayAll}>▶ 全部重播 20 种动效</Button>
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
          <h2 className="sc-h2">1. 实时曲线与参数控制台（20 种 Reveal 变体）</h2>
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
              <Card key={item} variant="elevated">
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
      </section>

      <section className="sc-section">
        <div className="sc-section__head">
          <h2 className="sc-h2">3. 3D 光学微倾 & 指针聚光灯材质交互</h2>
        </div>
        <div className="sc-tilt-grid">
          <TiltSpotlightCard
            eyebrow="OPTICAL SPECULAR"
            title="移动鼠标感受 3D 光学倾斜"
            desc="基于容器坐标实时计算 perspective + rotateX/Y 与径向聚光灯 --mx/--my，模拟物理亚克力棱线折射。"
            tone="primary"
          />
          <TiltSpotlightCard
            eyebrow="GPU COMPOSITED"
            title="零回流合成层渲染"
            desc="全程仅驱动 transform 与自定义属性径向渐变，不触发布局重排，在暗色与亮色 28 套主题下均可自适应。"
            tone="accent"
          />
          <TiltSpotlightCard
            eyebrow="ACCESSIBILITY FIRST"
            title="遵循减弱动效偏好"
            desc="自动响应系统 prefers-reduced-motion 与全局 data-ms-motion 开关，兼顾高级感与无障碍规范。"
            tone="success"
          />
        </div>
      </section>

      <section className="sc-section">
        <div className="sc-section__head">
          <h2 className="sc-h2">4. 弹性下拉刷新 & 滑动操作物理手势沙箱</h2>
        </div>
        <div className="sc-physics-grid">
          <PullToRefresh
            hint="在此卡片内按住鼠标向下拖拽（或点右侧刷新）"
            onRefresh={async () => {
              await new Promise((r) => setTimeout(r, 420));
              setPtrItems((prev) => [
                `新鲜同步快照 · ${new Date().toLocaleTimeString()}`,
                ...prev.slice(0, 4),
              ]);
            }}
          >
            <div className="sc-physics-list">
              {ptrItems.map((line) => (
                <div key={line} className="sc-physics-item">
                  {line}
                </div>
              ))}
            </div>
          </PullToRefresh>

          <div className="sc-physics-swipe-box">
            <p className="ms-browser-sub">{swipeLog}</p>
            <SwipeAction
              leftActions={[{ key: 'pin', label: '置顶', tone: 'primary' }]}
              rightActions={[
                { key: 'mute', label: '静默', tone: 'warning' },
                { key: 'delete', label: '删除', tone: 'danger' },
              ]}
              onAction={(key) =>
                setSwipeLog(`已触发滑动动作：${key}（${new Date().toLocaleTimeString()}）`)
              }
            >
              <div>
                <strong>告警事件 #INC-4092 · 亚太边缘延迟波动</strong>
                <p className="ms-browser-sub">← 按住向左拖出「静默 / 删除」，向右拖出「置顶」 →</p>
              </div>
            </SwipeAction>
            <SwipeAction
              leftActions={[{ key: 'star', label: '收藏', tone: 'success' }]}
              rightActions={[{ key: 'archive', label: '归档', tone: 'primary' }]}
              onAction={(key) =>
                setSwipeLog(`已触发滑动动作：${key}（${new Date().toLocaleTimeString()}）`)
              }
            >
              <div>
                <strong>发布单 #REL-2026.12 · 极光引擎 v0.4.0</strong>
                <p className="ms-browser-sub">← 左右拖拽即可体验橡皮筋阻尼与自动吸附 →</p>
              </div>
            </SwipeAction>
          </div>
        </div>
      </section>
    </article>
  );
}

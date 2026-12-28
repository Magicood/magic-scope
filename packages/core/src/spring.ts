/**
 * 纯自研弹簧阻尼物理求解引擎（四阶龙格-库塔 RK4 数值积分，零第三方依赖）。
 * 既可驱动 60–120fps 交互拖拽/弹性回弹动画，也可直接编译为标准 CSS `linear(...)` 缓动曲线。
 */

export interface SpringConfig {
  /** 弹簧刚度 k（默认 280，越大越脆弹） */
  readonly stiffness: number;
  /** 阻尼系数 c（默认 22，越小回弹过冲越明显） */
  readonly damping: number;
  /** 质点质量 m（默认 1，越大惯性越沉重） */
  readonly mass: number;
  /** 初始速度（单位/秒，默认 0） */
  readonly initialVelocity?: number | undefined;
}

export interface SpringState {
  position: number;
  velocity: number;
}

export interface SpringPresetSpec extends SpringConfig {
  readonly id: 'snappy' | 'apple' | 'bouncy' | 'heavy';
  readonly label: string;
  readonly desc: string;
}

export const SPRING_PRESETS: readonly SpringPresetSpec[] = [
  {
    id: 'snappy',
    label: 'Linear 脆弹',
    desc: '高刚度低过冲，工具级瞬间响应',
    stiffness: 380,
    damping: 28,
    mass: 1,
  },
  {
    id: 'apple',
    label: '柔和果味',
    desc: '自然流畅减速，窗口与卡片默认手感',
    stiffness: 220,
    damping: 24,
    mass: 1,
  },
  {
    id: 'bouncy',
    label: '果冻回弹',
    desc: '灵动过冲弹性，适合徽章与弹出反馈',
    stiffness: 320,
    damping: 13,
    mass: 1,
  },
  {
    id: 'heavy',
    label: '重物阻尼',
    desc: '沉稳惯性滑行，适合抽屉与大面板',
    stiffness: 170,
    damping: 24,
    mass: 2.1,
  },
];

/** 使用四阶龙格-库塔（RK4）向前推进一个物理步长 dt（秒）。 */
export function stepSpringRK4(
  state: SpringState,
  target: number,
  config: SpringConfig,
  dtSec: number,
): SpringState {
  const k = Math.max(10, config.stiffness);
  const c = Math.max(1, config.damping);
  const m = Math.max(0.1, config.mass);
  const dt = Math.min(0.05, Math.max(0.001, dtSec));

  const accel = (x: number, v: number) => (-k * (x - target) - c * v) / m;

  const x1 = state.position;
  const v1 = state.velocity;
  const a1 = accel(x1, v1);

  const x2 = x1 + 0.5 * v1 * dt;
  const v2 = v1 + 0.5 * a1 * dt;
  const a2 = accel(x2, v2);

  const x3 = x1 + 0.5 * v2 * dt;
  const v3 = v1 + 0.5 * a2 * dt;
  const a3 = accel(x3, v3);

  const x4 = x1 + v3 * dt;
  const v4 = v1 + a3 * dt;
  const a4 = accel(x4, v4);

  return {
    position: x1 + (dt / 6) * (v1 + 2 * v2 + 2 * v3 + v4),
    velocity: v1 + (dt / 6) * (a1 + 2 * a2 + 2 * a3 + a4),
  };
}

/** 采样从 0 → 1 的完整弹簧响应曲线，返回归一化点集、收敛时长（ms）与最大过冲值。 */
export function sampleSpringCurve(
  config: SpringConfig,
  samples = 36,
): {
  readonly points: readonly number[];
  readonly durationMs: number;
  readonly maxOvershoot: number;
} {
  const dt = 1 / 120;
  let s: SpringState = { position: 0, velocity: config.initialVelocity ?? 0 };
  const raw: number[] = [0];
  let settledFrames = 0;
  let maxVal = 1;

  for (let i = 0; i < 480; i++) {
    s = stepSpringRK4(s, 1, config, dt);
    raw.push(s.position);
    if (s.position > maxVal) maxVal = s.position;
    if (Math.abs(1 - s.position) < 0.002 && Math.abs(s.velocity) < 0.008) {
      settledFrames += 1;
      if (settledFrames >= 8) break;
    } else {
      settledFrames = 0;
    }
  }

  const durationMs = Math.max(180, Math.round((raw.length - 1) * dt * 1000));
  const count = Math.max(8, samples);
  const points: number[] = [];
  for (let i = 0; i < count; i++) {
    const idx = Math.min(raw.length - 1, Math.round((i / (count - 1)) * (raw.length - 1)));
    points.push(i === count - 1 ? 1 : Number((raw[idx] ?? 1).toFixed(4)));
  }

  return {
    points,
    durationMs,
    maxOvershoot: Math.max(0, Number(((maxVal - 1) * 100).toFixed(1))),
  };
}

/** 将物理弹簧参数直接编译为现代浏览器原生 CSS `linear(...)` 缓动函数与时长。 */
export function springToCssLinear(
  config: SpringConfig,
  samples = 24,
): {
  readonly easing: string;
  readonly durationMs: number;
  readonly maxOvershoot: number;
  readonly cssTransition: string;
} {
  const { points, durationMs, maxOvershoot } = sampleSpringCurve(config, samples);
  const stops = points.map((v) => String(Number(v.toFixed(3)))).join(', ');
  const easing = `linear(${stops})`;
  return {
    easing,
    durationMs,
    maxOvershoot,
    cssTransition: `transform ${durationMs}ms ${easing}`,
  };
}

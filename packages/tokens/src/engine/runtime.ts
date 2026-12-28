import type { ThemeContract } from '../contract/contract';
import { applyTheme } from './inject';

export type ColorSchemePref = 'light' | 'dark' | 'system';
export type Density = 'comfortable' | 'compact' | 'spacious';
export type MotionPref = 'full' | 'subtle' | 'off';

const registry = new Map<string, ThemeContract>();

const themeKey = (name: string, scheme: 'light' | 'dark'): string => `${name}::${scheme}`;

/** 注册主题(按 name + colorScheme 索引),供 setTheme 按名切换。 */
export function registerTheme(theme: ThemeContract): void {
  registry.set(themeKey(theme.meta.name, theme.meta.colorScheme), theme);
}

export function registerThemes(themes: readonly ThemeContract[]): void {
  for (const theme of themes) {
    registerTheme(theme);
  }
}

export function getTheme(name: string, scheme: 'light' | 'dark'): ThemeContract | undefined {
  return registry.get(themeKey(name, scheme));
}

/** 把 system 偏好解析为具体 light/dark(无法判定时默认 dark,见决策)。 */
export function resolveScheme(pref: ColorSchemePref): 'light' | 'dark' {
  if (pref !== 'system') {
    return pref;
  }
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'dark';
}

/** 切换到指定主题家族 + 配色方案(应用变量 + data-ms-*)。仅浏览器环境。 */
export function setTheme(
  name: string,
  pref: ColorSchemePref = 'system',
  target?: HTMLElement,
): void {
  const scheme = resolveScheme(pref);
  const theme = getTheme(name, scheme) ?? getTheme(name, scheme === 'dark' ? 'light' : 'dark');
  if (!theme) {
    throw new Error(`[magic-scope] 未注册的主题: ${name}`);
  }
  applyTheme(theme, target);
}

export function setDensity(density: Density, target?: HTMLElement): void {
  (target ?? document.documentElement).dataset.msDensity = density;
}

export function setMotion(motion: MotionPref, target?: HTMLElement): void {
  (target ?? document.documentElement).dataset.msMotion = motion;
}

export type FxPref = 'full' | 'subtle' | 'off' | 'on';

/** 调节装饰性光影(发光 / 渐变):full 满强度 / subtle 克制 / off 关闭(聚焦环不受影响,保可达性)。 */
export function setFx(fx: FxPref, target?: HTMLElement): void {
  (target ?? document.documentElement).dataset.msFx = fx;
}

export type RadiusScalePreset = 'sharp' | 'default' | 'rounded' | 'pill';
export type FontPreset = 'sans' | 'serif' | 'mono';
export type SurfaceStylePreset = 'aurora' | 'solid' | 'outline' | 'neon';

export interface CustomTokenOverrides {
  /** 圆角几何档位：锐利 / 默认 / 柔和 / 胶囊。 */
  readonly radiusScale?: RadiusScalePreset | undefined;
  /** 字体风格预设：现代无衬线 / 出版衬线 / 极客等宽。 */
  readonly fontPreset?: FontPreset | undefined;
  /** 表面材质预设：极光玻璃 / 实体卡片 / 线框极简 / 霓虹高光。 */
  readonly surfaceStyle?: SurfaceStylePreset | undefined;
  /** 连续辉光强度倍率（0 ~ 1.6）。 */
  readonly glowIntensity?: number | undefined;
}

const RADIUS_PRESETS: Record<RadiusScalePreset, { sm: string; md: string; lg: string }> = {
  sharp: { sm: '0px', md: '2px', lg: '4px' },
  default: { sm: '0.375rem', md: '0.5rem', lg: '0.75rem' },
  rounded: { sm: '0.55rem', md: '0.85rem', lg: '1.25rem' },
  pill: { sm: '0.75rem', md: '1.25rem', lg: '1.75rem' },
};

const FONT_PRESETS: Record<FontPreset, string> = {
  sans: '"Inter Variable", "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif',
  serif: 'Georgia, "Noto Serif SC", "Songti SC", "Times New Roman", serif',
  mono: '"JetBrains Mono", "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
};

/** 运行时覆写圆角、字族、材质与连续辉光，支撑主题自定义工坊实时生效。 */
export function applyCustomTokens(
  overrides: CustomTokenOverrides,
  target: HTMLElement = document.documentElement,
): void {
  if (overrides.radiusScale) {
    const r = RADIUS_PRESETS[overrides.radiusScale];
    target.style.setProperty('--ms-radius-sm', r.sm);
    target.style.setProperty('--ms-radius-md', r.md);
    target.style.setProperty('--ms-radius-lg', r.lg);
  }
  if (overrides.fontPreset) {
    target.style.setProperty('--ms-font-sans', FONT_PRESETS[overrides.fontPreset]);
  }
  if (overrides.surfaceStyle) {
    target.dataset.msSurface = overrides.surfaceStyle;
  }
  if (typeof overrides.glowIntensity === 'number' && Number.isFinite(overrides.glowIntensity)) {
    target.style.setProperty(
      '--ms-fx-glow',
      String(Math.max(0, Math.min(1.6, overrides.glowIntensity))),
    );
  }
}

/** 清除运行时自定义覆写，恢复当前主题默认值。 */
export function resetCustomTokens(target: HTMLElement = document.documentElement): void {
  for (const prop of [
    '--ms-radius-sm',
    '--ms-radius-md',
    '--ms-radius-lg',
    '--ms-font-sans',
    '--ms-fx-glow',
  ]) {
    target.style.removeProperty(prop);
  }
  delete target.dataset.msSurface;
}

/**
 * 用 View Transitions 平滑包裹一次切换：
 * - 传入点击坐标 `{ x, y }` 时呈现从点击处全屏扩散的圆形波纹过渡；
 * - 不支持或用户偏好 reduce 时直接静默执行。
 */
export function withViewTransition(
  mutate: () => void,
  origin?: { x: number; y: number } | undefined,
): void {
  const reduce =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (typeof document.startViewTransition === 'function' && !reduce) {
    const root = document.documentElement;
    if (origin) {
      root.dataset.msVt = 'ripple';
    }
    const vt = document.startViewTransition(mutate);
    if (origin && vt.ready) {
      const endRadius = Math.hypot(
        Math.max(origin.x, window.innerWidth - origin.x),
        Math.max(origin.y, window.innerHeight - origin.y),
      );
      void vt.ready
        .then(() => {
          root.animate(
            {
              clipPath: [
                `circle(0px at ${origin.x}px ${origin.y}px)`,
                `circle(${Math.ceil(endRadius)}px at ${origin.x}px ${origin.y}px)`,
              ],
            },
            {
              duration: 520,
              easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
              pseudoElement: '::view-transition-new(root)',
            },
          );
        })
        .catch(() => {});
      void vt.finished
        .finally(() => {
          delete root.dataset.msVt;
        })
        .catch(() => {});
    }
  } else {
    mutate();
  }
}

export interface NoFlashOptions {
  storageKey?: string;
  defaultTheme?: string;
}

/**
 * 生成首屏无闪烁(no-FOUC)inline script:paint 前从 localStorage / system 设好 data-ms-*。
 * 用法:SSR 的 <head> 里 <script dangerouslySetInnerHTML={{ __html: getNoFlashScript() }} />。
 */
export function getNoFlashScript(options: NoFlashOptions = {}): string {
  const key = JSON.stringify(options.storageKey ?? 'ms-theme');
  const def = JSON.stringify(options.defaultTheme ?? 'arcane');
  return `(function(){try{var d=document.documentElement,raw=localStorage.getItem(${key}),o=raw?JSON.parse(raw):{};var t=o.theme||${def};var p=o.scheme||"system";var m=p==="system"?(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"):p;d.dataset.msTheme=t;d.dataset.msScheme=m;if(o.density)d.dataset.msDensity=o.density;if(o.motion)d.dataset.msMotion=o.motion;if(o.fx)d.dataset.msFx=o.fx;}catch(e){}})();`;
}

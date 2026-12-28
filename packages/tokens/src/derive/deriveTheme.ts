import type { ThemeContract } from '../contract/contract';
import { sharedDimension, sharedMotion, sharedTypography } from '../themes/shared';
import { deriveScale } from './deriveScale';

export interface DeriveThemeInput {
  name: string;
  scheme: 'light' | 'dark';
  label?: string;
  /** 主色 seed。 */
  primary: string;
  /** 中性色 seed(背景 / 文字 / 边框基);带轻微色相可让中性"沾"上品牌气质。 */
  neutral: string;
  accent?: string;
  info?: string;
  success?: string;
  warning?: string;
  danger?: string;
}

/**
 * 从少量 seed 色派生一套完整主题(填满 ThemeContract)。
 * 「随心变化但遵从核心」:给主色 + 中性色(+ 可选状态色)即得协调的多主题。
 * 值用 color-mix(运行时计算、零依赖);dark / light 按 scheme 取不同档位。
 */
export function deriveTheme(input: DeriveThemeInput): ThemeContract {
  const isDark = input.scheme === 'dark';
  const primary = deriveScale(input.primary);
  const neutral = deriveScale(input.neutral);
  const accent = deriveScale(input.accent ?? input.primary);
  const info = deriveScale(input.info ?? input.primary);
  const success = deriveScale(input.success ?? '#10B981');
  const warning = deriveScale(input.warning ?? '#F59E0B');
  const danger = deriveScale(input.danger ?? '#F43F5E');

  const ink = neutral[950];
  const paper = '#FFFFFF';

  const color: ThemeContract['color'] = isDark
    ? {
        // 四阶暗色抬升:surfaceSunken(最深) < bg < surface < surfaceRaised
        bg: `color-mix(in oklch, black 64%, ${input.neutral})`,
        surface: `color-mix(in oklch, black 50%, ${input.neutral})`,
        surfaceRaised: `color-mix(in oklch, black 34%, ${input.neutral})`,
        surfaceSunken: neutral[950],
        overlay: `color-mix(in oklch, ${neutral[950]} 74%, transparent)`,
        fg: neutral[50],
        fgMuted: neutral[200],
        fgSubtle: neutral[400],
        // 极光工艺发丝线:半透明白微棱线,清晰区隔层次又不抢眼
        border: 'rgba(255, 255, 255, 0.085)',
        borderStrong: 'rgba(255, 255, 255, 0.16)',
        primary: primary[500],
        primaryHover: primary[400],
        primaryActive: primary[600],
        onPrimary: ink,
        accent: accent[400],
        onAccent: ink,
        info: info[400],
        onInfo: ink,
        success: success[400],
        onSuccess: ink,
        warning: warning[400],
        onWarning: ink,
        danger: danger[500],
        onDanger: ink,
        link: primary[400],
        linkHover: primary[300],
        linkVisited: accent[300],
        selection: `color-mix(in oklch, ${primary[500]} 36%, transparent)`,
        onSelection: neutral[50],
        focusRing: primary[400],
        glow: primary[400],
      }
    : {
        // 浅色瓷白画布托起纯白卡片与浅灰凹槽
        bg: `color-mix(in oklch, white 96%, ${input.neutral})`,
        surface: paper,
        surfaceRaised: paper,
        surfaceSunken: `color-mix(in oklch, white 91%, ${input.neutral})`,
        overlay: `color-mix(in oklch, ${neutral[900]} 38%, transparent)`,
        fg: neutral[900],
        fgMuted: neutral[600],
        fgSubtle: neutral[500],
        border: 'rgba(17, 17, 24, 0.09)',
        borderStrong: 'rgba(17, 17, 24, 0.18)',
        primary: primary[600],
        primaryHover: primary[700],
        primaryActive: primary[800],
        onPrimary: paper,
        accent: accent[600],
        onAccent: paper,
        info: info[600],
        onInfo: paper,
        success: success[600],
        onSuccess: paper,
        warning: warning[600],
        onWarning: paper,
        danger: danger[600],
        onDanger: paper,
        link: primary[600],
        linkHover: primary[700],
        linkVisited: accent[700],
        selection: `color-mix(in oklch, ${primary[500]} 20%, transparent)`,
        onSelection: neutral[900],
        focusRing: primary[500],
        glow: primary[500],
      };

  const meta: ThemeContract['meta'] = input.label
    ? { name: input.name, colorScheme: input.scheme, label: input.label }
    : { name: input.name, colorScheme: input.scheme };

  return {
    meta,
    color,
    dimension: sharedDimension,
    typography: sharedTypography,
    motion: sharedMotion,
  };
}

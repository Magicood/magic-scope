import type { ThemeContract } from '../contract/contract';
import { palette } from '../primitive/palette';
import { sharedDimension, sharedMotion, sharedTypography } from './shared';

/** 暗底亮色状态阶的深墨文字色(accent / info / success / warning 等高亮色阶确保 AAA 对比)。 */
const ink = '#09090D';

/**
 * 深色(Arcane · 极光工艺默认预设)。
 * 深邃黑曜石中性底色 + 细腻四阶抬升层次 + 极细半透明白棱线 + 品牌紫光影点缀。
 * 填满 ThemeContract:语义角色 → primitive 或字面量。
 */
export const arcaneDark: ThemeContract = {
  meta: { name: 'arcane', colorScheme: 'dark', label: '深色' },
  color: {
    // 四阶抬升:sunken(#060609) < bg(#09090D) < surface(#111117) < surfaceRaised(#181822)
    bg: '#09090D',
    surface: '#111117',
    surfaceRaised: '#181822',
    surfaceSunken: '#060609',
    overlay: 'rgba(5, 5, 9, 0.72)',
    fg: '#F4F4F7',
    fgMuted: '#A1A1B2',
    fgSubtle: '#737387',
    // 极光工艺发丝线:半透明白微棱线,清晰区隔层次又不生硬
    border: 'rgba(255, 255, 255, 0.085)',
    borderStrong: 'rgba(255, 255, 255, 0.16)',
    primary: palette.arcane[500],
    primaryHover: palette.arcane[400],
    primaryActive: palette.arcane[600],
    onPrimary: '#FFFFFF',
    accent: palette.ember[400],
    onAccent: ink,
    info: palette.frost[400],
    onInfo: ink,
    success: palette.moss[400],
    onSuccess: ink,
    warning: palette.sun[400],
    onWarning: ink,
    danger: palette.rose[500],
    onDanger: '#FFFFFF',
    link: palette.arcane[400],
    linkHover: palette.arcane[300],
    linkVisited: palette.ember[300],
    selection: 'rgba(139, 92, 246, 0.36)',
    onSelection: '#FAFAFC',
    focusRing: palette.arcane[400],
    glow: palette.arcane[400],
  },
  dimension: sharedDimension,
  typography: sharedTypography,
  motion: sharedMotion,
};

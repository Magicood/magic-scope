import type { ThemeContract } from '../contract/contract';
import { palette } from '../primitive/palette';
import { sharedDimension, sharedMotion, sharedTypography } from './shared';

/**
 * 浅色(Arcane · 极光工艺浅色预设)。
 * 温润微凉瓷白画布(#F7F7FA)托起纯白卡片(#FFFFFF)与浅灰凹槽(#EFEFF4),
 * 配合精细多层阴影与清晰对比,与深色模式同样具备工艺质感。
 */
export const arcaneLight: ThemeContract = {
  meta: { name: 'arcane', colorScheme: 'light', label: '浅色' },
  color: {
    bg: '#F7F7FA',
    surface: '#FFFFFF',
    surfaceRaised: '#FFFFFF',
    surfaceSunken: '#EFEFF4',
    overlay: 'rgba(15, 15, 24, 0.36)',
    fg: '#111118',
    fgMuted: '#525260',
    fgSubtle: '#6E6E80',
    border: 'rgba(17, 17, 24, 0.09)',
    borderStrong: 'rgba(17, 17, 24, 0.18)',
    primary: palette.arcane[600],
    primaryHover: palette.arcane[700],
    primaryActive: palette.arcane[800],
    onPrimary: '#FFFFFF',
    accent: palette.ember[600],
    onAccent: '#FFFFFF',
    info: palette.frost[600],
    onInfo: '#FFFFFF',
    success: palette.moss[600],
    onSuccess: '#FFFFFF',
    warning: palette.sun[600],
    onWarning: '#FFFFFF',
    danger: palette.rose[600],
    onDanger: '#FFFFFF',
    link: palette.arcane[600],
    linkHover: palette.arcane[700],
    linkVisited: palette.ember[700],
    selection: 'rgba(124, 58, 237, 0.18)',
    onSelection: '#111118',
    focusRing: palette.arcane[500],
    glow: palette.arcane[500],
  },
  dimension: sharedDimension,
  typography: sharedTypography,
  motion: sharedMotion,
};

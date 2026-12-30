import type { ThemeContract } from '../contract/contract';
import { deriveTheme } from '../derive/deriveTheme';
import { palette } from '../primitive/palette';

/**
 * 派生预设家族 —— 全部由 deriveTheme 从少量 seed 派生(明暗双模)。
 * 新增一套预设 = 加一条 seed,零额外代码:这正是「配色多重选择」的系统化做法。
 * 覆盖暖 / 冷 / 绿 / 中性几个方向,与默认 arcane(紫)、frost(青蓝)并列。
 */
interface PresetSeed {
  name: string;
  label: string;
  primary: string;
  neutral: string;
  accent: string;
  info?: string;
  danger?: string;
}

function pair(seed: PresetSeed): { dark: ThemeContract; light: ThemeContract } {
  return {
    dark: deriveTheme({ ...seed, scheme: 'dark' }),
    light: deriveTheme({ ...seed, scheme: 'light' }),
  };
}

const ember = pair({
  name: 'ember',
  label: '余烬',
  primary: palette.ember[500], // 暖品红
  neutral: '#2A1A22', // 暖调深中性
  accent: palette.sun[500], // 落日橙点缀
  info: '#0EA5E9',
  danger: '#DC2626',
});
const verdant = pair({
  name: 'verdant',
  label: '苍翠',
  primary: palette.moss[500], // 森绿
  neutral: '#17241D', // 绿调深中性
  accent: palette.frost[500], // 霜青点缀
  info: '#3B82F6',
  danger: '#EF4444',
});
const solar = pair({
  name: 'solar',
  label: '曦光',
  primary: palette.sun[500], // 琥珀橙
  neutral: '#241E16', // 暖调深中性
  accent: palette.ember[500], // 品红点缀
  info: '#0EA5E9',
  danger: '#DC2626',
});
const mono = pair({
  name: 'mono',
  label: '墨白',
  primary: '#71717A', // 中性 zinc,无彩
  neutral: '#18181B',
  accent: '#6366F1', // 靛蓝辅色，确保 accent/info/primary 可区分
  info: '#0EA5E9',
  danger: '#EF4444',
});
const cyber = pair({
  name: 'cyber',
  label: '赛博',
  primary: '#06B6D4', // 电光青
  neutral: '#0F172A',
  accent: '#EC4899', // 霓虹洋红
  info: '#3B82F6',
  danger: '#EF4444',
});
const sakura = pair({
  name: 'sakura',
  label: '樱绯',
  primary: '#F43F5E', // 樱桃玫瑰红
  neutral: '#271920',
  accent: '#A855F7', // 丁香紫点缀（与 warning 琥珀和 danger 猩红完全区分）
  info: '#0EA5E9', // 信息天蓝
  danger: '#DC2626', // 警示猩红
});
const ocean = pair({
  name: 'ocean',
  label: '深海',
  primary: '#2563EB', // 钴蓝深海
  neutral: '#0F1B2D',
  accent: '#14B8A6', // 青碧点缀
  info: '#0EA5E9',
  danger: '#EF4444',
});
const forest = pair({
  name: 'forest',
  label: '松林',
  primary: '#15803D', // 松针深绿
  neutral: '#142219',
  accent: '#CA8A04', // 苔金点缀
  info: '#0EA5E9',
  danger: '#DC2626',
});
const royal = pair({
  name: 'royal',
  label: '皇家',
  primary: '#4338CA', // 皇室靛蓝
  neutral: '#17162B',
  accent: '#D97706', // 鎏金点缀
  info: '#0EA5E9',
  danger: '#DC2626',
});
const sunset = pair({
  name: 'sunset',
  label: '落日',
  primary: '#EA580C', // 熔岩落日橙
  neutral: '#261813',
  accent: '#C026D3', // 晚霞紫点缀
  info: '#0EA5E9',
  danger: '#DC2626',
});
const lavender = pair({
  name: 'lavender',
  label: '薰衣',
  primary: '#6366F1', // 柔薰衣草蓝紫
  neutral: '#1B1B2F',
  accent: '#2DD4BF', // 薄荷青点缀
  info: '#0EA5E9',
  danger: '#EF4444',
});
const coffee = pair({
  name: 'coffee',
  label: '醇咖',
  primary: '#92400E', // 意式烘焙咖
  neutral: '#221A15',
  accent: '#0D9488', // 翡翠绿点缀
  info: '#0EA5E9',
  danger: '#DC2626',
});

export const emberDark = ember.dark;
export const emberLight = ember.light;
export const verdantDark = verdant.dark;
export const verdantLight = verdant.light;
export const solarDark = solar.dark;
export const solarLight = solar.light;
export const monoDark = mono.dark;
export const monoLight = mono.light;
export const cyberDark = cyber.dark;
export const cyberLight = cyber.light;
export const sakuraDark = sakura.dark;
export const sakuraLight = sakura.light;
export const oceanDark = ocean.dark;
export const oceanLight = ocean.light;
export const forestDark = forest.dark;
export const forestLight = forest.light;
export const royalDark = royal.dark;
export const royalLight = royal.light;
export const sunsetDark = sunset.dark;
export const sunsetLight = sunset.light;
export const lavenderDark = lavender.dark;
export const lavenderLight = lavender.light;
export const coffeeDark = coffee.dark;
export const coffeeLight = coffee.light;

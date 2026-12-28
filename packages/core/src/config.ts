/**
 * ConfigProvider 框架无关纯逻辑 —— 把全局设计开关映射为根元素 `data-ms-*` 属性。
 * React / Vue / Web Components 共享同一份契约。
 */

export type ConfigDensity = 'comfortable' | 'compact' | 'spacious';
export type ConfigMotion = 'on' | 'full' | 'subtle' | 'reduced' | 'off';
export type ConfigFx = 'on' | 'full' | 'subtle' | 'off';
export type ConfigTone =
  | 'primary'
  | 'accent'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'neutral';
export type ConfigSize = 'sm' | 'md' | 'lg';

const MOTION_ATTR: Record<ConfigMotion, 'full' | 'subtle' | 'off'> = {
  on: 'full',
  full: 'full',
  subtle: 'subtle',
  reduced: 'subtle',
  off: 'off',
};

const FX_ATTR: Record<ConfigFx, 'full' | 'subtle' | 'off'> = {
  on: 'full',
  full: 'full',
  subtle: 'subtle',
  off: 'off',
};

export interface ConfigResolveInput {
  density?: ConfigDensity | undefined;
  motion?: ConfigMotion | undefined;
  fx?: ConfigFx | undefined;
  tone?: ConfigTone | undefined;
}

export const resolveDataAttrs = (input: ConfigResolveInput): Record<string, string> => {
  const attrs: Record<string, string> = {};
  if (input.density != null) attrs['data-ms-density'] = input.density;
  if (input.motion != null) attrs['data-ms-motion'] = MOTION_ATTR[input.motion];
  if (input.fx != null) attrs['data-ms-fx'] = FX_ATTR[input.fx];
  if (input.tone != null) attrs['data-ms-tone'] = input.tone;
  return attrs;
};

export const resolveMotionAttr = (motion: ConfigMotion): 'full' | 'subtle' | 'off' =>
  MOTION_ATTR[motion];

export const resolveFxAttr = (fx: ConfigFx): 'full' | 'subtle' | 'off' => FX_ATTR[fx];

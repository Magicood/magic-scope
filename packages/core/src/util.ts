/**
 * 框架无关基础纯工具 —— 全框架共用。
 */

/** 把数值夹到 [min, max](Progress / Slider / NumberInput 等共用)。 */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * 从姓名取首字母缩写(Avatar fallback)。取前 max 个单词的首字母大写;
 * 空串 / 全空白返回空串。
 */
export function getInitials(name: string, max = 2): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return '';
  }
  return words
    .slice(0, max)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
}

let idCounter = 0;

/** 生成同进程内单调递增的无冲突 DOM id(Dialog / Tabs / Select / Accordion 共用)。 */
export function nextId(prefix = 'ms'): string {
  idCounter += 1;
  return `${prefix}-${idCounter}`;
}

/** 极简类名拼接(过滤 falsy 值),各框架薄壳共用。 */
export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

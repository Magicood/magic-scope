/**
 * NumberInput 纯数字步进 / 精度 / 夹取原语(全框架共享)。
 */

/** 按 min/max 夹取数值并消除 IEEE-754 浮点尾差(如 0.1 + 0.2 = 0.30000000000000004)。 */
export function clampNumber(
  value: number,
  options: {
    min?: number | undefined;
    max?: number | undefined;
    precision?: number | undefined;
  } = {},
): number {
  let next = value;
  if (options.min !== undefined && next < options.min) next = options.min;
  if (options.max !== undefined && next > options.max) next = options.max;
  if (options.precision !== undefined && options.precision >= 0) {
    next = Number(next.toFixed(options.precision));
  } else {
    next = Number(next.toPrecision(12));
  }
  return Object.is(next, -0) ? 0 : next;
}

/** 根据 step 的小数位自动推算精度,再按方向步进并夹取。 */
export function stepNumber(
  current: number | undefined,
  dir: 1 | -1,
  options: {
    step?: number | undefined;
    min?: number | undefined;
    max?: number | undefined;
    precision?: number | undefined;
  } = {},
): number {
  const step = options.step ?? 1;
  const base = current ?? (options.min !== undefined ? options.min : 0);
  const stepStr = String(step);
  const inferredPrecision = stepStr.includes('.') ? (stepStr.split('.')[1]?.length ?? 0) : 0;
  const precision = options.precision ?? inferredPrecision;
  return clampNumber(base + dir * step, {
    min: options.min,
    max: options.max,
    precision,
  });
}

/** 格式化数字为输入框文本。 */
export function formatNumber(value: number | undefined, precision?: number | undefined): string {
  if (value === undefined || !Number.isFinite(value)) return '';
  return precision !== undefined && precision >= 0 ? value.toFixed(precision) : String(value);
}

/** 解析用户输入文本为有限数值(空串或非法返回 undefined)。 */
export function parseNumber(raw: string): number | undefined {
  const trimmed = raw.trim();
  if (trimmed === '' || trimmed === '-' || trimmed === '+' || trimmed === '.') return undefined;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : undefined;
}

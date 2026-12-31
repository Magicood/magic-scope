/**
 * `@magic-scope/core` —— 100% 纯自研极光数据可视化数学与几何引擎（零 ECharts / D3 / Chart.js 依赖）。
 * 统一服务 React / Vue 3 / Web Components 三端 10 大图表：
 * Line / Bar / Pie(Donut/Rose) / Radar / Scatter(Bubble) / Funnel / Gauge / Heatmap / Candlestick / Sparkline。
 */

export const CHART_PALETTE: ReadonlyArray<string> = [
  'var(--ms-color-primary, #7c3aed)',
  'var(--ms-color-info, #0ea5e9)',
  'var(--ms-color-success, #10b981)',
  'var(--ms-color-warning, #f59e0b)',
  'var(--ms-color-accent, #ec4899)',
  'var(--ms-color-danger, #ef4444)',
];

export function pickChartColor(index: number, custom?: string): string {
  if (custom) return custom;
  return CHART_PALETTE[index % CHART_PALETTE.length] ?? '#7c3aed';
}

/* ==================== ECharts 级细粒度配置项契约（含函数回调支持） ==================== */

export interface ChartAxisLabelOption {
  /** 是否显示刻度文字，默认 true。 */
  readonly show?: boolean | undefined;
  /** 支持模板串（如 `'{value} 万'`）或自定义函数 `(value, index) => string`。 */
  readonly formatter?: string | ((value: string | number, index: number) => string) | undefined;
  /** 刻度文字颜色（支持 CSS 变量）。 */
  readonly color?: string | undefined;
  /** 刻度字号（px），默认 11。 */
  readonly fontSize?: number | undefined;
  /** 刻度旋转角度（度，如 `-35` 防止长日期重叠）。 */
  readonly rotate?: number | undefined;
  /** 刻度抽稀步进：`'auto'` 自动防重叠，`0` 强制全部显示，`N` 每隔 N+1 个显示。 */
  readonly interval?: 'auto' | number | undefined;
}

export interface ChartSplitLineOption {
  readonly show?: boolean | undefined;
  readonly color?: string | undefined;
  readonly dashed?: boolean | undefined;
}

export interface ChartAxisLineOption {
  readonly show?: boolean | undefined;
  readonly color?: string | undefined;
}

export interface ChartXAxisOption {
  readonly show?: boolean | undefined;
  /** X 轴标题文案（显示在轴末端）。 */
  readonly name?: string | undefined;
  readonly axisLine?: ChartAxisLineOption | undefined;
  readonly splitLine?: ChartSplitLineOption | undefined;
  readonly axisLabel?: ChartAxisLabelOption | undefined;
}

export interface ChartYAxisOption {
  readonly show?: boolean | undefined;
  /** Y 轴标题文案（如 `'营收 (万元)'`）。 */
  readonly name?: string | undefined;
  /** 最小值：支持数值、`'dataMin'` 或函数 `({ min, max }) => number`。 */
  readonly min?:
    | number
    | 'dataMin'
    | ((extent: { readonly min: number; readonly max: number }) => number)
    | undefined;
  /** 最大值：支持数值、`'dataMax'` 或函数 `({ min, max }) => number`。 */
  readonly max?:
    | number
    | 'dataMax'
    | ((extent: { readonly min: number; readonly max: number }) => number)
    | undefined;
  /** 期望刻度分段数，默认 5。 */
  readonly splitNumber?: number | undefined;
  readonly axisLine?: ChartAxisLineOption | undefined;
  readonly splitLine?: ChartSplitLineOption | undefined;
  readonly axisLabel?: ChartAxisLabelOption | undefined;
}

export interface ChartGridOption {
  readonly top?: number | undefined;
  readonly right?: number | undefined;
  readonly bottom?: number | undefined;
  readonly left?: number | undefined;
}

export interface ChartTooltipContext {
  readonly index: number;
  readonly label: string;
  readonly seriesName?: string | undefined;
  readonly value?: number | undefined;
  readonly percent?: number | undefined;
  readonly items?: ReadonlyArray<{
    readonly name: string;
    readonly value: number;
    readonly color: string;
  }>;
}

export interface ChartTooltipOption {
  readonly show?: boolean | undefined;
  readonly trigger?: 'axis' | 'item' | undefined;
  /** 自定义浮层内容渲染函数（返回纯文本或换行分段文本，安全零 XSS）。 */
  readonly formatter?: ((ctx: ChartTooltipContext) => string) | undefined;
}

export interface ChartLegendOption {
  readonly show?: boolean | undefined;
  readonly position?: 'top' | 'bottom' | undefined;
  readonly selectable?: boolean | undefined;
  /** 自定义图例名称格式化函数。 */
  readonly formatter?: ((name: string) => string) | undefined;
}

export interface ChartMarkLineItem {
  /** 参考线数值（对应 Y 轴或数值轴）。 */
  readonly value: number;
  /** 参考线标签：支持静态字符串或函数 `(value) => string`。 */
  readonly label?: string | ((value: number) => string) | undefined;
  readonly color?: string | undefined;
  readonly dashed?: boolean | undefined;
}

export interface ChartDataLabelOption {
  readonly show?: boolean | undefined;
  /** 数据点/柱顶数值格式化函数。 */
  readonly formatter?:
    | ((ctx: {
        readonly name: string;
        readonly label: string;
        readonly value: number;
        readonly index: number;
      }) => string)
    | undefined;
  readonly color?: string | undefined;
}

export interface ChartLineStyleOption {
  readonly width?: number | undefined;
  readonly dashed?: boolean | undefined;
}

export type ChartSeriesColor =
  | string
  | ((ctx: {
      readonly value: number;
      readonly index: number;
      readonly label: string;
      readonly seriesName: string;
    }) => string);

/** 执行轴刻度格式化器（支持 `{value}` 模板串或自定义函数）。 */
export function formatAxisTickLabel(
  value: string | number,
  index: number,
  formatter?: string | ((val: string | number, idx: number) => string),
): string {
  if (typeof formatter === 'function') return formatter(value, index);
  const base = typeof value === 'number' ? formatChartNumber(value) : value;
  if (typeof formatter === 'string' && formatter.length > 0) {
    return formatter.replace(/\{value\}/g, base);
  }
  return base;
}

/** 解析 Y 轴上下界配置（数值 / `'dataMin'` / `'dataMax'` / 函数回调）。 */
export function resolveAxisBound(
  bound:
    | number
    | 'dataMin'
    | 'dataMax'
    | ((extent: { readonly min: number; readonly max: number }) => number)
    | undefined,
  extent: { readonly min: number; readonly max: number },
  fallback: number,
): number {
  if (typeof bound === 'number' && Number.isFinite(bound)) return bound;
  if (bound === 'dataMin') return extent.min;
  if (bound === 'dataMax') return extent.max;
  if (typeof bound === 'function') {
    const out = bound(extent);
    if (Number.isFinite(out)) return out;
  }
  return fallback;
}

/** 解析系列颜色（支持静态字符串或按数据值动态变色的函数回调）。 */
export function resolveSeriesColor(
  color: ChartSeriesColor | undefined,
  seriesIndex: number,
  ctx?: {
    readonly value: number;
    readonly index: number;
    readonly label: string;
    readonly seriesName: string;
  },
): string {
  if (typeof color === 'function') {
    return ctx ? color(ctx) : pickChartColor(seriesIndex);
  }
  return pickChartColor(seriesIndex, color);
}

export interface AxisScale {
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly ticks: ReadonlyArray<number>;
}

/** 漂亮刻度算法（1 / 2 / 2.5 / 5 × 10^n）：避免出现 33.3333 等难读刻度。 */
export function niceAxisScale(rawMin: number, rawMax: number, tickCount = 5): AxisScale {
  const safeMin = Number.isFinite(rawMin) ? rawMin : 0;
  const safeMax = Number.isFinite(rawMax) ? rawMax : 100;
  let lo = Math.min(safeMin, safeMax);
  let hi = Math.max(safeMin, safeMax);
  if (lo === hi) {
    lo = lo > 0 ? 0 : lo - 1;
    hi = hi === 0 ? 10 : hi + Math.abs(hi) * 0.2;
  }
  const range = hi - lo;
  const roughStep = range / Math.max(2, tickCount - 1);
  const mag = 10 ** Math.floor(Math.log10(roughStep));
  const norm = roughStep / mag;
  const niceNorm = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10;
  const step = niceNorm * mag;
  const min = Math.floor(lo / step) * step;
  const max = Math.ceil(hi / step) * step;

  const ticks: number[] = [];
  for (let v = min; v <= max + step * 1e-6; v += step) {
    ticks.push(Number(v.toFixed(6)));
  }
  return { min, max, step, ticks };
}

export function formatChartNumber(n: number): string {
  if (!Number.isFinite(n)) return '0';
  const abs = Math.abs(n);
  if (abs >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (abs >= 10_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, '')}k`;
  return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.?0+$/, '');
}

/** 估算中英文混排 SVG 标签渲染宽度（px），用于动态留白与刻度防重叠抽稀。 */
export function estimateChartTextWidth(text: string, fontSize = 11): number {
  let units = 0;
  for (const ch of text) {
    units += /[\u2E80-\u9FFF\uF900-\uFAFF\uFE30-\uFE4F\uFF00-\uFFEF]/.test(ch) ? 1.04 : 0.62;
  }
  return Math.ceil(units * fontSize);
}

/** 按视觉宽度安全截断中英文混排标签，避免在窄图例或环形中心溢出重叠。 */
export function truncateChartLabel(text: string, maxPx: number, fontSize = 12): string {
  if (estimateChartTextWidth(text, fontSize) <= maxPx) return text;
  const ellipsisW = fontSize * 0.9;
  let acc = 0;
  let out = '';
  for (const ch of text) {
    const w =
      (/[\u2E80-\u9FFF\uF900-\uFAFF\uFE30-\uFE4F\uFF00-\uFFEF]/.test(ch) ? 1.04 : 0.62) * fontSize;
    if (acc + w + ellipsisW > maxPx) break;
    out += ch;
    acc += w;
  }
  return out ? `${out}…` : text.slice(0, 1);
}

/** 根据可用绘图区宽度与最长标签宽自动计算 X 轴刻度步进，确保刻度零重叠。 */
export function computeTickStep(
  labels: ReadonlyArray<string>,
  plotWidth: number,
  fontSize = 11,
  minGap = 14,
): number {
  if (labels.length <= 2) return 1;
  const maxW = Math.max(24, ...labels.map((l) => estimateChartTextWidth(l, fontSize)));
  const maxVisible = Math.max(2, Math.floor(plotWidth / (maxW + minGap)));
  return Math.max(1, Math.ceil(labels.length / maxVisible));
}

export interface ChartPoint {
  readonly x: number;
  readonly y: number;
}

/** 生成折线或 Catmull-Rom 三次贝塞尔平滑曲线 SVG `d` 路径。 */
export function buildLinePath(points: ReadonlyArray<ChartPoint>, smooth = false): string {
  if (points.length === 0) return '';
  const first = points[0];
  if (!first) return '';
  if (points.length === 1) return `M ${first.x.toFixed(2)} ${first.y.toFixed(2)}`;
  if (!smooth || points.length === 2) {
    return points
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`)
      .join(' ');
  }

  let d = `M ${first.x.toFixed(2)} ${first.y.toFixed(2)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)] ?? first;
    const p1 = points[i] ?? first;
    const p2 = points[i + 1] ?? first;
    const p3 = points[Math.min(points.length - 1, i + 2)] ?? p2;

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
}

/** 生成面积图封闭路径（衔接到底部基线）。 */
export function buildAreaPath(
  points: ReadonlyArray<ChartPoint>,
  baselineY: number,
  smooth = false,
): string {
  if (points.length < 2) return '';
  const line = buildLinePath(points, smooth);
  const first = points[0];
  const last = points[points.length - 1];
  if (!first || !last) return '';
  return `${line} L ${last.x.toFixed(2)} ${baselineY.toFixed(2)} L ${first.x.toFixed(2)} ${baselineY.toFixed(2)} Z`;
}

export interface PieDatum {
  readonly label: string;
  readonly value: number;
  readonly color?: string | undefined;
}

export interface ComputedPieSlice {
  readonly index: number;
  readonly label: string;
  readonly value: number;
  readonly percent: number;
  readonly color: string;
  readonly path: string;
  readonly midAngle: number;
  readonly centroidX: number;
  readonly centroidY: number;
}

function polarToCartesian(cx: number, cy: number, r: number, angleRad: number): ChartPoint {
  return { x: cx + r * Math.cos(angleRad), y: cy + r * Math.sin(angleRad) };
}

/** 生成饼图 / 环形图（innerR > 0）/ 南丁格尔玫瑰图（rose: true）的精确 SVG 扇区路径。 */
export function computePieArcs(
  items: ReadonlyArray<PieDatum>,
  cx: number,
  cy: number,
  outerR: number,
  innerR = 0,
  rose = false,
): ComputedPieSlice[] {
  const positive = items.filter((d) => d.value > 0);
  const total = positive.reduce((sum, d) => sum + d.value, 0);
  if (total <= 0) return [];
  const maxVal = Math.max(...positive.map((d) => d.value));

  let angle = -Math.PI / 2;
  return positive.map((item, idx) => {
    const share = item.value / total;
    const sweep = Math.min(Math.PI * 1.9999, share * Math.PI * 2);
    const startAngle = angle;
    const endAngle = angle + sweep;
    const midAngle = startAngle + sweep / 2;
    angle = endAngle;

    const rOut = rose ? innerR + (outerR - innerR) * (0.38 + 0.62 * (item.value / maxVal)) : outerR;
    const pStart = polarToCartesian(cx, cy, rOut, startAngle);
    const pEnd = polarToCartesian(cx, cy, rOut, endAngle);
    const largeArc = sweep > Math.PI ? 1 : 0;

    let path: string;
    if (innerR > 0) {
      const pInnerEnd = polarToCartesian(cx, cy, innerR, endAngle);
      const pInnerStart = polarToCartesian(cx, cy, innerR, startAngle);
      path = [
        `M ${pStart.x.toFixed(2)} ${pStart.y.toFixed(2)}`,
        `A ${rOut.toFixed(2)} ${rOut.toFixed(2)} 0 ${largeArc} 1 ${pEnd.x.toFixed(2)} ${pEnd.y.toFixed(2)}`,
        `L ${pInnerEnd.x.toFixed(2)} ${pInnerEnd.y.toFixed(2)}`,
        `A ${innerR.toFixed(2)} ${innerR.toFixed(2)} 0 ${largeArc} 0 ${pInnerStart.x.toFixed(2)} ${pInnerStart.y.toFixed(2)}`,
        'Z',
      ].join(' ');
    } else {
      path = [
        `M ${cx.toFixed(2)} ${cy.toFixed(2)}`,
        `L ${pStart.x.toFixed(2)} ${pStart.y.toFixed(2)}`,
        `A ${rOut.toFixed(2)} ${rOut.toFixed(2)} 0 ${largeArc} 1 ${pEnd.x.toFixed(2)} ${pEnd.y.toFixed(2)}`,
        'Z',
      ].join(' ');
    }

    const labelR = innerR > 0 ? (innerR + rOut) / 2 : rOut * 0.62;
    const centroid = polarToCartesian(cx, cy, labelR, midAngle);

    return {
      index: idx,
      label: item.label,
      value: item.value,
      percent: Number((share * 100).toFixed(1)),
      color: pickChartColor(idx, item.color),
      path,
      midAngle,
      centroidX: centroid.x,
      centroidY: centroid.y,
    };
  });
}

export interface RadarAxis {
  readonly label: string;
  readonly max: number;
}

/** 计算多维雷达图顶点坐标。 */
export function computeRadarVertices(
  axes: ReadonlyArray<RadarAxis>,
  values: ReadonlyArray<number>,
  cx: number,
  cy: number,
  radius: number,
): ChartPoint[] {
  const count = axes.length;
  if (count === 0) return [];
  return axes.map((axis, i) => {
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / count;
    const ratio = Math.max(0, Math.min(1, (values[i] ?? 0) / Math.max(1e-6, axis.max)));
    return polarToCartesian(cx, cy, radius * ratio, angle);
  });
}

export interface FunnelStage {
  readonly label: string;
  readonly value: number;
  readonly color?: string | undefined;
}

export interface ComputedFunnelStage {
  readonly index: number;
  readonly label: string;
  readonly value: number;
  readonly color: string;
  readonly points: string;
  readonly conversionFromPrev: number;
  readonly conversionFromTop: number;
  readonly centerY: number;
}

/** 计算转化漏斗梯形几何与逐层转化率。 */
export function computeFunnelTrapezoids(
  stages: ReadonlyArray<FunnelStage>,
  width: number,
  height: number,
  gap = 4,
): ComputedFunnelStage[] {
  if (stages.length === 0) return [];
  const topVal = Math.max(1, stages[0]?.value ?? 1);
  const maxVal = Math.max(1, ...stages.map((s) => s.value));
  const rowH = (height - gap * (stages.length - 1)) / stages.length;

  return stages.map((stage, i) => {
    const nextStage = stages[i + 1];
    const wTop = Math.max(width * 0.36, (stage.value / maxVal) * width);
    const wBot = nextStage
      ? Math.max(width * 0.32, (nextStage.value / maxVal) * width)
      : Math.max(width * 0.28, wTop * 0.78);
    const y0 = i * (rowH + gap);
    const y1 = y0 + rowH;
    const xTopL = (width - wTop) / 2;
    const xTopR = xTopL + wTop;
    const xBotL = (width - wBot) / 2;
    const xBotR = xBotL + wBot;
    const prevVal = i === 0 ? stage.value : Math.max(1, stages[i - 1]?.value ?? 1);

    return {
      index: i,
      label: stage.label,
      value: stage.value,
      color: pickChartColor(i, stage.color),
      points: `${xTopL.toFixed(1)},${y0.toFixed(1)} ${xTopR.toFixed(1)},${y0.toFixed(1)} ${xBotR.toFixed(1)},${y1.toFixed(1)} ${xBotL.toFixed(1)},${y1.toFixed(1)}`,
      conversionFromPrev: Number(((stage.value / prevVal) * 100).toFixed(1)),
      conversionFromTop: Number(((stage.value / topVal) * 100).toFixed(1)),
      centerY: y0 + rowH / 2,
    };
  });
}

export interface ComputedGauge {
  readonly ratio: number;
  readonly trackPath: string;
  readonly valuePath: string;
  readonly pointerX: number;
  readonly pointerY: number;
  readonly angleDeg: number;
}

/** 计算 240° 仪表盘弧轨、高亮值弧与指针坐标。 */
export function computeGaugeArc(
  value: number,
  min: number,
  max: number,
  cx: number,
  cy: number,
  radius: number,
): ComputedGauge {
  const startRad = (150 * Math.PI) / 180;
  const sweepMax = (240 * Math.PI) / 180;
  const ratio = Math.max(0, Math.min(1, (value - min) / Math.max(1e-6, max - min)));
  const endTrack = startRad + sweepMax;
  const endVal = startRad + sweepMax * ratio;

  const arcPath = (a0: number, a1: number) => {
    const p0 = polarToCartesian(cx, cy, radius, a0);
    const p1 = polarToCartesian(cx, cy, radius, a1);
    const large = a1 - a0 > Math.PI ? 1 : 0;
    return `M ${p0.x.toFixed(2)} ${p0.y.toFixed(2)} A ${radius.toFixed(2)} ${radius.toFixed(2)} 0 ${large} 1 ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`;
  };

  const tip = polarToCartesian(cx, cy, radius * 0.76, endVal);
  return {
    ratio,
    trackPath: arcPath(startRad, endTrack),
    valuePath: ratio > 0.002 ? arcPath(startRad, endVal) : '',
    pointerX: tip.x,
    pointerY: tip.y,
    angleDeg: (endVal * 180) / Math.PI,
  };
}

export interface CandleDatum {
  readonly label: string;
  readonly open: number;
  readonly high: number;
  readonly low: number;
  readonly close: number;
  readonly volume?: number | undefined;
}

export interface ComputedCandle {
  readonly index: number;
  readonly datum: CandleDatum;
  readonly bullish: boolean;
  readonly x: number;
  readonly bodyTop: number;
  readonly bodyHeight: number;
  readonly wickTop: number;
  readonly wickBottom: number;
  readonly volumeHeight: number;
  readonly ma5?: number | undefined;
}

/** 计算金融 K 线图坐标、MA5 均线与底部成交量柱高。 */
export function computeCandlestickLayout(
  candles: ReadonlyArray<CandleDatum>,
  plotLeft: number,
  plotTop: number,
  plotWidth: number,
  priceHeight: number,
  volumeHeight: number,
): {
  readonly priceScale: AxisScale;
  readonly items: ComputedCandle[];
  readonly ma5Points: ChartPoint[];
  readonly candleWidth: number;
} {
  if (candles.length === 0) {
    return {
      priceScale: niceAxisScale(0, 100),
      items: [],
      ma5Points: [],
      candleWidth: 8,
    };
  }
  const minLow = Math.min(...candles.map((c) => c.low));
  const maxHigh = Math.max(...candles.map((c) => c.high));
  const priceScale = niceAxisScale(minLow, maxHigh, 5);
  const maxVol = Math.max(1, ...candles.map((c) => c.volume ?? 0));
  const stepX = plotWidth / candles.length;
  const candleWidth = Math.max(4, Math.min(18, stepX * 0.58));

  const mapY = (val: number) => {
    const t = (val - priceScale.min) / Math.max(1e-6, priceScale.max - priceScale.min);
    return plotTop + priceHeight * (1 - t);
  };

  const ma5Points: ChartPoint[] = [];
  const items: ComputedCandle[] = candles.map((datum, i) => {
    const x = plotLeft + stepX * (i + 0.5);
    const yOpen = mapY(datum.open);
    const yClose = mapY(datum.close);
    const bodyTop = Math.min(yOpen, yClose);
    const bodyHeight = Math.max(2, Math.abs(yClose - yOpen));
    const wickTop = mapY(datum.high);
    const wickBottom = mapY(datum.low);
    const vH = datum.volume ? (datum.volume / maxVol) * volumeHeight : 0;

    let ma5: number | undefined;
    if (i >= 4) {
      let sum = 0;
      for (let j = i - 4; j <= i; j++) sum += candles[j]?.close ?? 0;
      ma5 = Number((sum / 5).toFixed(2));
      ma5Points.push({ x, y: mapY(ma5) });
    }

    return {
      index: i,
      datum,
      bullish: datum.close >= datum.open,
      x,
      bodyTop,
      bodyHeight,
      wickTop,
      wickBottom,
      volumeHeight: vH,
      ma5,
    };
  });

  return { priceScale, items, ma5Points, candleWidth };
}

/** 导出独立可打开的 SVG 源码字符串（把 var(--ms-*) 解析为当前真实主题色）。 */
export function serializeChartSvg(svg: SVGSVGElement | null): string {
  if (!svg || typeof window === 'undefined') return '';
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  const rootStyles = getComputedStyle(document.documentElement);
  let xml = new XMLSerializer().serializeToString(clone);
  xml = xml.replace(/var\((--ms-[a-z0-9-]+)(?:,\s*([^)]+))?\)/gi, (_m, varName, fallback) => {
    const resolved = rootStyles.getPropertyValue(varName).trim();
    return resolved || fallback || '#7c3aed';
  });
  return xml;
}

export interface ChartTooltipPosition {
  readonly left: number;
  readonly top: number;
  readonly flippedLeft: boolean;
}

/**
 * 纯自研图表 Tooltip 指针跟随与容器限位（confine）算法：
 * 优先落在指针/锚点右侧 +14px；右侧空间不足时自动翻转至左侧（flippedLeft=true，配合 translateX(-100%)）；
 * 纵向以指针为中心并严格限位在容器上下安全边距内。
 */
export function computeChartTooltipPosition(
  pointerX: number | null,
  pointerY: number | null,
  stageWidth: number,
  stageHeight: number,
  fallbackAnchorX: number,
  fallbackAnchorY: number,
  rowCount = 2,
  estWidth = 216,
): ChartTooltipPosition {
  const safeW = Math.max(240, stageWidth);
  const safeH = Math.max(140, stageHeight);
  const estH = 38 + Math.max(1, rowCount) * 22;
  const gap = 14;
  const pad = 8;

  const px = pointerX ?? fallbackAnchorX;
  const py = pointerY ?? fallbackAnchorY;

  const preferRight = px + gap + estWidth <= safeW - pad;
  const canFlipLeft = px - gap >= 168;

  let left: number;
  let flippedLeft = false;
  if (preferRight) {
    left = Math.max(pad, Math.min(safeW - estWidth - pad, px + gap));
  } else if (canFlipLeft) {
    left = Math.min(safeW - pad, px - gap);
    flippedLeft = true;
  } else {
    left = pad;
  }

  const maxTop = Math.max(pad, safeH - estH - pad);
  const top = Math.max(pad, Math.min(maxTop, py - estH / 2));

  return { left: Math.round(left), top: Math.round(top), flippedLeft };
}

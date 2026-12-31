// biome-ignore-all lint/a11y/noStaticElementInteractions: 纯图表 SVG 悬停浮层提示，非表单交互控件
import {
  buildAreaPath,
  buildLinePath,
  type CandleDatum,
  type ChartDataLabelOption,
  type ChartGridOption,
  type ChartLegendOption,
  type ChartLineStyleOption,
  type ChartMarkLineItem,
  type ChartSeriesColor,
  type ChartTooltipContext,
  type ChartTooltipOption,
  type ChartXAxisOption,
  type ChartYAxisOption,
  computeCandlestickLayout,
  computeChartTooltipPosition,
  computeFunnelTrapezoids,
  computeGaugeArc,
  computePieArcs,
  computeRadarVertices,
  computeTickStep,
  estimateChartTextWidth,
  type FunnelStage,
  formatAxisTickLabel,
  formatChartNumber,
  niceAxisScale,
  type PieDatum,
  pickChartColor,
  type RadarAxis,
  resolveAxisBound,
  resolveSeriesColor,
  serializeChartSvg,
  truncateChartLabel,
} from '@magic-scope/core';
import {
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  type RefObject,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';

export interface ChartSeries {
  readonly name: string;
  readonly data: ReadonlyArray<number>;
  /** 固定色值或按数据点动态返回色值的函数 `(ctx) => string`（类似 ECharts itemStyle.color）。 */
  readonly color?: ChartSeriesColor | undefined;
  /** 覆盖图级平滑曲线开关。 */
  readonly smooth?: boolean | undefined;
  /** 覆盖图级面积填充开关。 */
  readonly area?: boolean | undefined;
  /** 折线样式（线宽 / 虚线预测线）。 */
  readonly lineStyle?: ChartLineStyleOption | undefined;
  /** 数据点圆半径（px）。 */
  readonly symbolSize?: number | undefined;
  /** 数据点/柱顶数值标签配置（支持函数 formatter）。 */
  readonly label?: ChartDataLabelOption | undefined;
}

export interface ChartBaseProps {
  readonly title?: string | undefined;
  readonly subtitle?: string | undefined;
  readonly height?: number | undefined;
  readonly exportable?: boolean | undefined;
  readonly className?: string | undefined;
  /** ECharts 风格网格边距配置（left / right / top / bottom）。 */
  readonly grid?: ChartGridOption | undefined;
  /** ECharts 风格图例配置（显隐 / 顶部或底部 / 名称格式化函数）。 */
  readonly legend?: ChartLegendOption | undefined;
  /** ECharts 风格提示框配置（显隐 / 触发模式 / formatter 函数回调）。 */
  readonly tooltip?: ChartTooltipOption | undefined;
  /** 点击数据点 / 柱子 / 扇区触发的交互事件回调。 */
  readonly onDatumClick?: ((ctx: ChartTooltipContext) => void) | undefined;
}

function downloadChartSvg(svg: SVGSVGElement | null, fileName: string): void {
  const xml = serializeChartSvg(svg);
  if (!xml) return;
  const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${fileName}.svg`;
  a.click();
  URL.revokeObjectURL(url);
}

interface StagePointer {
  readonly x: number;
  readonly y: number;
}

interface ChartStageSize {
  readonly width: number;
  readonly stageWidth: number;
  readonly stageHeight: number;
}

/**
 * 监听图表舞台容器真实像素尺寸，使笛卡尔坐标系 SVG viewBox 与物理 CSS 像素保持 1:1 映射：
 * 宽屏下不再等比放大导致文字/柱子畸大，窄屏下仍自动贴合容器宽度。
 */
function useChartStageSize(
  ref: RefObject<HTMLDivElement | null>,
  fallbackWidth = 640,
  minWidth = 260,
  maxWidth = 1160,
): ChartStageSize {
  const [size, setSize] = useState<ChartStageSize>({
    width: Math.max(minWidth, Math.min(maxWidth, fallbackWidth)),
    stageWidth: fallbackWidth,
    stageHeight: 0,
  });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      const rawW = rect.width || el.clientWidth;
      const rawH = rect.height || el.clientHeight;
      if (rawW > 0) {
        const clampedW = Math.round(Math.max(minWidth, Math.min(maxWidth, rawW)));
        const stageW = Math.round(rawW);
        const stageH = Math.round(rawH);
        setSize((prev) =>
          prev.width === clampedW && prev.stageWidth === stageW && prev.stageHeight === stageH
            ? prev
            : { width: clampedW, stageWidth: stageW, stageHeight: stageH },
        );
      }
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, minWidth, maxWidth]);

  return size;
}

function readStagePointer(
  e: ReactMouseEvent<HTMLElement | SVGElement>,
  stageEl: HTMLDivElement | null,
): StagePointer | null {
  if (!stageEl) return null;
  const rect = stageEl.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;
  return {
    x: e.clientX - rect.left,
    y: e.clientY - rect.top,
  };
}

function buildTooltipStyle(
  pointer: StagePointer | null,
  stageWidth: number,
  stageHeight: number,
  fallbackAnchorX: number,
  fallbackAnchorY: number,
  rowCount = 2,
): CSSProperties {
  const pos = computeChartTooltipPosition(
    pointer ? pointer.x : null,
    pointer ? pointer.y : null,
    stageWidth,
    stageHeight,
    fallbackAnchorX,
    fallbackAnchorY,
    rowCount,
  );
  return {
    left: `${pos.left}px`,
    top: `${pos.top}px`,
    ...(pos.flippedLeft ? { transform: 'translateX(-100%)' } : {}),
  };
}

/* =========================== 1. LineChart 折线 / 面积图 =========================== */
export interface LineChartProps extends ChartBaseProps {
  readonly labels: ReadonlyArray<string>;
  readonly series: ReadonlyArray<ChartSeries>;
  readonly smooth?: boolean | undefined;
  readonly area?: boolean | undefined;
  readonly showPoints?: boolean | undefined;
  /** X 轴细粒度配置（轴名 / 刻度格式化函数 / 旋转角度 / 分隔线 / 抽稀间隔）。 */
  readonly xAxis?: ChartXAxisOption | undefined;
  /** Y 轴细粒度配置（轴名 / min / max 支持函数 / 分段数 / 刻度格式化函数 / 网格线）。 */
  readonly yAxis?: ChartYAxisOption | undefined;
  /** 水平警戒线 / 目标基准线数组（支持函数标签）。 */
  readonly markLine?: ReadonlyArray<ChartMarkLineItem> | undefined;
}

export function LineChart({
  title,
  subtitle,
  labels,
  series,
  smooth = true,
  area = true,
  showPoints = true,
  xAxis,
  yAxis,
  grid,
  legend,
  tooltip,
  markLine,
  onDatumClick,
  height = 280,
  exportable = true,
  className,
}: LineChartProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const stageRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const stage = useChartStageSize(stageRef, 640);
  const [hidden, setHidden] = useState<Record<string, boolean>>({});
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [pointer, setPointer] = useState<StagePointer | null>(null);

  const visible = useMemo(() => series.filter((s) => !hidden[s.name]), [series, hidden]);
  const allVals = useMemo(
    () => [...visible.flatMap((s) => s.data), ...(markLine ?? []).map((m) => m.value)],
    [visible, markLine],
  );
  const scale = useMemo(() => {
    const rawMin = allVals.length ? Math.min(...allVals) : 0;
    const rawMax = allVals.length ? Math.max(...allVals) : 100;
    const extent = { min: rawMin, max: rawMax };
    const lo = resolveAxisBound(yAxis?.min, extent, Math.min(0, rawMin));
    const hi = resolveAxisBound(yAxis?.max, extent, Math.max(10, rawMax));
    return niceAxisScale(lo, hi, yAxis?.splitNumber ?? 5);
  }, [allVals, yAxis?.min, yAxis?.max, yAxis?.splitNumber]);

  const yFontSize = yAxis?.axisLabel?.fontSize ?? 11;
  const xFontSize = xAxis?.axisLabel?.fontSize ?? 11;
  const formattedYTicks = useMemo(
    () => scale.ticks.map((t, i) => formatAxisTickLabel(t, i, yAxis?.axisLabel?.formatter)),
    [scale.ticks, yAxis?.axisLabel?.formatter],
  );
  const formattedXLabels = useMemo(
    () => labels.map((l, i) => formatAxisTickLabel(l, i, xAxis?.axisLabel?.formatter)),
    [labels, xAxis?.axisLabel?.formatter],
  );

  const W = stage.width;
  const H = height;
  const showYAxis = yAxis?.show !== false;
  const showXAxis = xAxis?.show !== false;
  const maxYTickW = showYAxis
    ? Math.max(36, ...formattedYTicks.map((t) => estimateChartTextWidth(t, yFontSize)))
    : 8;
  const xRotate = xAxis?.axisLabel?.rotate ?? 0;
  const xNameW = xAxis?.name ? estimateChartTextWidth(xAxis.name, 11) + 12 : 0;
  const lastXHalf = Math.ceil(
    estimateChartTextWidth(formattedXLabels[formattedXLabels.length - 1] ?? '', xFontSize) / 2,
  );
  const pad = {
    l: grid?.left ?? (showYAxis ? maxYTickW + 16 : 16),
    r: grid?.right ?? Math.max(24, lastXHalf + 10, xNameW + 12),
    t: grid?.top ?? (yAxis?.name ? 28 : 18),
    b: grid?.bottom ?? (showXAxis ? (Math.abs(xRotate) >= 20 ? 48 : 34) : 16),
  };
  const plotW = W - pad.l - pad.r;
  const plotH = H - pad.t - pad.b;
  const xInterval = xAxis?.axisLabel?.interval;
  const xStep =
    typeof xInterval === 'number'
      ? Math.max(1, xInterval + 1)
      : computeTickStep(formattedXLabels, plotW, xFontSize, 14);
  const mapX = (i: number) =>
    labels.length <= 1 ? pad.l + plotW / 2 : pad.l + (i / (labels.length - 1)) * plotW;
  const mapY = (v: number) =>
    pad.t + plotH * (1 - (v - scale.min) / Math.max(1e-6, scale.max - scale.min));

  const showLegend = legend?.show !== false;
  const legendPos = legend?.position ?? 'top';
  const legendSelectable = legend?.selectable !== false;
  const legendNodes = showLegend ? (
    <div
      className={['ms-chart__legend', legendPos === 'bottom' && 'ms-chart__legend--bottom']
        .filter(Boolean)
        .join(' ')}
    >
      {series.map((s, si) => {
        const color = resolveSeriesColor(s.color, si);
        const isHidden = Boolean(hidden[s.name]);
        const dispName = legend?.formatter ? legend.formatter(s.name) : s.name;
        return (
          <button
            key={s.name}
            type="button"
            className="ms-chart__legend-btn"
            data-hidden={isHidden ? 'true' : undefined}
            onClick={() =>
              legendSelectable && setHidden((prev) => ({ ...prev, [s.name]: !prev[s.name] }))
            }
          >
            <span className="ms-chart__dot" style={{ background: color }} />
            {dispName}
          </button>
        );
      })}
      {legendPos === 'top' && exportable ? (
        <button
          type="button"
          className="ms-chart__export"
          onClick={() => downloadChartSvg(svgRef.current, 'line-chart')}
        >
          导出 SVG
        </button>
      ) : null}
    </div>
  ) : exportable ? (
    <button
      type="button"
      className="ms-chart__export"
      onClick={() => downloadChartSvg(svgRef.current, 'line-chart')}
    >
      导出 SVG
    </button>
  ) : null;

  const tooltipCtx: ChartTooltipContext | null =
    hoverIdx !== null && labels[hoverIdx] !== undefined
      ? {
          index: hoverIdx,
          label: formattedXLabels[hoverIdx] ?? labels[hoverIdx] ?? '',
          items: visible.map((s) => {
            const origIdx = series.indexOf(s);
            const val = s.data[hoverIdx] ?? 0;
            return {
              name: s.name,
              value: val,
              color: resolveSeriesColor(s.color, origIdx >= 0 ? origIdx : 0, {
                value: val,
                index: hoverIdx,
                label: labels[hoverIdx] ?? '',
                seriesName: s.name,
              }),
            };
          }),
        }
      : null;

  return (
    <section className={['ms-chart', className].filter(Boolean).join(' ')}>
      <div className="ms-chart__head">
        <div className="ms-chart__titles">
          {title ? <h3 className="ms-chart__title">{title}</h3> : null}
          {subtitle ? <p className="ms-chart__subtitle">{subtitle}</p> : null}
        </div>
        {legendPos === 'top' ? (
          legendNodes
        ) : exportable ? (
          <button
            type="button"
            className="ms-chart__export"
            onClick={() => downloadChartSvg(svgRef.current, 'line-chart')}
          >
            导出 SVG
          </button>
        ) : null}
      </div>
      <div
        ref={stageRef}
        className="ms-chart__stage"
        onMouseMove={(e) => {
          const p = readStagePointer(e, stageRef.current);
          if (p) setPointer(p);
        }}
        onMouseLeave={() => {
          setHoverIdx(null);
          setPointer(null);
        }}
      >
        <svg
          ref={svgRef}
          className="ms-chart__svg"
          viewBox={`0 0 ${W} ${H}`}
          style={{ blockSize: `${H}px`, maxBlockSize: `${H}px` }}
          role="img"
          aria-label={title ?? 'Line chart'}
        >
          <defs>
            {series.map((s, si) => {
              const color = resolveSeriesColor(s.color, si);
              return (
                <linearGradient key={s.name} id={`${uid}-g-${si}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity="0.28" />
                  <stop offset="100%" stopColor={color} stopOpacity="0.01" />
                </linearGradient>
              );
            })}
          </defs>

          {yAxis?.name ? (
            <text className="ms-chart__axis-name" x={pad.l} y={Math.max(12, pad.t - 10)}>
              {yAxis.name}
            </text>
          ) : null}
          {xAxis?.name ? (
            <text className="ms-chart__axis-name" x={W - 4} y={pad.t + plotH + 4} textAnchor="end">
              {xAxis.name}
            </text>
          ) : null}

          {scale.ticks.map((tick, ti) => {
            const y = mapY(tick);
            const showSplit = yAxis?.splitLine?.show !== false;
            return (
              <g key={tick}>
                {showSplit ? (
                  <line
                    className="ms-chart__grid"
                    x1={pad.l}
                    y1={y}
                    x2={W - pad.r}
                    y2={y}
                    style={{
                      stroke: yAxis?.splitLine?.color,
                      strokeDasharray: yAxis?.splitLine?.dashed === false ? 'none' : undefined,
                    }}
                  />
                ) : null}
                {showYAxis && yAxis?.axisLabel?.show !== false ? (
                  <text
                    className="ms-chart__tick"
                    x={pad.l - 8}
                    y={y + 4}
                    textAnchor="end"
                    style={{ fill: yAxis?.axisLabel?.color, fontSize: `${yFontSize}px` }}
                  >
                    {formattedYTicks[ti]}
                  </text>
                ) : null}
              </g>
            );
          })}

          {yAxis?.axisLine?.show ? (
            <line
              className="ms-chart__axis-line"
              x1={pad.l}
              y1={pad.t}
              x2={pad.l}
              y2={pad.t + plotH}
              style={{ stroke: yAxis.axisLine.color }}
            />
          ) : null}
          {xAxis?.axisLine?.show !== false ? (
            <line
              className="ms-chart__axis-line"
              x1={pad.l}
              y1={pad.t + plotH}
              x2={W - pad.r}
              y2={pad.t + plotH}
              style={{ stroke: xAxis?.axisLine?.color }}
            />
          ) : null}

          {showXAxis &&
            xAxis?.axisLabel?.show !== false &&
            labels.map((lbl, i) => {
              if (i % xStep !== 0 && i !== labels.length - 1) return null;
              if (xStep > 1 && i !== labels.length - 1 && labels.length - 1 - i < xStep * 0.6) {
                return null;
              }
              const tx = mapX(i);
              const ty = H - (Math.abs(xRotate) >= 20 ? 18 : 8);
              return (
                <text
                  key={lbl}
                  className="ms-chart__tick"
                  x={tx}
                  y={ty}
                  textAnchor={xRotate < -10 ? 'end' : xRotate > 10 ? 'start' : 'middle'}
                  transform={xRotate ? `rotate(${xRotate}, ${tx}, ${ty})` : undefined}
                  style={{ fill: xAxis?.axisLabel?.color, fontSize: `${xFontSize}px` }}
                >
                  {formattedXLabels[i]}
                </text>
              );
            })}

          {markLine?.map((ml) => {
            const my = mapY(ml.value);
            const mlColor = ml.color ?? 'var(--ms-color-warning, #f59e0b)';
            const mlText =
              typeof ml.label === 'function'
                ? ml.label(ml.value)
                : (ml.label ?? `目标 ${formatChartNumber(ml.value)}`);
            return (
              <g key={`ml-${ml.value}-${mlText}`}>
                <line
                  className="ms-chart__markline"
                  x1={pad.l}
                  y1={my}
                  x2={W - pad.r}
                  y2={my}
                  stroke={mlColor}
                  strokeDasharray={ml.dashed === false ? undefined : '5 4'}
                />
                <text
                  className="ms-chart__markline-lbl"
                  x={pad.l + 8}
                  y={my - 6}
                  textAnchor="start"
                  fill={mlColor}
                >
                  {mlText}
                </text>
              </g>
            );
          })}

          {series.map((s, si) => {
            if (hidden[s.name]) return null;
            const color = resolveSeriesColor(s.color, si);
            const isSmooth = s.smooth ?? smooth;
            const isArea = s.area ?? area;
            const pts = s.data.map((v, i) => ({ x: mapX(i), y: mapY(v), val: v }));
            const symR = s.symbolSize ?? 3;
            return (
              <g key={s.name}>
                {isArea ? (
                  <path
                    d={buildAreaPath(pts, pad.t + plotH, isSmooth)}
                    fill={`url(#${uid}-g-${si})`}
                  />
                ) : null}
                <path
                  d={buildLinePath(pts, isSmooth)}
                  fill="none"
                  stroke={color}
                  strokeWidth={s.lineStyle?.width ?? 2.4}
                  strokeDasharray={s.lineStyle?.dashed ? '6 4' : undefined}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {showPoints
                  ? pts.map((pt, i) => {
                      const ptColor = resolveSeriesColor(s.color, si, {
                        value: pt.val,
                        index: i,
                        label: labels[i] ?? '',
                        seriesName: s.name,
                      });
                      return (
                        <g key={`${s.name}-${labels[i] ?? i}`}>
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r={hoverIdx === i ? symR + 2 : symR}
                            fill="var(--ms-color-surface)"
                            stroke={ptColor}
                            strokeWidth={2}
                          />
                          {s.label?.show && (i % xStep === 0 || i === pts.length - 1) ? (
                            <text
                              className="ms-chart__datalabel"
                              x={i === 0 ? pt.x + 6 : i === pts.length - 1 ? pt.x - 6 : pt.x}
                              y={pt.y - 8}
                              textAnchor={
                                i === 0 ? 'start' : i === pts.length - 1 ? 'end' : 'middle'
                              }
                              style={{ fill: s.label.color }}
                            >
                              {s.label.formatter
                                ? s.label.formatter({
                                    name: s.name,
                                    label: labels[i] ?? '',
                                    value: pt.val,
                                    index: i,
                                  })
                                : formatChartNumber(pt.val)}
                            </text>
                          ) : null}
                        </g>
                      );
                    })
                  : null}
              </g>
            );
          })}

          {hoverIdx !== null ? (
            <line
              className="ms-chart__crosshair"
              x1={mapX(hoverIdx)}
              y1={pad.t}
              x2={mapX(hoverIdx)}
              y2={pad.t + plotH}
            />
          ) : null}

          {labels.map((lbl, i) => {
            const bandW = plotW / Math.max(1, labels.length);
            return (
              <rect
                key={`hit-${lbl}`}
                x={Math.max(pad.l, mapX(i) - bandW / 2)}
                y={pad.t}
                width={bandW}
                height={plotH}
                fill="transparent"
                style={{ cursor: onDatumClick ? 'pointer' : undefined }}
                onMouseEnter={(e) => {
                  setHoverIdx(i);
                  const p = readStagePointer(e, stageRef.current);
                  if (p) setPointer(p);
                }}
                onClick={() => {
                  if (!onDatumClick) return;
                  onDatumClick({
                    index: i,
                    label: formattedXLabels[i] ?? lbl,
                    items: visible.map((s) => ({
                      name: s.name,
                      value: s.data[i] ?? 0,
                      color: resolveSeriesColor(s.color, Math.max(0, series.indexOf(s))),
                    })),
                  });
                }}
              />
            );
          })}
        </svg>

        {tooltip?.show !== false && tooltipCtx && hoverIdx !== null ? (
          <div
            className="ms-chart__tooltip"
            style={buildTooltipStyle(
              pointer,
              stage.stageWidth,
              stage.stageHeight || H,
              mapX(hoverIdx),
              visible.length > 0
                ? Math.min(...visible.map((s) => mapY(s.data[hoverIdx] ?? 0)))
                : pad.t + plotH * 0.4,
              tooltipCtx.items?.length ?? 2,
            )}
          >
            {tooltip?.formatter ? (
              <div className="ms-chart__tooltip-custom">{tooltip.formatter(tooltipCtx)}</div>
            ) : (
              <>
                <div className="ms-chart__tooltip-title">{tooltipCtx.label}</div>
                {tooltipCtx.items?.map((item) => (
                  <div key={item.name} className="ms-chart__tooltip-row">
                    <span className="ms-chart__tooltip-name">
                      <span className="ms-chart__dot" style={{ background: item.color }} />
                      {item.name}
                    </span>
                    <span className="ms-chart__tooltip-val">{formatChartNumber(item.value)}</span>
                  </div>
                ))}
              </>
            )}
          </div>
        ) : null}
      </div>
      {legendPos === 'bottom' ? legendNodes : null}
    </section>
  );
}

/* =========================== 2. BarChart 柱状 / 堆叠 / 条形图 =========================== */
export interface BarChartProps extends ChartBaseProps {
  readonly labels: ReadonlyArray<string>;
  readonly series: ReadonlyArray<ChartSeries>;
  readonly stacked?: boolean | undefined;
  readonly horizontal?: boolean | undefined;
  readonly barRadius?: number | undefined;
  readonly xAxis?: ChartXAxisOption | undefined;
  readonly yAxis?: ChartYAxisOption | undefined;
  readonly markLine?: ReadonlyArray<ChartMarkLineItem> | undefined;
}

export function BarChart({
  title,
  subtitle,
  labels,
  series,
  stacked = false,
  horizontal = false,
  barRadius = 3,
  xAxis,
  yAxis,
  grid,
  legend,
  tooltip,
  markLine,
  onDatumClick,
  height = 280,
  exportable = true,
  className,
}: BarChartProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const stage = useChartStageSize(stageRef, 640);
  const [hidden, setHidden] = useState<Record<string, boolean>>({});
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [pointer, setPointer] = useState<StagePointer | null>(null);

  const visible = useMemo(() => series.filter((s) => !hidden[s.name]), [series, hidden]);
  const maxVal = useMemo(() => {
    const mlMax = Math.max(0, ...(markLine ?? []).map((m) => m.value));
    if (visible.length === 0) return Math.max(100, mlMax);
    if (stacked) {
      return Math.max(
        10,
        mlMax,
        ...labels.map((_, i) => visible.reduce((sum, s) => sum + Math.max(0, s.data[i] ?? 0), 0)),
      );
    }
    return Math.max(10, mlMax, ...visible.flatMap((s) => s.data));
  }, [labels, visible, stacked, markLine]);

  const scale = useMemo(() => {
    const extent = { min: 0, max: maxVal };
    const lo = resolveAxisBound(yAxis?.min, extent, 0);
    const hi = resolveAxisBound(yAxis?.max, extent, maxVal);
    return niceAxisScale(lo, hi, yAxis?.splitNumber ?? 5);
  }, [maxVal, yAxis?.min, yAxis?.max, yAxis?.splitNumber]);

  const formattedValTicks = useMemo(
    () => scale.ticks.map((t, i) => formatAxisTickLabel(t, i, yAxis?.axisLabel?.formatter)),
    [scale.ticks, yAxis?.axisLabel?.formatter],
  );
  const formattedCatLabels = useMemo(
    () => labels.map((l, i) => formatAxisTickLabel(l, i, xAxis?.axisLabel?.formatter)),
    [labels, xAxis?.axisLabel?.formatter],
  );

  const W = stage.width;
  const H = height;
  const maxLeftW = horizontal
    ? Math.max(54, Math.min(132, ...formattedCatLabels.map((l) => estimateChartTextWidth(l, 11))))
    : Math.max(36, ...formattedValTicks.map((t) => estimateChartTextWidth(t, 11)));
  const pad = {
    l: grid?.left ?? maxLeftW + 16,
    r: grid?.right ?? 24,
    t: grid?.top ?? (yAxis?.name ? 28 : 18),
    b: grid?.bottom ?? 34,
  };
  const plotW = W - pad.l - pad.r;
  const plotH = H - pad.t - pad.b;
  const xStep = horizontal ? 1 : computeTickStep(formattedCatLabels, plotW, 11, 12);

  const tooltipCtx: ChartTooltipContext | null =
    hoverIdx !== null && labels[hoverIdx] !== undefined
      ? {
          index: hoverIdx,
          label: formattedCatLabels[hoverIdx] ?? labels[hoverIdx] ?? '',
          items: visible.map((s) => {
            const origIdx = Math.max(0, series.indexOf(s));
            const val = s.data[hoverIdx] ?? 0;
            return {
              name: s.name,
              value: val,
              color: resolveSeriesColor(s.color, origIdx, {
                value: val,
                index: hoverIdx,
                label: labels[hoverIdx] ?? '',
                seriesName: s.name,
              }),
            };
          }),
        }
      : null;

  return (
    <section className={['ms-chart', className].filter(Boolean).join(' ')}>
      <div className="ms-chart__head">
        <div className="ms-chart__titles">
          {title ? <h3 className="ms-chart__title">{title}</h3> : null}
          {subtitle ? <p className="ms-chart__subtitle">{subtitle}</p> : null}
        </div>
        <div className="ms-chart__legend">
          {legend?.show !== false &&
            series.map((s, si) => (
              <button
                key={s.name}
                type="button"
                className="ms-chart__legend-btn"
                data-hidden={hidden[s.name] ? 'true' : undefined}
                onClick={() => setHidden((prev) => ({ ...prev, [s.name]: !prev[s.name] }))}
              >
                <span
                  className="ms-chart__dot"
                  style={{ background: resolveSeriesColor(s.color, si) }}
                />
                {legend?.formatter ? legend.formatter(s.name) : s.name}
              </button>
            ))}
          {exportable ? (
            <button
              type="button"
              className="ms-chart__export"
              onClick={() => downloadChartSvg(svgRef.current, 'bar-chart')}
            >
              导出 SVG
            </button>
          ) : null}
        </div>
      </div>
      <div
        ref={stageRef}
        className="ms-chart__stage"
        onMouseMove={(e) => {
          const p = readStagePointer(e, stageRef.current);
          if (p) setPointer(p);
        }}
        onMouseLeave={() => {
          setHoverIdx(null);
          setPointer(null);
        }}
      >
        <svg
          ref={svgRef}
          className="ms-chart__svg"
          viewBox={`0 0 ${W} ${H}`}
          style={{ blockSize: `${H}px`, maxBlockSize: `${H}px` }}
          role="img"
          aria-label={title ?? 'Bar chart'}
        >
          {yAxis?.name ? (
            <text className="ms-chart__axis-name" x={pad.l} y={Math.max(12, pad.t - 10)}>
              {yAxis.name}
            </text>
          ) : null}
          {horizontal
            ? scale.ticks.map((t, ti) => {
                const x = pad.l + ((t - scale.min) / Math.max(1e-6, scale.max - scale.min)) * plotW;
                return (
                  <g key={t}>
                    <line className="ms-chart__grid" x1={x} y1={pad.t} x2={x} y2={H - pad.b} />
                    <text className="ms-chart__tick" x={x} y={H - 8} textAnchor="middle">
                      {formattedValTicks[ti]}
                    </text>
                  </g>
                );
              })
            : scale.ticks.map((t, ti) => {
                const y =
                  pad.t + plotH * (1 - (t - scale.min) / Math.max(1e-6, scale.max - scale.min));
                return (
                  <g key={t}>
                    <line className="ms-chart__grid" x1={pad.l} y1={y} x2={W - pad.r} y2={y} />
                    <text className="ms-chart__tick" x={pad.l - 8} y={y + 4} textAnchor="end">
                      {formattedValTicks[ti]}
                    </text>
                  </g>
                );
              })}

          {!horizontal &&
            markLine?.map((ml) => {
              const my =
                pad.t +
                plotH * (1 - (ml.value - scale.min) / Math.max(1e-6, scale.max - scale.min));
              const mlColor = ml.color ?? 'var(--ms-color-warning, #f59e0b)';
              const mlText =
                typeof ml.label === 'function'
                  ? ml.label(ml.value)
                  : (ml.label ?? `阈值 ${formatChartNumber(ml.value)}`);
              return (
                <g key={`ml-${ml.value}-${mlText}`}>
                  <line
                    className="ms-chart__markline"
                    x1={pad.l}
                    y1={my}
                    x2={W - pad.r}
                    y2={my}
                    stroke={mlColor}
                    strokeDasharray={ml.dashed === false ? undefined : '5 4'}
                  />
                  <text
                    className="ms-chart__markline-lbl"
                    x={W - pad.r - 4}
                    y={my - 5}
                    textAnchor="end"
                    fill={mlColor}
                  >
                    {mlText}
                  </text>
                </g>
              );
            })}

          {labels.map((lbl, i) => {
            const dispCat = formattedCatLabels[i] ?? lbl;
            const catSpan = (horizontal ? plotH : plotW) / Math.max(1, labels.length);
            const innerPad = catSpan * 0.16;
            const usable = Math.max(6, catSpan - innerPad * 2);
            const isHovered = hoverIdx === i;
            let acc = 0;

            return (
              <g
                key={lbl}
                onMouseEnter={(e) => {
                  setHoverIdx(i);
                  const p = readStagePointer(e, stageRef.current);
                  if (p) setPointer(p);
                }}
              >
                <rect
                  x={horizontal ? pad.l : pad.l + catSpan * i}
                  y={horizontal ? pad.t + catSpan * i : pad.t}
                  width={horizontal ? plotW : catSpan}
                  height={horizontal ? catSpan : plotH}
                  fill={isHovered ? 'var(--ms-color-fg)' : 'transparent'}
                  fillOpacity={isHovered ? 0.04 : 0}
                  rx={4}
                />
                {horizontal ? (
                  <text
                    className="ms-chart__tick"
                    x={pad.l - 8}
                    y={pad.t + catSpan * (i + 0.5) + 4}
                    textAnchor="end"
                  >
                    {truncateChartLabel(dispCat, maxLeftW, 11)}
                  </text>
                ) : i % xStep === 0 || i === labels.length - 1 ? (
                  <text
                    className="ms-chart__tick"
                    x={pad.l + catSpan * (i + 0.5)}
                    y={H - 8}
                    textAnchor="middle"
                  >
                    {truncateChartLabel(dispCat, Math.max(44, catSpan * xStep - 6), 11)}
                  </text>
                ) : null}
                {visible.map((s, vi) => {
                  const val = Math.max(0, s.data[i] ?? 0);
                  const ratio = (val - scale.min) / Math.max(1e-6, scale.max - scale.min);
                  const origIdx = series.indexOf(s);
                  const color = resolveSeriesColor(s.color, origIdx >= 0 ? origIdx : vi, {
                    value: val,
                    index: i,
                    label: dispCat,
                    seriesName: s.name,
                  });
                  const valLabel = s.label?.show
                    ? s.label.formatter
                      ? s.label.formatter({ name: s.name, label: dispCat, value: val, index: i })
                      : formatChartNumber(val)
                    : null;

                  if (horizontal) {
                    const barGap = 3;
                    const barH = stacked
                      ? Math.min(26, usable)
                      : Math.min(
                          20,
                          Math.max(
                            4,
                            (usable - (visible.length - 1) * barGap) / Math.max(1, visible.length),
                          ),
                        );
                    const groupH = stacked
                      ? barH
                      : visible.length * barH + Math.max(0, visible.length - 1) * barGap;
                    const groupStart = pad.t + catSpan * i + (catSpan - groupH) / 2;
                    const y = groupStart + (stacked ? 0 : vi * (barH + barGap));
                    const w = Math.max(0, ratio) * plotW;
                    const x = pad.l + (stacked ? acc : 0);
                    if (stacked) acc += w;
                    return (
                      <g key={`${s.name}-${labels[i] ?? i}`}>
                        <rect
                          className="ms-chart__bar"
                          x={x}
                          y={y}
                          width={Math.max(1, w)}
                          height={barH}
                          rx={barRadius}
                          fill={color}
                          opacity={hoverIdx === null || hoverIdx === i ? 0.92 : 0.45}
                          onClick={() =>
                            onDatumClick?.({
                              index: i,
                              label: dispCat,
                              seriesName: s.name,
                              value: val,
                            })
                          }
                        />
                        {valLabel ? (
                          <text
                            className="ms-chart__datalabel"
                            x={x + w + 5}
                            y={y + barH / 2 + 3.5}
                            style={{ fill: s.label?.color }}
                          >
                            {valLabel}
                          </text>
                        ) : null}
                      </g>
                    );
                  }

                  const barGap = 4;
                  const barW = stacked
                    ? Math.min(44, usable)
                    : Math.min(
                        32,
                        Math.max(
                          5,
                          (usable - (visible.length - 1) * barGap) / Math.max(1, visible.length),
                        ),
                      );
                  const groupW = stacked
                    ? barW
                    : visible.length * barW + Math.max(0, visible.length - 1) * barGap;
                  const groupStart = pad.l + catSpan * i + (catSpan - groupW) / 2;
                  const x = groupStart + (stacked ? 0 : vi * (barW + barGap));
                  const h = Math.max(0, ratio) * plotH;
                  const y = pad.t + plotH - h - (stacked ? acc : 0);
                  if (stacked) acc += h;
                  return (
                    <g key={`${s.name}-${labels[i] ?? i}`}>
                      <rect
                        className="ms-chart__bar"
                        x={x}
                        y={y}
                        width={barW}
                        height={Math.max(1, h)}
                        rx={barRadius}
                        fill={color}
                        opacity={hoverIdx === null || hoverIdx === i ? 0.92 : 0.45}
                        onClick={() =>
                          onDatumClick?.({
                            index: i,
                            label: dispCat,
                            seriesName: s.name,
                            value: val,
                          })
                        }
                      />
                      {valLabel ? (
                        <text
                          className="ms-chart__datalabel"
                          x={x + barW / 2}
                          y={Math.max(pad.t + 10, y - 5)}
                          textAnchor="middle"
                          style={{ fill: s.label?.color }}
                        >
                          {valLabel}
                        </text>
                      ) : null}
                    </g>
                  );
                })}
              </g>
            );
          })}
        </svg>

        {tooltip?.show !== false && tooltipCtx && hoverIdx !== null ? (
          <div
            className="ms-chart__tooltip"
            style={buildTooltipStyle(
              pointer,
              stage.stageWidth,
              stage.stageHeight || H,
              horizontal
                ? pad.l + plotW * 0.52
                : pad.l + ((hoverIdx + 0.5) * plotW) / Math.max(1, labels.length),
              horizontal
                ? pad.t + ((hoverIdx + 0.5) * plotH) / Math.max(1, labels.length)
                : pad.t + plotH * 0.42,
              tooltipCtx.items?.length ?? 2,
            )}
          >
            {tooltip?.formatter ? (
              <div className="ms-chart__tooltip-custom">{tooltip.formatter(tooltipCtx)}</div>
            ) : (
              <>
                <div className="ms-chart__tooltip-title">{tooltipCtx.label}</div>
                {tooltipCtx.items?.map((item) => (
                  <div key={item.name} className="ms-chart__tooltip-row">
                    <span className="ms-chart__tooltip-name">
                      <span className="ms-chart__dot" style={{ background: item.color }} />
                      {item.name}
                    </span>
                    <span className="ms-chart__tooltip-val">{formatChartNumber(item.value)}</span>
                  </div>
                ))}
              </>
            )}
          </div>
        ) : null}
      </div>
    </section>
  );
}

/* =========================== 3. PieChart 饼图 / 环形 / 玫瑰图 =========================== */
export interface PieChartProps extends ChartBaseProps {
  readonly data: ReadonlyArray<PieDatum>;
  readonly donut?: boolean | undefined;
  readonly rose?: boolean | undefined;
  readonly centerLabel?: string | undefined;
  /** 自定义数值格式化函数，如 `(val) => \`¥\${val.toLocaleString()}\``。 */
  readonly valueFormatter?: ((value: number, label: string, percent: number) => string) | undefined;
  /** 扇区点击下钻回调。 */
  readonly onSliceClick?:
    | ((slice: {
        readonly label: string;
        readonly value: number;
        readonly percent: number;
      }) => void)
    | undefined;
}

export function PieChart({
  title,
  subtitle,
  data,
  donut = true,
  rose = false,
  centerLabel = '总计',
  valueFormatter,
  onSliceClick,
  onDatumClick,
  tooltip,
  height = 260,
  exportable = true,
  className,
}: PieChartProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const stage = useChartStageSize(stageRef, 580, 280, 580);
  const [hidden, setHidden] = useState<Record<string, boolean>>({});
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [pointer, setPointer] = useState<StagePointer | null>(null);

  const visible = useMemo(() => data.filter((d) => !hidden[d.label]), [data, hidden]);
  const total = useMemo(() => visible.reduce((s, d) => s + Math.max(0, d.value), 0), [visible]);
  const rowStep = 32;
  const svgH = Math.max(248, 48 + visible.length * rowStep);
  const cx = 128;
  const cy = Math.round(svgH / 2);
  const slices = useMemo(
    () => computePieArcs(visible, cx, cy, 92, donut ? 52 : 0, rose),
    [visible, cy, donut, rose],
  );
  const active = hoverIdx !== null ? slices[hoverIdx] : undefined;
  const legendStartY = Math.max(30, (svgH - Math.max(0, slices.length - 1) * rowStep) / 2);

  return (
    <section className={['ms-chart', className].filter(Boolean).join(' ')}>
      <div className="ms-chart__head">
        <div className="ms-chart__titles">
          {title ? <h3 className="ms-chart__title">{title}</h3> : null}
          {subtitle ? <p className="ms-chart__subtitle">{subtitle}</p> : null}
        </div>
        <div className="ms-chart__legend">
          {data.map((d, i) => (
            <button
              key={d.label}
              type="button"
              className="ms-chart__legend-btn"
              data-hidden={hidden[d.label] ? 'true' : undefined}
              onClick={() => setHidden((prev) => ({ ...prev, [d.label]: !prev[d.label] }))}
            >
              <span className="ms-chart__dot" style={{ background: pickChartColor(i, d.color) }} />
              {d.label}
            </button>
          ))}
          {exportable ? (
            <button
              type="button"
              className="ms-chart__export"
              onClick={() => downloadChartSvg(svgRef.current, 'pie-chart')}
            >
              导出 SVG
            </button>
          ) : null}
        </div>
      </div>
      <div
        ref={stageRef}
        className="ms-chart__stage"
        onMouseMove={(e) => {
          const p = readStagePointer(e, stageRef.current);
          if (p) setPointer(p);
        }}
        onMouseLeave={() => {
          setHoverIdx(null);
          setPointer(null);
        }}
      >
        <svg
          ref={svgRef}
          className="ms-chart__svg"
          viewBox={`0 0 580 ${svgH}`}
          style={{
            maxInlineSize: '580px',
            maxBlockSize: `${Math.max(240, Math.min(height + 24, svgH + 16))}px`,
          }}
          role="img"
          aria-label={title ?? 'Pie chart'}
        >
          {slices.map((s) => {
            const isHover = hoverIdx === s.index;
            const dx = isHover ? Math.cos(s.midAngle) * 7 : 0;
            const dy = isHover ? Math.sin(s.midAngle) * 7 : 0;
            return (
              <path
                key={s.label}
                className="ms-chart__slice"
                d={s.path}
                fill={s.color}
                stroke="var(--ms-color-surface)"
                strokeWidth={2}
                opacity={hoverIdx === null || isHover ? 0.95 : 0.52}
                style={{ transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)` }}
                onMouseEnter={(e) => {
                  setHoverIdx(s.index);
                  const p = readStagePointer(e, stageRef.current);
                  if (p) setPointer(p);
                }}
                onClick={() => {
                  onSliceClick?.({ label: s.label, value: s.value, percent: s.percent });
                  onDatumClick?.({
                    index: s.index,
                    label: s.label,
                    value: s.value,
                    percent: s.percent,
                  });
                }}
              />
            );
          })}
          {donut ? (
            <g>
              <text
                x={cx}
                y={cy - 6}
                textAnchor="middle"
                fill="var(--ms-color-fg-muted)"
                fontSize="11"
              >
                {truncateChartLabel(active ? active.label : centerLabel, 82, 11)}
              </text>
              <text
                x={cx}
                y={cy + 16}
                textAnchor="middle"
                fill="var(--ms-color-fg)"
                fontSize="18"
                fontWeight="700"
              >
                {active ? `${active.percent}%` : formatChartNumber(total)}
              </text>
            </g>
          ) : null}

          {slices.map((s, idx) => {
            const ry = legendStartY + idx * rowStep;
            const formattedVal = valueFormatter
              ? valueFormatter(s.value, s.label, s.percent)
              : `${formatChartNumber(s.value)} (${s.percent}%)`;
            return (
              <g
                key={`lbl-${s.label}`}
                onMouseEnter={(e) => {
                  setHoverIdx(s.index);
                  const p = readStagePointer(e, stageRef.current);
                  if (p) setPointer(p);
                }}
                onClick={() => {
                  onSliceClick?.({ label: s.label, value: s.value, percent: s.percent });
                  onDatumClick?.({
                    index: s.index,
                    label: s.label,
                    value: s.value,
                    percent: s.percent,
                  });
                }}
                style={{ cursor: 'pointer' }}
              >
                <circle cx={256} cy={ry} r={5} fill={s.color} />
                <text x={270} y={ry + 4} fill="var(--ms-color-fg)" fontSize="12.5">
                  {truncateChartLabel(s.label, 148, 12.5)}
                </text>
                <text
                  x={566}
                  y={ry + 4}
                  textAnchor="end"
                  fill="var(--ms-color-fg-muted)"
                  fontSize="12"
                >
                  {truncateChartLabel(formattedVal, 152, 12)}
                </text>
              </g>
            );
          })}
        </svg>

        {tooltip?.show !== false && active ? (
          <div
            className="ms-chart__tooltip"
            style={buildTooltipStyle(
              pointer,
              stage.stageWidth,
              stage.stageHeight || svgH,
              Math.max(0, (stage.stageWidth - stage.width) / 2) +
                cx +
                Math.cos(active.midAngle) * 58,
              cy + Math.sin(active.midAngle) * 58,
              2,
            )}
          >
            {tooltip?.formatter ? (
              <div className="ms-chart__tooltip-custom">
                {tooltip.formatter({
                  index: active.index,
                  label: active.label,
                  value: active.value,
                  percent: active.percent,
                })}
              </div>
            ) : (
              <>
                <div className="ms-chart__tooltip-title">
                  <span className="ms-chart__tooltip-name">
                    <span className="ms-chart__dot" style={{ background: active.color }} />
                    {active.label}
                  </span>
                </div>
                <div className="ms-chart__tooltip-row">
                  <span className="ms-chart__tooltip-name">数值 / 占比</span>
                  <span className="ms-chart__tooltip-val">
                    {valueFormatter
                      ? valueFormatter(active.value, active.label, active.percent)
                      : `${formatChartNumber(active.value)} (${active.percent}%)`}
                  </span>
                </div>
              </>
            )}
          </div>
        ) : null}
      </div>
    </section>
  );
}

/* =========================== 4. RadarChart 雷达图 =========================== */
export interface RadarChartProps extends ChartBaseProps {
  readonly axes: ReadonlyArray<RadarAxis>;
  readonly series: ReadonlyArray<ChartSeries>;
}

export function RadarChart({
  title,
  subtitle,
  axes,
  series,
  tooltip,
  height = 270,
  exportable = true,
  className,
}: RadarChartProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const stage = useChartStageSize(stageRef, 480, 260, 480);
  const [hidden, setHidden] = useState<Record<string, boolean>>({});
  const [hoverAxis, setHoverAxis] = useState<number | null>(null);
  const [pointer, setPointer] = useState<StagePointer | null>(null);
  const cx = 240;
  const cy = 152;
  const R = 92;
  const visibleSeries = useMemo(() => series.filter((s) => !hidden[s.name]), [series, hidden]);
  const radarMaxH = Math.max(240, Math.min(height + 24, 320));

  return (
    <section className={['ms-chart', className].filter(Boolean).join(' ')}>
      <div className="ms-chart__head">
        <div className="ms-chart__titles">
          {title ? <h3 className="ms-chart__title">{title}</h3> : null}
          {subtitle ? <p className="ms-chart__subtitle">{subtitle}</p> : null}
        </div>
        <div className="ms-chart__legend">
          {series.map((s, si) => (
            <button
              key={s.name}
              type="button"
              className="ms-chart__legend-btn"
              data-hidden={hidden[s.name] ? 'true' : undefined}
              onClick={() => setHidden((prev) => ({ ...prev, [s.name]: !prev[s.name] }))}
            >
              <span
                className="ms-chart__dot"
                style={{ background: resolveSeriesColor(s.color, si) }}
              />
              {s.name}
            </button>
          ))}
          {exportable ? (
            <button
              type="button"
              className="ms-chart__export"
              onClick={() => downloadChartSvg(svgRef.current, 'radar-chart')}
            >
              导出 SVG
            </button>
          ) : null}
        </div>
      </div>

      <div
        ref={stageRef}
        className="ms-chart__stage"
        onMouseMove={(e) => {
          const p = readStagePointer(e, stageRef.current);
          if (p) setPointer(p);
        }}
        onMouseLeave={() => {
          setHoverAxis(null);
          setPointer(null);
        }}
      >
        <svg
          ref={svgRef}
          className="ms-chart__svg"
          viewBox="0 0 480 304"
          style={{ maxInlineSize: '480px', maxBlockSize: `${radarMaxH}px` }}
          role="img"
          aria-label={title ?? 'Radar chart'}
        >
          {[0.25, 0.5, 0.75, 1].map((lv) => {
            const ring = computeRadarVertices(
              axes,
              axes.map((a) => a.max * lv),
              cx,
              cy,
              R,
            );
            return (
              <polygon
                key={lv}
                points={ring.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}
                fill="none"
                stroke="var(--ms-color-border)"
              />
            );
          })}
          {axes.map((a, i) => {
            const edge = computeRadarVertices(
              axes,
              axes.map((x) => x.max),
              cx,
              cy,
              R,
            )[i];
            const lblPt = computeRadarVertices(
              axes,
              axes.map((x) => x.max),
              cx,
              cy,
              R + 18,
            )[i];
            if (!edge || !lblPt) return null;
            const angle = -Math.PI / 2 + (i * 2 * Math.PI) / Math.max(1, axes.length);
            const cos = Math.cos(angle);
            const sin = Math.sin(angle);
            const anchor = cos > 0.2 ? 'start' : cos < -0.2 ? 'end' : 'middle';
            const dy = sin > 0.6 ? 12 : sin < -0.6 ? -4 : 4;
            return (
              <g
                key={a.label}
                style={{ cursor: 'pointer' }}
                onMouseEnter={(e) => {
                  setHoverAxis(i);
                  const p = readStagePointer(e, stageRef.current);
                  if (p) setPointer(p);
                }}
              >
                <line
                  x1={cx}
                  y1={cy}
                  x2={edge.x}
                  y2={edge.y}
                  stroke={hoverAxis === i ? 'var(--ms-color-primary)' : 'var(--ms-color-border)'}
                  strokeWidth={hoverAxis === i ? 1.5 : 1}
                />
                <circle cx={edge.x} cy={edge.y} r={14} fill="transparent" />
                <text className="ms-chart__tick" x={lblPt.x} y={lblPt.y + dy} textAnchor={anchor}>
                  {a.label}
                </text>
              </g>
            );
          })}
          {series.map((s, si) => {
            if (hidden[s.name]) return null;
            const color = resolveSeriesColor(s.color, si);
            const pts = computeRadarVertices(axes, s.data, cx, cy, R);
            return (
              <g key={s.name}>
                <polygon
                  points={pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}
                  fill={color}
                  fillOpacity={0.2}
                  stroke={color}
                  strokeWidth={2}
                />
                {pts.map((p, pi) => (
                  <circle
                    key={`${s.name}-${axes[pi]?.label ?? p.x}`}
                    cx={p.x}
                    cy={p.y}
                    r={hoverAxis === pi ? 5 : 3.2}
                    fill={color}
                    style={{ cursor: 'pointer' }}
                    onMouseEnter={(e) => {
                      setHoverAxis(pi);
                      const ptr = readStagePointer(e, stageRef.current);
                      if (ptr) setPointer(ptr);
                    }}
                  />
                ))}
              </g>
            );
          })}
        </svg>

        {tooltip?.show !== false && hoverAxis !== null && axes[hoverAxis] ? (
          <div
            className="ms-chart__tooltip"
            style={buildTooltipStyle(
              pointer,
              stage.stageWidth,
              stage.stageHeight || radarMaxH,
              Math.max(0, (stage.stageWidth - stage.width) / 2) + cx,
              cy,
              visibleSeries.length,
            )}
          >
            <div className="ms-chart__tooltip-title">{axes[hoverAxis]?.label}</div>
            {visibleSeries.map((s) => {
              const origIdx = Math.max(0, series.indexOf(s));
              return (
                <div key={s.name} className="ms-chart__tooltip-row">
                  <span className="ms-chart__tooltip-name">
                    <span
                      className="ms-chart__dot"
                      style={{ background: resolveSeriesColor(s.color, origIdx) }}
                    />
                    {s.name}
                  </span>
                  <span className="ms-chart__tooltip-val">
                    {formatChartNumber(s.data[hoverAxis] ?? 0)} / {axes[hoverAxis]?.max}
                  </span>
                </div>
              );
            })}
          </div>
        ) : null}
      </div>
    </section>
  );
}

/* =========================== 5. ScatterChart 散点 / 气泡图 =========================== */
export interface ScatterPoint {
  readonly x: number;
  readonly y: number;
  readonly size?: number | undefined;
  readonly label?: string | undefined;
  readonly group?: string | undefined;
}

export interface ScatterChartProps extends ChartBaseProps {
  readonly data: ReadonlyArray<ScatterPoint>;
  readonly xLabel?: string | undefined;
  readonly yLabel?: string | undefined;
}

export function ScatterChart({
  title,
  subtitle,
  data,
  xLabel = 'X',
  yLabel = 'Y',
  tooltip,
  height = 260,
  exportable = true,
  className,
}: ScatterChartProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const stage = useChartStageSize(stageRef, 640);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [pointer, setPointer] = useState<StagePointer | null>(null);
  const groups = useMemo(() => [...new Set(data.map((d) => d.group ?? '默认'))], [data]);
  const xs = useMemo(
    () =>
      niceAxisScale(Math.min(0, ...data.map((d) => d.x)), Math.max(10, ...data.map((d) => d.x))),
    [data],
  );
  const ys = useMemo(
    () =>
      niceAxisScale(Math.min(0, ...data.map((d) => d.y)), Math.max(10, ...data.map((d) => d.y))),
    [data],
  );

  const W = stage.width;
  const H = height;
  const maxYTickW = Math.max(
    36,
    ...ys.ticks.map((t) => estimateChartTextWidth(formatChartNumber(t), 11)),
  );
  const pad = { l: maxYTickW + 14, r: 22, t: 22, b: 36 };
  const plotW = W - pad.l - pad.r;
  const plotH = H - pad.t - pad.b;
  const xStep = computeTickStep(
    xs.ticks.map((t) => formatChartNumber(t)),
    plotW,
    11,
    16,
  );
  const mapX = (x: number) => pad.l + ((x - xs.min) / Math.max(1e-6, xs.max - xs.min)) * plotW;
  const mapY = (y: number) => pad.t + plotH * (1 - (y - ys.min) / Math.max(1e-6, ys.max - ys.min));
  const hovered = hoverIdx !== null ? data[hoverIdx] : undefined;

  return (
    <section className={['ms-chart', className].filter(Boolean).join(' ')}>
      <div className="ms-chart__head">
        <div className="ms-chart__titles">
          {title ? <h3 className="ms-chart__title">{title}</h3> : null}
          {subtitle ? <p className="ms-chart__subtitle">{subtitle}</p> : null}
        </div>
        <div className="ms-chart__legend">
          {groups.map((g, gi) => (
            <span key={g} className="ms-chart__legend-btn">
              <span className="ms-chart__dot" style={{ background: pickChartColor(gi) }} />
              {g}
            </span>
          ))}
          {exportable ? (
            <button
              type="button"
              className="ms-chart__export"
              onClick={() => downloadChartSvg(svgRef.current, 'scatter-chart')}
            >
              导出 SVG
            </button>
          ) : null}
        </div>
      </div>
      <div
        ref={stageRef}
        className="ms-chart__stage"
        onMouseMove={(e) => {
          const p = readStagePointer(e, stageRef.current);
          if (p) setPointer(p);
        }}
        onMouseLeave={() => {
          setHoverIdx(null);
          setPointer(null);
        }}
      >
        <svg
          ref={svgRef}
          className="ms-chart__svg"
          viewBox={`0 0 ${W} ${H}`}
          style={{ blockSize: `${H}px`, maxBlockSize: `${H}px` }}
          role="img"
          aria-label={title ?? 'Scatter chart'}
        >
          {ys.ticks.map((t) => (
            <g key={`y-${t}`}>
              <line
                className="ms-chart__grid"
                x1={pad.l}
                y1={mapY(t)}
                x2={W - pad.r}
                y2={mapY(t)}
              />
              <text className="ms-chart__tick" x={pad.l - 8} y={mapY(t) + 4} textAnchor="end">
                {formatChartNumber(t)}
              </text>
            </g>
          ))}
          {xs.ticks.map((t, ti) => (
            <g key={`x-${t}`}>
              <line
                className="ms-chart__grid"
                x1={mapX(t)}
                y1={pad.t}
                x2={mapX(t)}
                y2={H - pad.b}
              />
              {ti % xStep === 0 || ti === xs.ticks.length - 1 ? (
                <text className="ms-chart__tick" x={mapX(t)} y={H - 12} textAnchor="middle">
                  {formatChartNumber(t)}
                </text>
              ) : null}
            </g>
          ))}
          {data.map((pt, i) => {
            const gi = groups.indexOf(pt.group ?? '默认');
            const color = pickChartColor(gi);
            const r = Math.max(4, Math.min(18, pt.size ?? 7));
            return (
              <circle
                key={`${pt.label ?? 'pt'}-${pt.x}-${pt.y}`}
                cx={mapX(pt.x)}
                cy={mapY(pt.y)}
                r={hoverIdx === i ? r + 2 : r}
                fill={color}
                fillOpacity={0.72}
                stroke={color}
                strokeWidth={1.6}
                style={{ cursor: 'pointer' }}
                onMouseEnter={(e) => {
                  setHoverIdx(i);
                  const p = readStagePointer(e, stageRef.current);
                  if (p) setPointer(p);
                }}
              />
            );
          })}
        </svg>
        {tooltip?.show !== false && hovered ? (
          <div
            className="ms-chart__tooltip"
            style={buildTooltipStyle(
              pointer,
              stage.stageWidth,
              stage.stageHeight || H,
              mapX(hovered.x),
              mapY(hovered.y),
              2,
            )}
          >
            <div className="ms-chart__tooltip-title">
              {hovered.label ?? hovered.group ?? '数据点'}
            </div>
            <div className="ms-chart__tooltip-row">
              <span className="ms-chart__tooltip-name">{xLabel}</span>
              <span className="ms-chart__tooltip-val">{hovered.x}</span>
            </div>
            <div className="ms-chart__tooltip-row">
              <span className="ms-chart__tooltip-name">{yLabel}</span>
              <span className="ms-chart__tooltip-val">{hovered.y}</span>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}

/* =========================== 6. FunnelChart 转化漏斗图 =========================== */
export interface FunnelChartProps extends ChartBaseProps {
  readonly stages: ReadonlyArray<FunnelStage>;
  /** 自定义右侧转化说明格式化函数。 */
  readonly labelFormatter?:
    | ((stage: {
        readonly label: string;
        readonly value: number;
        readonly conversionFromPrev: number;
        readonly conversionFromTop: number;
      }) => string)
    | undefined;
}

export function FunnelChart({
  title,
  subtitle,
  stages,
  labelFormatter,
  tooltip,
  onDatumClick,
  height = 250,
  exportable = true,
  className,
}: FunnelChartProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const stage = useChartStageSize(stageRef, 600, 280, 600);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [pointer, setPointer] = useState<StagePointer | null>(null);
  const svgH = Math.max(210, Math.min(Math.max(height, stages.length * 44 + 24), 340));
  const funnelW = 320;
  const computed = useMemo(
    () => computeFunnelTrapezoids(stages, funnelW, svgH - 24, 6),
    [stages, svgH],
  );
  const activeStage = hoverIdx !== null ? computed[hoverIdx] : undefined;

  return (
    <section className={['ms-chart', className].filter(Boolean).join(' ')}>
      <div className="ms-chart__head">
        <div className="ms-chart__titles">
          {title ? <h3 className="ms-chart__title">{title}</h3> : null}
          {subtitle ? <p className="ms-chart__subtitle">{subtitle}</p> : null}
        </div>
        {exportable ? (
          <button
            type="button"
            className="ms-chart__export"
            onClick={() => downloadChartSvg(svgRef.current, 'funnel-chart')}
          >
            导出 SVG
          </button>
        ) : null}
      </div>

      <div
        ref={stageRef}
        className="ms-chart__stage"
        onMouseMove={(e) => {
          const p = readStagePointer(e, stageRef.current);
          if (p) setPointer(p);
        }}
        onMouseLeave={() => {
          setHoverIdx(null);
          setPointer(null);
        }}
      >
        <svg
          ref={svgRef}
          className="ms-chart__svg"
          viewBox={`0 0 600 ${svgH}`}
          style={{ maxInlineSize: '600px', maxBlockSize: `${svgH}px` }}
          role="img"
          aria-label={title ?? 'Funnel chart'}
        >
          <g transform="translate(16, 12)">
            {computed.map((s) => (
              <g
                key={s.label}
                onMouseEnter={(e) => {
                  setHoverIdx(s.index);
                  const p = readStagePointer(e, stageRef.current);
                  if (p) setPointer(p);
                }}
                onClick={() =>
                  onDatumClick?.({
                    index: s.index,
                    label: s.label,
                    value: s.value,
                    percent: s.conversionFromTop,
                  })
                }
                style={{ cursor: 'pointer' }}
              >
                <polygon
                  points={s.points}
                  fill={s.color}
                  opacity={hoverIdx === null || hoverIdx === s.index ? 0.92 : 0.45}
                />
                <text
                  x={funnelW / 2}
                  y={s.centerY + 4}
                  textAnchor="middle"
                  fill="#fff"
                  fontSize="11.5"
                  fontWeight="600"
                >
                  {truncateChartLabel(`${s.label} · ${formatChartNumber(s.value)}`, 112, 11.5)}
                </text>
                <text
                  x={funnelW + 20}
                  y={s.centerY + 4}
                  fill="var(--ms-color-fg-muted)"
                  fontSize="12"
                >
                  {labelFormatter
                    ? labelFormatter(s)
                    : `环比 ${s.conversionFromPrev}% · 总转化 ${s.conversionFromTop}%`}
                </text>
              </g>
            ))}
          </g>
        </svg>

        {tooltip?.show !== false && activeStage ? (
          <div
            className="ms-chart__tooltip"
            style={buildTooltipStyle(
              pointer,
              stage.stageWidth,
              stage.stageHeight || svgH,
              Math.max(0, (stage.stageWidth - stage.width) / 2) + funnelW / 2 + 16,
              activeStage.centerY + 12,
              3,
            )}
          >
            <div className="ms-chart__tooltip-title">
              <span className="ms-chart__tooltip-name">
                <span className="ms-chart__dot" style={{ background: activeStage.color }} />
                {activeStage.label}
              </span>
            </div>
            <div className="ms-chart__tooltip-row">
              <span className="ms-chart__tooltip-name">用户量</span>
              <span className="ms-chart__tooltip-val">{formatChartNumber(activeStage.value)}</span>
            </div>
            <div className="ms-chart__tooltip-row">
              <span className="ms-chart__tooltip-name">环比 / 总转化</span>
              <span className="ms-chart__tooltip-val">
                {activeStage.conversionFromPrev}% / {activeStage.conversionFromTop}%
              </span>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}

/* =========================== 7. GaugeChart 仪表盘 =========================== */
export interface GaugeChartProps extends ChartBaseProps {
  readonly value: number;
  readonly min?: number | undefined;
  readonly max?: number | undefined;
  readonly unit?: string | undefined;
  readonly label?: string | undefined;
  /** 自定义中心数值格式化函数，如 `(v) => \`\${v.toFixed(1)}%\``。 */
  readonly valueFormatter?: ((value: number, ratio: number) => string) | undefined;
  /** 按当前数值动态返回指针/弧线颜色的回调函数。 */
  readonly colorResolver?: ((value: number, ratio: number) => string) | undefined;
}

export function GaugeChart({
  title,
  subtitle,
  value,
  min = 0,
  max = 100,
  unit = '%',
  label = '系统健康度',
  valueFormatter,
  colorResolver,
  height = 220,
  exportable = true,
  className,
}: GaugeChartProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const g = useMemo(() => computeGaugeArc(value, min, max, 160, 126, 84), [value, min, max]);
  const color = colorResolver
    ? colorResolver(value, g.ratio)
    : g.ratio >= 0.8
      ? 'var(--ms-color-success, #10b981)'
      : g.ratio >= 0.5
        ? 'var(--ms-color-primary, #7c3aed)'
        : g.ratio >= 0.25
          ? 'var(--ms-color-warning, #f59e0b)'
          : 'var(--ms-color-danger, #ef4444)';

  return (
    <section className={['ms-chart', className].filter(Boolean).join(' ')}>
      <div className="ms-chart__head">
        <div className="ms-chart__titles">
          {title ? <h3 className="ms-chart__title">{title}</h3> : null}
          {subtitle ? <p className="ms-chart__subtitle">{subtitle}</p> : null}
        </div>
        {exportable ? (
          <button
            type="button"
            className="ms-chart__export"
            onClick={() => downloadChartSvg(svgRef.current, 'gauge-chart')}
          >
            导出 SVG
          </button>
        ) : null}
      </div>
      <svg
        ref={svgRef}
        className="ms-chart__svg"
        viewBox="0 0 320 220"
        style={{
          maxInlineSize: '320px',
          maxBlockSize: `${Math.max(200, Math.min(height, 260))}px`,
        }}
        role="img"
        aria-label={title ?? label}
      >
        <path
          d={g.trackPath}
          fill="none"
          stroke="var(--ms-color-surface-sunken)"
          strokeWidth={16}
          strokeLinecap="round"
        />
        {g.valuePath ? (
          <path d={g.valuePath} fill="none" stroke={color} strokeWidth={16} strokeLinecap="round" />
        ) : null}
        <line
          x1={160}
          y1={126}
          x2={g.pointerX}
          y2={g.pointerY}
          stroke={color}
          strokeWidth={3}
          strokeLinecap="round"
        />
        <circle cx={160} cy={126} r={6} fill={color} />
        <text className="ms-chart__tick" x={78} y={182} textAnchor="middle">
          {formatChartNumber(min)}
        </text>
        <text className="ms-chart__tick" x={242} y={182} textAnchor="middle">
          {formatChartNumber(max)}
        </text>
        <text
          x={160}
          y={168}
          textAnchor="middle"
          fill="var(--ms-color-fg)"
          fontSize="24"
          fontWeight="700"
        >
          {valueFormatter ? valueFormatter(value, g.ratio) : `${formatChartNumber(value)}${unit}`}
        </text>
        <text x={160} y={204} textAnchor="middle" fill="var(--ms-color-fg-muted)" fontSize="11.5">
          {label}
        </text>
      </svg>
    </section>
  );
}

/* =========================== 8. HeatmapChart 热力矩阵图 =========================== */
export interface HeatmapChartProps extends ChartBaseProps {
  readonly xLabels: ReadonlyArray<string>;
  readonly yLabels: ReadonlyArray<string>;
  readonly matrix: ReadonlyArray<ReadonlyArray<number>>;
}

export function HeatmapChart({
  title,
  subtitle,
  xLabels,
  yLabels,
  matrix,
  tooltip,
  height = 240,
  exportable = true,
  className,
}: HeatmapChartProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const stage = useChartStageSize(stageRef, 620, 260, 760);
  const [hover, setHover] = useState<{ r: number; c: number; val: number } | null>(null);
  const [pointer, setPointer] = useState<StagePointer | null>(null);
  const maxVal = useMemo(() => Math.max(1, ...matrix.flat()), [matrix]);
  const W = stage.width;
  const H = height;
  const maxYLabelW = Math.max(48, ...yLabels.map((l) => estimateChartTextWidth(l, 11)));
  const pad = { l: maxYLabelW + 14, r: 16, t: 16, b: 30 };
  const cellW = (W - pad.l - pad.r) / Math.max(1, xLabels.length);
  const cellH = (H - pad.t - pad.b) / Math.max(1, yLabels.length);

  return (
    <section className={['ms-chart', className].filter(Boolean).join(' ')}>
      <div className="ms-chart__head">
        <div className="ms-chart__titles">
          {title ? <h3 className="ms-chart__title">{title}</h3> : null}
          {subtitle ? <p className="ms-chart__subtitle">{subtitle}</p> : null}
        </div>
        {exportable ? (
          <button
            type="button"
            className="ms-chart__export"
            onClick={() => downloadChartSvg(svgRef.current, 'heatmap-chart')}
          >
            导出 SVG
          </button>
        ) : null}
      </div>
      <div
        ref={stageRef}
        className="ms-chart__stage"
        onMouseMove={(e) => {
          const p = readStagePointer(e, stageRef.current);
          if (p) setPointer(p);
        }}
        onMouseLeave={() => {
          setHover(null);
          setPointer(null);
        }}
      >
        <svg
          ref={svgRef}
          className="ms-chart__svg"
          viewBox={`0 0 ${W} ${H}`}
          style={{ maxInlineSize: `${W}px`, blockSize: `${H}px`, maxBlockSize: `${H}px` }}
          role="img"
          aria-label={title ?? 'Heatmap chart'}
        >
          {yLabels.map((yl, r) => (
            <text
              key={yl}
              className="ms-chart__tick"
              x={pad.l - 8}
              y={pad.t + r * cellH + cellH / 2 + 4}
              textAnchor="end"
            >
              {yl}
            </text>
          ))}
          {xLabels.map((xl, c) => (
            <text
              key={xl}
              className="ms-chart__tick"
              x={pad.l + c * cellW + cellW / 2}
              y={H - 8}
              textAnchor="middle"
            >
              {xl}
            </text>
          ))}
          {matrix.map((row, r) =>
            row.map((val, c) => {
              const intensity = Math.max(0.08, Math.min(1, val / maxVal));
              const isH = hover?.r === r && hover?.c === c;
              return (
                <rect
                  key={`${yLabels[r] ?? r}-${xLabels[c] ?? c}`}
                  x={pad.l + c * cellW + 2}
                  y={pad.t + r * cellH + 2}
                  width={Math.max(4, cellW - 4)}
                  height={Math.max(4, cellH - 4)}
                  rx={4}
                  fill="var(--ms-color-primary, #7c3aed)"
                  fillOpacity={intensity}
                  stroke={isH ? 'var(--ms-color-fg)' : 'transparent'}
                  strokeWidth={1.5}
                  style={{ cursor: 'pointer' }}
                  onMouseEnter={(e) => {
                    setHover({ r, c, val });
                    const p = readStagePointer(e, stageRef.current);
                    if (p) setPointer(p);
                  }}
                />
              );
            }),
          )}
        </svg>
        {tooltip?.show !== false && hover ? (
          <div
            className="ms-chart__tooltip"
            style={buildTooltipStyle(
              pointer,
              stage.stageWidth,
              stage.stageHeight || H,
              Math.max(0, (stage.stageWidth - W) / 2) + pad.l + (hover.c + 0.5) * cellW,
              pad.t + (hover.r + 0.5) * cellH,
              1,
            )}
          >
            <div className="ms-chart__tooltip-title">
              {yLabels[hover.r]} · {xLabels[hover.c]}
            </div>
            <div className="ms-chart__tooltip-row">
              <span className="ms-chart__tooltip-name">活跃热度</span>
              <span className="ms-chart__tooltip-val">{hover.val}</span>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}

/* =========================== 9. CandlestickChart 金融 K 线图 =========================== */
export interface CandlestickChartProps extends ChartBaseProps {
  readonly data: ReadonlyArray<CandleDatum>;
  readonly showMa5?: boolean | undefined;
}

export function CandlestickChart({
  title,
  subtitle,
  data,
  showMa5 = true,
  tooltip,
  height = 300,
  exportable = true,
  className,
}: CandlestickChartProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const stage = useChartStageSize(stageRef, 640);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [pointer, setPointer] = useState<StagePointer | null>(null);
  const W = stage.width;
  const H = height;
  const pad = { l: 52, r: 18, t: 18, b: 30 };
  const plotW = W - pad.l - pad.r;
  const priceH = Math.round((H - pad.t - pad.b) * 0.72);
  const volTop = pad.t + priceH + 10;
  const volH = Math.max(24, H - pad.b - volTop);

  const layout = useMemo(
    () => computeCandlestickLayout(data, pad.l, pad.t, plotW, priceH, volH),
    [data, pad.l, pad.t, plotW, priceH, volH],
  );
  const xStep = computeTickStep(
    data.map((d) => d.label),
    plotW,
    11,
    12,
  );
  const active = hoverIdx !== null ? layout.items[hoverIdx] : undefined;
  const bandW = plotW / Math.max(1, layout.items.length);

  return (
    <section className={['ms-chart', className].filter(Boolean).join(' ')}>
      <div className="ms-chart__head">
        <div className="ms-chart__titles">
          {title ? <h3 className="ms-chart__title">{title}</h3> : null}
          {subtitle ? <p className="ms-chart__subtitle">{subtitle}</p> : null}
        </div>
        <div className="ms-chart__legend">
          <span className="ms-chart__legend-btn">
            <span className="ms-chart__dot" style={{ background: 'var(--ms-color-success)' }} />
            阳线
          </span>
          <span className="ms-chart__legend-btn">
            <span className="ms-chart__dot" style={{ background: 'var(--ms-color-danger)' }} />
            阴线
          </span>
          {showMa5 ? (
            <span className="ms-chart__legend-btn">
              <span className="ms-chart__dot" style={{ background: 'var(--ms-color-warning)' }} />
              MA5
            </span>
          ) : null}
          {exportable ? (
            <button
              type="button"
              className="ms-chart__export"
              onClick={() => downloadChartSvg(svgRef.current, 'candlestick-chart')}
            >
              导出 SVG
            </button>
          ) : null}
        </div>
      </div>
      <div
        ref={stageRef}
        className="ms-chart__stage"
        onMouseMove={(e) => {
          const p = readStagePointer(e, stageRef.current);
          if (p) setPointer(p);
        }}
        onMouseLeave={() => {
          setHoverIdx(null);
          setPointer(null);
        }}
      >
        <svg
          ref={svgRef}
          className="ms-chart__svg"
          viewBox={`0 0 ${W} ${H}`}
          style={{ blockSize: `${H}px`, maxBlockSize: `${H}px` }}
          role="img"
          aria-label={title ?? 'Candlestick chart'}
        >
          {layout.priceScale.ticks.map((t) => {
            const y =
              pad.t +
              priceH *
                (1 -
                  (t - layout.priceScale.min) /
                    Math.max(1e-6, layout.priceScale.max - layout.priceScale.min));
            return (
              <g key={t}>
                <line className="ms-chart__grid" x1={pad.l} y1={y} x2={W - pad.r} y2={y} />
                <text className="ms-chart__tick" x={pad.l - 8} y={y + 4} textAnchor="end">
                  {formatChartNumber(t)}
                </text>
              </g>
            );
          })}

          {layout.items.map((item) => {
            const color = item.bullish
              ? 'var(--ms-color-success, #10b981)'
              : 'var(--ms-color-danger, #ef4444)';
            return (
              <g
                key={item.datum.label}
                onMouseEnter={(e) => {
                  setHoverIdx(item.index);
                  const p = readStagePointer(e, stageRef.current);
                  if (p) setPointer(p);
                }}
                style={{ cursor: 'pointer' }}
              >
                <rect
                  x={item.x - bandW / 2}
                  y={pad.t}
                  width={bandW}
                  height={H - pad.t - pad.b}
                  fill="transparent"
                />
                <line
                  x1={item.x}
                  y1={item.wickTop}
                  x2={item.x}
                  y2={item.wickBottom}
                  stroke={color}
                  strokeWidth={1.6}
                />
                <rect
                  x={item.x - layout.candleWidth / 2}
                  y={item.bodyTop}
                  width={layout.candleWidth}
                  height={item.bodyHeight}
                  rx={1.5}
                  fill={color}
                />
                {item.volumeHeight > 0 ? (
                  <rect
                    x={item.x - layout.candleWidth / 2}
                    y={volTop + volH - item.volumeHeight}
                    width={layout.candleWidth}
                    height={item.volumeHeight}
                    rx={1}
                    fill={color}
                    fillOpacity={0.35}
                  />
                ) : null}
                {item.index % xStep === 0 || item.index === layout.items.length - 1 ? (
                  <text className="ms-chart__tick" x={item.x} y={H - 8} textAnchor="middle">
                    {item.datum.label}
                  </text>
                ) : null}
              </g>
            );
          })}

          {showMa5 && layout.ma5Points.length > 1 ? (
            <path
              d={buildLinePath(layout.ma5Points, true)}
              fill="none"
              stroke="var(--ms-color-warning, #f59e0b)"
              strokeWidth={1.8}
            />
          ) : null}

          {active ? (
            <line
              className="ms-chart__crosshair"
              x1={active.x}
              y1={pad.t}
              x2={active.x}
              y2={H - pad.b}
            />
          ) : null}
        </svg>

        {tooltip?.show !== false && active ? (
          <div
            className="ms-chart__tooltip"
            style={buildTooltipStyle(
              pointer,
              stage.stageWidth,
              stage.stageHeight || H,
              active.x,
              active.bodyTop + active.bodyHeight / 2,
              active.ma5 !== undefined ? 3 : 2,
            )}
          >
            <div className="ms-chart__tooltip-title">{active.datum.label}</div>
            <div className="ms-chart__tooltip-row">
              <span className="ms-chart__tooltip-name">开 / 收</span>
              <span className="ms-chart__tooltip-val">
                {active.datum.open} / {active.datum.close}
              </span>
            </div>
            <div className="ms-chart__tooltip-row">
              <span className="ms-chart__tooltip-name">高 / 低</span>
              <span className="ms-chart__tooltip-val">
                {active.datum.high} / {active.datum.low}
              </span>
            </div>
            {active.ma5 !== undefined ? (
              <div className="ms-chart__tooltip-row">
                <span className="ms-chart__tooltip-name">MA5</span>
                <span className="ms-chart__tooltip-val">{active.ma5}</span>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}

/* =========================== 10. Sparkline 微趋势图 =========================== */
export interface SparklineProps {
  readonly data: ReadonlyArray<number>;
  readonly width?: number | undefined;
  readonly height?: number | undefined;
  readonly color?: string | undefined;
  readonly variant?: 'line' | 'area' | 'bar' | undefined;
  readonly smooth?: boolean | undefined;
  readonly label?: string | undefined;
}

export function Sparkline({
  data,
  width = 112,
  height = 32,
  color = 'var(--ms-color-primary, #7c3aed)',
  variant = 'area',
  smooth = true,
  label = '趋势微图',
}: SparklineProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  if (data.length === 0) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = Math.max(1e-6, max - min);
  const pad = 3;
  const pts = data.map((v, i) => ({
    x:
      pad +
      (data.length <= 1 ? (width - pad * 2) / 2 : (i / (data.length - 1)) * (width - pad * 2)),
    y: pad + (height - pad * 2) * (1 - (v - min) / span),
  }));

  if (variant === 'bar') {
    const bw = Math.max(2, (width - pad * 2) / data.length - 2);
    return (
      <svg
        className="ms-sparkline"
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={label}
      >
        {data.map((v, idx) => {
          const x = pad + idx * (bw + 2);
          const h = Math.max(2, ((v - min) / span) * (height - pad * 2));
          return (
            <rect
              key={`bar-${x.toFixed(1)}-${v}`}
              x={x}
              y={height - pad - h}
              width={bw}
              height={h}
              rx={1.5}
              fill={color}
              fillOpacity={0.82}
            />
          );
        })}
      </svg>
    );
  }

  return (
    <svg
      className="ms-sparkline"
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={label}
    >
      {variant === 'area' ? (
        <>
          <defs>
            <linearGradient id={`${uid}-sp`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.32" />
              <stop offset="100%" stopColor={color} stopOpacity="0.02" />
            </linearGradient>
          </defs>
          <path d={buildAreaPath(pts, height - pad, smooth)} fill={`url(#${uid}-sp)`} />
        </>
      ) : null}
      <path
        d={buildLinePath(pts, smooth)}
        fill="none"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </svg>
  );
}

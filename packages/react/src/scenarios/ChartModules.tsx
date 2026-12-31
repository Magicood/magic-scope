// biome-ignore-all lint/a11y/noStaticElementInteractions: 纯图表 SVG 悬停浮层提示，非表单交互控件
import {
  buildAreaPath,
  buildLinePath,
  type CandleDatum,
  computeCandlestickLayout,
  computeFunnelTrapezoids,
  computeGaugeArc,
  computePieArcs,
  computeRadarVertices,
  computeTickStep,
  estimateChartTextWidth,
  type FunnelStage,
  formatChartNumber,
  niceAxisScale,
  type PieDatum,
  pickChartColor,
  type RadarAxis,
  serializeChartSvg,
  truncateChartLabel,
} from '@magic-scope/core';
import { useId, useMemo, useRef, useState } from 'react';

export interface ChartSeries {
  readonly name: string;
  readonly data: ReadonlyArray<number>;
  readonly color?: string | undefined;
}

export interface ChartBaseProps {
  readonly title?: string | undefined;
  readonly subtitle?: string | undefined;
  readonly height?: number | undefined;
  readonly exportable?: boolean | undefined;
  readonly className?: string | undefined;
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

/* =========================== 1. LineChart 折线 / 面积图 =========================== */
export interface LineChartProps extends ChartBaseProps {
  readonly labels: ReadonlyArray<string>;
  readonly series: ReadonlyArray<ChartSeries>;
  readonly smooth?: boolean | undefined;
  readonly area?: boolean | undefined;
  readonly showPoints?: boolean | undefined;
}

export function LineChart({
  title,
  subtitle,
  labels,
  series,
  smooth = true,
  area = true,
  showPoints = true,
  height = 280,
  exportable = true,
  className,
}: LineChartProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hidden, setHidden] = useState<Record<string, boolean>>({});
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const visible = useMemo(() => series.filter((s) => !hidden[s.name]), [series, hidden]);
  const allVals = useMemo(() => visible.flatMap((s) => s.data), [visible]);
  const scale = useMemo(
    () =>
      niceAxisScale(
        Math.min(0, ...(allVals.length ? allVals : [0])),
        Math.max(10, ...(allVals.length ? allVals : [100])),
        5,
      ),
    [allVals],
  );

  const W = 640;
  const H = height;
  const maxYTickW = Math.max(
    36,
    ...scale.ticks.map((t) => estimateChartTextWidth(formatChartNumber(t), 11)),
  );
  const pad = { l: maxYTickW + 14, r: 22, t: 18, b: 34 };
  const plotW = W - pad.l - pad.r;
  const plotH = H - pad.t - pad.b;
  const xStep = computeTickStep(labels, plotW, 11, 14);
  const mapX = (i: number) =>
    labels.length <= 1 ? pad.l + plotW / 2 : pad.l + (i / (labels.length - 1)) * plotW;
  const mapY = (v: number) =>
    pad.t + plotH * (1 - (v - scale.min) / Math.max(1e-6, scale.max - scale.min));

  return (
    <section className={['ms-chart', className].filter(Boolean).join(' ')}>
      <div className="ms-chart__head">
        <div className="ms-chart__titles">
          {title ? <h3 className="ms-chart__title">{title}</h3> : null}
          {subtitle ? <p className="ms-chart__subtitle">{subtitle}</p> : null}
        </div>
        <div className="ms-chart__legend">
          {series.map((s, si) => {
            const color = pickChartColor(si, s.color);
            const isHidden = Boolean(hidden[s.name]);
            return (
              <button
                key={s.name}
                type="button"
                className="ms-chart__legend-btn"
                data-hidden={isHidden ? 'true' : undefined}
                onClick={() => setHidden((prev) => ({ ...prev, [s.name]: !prev[s.name] }))}
              >
                <span className="ms-chart__dot" style={{ background: color }} />
                {s.name}
              </button>
            );
          })}
          {exportable ? (
            <button
              type="button"
              className="ms-chart__export"
              onClick={() => downloadChartSvg(svgRef.current, 'line-chart')}
            >
              导出 SVG
            </button>
          ) : null}
        </div>
      </div>
      <div className="ms-chart__stage" onMouseLeave={() => setHoverIdx(null)}>
        <svg
          ref={svgRef}
          className="ms-chart__svg"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={title ?? 'Line chart'}
        >
          <defs>
            {series.map((s, si) => {
              const color = pickChartColor(si, s.color);
              return (
                <linearGradient key={s.name} id={`${uid}-g-${si}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity="0.28" />
                  <stop offset="100%" stopColor={color} stopOpacity="0.01" />
                </linearGradient>
              );
            })}
          </defs>

          {scale.ticks.map((tick) => {
            const y = mapY(tick);
            return (
              <g key={tick}>
                <line className="ms-chart__grid" x1={pad.l} y1={y} x2={W - pad.r} y2={y} />
                <text className="ms-chart__tick" x={pad.l - 8} y={y + 4} textAnchor="end">
                  {formatChartNumber(tick)}
                </text>
              </g>
            );
          })}

          {labels.map((lbl, i) => {
            if (i % xStep !== 0 && i !== labels.length - 1) return null;
            if (xStep > 1 && i !== labels.length - 1 && labels.length - 1 - i < xStep * 0.6) {
              return null;
            }
            return (
              <text key={lbl} className="ms-chart__tick" x={mapX(i)} y={H - 8} textAnchor="middle">
                {lbl}
              </text>
            );
          })}

          {series.map((s, si) => {
            if (hidden[s.name]) return null;
            const color = pickChartColor(si, s.color);
            const pts = s.data.map((v, i) => ({ x: mapX(i), y: mapY(v) }));
            return (
              <g key={s.name}>
                {area ? (
                  <path
                    d={buildAreaPath(pts, pad.t + plotH, smooth)}
                    fill={`url(#${uid}-g-${si})`}
                  />
                ) : null}
                <path
                  d={buildLinePath(pts, smooth)}
                  fill="none"
                  stroke={color}
                  strokeWidth={2.4}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {showPoints
                  ? pts.map((pt, i) => (
                      <circle
                        key={`${s.name}-${labels[i] ?? 'x'}`}
                        cx={pt.x}
                        cy={pt.y}
                        r={hoverIdx === i ? 5 : 3}
                        fill="var(--ms-color-surface)"
                        stroke={color}
                        strokeWidth={2}
                      />
                    ))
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
                onMouseEnter={() => setHoverIdx(i)}
              />
            );
          })}
        </svg>

        {hoverIdx !== null && labels[hoverIdx] !== undefined ? (
          <div
            className="ms-chart__tooltip"
            style={{
              left:
                hoverIdx > labels.length * 0.65
                  ? undefined
                  : `${Math.min(72, (mapX(hoverIdx) / W) * 100 + 2)}%`,
              right:
                hoverIdx > labels.length * 0.65
                  ? `${Math.min(72, 100 - (mapX(hoverIdx) / W) * 100 + 2)}%`
                  : undefined,
              top: '12px',
            }}
          >
            <div className="ms-chart__tooltip-title">{labels[hoverIdx]}</div>
            {visible.map((s, si) => (
              <div key={s.name} className="ms-chart__tooltip-row">
                <span className="ms-chart__tooltip-name">
                  <span
                    className="ms-chart__dot"
                    style={{ background: pickChartColor(si, s.color) }}
                  />
                  {s.name}
                </span>
                <span className="ms-chart__tooltip-val">
                  {formatChartNumber(s.data[hoverIdx] ?? 0)}
                </span>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}

/* =========================== 2. BarChart 柱状 / 堆叠 / 条形图 =========================== */
export interface BarChartProps extends ChartBaseProps {
  readonly labels: ReadonlyArray<string>;
  readonly series: ReadonlyArray<ChartSeries>;
  readonly stacked?: boolean | undefined;
  readonly horizontal?: boolean | undefined;
}

export function BarChart({
  title,
  subtitle,
  labels,
  series,
  stacked = false,
  horizontal = false,
  height = 280,
  exportable = true,
  className,
}: BarChartProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hidden, setHidden] = useState<Record<string, boolean>>({});
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const visible = useMemo(() => series.filter((s) => !hidden[s.name]), [series, hidden]);
  const maxVal = useMemo(() => {
    if (visible.length === 0) return 100;
    if (stacked) {
      return Math.max(
        10,
        ...labels.map((_, i) => visible.reduce((sum, s) => sum + Math.max(0, s.data[i] ?? 0), 0)),
      );
    }
    return Math.max(10, ...visible.flatMap((s) => s.data));
  }, [labels, visible, stacked]);

  const scale = useMemo(() => niceAxisScale(0, maxVal, 5), [maxVal]);
  const W = 640;
  const H = height;
  const maxLeftW = horizontal
    ? Math.max(54, Math.min(132, ...labels.map((l) => estimateChartTextWidth(l, 11))))
    : Math.max(36, ...scale.ticks.map((t) => estimateChartTextWidth(formatChartNumber(t), 11)));
  const pad = horizontal
    ? { l: maxLeftW + 14, r: 24, t: 14, b: 30 }
    : { l: maxLeftW + 14, r: 20, t: 18, b: 34 };
  const plotW = W - pad.l - pad.r;
  const plotH = H - pad.t - pad.b;
  const xStep = horizontal ? 1 : computeTickStep(labels, plotW, 11, 12);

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
              <span className="ms-chart__dot" style={{ background: pickChartColor(si, s.color) }} />
              {s.name}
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
      <div className="ms-chart__stage" onMouseLeave={() => setHoverIdx(null)}>
        <svg
          ref={svgRef}
          className="ms-chart__svg"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={title ?? 'Bar chart'}
        >
          {horizontal
            ? scale.ticks.map((t) => {
                const x = pad.l + ((t - scale.min) / Math.max(1e-6, scale.max - scale.min)) * plotW;
                return (
                  <g key={t}>
                    <line className="ms-chart__grid" x1={x} y1={pad.t} x2={x} y2={H - pad.b} />
                    <text className="ms-chart__tick" x={x} y={H - 8} textAnchor="middle">
                      {formatChartNumber(t)}
                    </text>
                  </g>
                );
              })
            : scale.ticks.map((t) => {
                const y =
                  pad.t + plotH * (1 - (t - scale.min) / Math.max(1e-6, scale.max - scale.min));
                return (
                  <g key={t}>
                    <line className="ms-chart__grid" x1={pad.l} y1={y} x2={W - pad.r} y2={y} />
                    <text className="ms-chart__tick" x={pad.l - 8} y={y + 4} textAnchor="end">
                      {formatChartNumber(t)}
                    </text>
                  </g>
                );
              })}

          {labels.map((lbl, i) => {
            const catSpan = (horizontal ? plotH : plotW) / Math.max(1, labels.length);
            const innerPad = catSpan * 0.16;
            const usable = Math.max(6, catSpan - innerPad * 2);
            let acc = 0;

            return (
              <g key={lbl} onMouseEnter={() => setHoverIdx(i)}>
                {horizontal ? (
                  <text
                    className="ms-chart__tick"
                    x={pad.l - 8}
                    y={pad.t + catSpan * (i + 0.5) + 4}
                    textAnchor="end"
                  >
                    {truncateChartLabel(lbl, maxLeftW, 11)}
                  </text>
                ) : i % xStep === 0 || i === labels.length - 1 ? (
                  <text
                    className="ms-chart__tick"
                    x={pad.l + catSpan * (i + 0.5)}
                    y={H - 8}
                    textAnchor="middle"
                  >
                    {truncateChartLabel(lbl, Math.max(44, catSpan * xStep - 6), 11)}
                  </text>
                ) : null}
                {visible.map((s, vi) => {
                  const val = Math.max(0, s.data[i] ?? 0);
                  const ratio = val / Math.max(1e-6, scale.max - scale.min);
                  const origIdx = series.indexOf(s);
                  const color = pickChartColor(origIdx >= 0 ? origIdx : vi, s.color);

                  if (horizontal) {
                    const barH = stacked
                      ? usable
                      : Math.max(4, (usable - (visible.length - 1) * 3) / visible.length);
                    const y = pad.t + catSpan * i + innerPad + (stacked ? 0 : vi * (barH + 3));
                    const w = ratio * plotW;
                    const x = pad.l + (stacked ? acc : 0);
                    if (stacked) acc += w;
                    return (
                      <rect
                        key={`${s.name}-${labels[i] ?? 'x'}`}
                        className="ms-chart__bar"
                        x={x}
                        y={y}
                        width={Math.max(1, w)}
                        height={barH}
                        rx={3}
                        fill={color}
                        opacity={hoverIdx === null || hoverIdx === i ? 0.92 : 0.45}
                      />
                    );
                  }

                  const barW = stacked
                    ? usable
                    : Math.max(5, (usable - (visible.length - 1) * 3) / visible.length);
                  const x = pad.l + catSpan * i + innerPad + (stacked ? 0 : vi * (barW + 3));
                  const h = ratio * plotH;
                  const y = pad.t + plotH - h - (stacked ? acc : 0);
                  if (stacked) acc += h;
                  return (
                    <rect
                      key={`${s.name}-${labels[i] ?? 'x'}`}
                      className="ms-chart__bar"
                      x={x}
                      y={y}
                      width={barW}
                      height={Math.max(1, h)}
                      rx={3}
                      fill={color}
                      opacity={hoverIdx === null || hoverIdx === i ? 0.92 : 0.45}
                    />
                  );
                })}
              </g>
            );
          })}
        </svg>

        {hoverIdx !== null && labels[hoverIdx] !== undefined ? (
          <div className="ms-chart__tooltip" style={{ right: '14px', top: '12px' }}>
            <div className="ms-chart__tooltip-title">{labels[hoverIdx]}</div>
            {visible.map((s) => {
              const origIdx = series.indexOf(s);
              return (
                <div key={s.name} className="ms-chart__tooltip-row">
                  <span className="ms-chart__tooltip-name">
                    <span
                      className="ms-chart__dot"
                      style={{ background: pickChartColor(origIdx, s.color) }}
                    />
                    {s.name}
                  </span>
                  <span className="ms-chart__tooltip-val">
                    {formatChartNumber(s.data[hoverIdx] ?? 0)}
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

/* =========================== 3. PieChart 饼图 / 环形 / 玫瑰图 =========================== */
export interface PieChartProps extends ChartBaseProps {
  readonly data: ReadonlyArray<PieDatum>;
  readonly donut?: boolean | undefined;
  readonly rose?: boolean | undefined;
  readonly centerLabel?: string | undefined;
}

export function PieChart({
  title,
  subtitle,
  data,
  donut = true,
  rose = false,
  centerLabel = '总计',
  height = 260,
  exportable = true,
  className,
}: PieChartProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hidden, setHidden] = useState<Record<string, boolean>>({});
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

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
      <div className="ms-chart__stage" onMouseLeave={() => setHoverIdx(null)}>
        <svg
          ref={svgRef}
          className="ms-chart__svg"
          viewBox={`0 0 580 ${svgH}`}
          style={{ maxBlockSize: Math.max(height, svgH) }}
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
                onMouseEnter={() => setHoverIdx(s.index)}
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
            return (
              <g
                key={`lbl-${s.label}`}
                onMouseEnter={() => setHoverIdx(s.index)}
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
                  {formatChartNumber(s.value)} ({s.percent}%)
                </text>
              </g>
            );
          })}
        </svg>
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
  height = 270,
  exportable = true,
  className,
}: RadarChartProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hidden, setHidden] = useState<Record<string, boolean>>({});
  const cx = 240;
  const cy = 152;
  const R = 92;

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
              <span className="ms-chart__dot" style={{ background: pickChartColor(si, s.color) }} />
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

      <svg
        ref={svgRef}
        className="ms-chart__svg"
        viewBox="0 0 480 304"
        style={{ maxBlockSize: Math.max(height, 290) }}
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
            <g key={a.label}>
              <line x1={cx} y1={cy} x2={edge.x} y2={edge.y} stroke="var(--ms-color-border)" />
              <text className="ms-chart__tick" x={lblPt.x} y={lblPt.y + dy} textAnchor={anchor}>
                {a.label}
              </text>
            </g>
          );
        })}
        {series.map((s, si) => {
          if (hidden[s.name]) return null;
          const color = pickChartColor(si, s.color);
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
                  r={3.2}
                  fill={color}
                />
              ))}
            </g>
          );
        })}
      </svg>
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
  height = 260,
  exportable = true,
  className,
}: ScatterChartProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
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

  const W = 600;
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
      <div className="ms-chart__stage" onMouseLeave={() => setHoverIdx(null)}>
        <svg
          ref={svgRef}
          className="ms-chart__svg"
          viewBox={`0 0 ${W} ${H}`}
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
                onMouseEnter={() => setHoverIdx(i)}
              />
            );
          })}
        </svg>
        {hovered ? (
          <div className="ms-chart__tooltip" style={{ right: '14px', top: '12px' }}>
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
}

export function FunnelChart({
  title,
  subtitle,
  stages,
  height = 250,
  exportable = true,
  className,
}: FunnelChartProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const svgH = Math.max(height, stages.length * 46 + 24);
  const funnelW = 320;
  const computed = useMemo(
    () => computeFunnelTrapezoids(stages, funnelW, svgH - 24, 6),
    [stages, svgH],
  );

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

      <svg
        ref={svgRef}
        className="ms-chart__svg"
        viewBox={`0 0 600 ${svgH}`}
        role="img"
        aria-label={title ?? 'Funnel chart'}
      >
        <g transform="translate(16, 12)" onMouseLeave={() => setHoverIdx(null)}>
          {computed.map((s) => (
            <g
              key={s.label}
              onMouseEnter={() => setHoverIdx(s.index)}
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
                环比 {s.conversionFromPrev}% · 总转化 {s.conversionFromTop}%
              </text>
            </g>
          ))}
        </g>
      </svg>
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
}

export function GaugeChart({
  title,
  subtitle,
  value,
  min = 0,
  max = 100,
  unit = '%',
  label = '系统健康度',
  height = 220,
  exportable = true,
  className,
}: GaugeChartProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const g = useMemo(() => computeGaugeArc(value, min, max, 160, 126, 84), [value, min, max]);
  const color =
    g.ratio >= 0.8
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
        style={{ maxBlockSize: Math.max(height, 220) }}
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
          {formatChartNumber(value)}
          {unit}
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
  height = 240,
  exportable = true,
  className,
}: HeatmapChartProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hover, setHover] = useState<{ r: number; c: number; val: number } | null>(null);
  const maxVal = useMemo(() => Math.max(1, ...matrix.flat()), [matrix]);
  const W = 580;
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
      <div className="ms-chart__stage" onMouseLeave={() => setHover(null)}>
        <svg
          ref={svgRef}
          className="ms-chart__svg"
          viewBox={`0 0 ${W} ${H}`}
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
                  onMouseEnter={() => setHover({ r, c, val })}
                />
              );
            }),
          )}
        </svg>
        {hover ? (
          <div className="ms-chart__tooltip" style={{ right: '14px', top: '12px' }}>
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
  height = 300,
  exportable = true,
  className,
}: CandlestickChartProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const W = 640;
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
      <div className="ms-chart__stage" onMouseLeave={() => setHoverIdx(null)}>
        <svg
          ref={svgRef}
          className="ms-chart__svg"
          viewBox={`0 0 ${W} ${H}`}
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
                onMouseEnter={() => setHoverIdx(item.index)}
                style={{ cursor: 'pointer' }}
              >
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

        {active ? (
          <div className="ms-chart__tooltip" style={{ left: '58px', top: '10px' }}>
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

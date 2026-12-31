import {
  buildAreaPath,
  buildLinePath,
  type CandleDatum,
  computeCandlestickLayout,
  computeChartTooltipPosition,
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
  truncateChartLabel,
} from '@magic-scope/core';
import { defineComponent, h, onBeforeUnmount, onMounted, type PropType, type Ref, ref } from 'vue';

function useVueStageSize(
  stageRef: Ref<HTMLElement | null>,
  fallbackW = 640,
  minW = 260,
  maxW = 1160,
) {
  const width = ref(Math.max(minW, Math.min(maxW, fallbackW)));
  const stageWidth = ref(fallbackW);
  const stageHeight = ref(0);
  let ro: ResizeObserver | null = null;

  const measure = () => {
    const el = stageRef.value;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const rawW = rect.width || el.clientWidth;
    const rawH = rect.height || el.clientHeight;
    if (rawW > 0) {
      width.value = Math.round(Math.max(minW, Math.min(maxW, rawW)));
      stageWidth.value = Math.round(rawW);
      stageHeight.value = Math.round(rawH);
    }
  };

  onMounted(() => {
    measure();
    if (typeof ResizeObserver !== 'undefined' && stageRef.value) {
      ro = new ResizeObserver(measure);
      ro.observe(stageRef.value);
    }
  });

  onBeforeUnmount(() => {
    ro?.disconnect();
    ro = null;
  });

  return { width, stageWidth, stageHeight };
}

function readVuePointer(
  e: MouseEvent,
  stageEl: HTMLElement | null,
): { x: number; y: number } | null {
  if (!stageEl) return null;
  const rect = stageEl.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;
  return { x: e.clientX - rect.left, y: e.clientY - rect.top };
}

function buildVueTooltipStyle(
  ptr: { x: number; y: number } | null,
  stageW: number,
  stageH: number,
  anchorX: number,
  anchorY: number,
  rows = 2,
) {
  const pos = computeChartTooltipPosition(
    ptr ? ptr.x : null,
    ptr ? ptr.y : null,
    stageW,
    stageH,
    anchorX,
    anchorY,
    rows,
  );
  return {
    left: `${pos.left}px`,
    top: `${pos.top}px`,
    ...(pos.flippedLeft ? { transform: 'translateX(-100%)' } : {}),
  };
}

export interface VueChartSeries {
  name: string;
  data: number[];
  color?: string;
}

const DEFAULT_LABELS = ['1月', '2月', '3月', '4月', '5月', '6月'];
const DEFAULT_SERIES: VueChartSeries[] = [
  { name: 'GMV 成交额', data: [42, 58, 66, 81, 95, 118] },
  { name: '复购金额', data: [24, 31, 39, 46, 57, 72] },
];

export const LineChart = defineComponent({
  name: 'MsLineChart',
  props: {
    title: { type: String, default: '极光折线面积图' },
    subtitle: { type: String, default: '' },
    labels: { type: Array as PropType<string[]>, default: () => DEFAULT_LABELS },
    series: { type: Array as PropType<VueChartSeries[]>, default: () => DEFAULT_SERIES },
    smooth: { type: Boolean, default: true },
    area: { type: Boolean, default: true },
    height: { type: Number, default: 260 },
  },
  setup(props) {
    const stageRef = ref<HTMLElement | null>(null);
    const stage = useVueStageSize(stageRef, 640);
    const hidden = ref<Record<string, boolean>>({});
    const hoverIdx = ref<number | null>(null);
    const pointer = ref<{ x: number; y: number } | null>(null);
    return () => {
      const visible = props.series.filter((s) => !hidden.value[s.name]);
      const vals = visible.flatMap((s) => s.data);
      const scale = niceAxisScale(
        Math.min(0, ...(vals.length ? vals : [0])),
        Math.max(10, ...(vals.length ? vals : [100])),
        5,
      );
      const W = stage.width.value;
      const H = props.height;
      const maxY = Math.max(
        36,
        ...scale.ticks.map((t) => estimateChartTextWidth(formatChartNumber(t), 11)),
      );
      const pad = { l: maxY + 14, r: 20, t: 16, b: 32 };
      const plotW = W - pad.l - pad.r;
      const plotH = H - pad.t - pad.b;
      const xStep = computeTickStep(props.labels, plotW, 11, 14);
      const mapX = (i: number) =>
        props.labels.length <= 1
          ? pad.l + plotW / 2
          : pad.l + (i / (props.labels.length - 1)) * plotW;
      const mapY = (v: number) =>
        pad.t + plotH * (1 - (v - scale.min) / Math.max(1e-6, scale.max - scale.min));

      return h('section', { class: 'ms-chart' }, [
        h('div', { class: 'ms-chart__head' }, [
          h('div', { class: 'ms-chart__titles' }, [
            h('h3', { class: 'ms-chart__title' }, props.title),
            props.subtitle ? h('p', { class: 'ms-chart__subtitle' }, props.subtitle) : null,
          ]),
          h(
            'div',
            { class: 'ms-chart__legend' },
            props.series.map((s, si) =>
              h(
                'button',
                {
                  key: s.name,
                  type: 'button',
                  class: 'ms-chart__legend-btn',
                  'data-hidden': hidden.value[s.name] ? 'true' : undefined,
                  onClick: () => {
                    hidden.value = { ...hidden.value, [s.name]: !hidden.value[s.name] };
                  },
                },
                [
                  h('span', {
                    class: 'ms-chart__dot',
                    style: { background: pickChartColor(si, s.color) },
                  }),
                  s.name,
                ],
              ),
            ),
          ),
        ]),
        h(
          'div',
          {
            ref: stageRef,
            class: 'ms-chart__stage',
            onMousemove: (e: MouseEvent) => {
              const p = readVuePointer(e, stageRef.value);
              if (p) pointer.value = p;
            },
            onMouseleave: () => {
              hoverIdx.value = null;
              pointer.value = null;
            },
          },
          [
            h(
              'svg',
              {
                class: 'ms-chart__svg',
                viewBox: `0 0 ${W} ${H}`,
                style: { blockSize: `${H}px`, maxBlockSize: `${H}px` },
                role: 'img',
                'aria-label': props.title,
              },
              [
                ...scale.ticks.map((t) => {
                  const y = mapY(t);
                  return h('g', { key: t }, [
                    h('line', { class: 'ms-chart__grid', x1: pad.l, y1: y, x2: W - pad.r, y2: y }),
                    h(
                      'text',
                      { class: 'ms-chart__tick', x: pad.l - 8, y: y + 4, 'text-anchor': 'end' },
                      formatChartNumber(t),
                    ),
                  ]);
                }),
                ...props.labels.map((lbl, i) =>
                  i % xStep === 0 || i === props.labels.length - 1
                    ? h(
                        'text',
                        {
                          key: `${lbl}-${i}`,
                          class: 'ms-chart__tick',
                          x: mapX(i),
                          y: H - 8,
                          'text-anchor': 'middle',
                        },
                        lbl,
                      )
                    : null,
                ),
                ...props.series.flatMap((s, si) => {
                  if (hidden.value[s.name]) return [];
                  const color = pickChartColor(si, s.color);
                  const pts = s.data.map((v, i) => ({ x: mapX(i), y: mapY(v) }));
                  return [
                    props.area
                      ? h('path', {
                          d: buildAreaPath(pts, pad.t + plotH, props.smooth),
                          fill: color,
                          'fill-opacity': 0.14,
                        })
                      : null,
                    h('path', {
                      d: buildLinePath(pts, props.smooth),
                      fill: 'none',
                      stroke: color,
                      'stroke-width': 2.3,
                    }),
                    ...pts.map((pt, i) =>
                      h('circle', {
                        cx: pt.x,
                        cy: pt.y,
                        r: hoverIdx.value === i ? 5 : 3,
                        fill: 'var(--ms-color-surface)',
                        stroke: color,
                        'stroke-width': 2,
                      }),
                    ),
                  ];
                }),
                ...props.labels.map((lbl, i) => {
                  const bandW = plotW / Math.max(1, props.labels.length);
                  return h('rect', {
                    key: `hit-${lbl}-${i}`,
                    x: Math.max(pad.l, mapX(i) - bandW / 2),
                    y: pad.t,
                    width: bandW,
                    height: plotH,
                    fill: 'transparent',
                    onMouseenter: (e: MouseEvent) => {
                      hoverIdx.value = i;
                      const p = readVuePointer(e, stageRef.value);
                      if (p) pointer.value = p;
                    },
                  });
                }),
              ],
            ),
            hoverIdx.value !== null && props.labels[hoverIdx.value] !== undefined
              ? h(
                  'div',
                  {
                    class: 'ms-chart__tooltip',
                    style: buildVueTooltipStyle(
                      pointer.value,
                      stage.stageWidth.value,
                      stage.stageHeight.value || H,
                      mapX(hoverIdx.value),
                      visible.length > 0
                        ? Math.min(...visible.map((s) => mapY(s.data[hoverIdx.value ?? 0] ?? 0)))
                        : pad.t + plotH * 0.4,
                      visible.length,
                    ),
                  },
                  [
                    h('div', { class: 'ms-chart__tooltip-title' }, props.labels[hoverIdx.value]),
                    ...visible.map((s) => {
                      const origIdx = Math.max(0, props.series.indexOf(s));
                      return h('div', { key: s.name, class: 'ms-chart__tooltip-row' }, [
                        h('span', { class: 'ms-chart__tooltip-name' }, [
                          h('span', {
                            class: 'ms-chart__dot',
                            style: { background: pickChartColor(origIdx, s.color) },
                          }),
                          s.name,
                        ]),
                        h(
                          'span',
                          { class: 'ms-chart__tooltip-val' },
                          formatChartNumber(s.data[hoverIdx.value ?? 0] ?? 0),
                        ),
                      ]);
                    }),
                  ],
                )
              : null,
          ],
        ),
      ]);
    };
  },
});

export const BarChart = defineComponent({
  name: 'MsBarChart',
  props: {
    title: { type: String, default: '极光柱状对比图' },
    subtitle: { type: String, default: '' },
    labels: { type: Array as PropType<string[]>, default: () => DEFAULT_LABELS },
    series: { type: Array as PropType<VueChartSeries[]>, default: () => DEFAULT_SERIES },
    stacked: { type: Boolean, default: false },
    horizontal: { type: Boolean, default: false },
    height: { type: Number, default: 260 },
  },
  setup(props) {
    const stageRef = ref<HTMLElement | null>(null);
    const stage = useVueStageSize(stageRef, 640);
    const hoverIdx = ref<number | null>(null);
    const pointer = ref<{ x: number; y: number } | null>(null);
    return () => {
      const maxVal = props.stacked
        ? Math.max(
            10,
            ...props.labels.map((_, i) => props.series.reduce((s, sr) => s + (sr.data[i] ?? 0), 0)),
          )
        : Math.max(10, ...props.series.flatMap((s) => s.data));
      const scale = niceAxisScale(0, maxVal, 5);
      const W = stage.width.value;
      const H = props.height;
      const maxLeft = props.horizontal
        ? Math.max(54, Math.min(126, ...props.labels.map((l) => estimateChartTextWidth(l, 11))))
        : Math.max(36, ...scale.ticks.map((t) => estimateChartTextWidth(formatChartNumber(t), 11)));
      const pad = { l: maxLeft + 14, r: 22, t: 16, b: 32 };
      const plotW = W - pad.l - pad.r;
      const plotH = H - pad.t - pad.b;
      const span = (props.horizontal ? plotH : plotW) / Math.max(1, props.labels.length);
      const xStep = props.horizontal ? 1 : computeTickStep(props.labels, plotW, 11, 12);

      return h('section', { class: 'ms-chart' }, [
        h('div', { class: 'ms-chart__head' }, [
          h('div', { class: 'ms-chart__titles' }, [
            h('h3', { class: 'ms-chart__title' }, props.title),
            props.subtitle ? h('p', { class: 'ms-chart__subtitle' }, props.subtitle) : null,
          ]),
        ]),
        h(
          'div',
          {
            ref: stageRef,
            class: 'ms-chart__stage',
            onMousemove: (e: MouseEvent) => {
              const p = readVuePointer(e, stageRef.value);
              if (p) pointer.value = p;
            },
            onMouseleave: () => {
              hoverIdx.value = null;
              pointer.value = null;
            },
          },
          [
            h(
              'svg',
              {
                class: 'ms-chart__svg',
                viewBox: `0 0 ${W} ${H}`,
                style: { blockSize: `${H}px`, maxBlockSize: `${H}px` },
                role: 'img',
                'aria-label': props.title,
              },
              [
                ...scale.ticks.map((t) => {
                  const ratio = t / Math.max(1e-6, scale.max);
                  if (props.horizontal) {
                    const x = pad.l + ratio * plotW;
                    return h('g', { key: t }, [
                      h('line', {
                        class: 'ms-chart__grid',
                        x1: x,
                        y1: pad.t,
                        x2: x,
                        y2: H - pad.b,
                      }),
                      h(
                        'text',
                        { class: 'ms-chart__tick', x, y: H - 8, 'text-anchor': 'middle' },
                        formatChartNumber(t),
                      ),
                    ]);
                  }
                  const y = pad.t + plotH * (1 - ratio);
                  return h('g', { key: t }, [
                    h('line', { class: 'ms-chart__grid', x1: pad.l, y1: y, x2: W - pad.r, y2: y }),
                    h(
                      'text',
                      { class: 'ms-chart__tick', x: pad.l - 8, y: y + 4, 'text-anchor': 'end' },
                      formatChartNumber(t),
                    ),
                  ]);
                }),
                ...props.labels.map((lbl, i) => {
                  const usable = Math.max(8, span * 0.68);
                  const gap = props.horizontal ? 3 : 4;
                  const bw = props.stacked
                    ? Math.min(props.horizontal ? 26 : 44, usable)
                    : Math.min(
                        props.horizontal ? 20 : 32,
                        Math.max(
                          5,
                          (usable - (props.series.length - 1) * gap) /
                            Math.max(1, props.series.length),
                        ),
                      );
                  const groupSize = props.stacked
                    ? bw
                    : props.series.length * bw + Math.max(0, props.series.length - 1) * gap;
                  const groupStart =
                    (props.horizontal ? pad.t : pad.l) + span * i + (span - groupSize) / 2;
                  const isH = hoverIdx.value === i;
                  let acc = 0;
                  return h(
                    'g',
                    {
                      key: lbl,
                      onMouseenter: (e: MouseEvent) => {
                        hoverIdx.value = i;
                        const p = readVuePointer(e, stageRef.value);
                        if (p) pointer.value = p;
                      },
                    },
                    [
                      h('rect', {
                        x: props.horizontal ? pad.l : pad.l + span * i,
                        y: props.horizontal ? pad.t + span * i : pad.t,
                        width: props.horizontal ? plotW : span,
                        height: props.horizontal ? span : plotH,
                        fill: isH ? 'var(--ms-color-fg)' : 'transparent',
                        'fill-opacity': isH ? 0.04 : 0,
                        rx: 4,
                      }),
                      props.horizontal
                        ? h(
                            'text',
                            {
                              class: 'ms-chart__tick',
                              x: pad.l - 8,
                              y: pad.t + span * (i + 0.5) + 4,
                              'text-anchor': 'end',
                            },
                            truncateChartLabel(lbl, maxLeft, 11),
                          )
                        : i % xStep === 0 || i === props.labels.length - 1
                          ? h(
                              'text',
                              {
                                class: 'ms-chart__tick',
                                x: pad.l + span * (i + 0.5),
                                y: H - 8,
                                'text-anchor': 'middle',
                              },
                              lbl,
                            )
                          : null,
                      ...props.series.map((s, si) => {
                        const ratio = (s.data[i] ?? 0) / Math.max(1e-6, scale.max);
                        if (props.horizontal) {
                          const w = ratio * plotW;
                          const y = groupStart + (props.stacked ? 0 : si * (bw + gap));
                          const x = pad.l + (props.stacked ? acc : 0);
                          if (props.stacked) acc += w;
                          return h('rect', {
                            x,
                            y,
                            width: Math.max(1, w),
                            height: bw,
                            rx: 3,
                            fill: pickChartColor(si, s.color),
                            opacity: hoverIdx.value === null || isH ? 0.92 : 0.45,
                          });
                        }
                        const bh = ratio * plotH;
                        const x = groupStart + (props.stacked ? 0 : si * (bw + gap));
                        const y = pad.t + plotH - bh - (props.stacked ? acc : 0);
                        if (props.stacked) acc += bh;
                        return h('rect', {
                          x,
                          y,
                          width: bw,
                          height: Math.max(1, bh),
                          rx: 3,
                          fill: pickChartColor(si, s.color),
                          opacity: hoverIdx.value === null || isH ? 0.92 : 0.45,
                        });
                      }),
                    ],
                  );
                }),
              ],
            ),
            hoverIdx.value !== null && props.labels[hoverIdx.value] !== undefined
              ? h(
                  'div',
                  {
                    class: 'ms-chart__tooltip',
                    style: buildVueTooltipStyle(
                      pointer.value,
                      stage.stageWidth.value,
                      stage.stageHeight.value || H,
                      props.horizontal
                        ? pad.l + plotW * 0.5
                        : pad.l + span * (hoverIdx.value + 0.5),
                      props.horizontal
                        ? pad.t + span * (hoverIdx.value + 0.5)
                        : pad.t + plotH * 0.42,
                      props.series.length,
                    ),
                  },
                  [
                    h('div', { class: 'ms-chart__tooltip-title' }, props.labels[hoverIdx.value]),
                    ...props.series.map((s, si) =>
                      h('div', { key: s.name, class: 'ms-chart__tooltip-row' }, [
                        h('span', { class: 'ms-chart__tooltip-name' }, [
                          h('span', {
                            class: 'ms-chart__dot',
                            style: { background: pickChartColor(si, s.color) },
                          }),
                          s.name,
                        ]),
                        h(
                          'span',
                          { class: 'ms-chart__tooltip-val' },
                          formatChartNumber(s.data[hoverIdx.value ?? 0] ?? 0),
                        ),
                      ]),
                    ),
                  ],
                )
              : null,
          ],
        ),
      ]);
    };
  },
});

export const PieChart = defineComponent({
  name: 'MsPieChart',
  props: {
    title: { type: String, default: '极光环形占比图' },
    subtitle: { type: String, default: '' },
    data: {
      type: Array as PropType<PieDatum[]>,
      default: () => [
        { label: '支付宝支付', value: 4280 },
        { label: '微信支付', value: 3820 },
        { label: '银联云闪付', value: 1460 },
        { label: '信用卡分期', value: 890 },
        { label: '对公转账', value: 540 },
      ],
    },
    donut: { type: Boolean, default: true },
    rose: { type: Boolean, default: false },
    centerLabel: { type: String, default: '总计' },
  },
  setup(props) {
    return () => {
      const rowStep = 32;
      const svgH = Math.max(248, 48 + props.data.length * rowStep);
      const cx = 126;
      const cy = Math.round(svgH / 2);
      const total = props.data.reduce((s, d) => s + Math.max(0, d.value), 0);
      const slices = computePieArcs(props.data, cx, cy, 90, props.donut ? 50 : 0, props.rose);
      const startY = Math.max(30, (svgH - Math.max(0, slices.length - 1) * rowStep) / 2);

      return h('section', { class: 'ms-chart' }, [
        h('div', { class: 'ms-chart__head' }, [
          h('div', { class: 'ms-chart__titles' }, [
            h('h3', { class: 'ms-chart__title' }, props.title),
            props.subtitle ? h('p', { class: 'ms-chart__subtitle' }, props.subtitle) : null,
          ]),
        ]),
        h(
          'svg',
          {
            class: 'ms-chart__svg',
            viewBox: `0 0 580 ${svgH}`,
            style: { maxInlineSize: '580px', maxBlockSize: `${svgH}px` },
            role: 'img',
            'aria-label': props.title,
          },
          [
            ...slices.map((s) =>
              h('path', {
                d: s.path,
                fill: s.color,
                stroke: 'var(--ms-color-surface)',
                'stroke-width': 2,
              }),
            ),
            props.donut
              ? h('g', null, [
                  h(
                    'text',
                    {
                      x: cx,
                      y: cy - 6,
                      'text-anchor': 'middle',
                      fill: 'var(--ms-color-fg-muted)',
                      'font-size': 11,
                    },
                    props.centerLabel,
                  ),
                  h(
                    'text',
                    {
                      x: cx,
                      y: cy + 16,
                      'text-anchor': 'middle',
                      fill: 'var(--ms-color-fg)',
                      'font-size': 18,
                      'font-weight': 700,
                    },
                    formatChartNumber(total),
                  ),
                ])
              : null,
            ...slices.map((s, idx) => {
              const ry = startY + idx * rowStep;
              return h('g', { key: s.label }, [
                h('circle', { cx: 254, cy: ry, r: 5, fill: s.color }),
                h(
                  'text',
                  { x: 268, y: ry + 4, fill: 'var(--ms-color-fg)', 'font-size': 12.5 },
                  truncateChartLabel(s.label, 148, 12.5),
                ),
                h(
                  'text',
                  {
                    x: 566,
                    y: ry + 4,
                    'text-anchor': 'end',
                    fill: 'var(--ms-color-fg-muted)',
                    'font-size': 12,
                  },
                  `${formatChartNumber(s.value)} (${s.percent}%)`,
                ),
              ]);
            }),
          ],
        ),
      ]);
    };
  },
});

export const RadarChart = defineComponent({
  name: 'MsRadarChart',
  props: {
    title: { type: String, default: '多维能力雷达图' },
    axes: {
      type: Array as PropType<RadarAxis[]>,
      default: () => [
        { label: '运行时性能', max: 100 },
        { label: '无障碍 A11y', max: 100 },
        { label: 'OKLCH 主题', max: 100 },
        { label: '多端适配', max: 100 },
        { label: '包体积控制', max: 100 },
        { label: '自研可控度', max: 100 },
      ],
    },
    series: {
      type: Array as PropType<VueChartSeries[]>,
      default: () => [
        { name: 'magic-scope', data: [96, 95, 99, 96, 94, 100] },
        { name: '传统方案基线', data: [78, 72, 65, 70, 62, 55] },
      ],
    },
  },
  setup(props) {
    return () => {
      const cx = 240;
      const cy = 152;
      const R = 90;
      return h('section', { class: 'ms-chart' }, [
        h('div', { class: 'ms-chart__head' }, [h('h3', { class: 'ms-chart__title' }, props.title)]),
        h(
          'svg',
          {
            class: 'ms-chart__svg',
            viewBox: '0 0 480 304',
            style: { maxInlineSize: '480px', maxBlockSize: '304px' },
            role: 'img',
            'aria-label': props.title,
          },
          [
            ...[0.33, 0.66, 1].map((lv) => {
              const pts = computeRadarVertices(
                props.axes,
                props.axes.map((a) => a.max * lv),
                cx,
                cy,
                R,
              );
              return h('polygon', {
                points: pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '),
                fill: 'none',
                stroke: 'var(--ms-color-border)',
              });
            }),
            ...props.axes.map((a, i) => {
              const edge = computeRadarVertices(
                props.axes,
                props.axes.map((x) => x.max),
                cx,
                cy,
                R,
              )[i];
              const lbl = computeRadarVertices(
                props.axes,
                props.axes.map((x) => x.max),
                cx,
                cy,
                R + 18,
              )[i];
              if (!edge || !lbl) return null;
              const angle = -Math.PI / 2 + (i * 2 * Math.PI) / Math.max(1, props.axes.length);
              const cos = Math.cos(angle);
              const sin = Math.sin(angle);
              const anchor = cos > 0.2 ? 'start' : cos < -0.2 ? 'end' : 'middle';
              const dy = sin > 0.6 ? 12 : sin < -0.6 ? -4 : 4;
              return h('g', { key: a.label }, [
                h('line', {
                  x1: cx,
                  y1: cy,
                  x2: edge.x,
                  y2: edge.y,
                  stroke: 'var(--ms-color-border)',
                }),
                h(
                  'text',
                  { class: 'ms-chart__tick', x: lbl.x, y: lbl.y + dy, 'text-anchor': anchor },
                  a.label,
                ),
              ]);
            }),
            ...props.series.map((s, si) => {
              const pts = computeRadarVertices(props.axes, s.data, cx, cy, R);
              const color = pickChartColor(si, s.color);
              return h('polygon', {
                points: pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '),
                fill: color,
                'fill-opacity': 0.22,
                stroke: color,
                'stroke-width': 2,
              });
            }),
          ],
        ),
      ]);
    };
  },
});

export const ScatterChart = defineComponent({
  name: 'MsScatterChart',
  props: {
    title: { type: String, default: '气泡散点分布图' },
    data: {
      type: Array as PropType<Array<{ x: number; y: number; size?: number; label?: string }>>,
      default: () => [
        { x: 18, y: 42, size: 8, label: 'A' },
        { x: 46, y: 74, size: 12, label: 'B' },
        { x: 78, y: 88, size: 10, label: 'C' },
      ],
    },
  },
  setup(props) {
    return () => {
      const xs = niceAxisScale(
        Math.min(0, ...props.data.map((d) => d.x)),
        Math.max(10, ...props.data.map((d) => d.x)),
      );
      const ys = niceAxisScale(
        Math.min(0, ...props.data.map((d) => d.y)),
        Math.max(10, ...props.data.map((d) => d.y)),
      );
      const W = 540;
      const H = 240;
      const pad = { l: 48, r: 22, t: 18, b: 34 };
      const plotW = W - pad.l - pad.r;
      const plotH = H - pad.t - pad.b;
      const mapX = (x: number) => pad.l + ((x - xs.min) / Math.max(1e-6, xs.max - xs.min)) * plotW;
      const mapY = (y: number) =>
        pad.t + plotH * (1 - (y - ys.min) / Math.max(1e-6, ys.max - ys.min));
      return h('section', { class: 'ms-chart' }, [
        h('div', { class: 'ms-chart__head' }, [h('h3', { class: 'ms-chart__title' }, props.title)]),
        h(
          'svg',
          {
            class: 'ms-chart__svg',
            viewBox: `0 0 ${W} ${H}`,
            style: { maxInlineSize: `${W + 120}px`, maxBlockSize: `${H + 20}px` },
            role: 'img',
            'aria-label': props.title,
          },
          [
            ...ys.ticks.map((t) =>
              h('g', { key: `y-${t}` }, [
                h('line', {
                  class: 'ms-chart__grid',
                  x1: pad.l,
                  y1: mapY(t),
                  x2: W - pad.r,
                  y2: mapY(t),
                }),
                h(
                  'text',
                  { class: 'ms-chart__tick', x: pad.l - 8, y: mapY(t) + 4, 'text-anchor': 'end' },
                  formatChartNumber(t),
                ),
              ]),
            ),
            ...xs.ticks.map((t) =>
              h(
                'text',
                {
                  key: `x-${t}`,
                  class: 'ms-chart__tick',
                  x: mapX(t),
                  y: H - 10,
                  'text-anchor': 'middle',
                },
                formatChartNumber(t),
              ),
            ),
            ...props.data.map((pt, i) =>
              h('circle', {
                cx: mapX(pt.x),
                cy: mapY(pt.y),
                r: pt.size ?? 7,
                fill: pickChartColor(i),
                'fill-opacity': 0.72,
              }),
            ),
          ],
        ),
      ]);
    };
  },
});

export const FunnelChart = defineComponent({
  name: 'MsFunnelChart',
  props: {
    title: { type: String, default: '漏斗转化分析' },
    stages: {
      type: Array as PropType<FunnelStage[]>,
      default: () => [
        { label: '访客曝光', value: 10000 },
        { label: '加购商品', value: 4200 },
        { label: '发起支付', value: 2180 },
        { label: '成交完成', value: 1640 },
      ],
    },
  },
  setup(props) {
    return () => {
      const svgH = Math.max(220, props.stages.length * 46 + 24);
      const funnelW = 310;
      const rows = computeFunnelTrapezoids(props.stages, funnelW, svgH - 24, 6);
      return h('section', { class: 'ms-chart' }, [
        h('div', { class: 'ms-chart__head' }, [h('h3', { class: 'ms-chart__title' }, props.title)]),
        h(
          'svg',
          {
            class: 'ms-chart__svg',
            viewBox: `0 0 580 ${svgH}`,
            style: { maxInlineSize: '580px', maxBlockSize: `${svgH}px` },
            role: 'img',
            'aria-label': props.title,
          },
          [
            h(
              'g',
              { transform: 'translate(16, 12)' },
              rows.flatMap((r) => [
                h('polygon', { points: r.points, fill: r.color, opacity: 0.92 }),
                h(
                  'text',
                  {
                    x: funnelW / 2,
                    y: r.centerY + 4,
                    'text-anchor': 'middle',
                    fill: '#fff',
                    'font-size': 11.5,
                    'font-weight': 600,
                  },
                  truncateChartLabel(`${r.label} · ${formatChartNumber(r.value)}`, 110, 11.5),
                ),
                h(
                  'text',
                  {
                    x: funnelW + 20,
                    y: r.centerY + 4,
                    fill: 'var(--ms-color-fg-muted)',
                    'font-size': 12,
                  },
                  `环比 ${r.conversionFromPrev}% · 总转化 ${r.conversionFromTop}%`,
                ),
              ]),
            ),
          ],
        ),
      ]);
    };
  },
});

export const GaugeChart = defineComponent({
  name: 'MsGaugeChart',
  props: {
    title: { type: String, default: 'SLA 健康仪表盘' },
    value: { type: Number, default: 86 },
    min: { type: Number, default: 0 },
    max: { type: Number, default: 100 },
    unit: { type: String, default: '%' },
    label: { type: String, default: '系统健康度' },
  },
  setup(props) {
    return () => {
      const g = computeGaugeArc(props.value, props.min, props.max, 160, 124, 82);
      return h('section', { class: 'ms-chart' }, [
        h('div', { class: 'ms-chart__head' }, [h('h3', { class: 'ms-chart__title' }, props.title)]),
        h(
          'svg',
          {
            class: 'ms-chart__svg',
            viewBox: '0 0 320 215',
            style: { maxInlineSize: '320px', maxBlockSize: '230px' },
            role: 'img',
            'aria-label': props.title,
          },
          [
            h('path', {
              d: g.trackPath,
              fill: 'none',
              stroke: 'var(--ms-color-surface-sunken)',
              'stroke-width': 15,
              'stroke-linecap': 'round',
            }),
            g.valuePath
              ? h('path', {
                  d: g.valuePath,
                  fill: 'none',
                  stroke: 'var(--ms-color-primary)',
                  'stroke-width': 15,
                  'stroke-linecap': 'round',
                })
              : null,
            h(
              'text',
              { class: 'ms-chart__tick', x: 78, y: 180, 'text-anchor': 'middle' },
              formatChartNumber(props.min),
            ),
            h(
              'text',
              { class: 'ms-chart__tick', x: 242, y: 180, 'text-anchor': 'middle' },
              formatChartNumber(props.max),
            ),
            h(
              'text',
              {
                x: 160,
                y: 164,
                'text-anchor': 'middle',
                fill: 'var(--ms-color-fg)',
                'font-size': 22,
                'font-weight': 700,
              },
              `${props.value}${props.unit}`,
            ),
            h(
              'text',
              {
                x: 160,
                y: 200,
                'text-anchor': 'middle',
                fill: 'var(--ms-color-fg-muted)',
                'font-size': 11.5,
              },
              props.label,
            ),
          ],
        ),
      ]);
    };
  },
});

export const HeatmapChart = defineComponent({
  name: 'MsHeatmapChart',
  props: {
    title: { type: String, default: '活跃热力矩阵' },
    xLabels: {
      type: Array as PropType<string[]>,
      default: () => ['00h', '04h', '08h', '12h', '16h', '20h'],
    },
    yLabels: { type: Array as PropType<string[]>, default: () => ['周一', '周三', '周五'] },
    matrix: {
      type: Array as PropType<number[][]>,
      default: () => [
        [2, 5, 8, 6, 9, 4],
        [4, 7, 9, 8, 6, 3],
        [1, 3, 6, 9, 7, 5],
      ],
    },
  },
  setup(props) {
    return () => {
      const max = Math.max(1, ...props.matrix.flat());
      const W = 540;
      const H = Math.max(180, props.matrix.length * 42 + 46);
      const pad = { l: 58, r: 16, t: 14, b: 30 };
      const cols = Math.max(1, props.xLabels.length, props.matrix[0]?.length ?? 1);
      const rows = Math.max(1, props.matrix.length);
      const cw = (W - pad.l - pad.r) / cols;
      const ch = (H - pad.t - pad.b) / rows;

      return h('section', { class: 'ms-chart' }, [
        h('div', { class: 'ms-chart__head' }, [h('h3', { class: 'ms-chart__title' }, props.title)]),
        h(
          'svg',
          {
            class: 'ms-chart__svg',
            viewBox: `0 0 ${W} ${H}`,
            style: { maxInlineSize: `${W + 120}px`, maxBlockSize: `${Math.min(H + 30, 280)}px` },
            role: 'img',
            'aria-label': props.title,
          },
          [
            ...props.yLabels.map((yl, r) =>
              h(
                'text',
                {
                  key: yl,
                  class: 'ms-chart__tick',
                  x: pad.l - 8,
                  y: pad.t + r * ch + ch / 2 + 4,
                  'text-anchor': 'end',
                },
                yl,
              ),
            ),
            ...props.xLabels.map((xl, c) =>
              h(
                'text',
                {
                  key: xl,
                  class: 'ms-chart__tick',
                  x: pad.l + c * cw + cw / 2,
                  y: H - 8,
                  'text-anchor': 'middle',
                },
                xl,
              ),
            ),
            ...props.matrix.flatMap((row, r) =>
              row.map((val, c) =>
                h('rect', {
                  x: pad.l + c * cw + 2,
                  y: pad.t + r * ch + 2,
                  width: Math.max(4, cw - 4),
                  height: Math.max(4, ch - 4),
                  rx: 4,
                  fill: 'var(--ms-color-primary)',
                  'fill-opacity': Math.max(0.1, val / max),
                }),
              ),
            ),
          ],
        ),
      ]);
    };
  },
});

export const CandlestickChart = defineComponent({
  name: 'MsCandlestickChart',
  props: {
    title: { type: String, default: '金融 K 线行情' },
    showMa5: { type: Boolean, default: true },
    data: {
      type: Array as PropType<CandleDatum[]>,
      default: () => [
        { label: '12/23', open: 102, high: 112, low: 98, close: 109, volume: 1200 },
        { label: '12/24', open: 109, high: 115, low: 104, close: 106, volume: 960 },
        { label: '12/25', open: 106, high: 119, low: 105, close: 117, volume: 1680 },
        { label: '12/26', open: 117, high: 126, low: 114, close: 124, volume: 2100 },
        { label: '12/29', open: 124, high: 130, low: 118, close: 127, volume: 1950 },
      ],
    },
  },
  setup(props) {
    return () => {
      const W = 560;
      const H = 240;
      const pad = { l: 50, r: 16, t: 16, b: 28 };
      const plotW = W - pad.l - pad.r;
      const priceH = 144;
      const volTop = pad.t + priceH + 10;
      const volH = 38;
      const lay = computeCandlestickLayout(props.data, pad.l, pad.t, plotW, priceH, volH);
      const xStep = computeTickStep(
        props.data.map((d) => d.label),
        plotW,
        11,
        12,
      );
      return h('section', { class: 'ms-chart' }, [
        h('div', { class: 'ms-chart__head' }, [h('h3', { class: 'ms-chart__title' }, props.title)]),
        h(
          'svg',
          {
            class: 'ms-chart__svg',
            viewBox: `0 0 ${W} ${H}`,
            style: { maxInlineSize: `${W + 140}px`, maxBlockSize: `${H + 30}px` },
            role: 'img',
            'aria-label': props.title,
          },
          [
            ...lay.priceScale.ticks.map((t) => {
              const y =
                pad.t +
                priceH *
                  (1 -
                    (t - lay.priceScale.min) /
                      Math.max(1e-6, lay.priceScale.max - lay.priceScale.min));
              return h('g', { key: t }, [
                h('line', { class: 'ms-chart__grid', x1: pad.l, y1: y, x2: W - pad.r, y2: y }),
                h(
                  'text',
                  { class: 'ms-chart__tick', x: pad.l - 8, y: y + 4, 'text-anchor': 'end' },
                  formatChartNumber(t),
                ),
              ]);
            }),
            ...lay.items.flatMap((it) => {
              const color = it.bullish ? 'var(--ms-color-success)' : 'var(--ms-color-danger)';
              return [
                h('line', {
                  x1: it.x,
                  y1: it.wickTop,
                  x2: it.x,
                  y2: it.wickBottom,
                  stroke: color,
                  'stroke-width': 1.6,
                }),
                h('rect', {
                  x: it.x - lay.candleWidth / 2,
                  y: it.bodyTop,
                  width: lay.candleWidth,
                  height: it.bodyHeight,
                  rx: 1.5,
                  fill: color,
                }),
                it.volumeHeight > 0
                  ? h('rect', {
                      x: it.x - lay.candleWidth / 2,
                      y: volTop + volH - it.volumeHeight,
                      width: lay.candleWidth,
                      height: it.volumeHeight,
                      rx: 1,
                      fill: color,
                      'fill-opacity': 0.35,
                    })
                  : null,
                it.index % xStep === 0 || it.index === lay.items.length - 1
                  ? h(
                      'text',
                      { class: 'ms-chart__tick', x: it.x, y: H - 6, 'text-anchor': 'middle' },
                      it.datum.label,
                    )
                  : null,
              ];
            }),
            props.showMa5 && lay.ma5Points.length > 1
              ? h('path', {
                  d: buildLinePath(lay.ma5Points, true),
                  fill: 'none',
                  stroke: 'var(--ms-color-warning)',
                  'stroke-width': 1.8,
                })
              : null,
          ],
        ),
      ]);
    };
  },
});

export const Sparkline = defineComponent({
  name: 'MsSparkline',
  props: {
    data: { type: Array as PropType<number[]>, default: () => [12, 18, 15, 24, 29, 26, 36] },
    width: { type: Number, default: 140 },
    height: { type: Number, default: 36 },
    variant: { type: String as PropType<'line' | 'area' | 'bar'>, default: 'area' },
    color: { type: String, default: 'var(--ms-color-primary)' },
  },
  setup(props) {
    return () => {
      const min = Math.min(...props.data);
      const max = Math.max(...props.data);
      const span = Math.max(1e-6, max - min);
      const pts = props.data.map((v, i) => ({
        x: 3 + (i / Math.max(1, props.data.length - 1)) * (props.width - 6),
        y: 3 + (props.height - 6) * (1 - (v - min) / span),
      }));
      return h(
        'svg',
        {
          class: 'ms-sparkline',
          width: props.width,
          height: props.height,
          viewBox: `0 0 ${props.width} ${props.height}`,
        },
        props.variant === 'bar'
          ? props.data.map((v, idx) => {
              const bw = Math.max(2, (props.width - 6) / props.data.length - 2);
              const bh = Math.max(2, ((v - min) / span) * (props.height - 6));
              return h('rect', {
                x: 3 + idx * (bw + 2),
                y: props.height - 3 - bh,
                width: bw,
                height: bh,
                rx: 1.5,
                fill: props.color,
                'fill-opacity': 0.82,
              });
            })
          : [
              props.variant === 'area'
                ? h('path', {
                    d: buildAreaPath(pts, props.height - 3, true),
                    fill: props.color,
                    'fill-opacity': 0.16,
                  })
                : null,
              h('path', {
                d: buildLinePath(pts, true),
                fill: 'none',
                stroke: props.color,
                'stroke-width': 1.8,
              }),
            ],
      );
    };
  },
});

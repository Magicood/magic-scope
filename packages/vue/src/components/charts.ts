import {
  buildAreaPath,
  buildLinePath,
  type CandleDatum,
  computeCandlestickLayout,
  computeFunnelTrapezoids,
  computeGaugeArc,
  computePieArcs,
  computeRadarVertices,
  type FunnelStage,
  formatChartNumber,
  niceAxisScale,
  type PieDatum,
  pickChartColor,
  type RadarAxis,
} from '@magic-scope/core';
import { defineComponent, h, type PropType, ref } from 'vue';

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
    labels: { type: Array as PropType<string[]>, default: () => DEFAULT_LABELS },
    series: { type: Array as PropType<VueChartSeries[]>, default: () => DEFAULT_SERIES },
    smooth: { type: Boolean, default: true },
    area: { type: Boolean, default: true },
    height: { type: Number, default: 250 },
  },
  setup(props) {
    const hidden = ref<Record<string, boolean>>({});
    const hoverIdx = ref<number | null>(null);
    return () => {
      const visible = props.series.filter((s) => !hidden.value[s.name]);
      const vals = visible.flatMap((s) => s.data);
      const scale = niceAxisScale(
        Math.min(0, ...(vals.length ? vals : [0])),
        Math.max(10, ...(vals.length ? vals : [100])),
        5,
      );
      const W = 600;
      const H = props.height;
      const pad = { l: 44, r: 16, t: 16, b: 28 };
      const plotW = W - pad.l - pad.r;
      const plotH = H - pad.t - pad.b;
      const mapX = (i: number) =>
        props.labels.length <= 1
          ? pad.l + plotW / 2
          : pad.l + (i / (props.labels.length - 1)) * plotW;
      const mapY = (v: number) =>
        pad.t + plotH * (1 - (v - scale.min) / Math.max(1e-6, scale.max - scale.min));

      return h('section', { class: 'ms-chart' }, [
        h('div', { class: 'ms-chart__head' }, [
          h('h3', { class: 'ms-chart__title' }, props.title),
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
        h('div', { class: 'ms-chart__stage', onMouseleave: () => (hoverIdx.value = null) }, [
          h(
            'svg',
            {
              class: 'ms-chart__svg',
              viewBox: `0 0 ${W} ${H}`,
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
                    { class: 'ms-chart__tick', x: pad.l - 6, y: y + 4, 'text-anchor': 'end' },
                    formatChartNumber(t),
                  ),
                ]);
              }),
              ...props.labels.map((lbl, i) =>
                h(
                  'text',
                  {
                    key: `${lbl}-${i}`,
                    class: 'ms-chart__tick',
                    x: mapX(i),
                    y: H - 6,
                    'text-anchor': 'middle',
                  },
                  lbl,
                ),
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
                      onMouseenter: () => (hoverIdx.value = i),
                    }),
                  ),
                ];
              }),
            ],
          ),
        ]),
      ]);
    };
  },
});

export const BarChart = defineComponent({
  name: 'MsBarChart',
  props: {
    title: { type: String, default: '极光柱状对比图' },
    labels: { type: Array as PropType<string[]>, default: () => DEFAULT_LABELS },
    series: { type: Array as PropType<VueChartSeries[]>, default: () => DEFAULT_SERIES },
    stacked: { type: Boolean, default: false },
    height: { type: Number, default: 250 },
  },
  setup(props) {
    return () => {
      const maxVal = props.stacked
        ? Math.max(
            10,
            ...props.labels.map((_, i) => props.series.reduce((s, sr) => s + (sr.data[i] ?? 0), 0)),
          )
        : Math.max(10, ...props.series.flatMap((s) => s.data));
      const scale = niceAxisScale(0, maxVal, 5);
      const W = 600;
      const H = props.height;
      const pad = { l: 44, r: 16, t: 16, b: 28 };
      const plotW = W - pad.l - pad.r;
      const plotH = H - pad.t - pad.b;
      const span = plotW / Math.max(1, props.labels.length);

      return h('section', { class: 'ms-chart' }, [
        h('div', { class: 'ms-chart__head' }, [h('h3', { class: 'ms-chart__title' }, props.title)]),
        h(
          'svg',
          {
            class: 'ms-chart__svg',
            viewBox: `0 0 ${W} ${H}`,
            role: 'img',
            'aria-label': props.title,
          },
          [
            ...scale.ticks.map((t) => {
              const y = pad.t + plotH * (1 - t / Math.max(1e-6, scale.max));
              return h('g', { key: t }, [
                h('line', { class: 'ms-chart__grid', x1: pad.l, y1: y, x2: W - pad.r, y2: y }),
                h(
                  'text',
                  { class: 'ms-chart__tick', x: pad.l - 6, y: y + 4, 'text-anchor': 'end' },
                  formatChartNumber(t),
                ),
              ]);
            }),
            ...props.labels.flatMap((lbl, i) => {
              const usable = Math.max(8, span * 0.68);
              const bw = props.stacked
                ? usable
                : Math.max(6, (usable - (props.series.length - 1) * 3) / props.series.length);
              let acc = 0;
              return [
                h(
                  'text',
                  {
                    class: 'ms-chart__tick',
                    x: pad.l + span * (i + 0.5),
                    y: H - 6,
                    'text-anchor': 'middle',
                  },
                  lbl,
                ),
                ...props.series.map((s, si) => {
                  const bh = ((s.data[i] ?? 0) / Math.max(1e-6, scale.max)) * plotH;
                  const x =
                    pad.l + span * i + (span - usable) / 2 + (props.stacked ? 0 : si * (bw + 3));
                  const y = pad.t + plotH - bh - (props.stacked ? acc : 0);
                  if (props.stacked) acc += bh;
                  return h('rect', {
                    x,
                    y,
                    width: bw,
                    height: Math.max(1, bh),
                    rx: 3,
                    fill: pickChartColor(si, s.color),
                  });
                }),
              ];
            }),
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
    data: {
      type: Array as PropType<PieDatum[]>,
      default: () => [
        { label: '支付宝', value: 42 },
        { label: '微信支付', value: 38 },
        { label: '银联云闪付', value: 14 },
        { label: '其他', value: 6 },
      ],
    },
    donut: { type: Boolean, default: true },
    rose: { type: Boolean, default: false },
  },
  setup(props) {
    return () => {
      const slices = computePieArcs(props.data, 120, 110, 88, props.donut ? 48 : 0, props.rose);
      return h('section', { class: 'ms-chart' }, [
        h('div', { class: 'ms-chart__head' }, [h('h3', { class: 'ms-chart__title' }, props.title)]),
        h(
          'svg',
          {
            class: 'ms-chart__svg',
            viewBox: '0 0 360 220',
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
            ...slices.map((s, idx) =>
              h(
                'text',
                { x: 235, y: 40 + idx * 28, fill: 'var(--ms-color-fg)', 'font-size': 12 },
                `${s.label} ${s.percent}%`,
              ),
            ),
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
        { label: '性能', max: 100 },
        { label: '无障碍', max: 100 },
        { label: '主题', max: 100 },
        { label: '移动端', max: 100 },
        { label: '体积', max: 100 },
      ],
    },
    series: {
      type: Array as PropType<VueChartSeries[]>,
      default: () => [{ name: 'magic-scope', data: [96, 95, 98, 94, 92] }],
    },
  },
  setup(props) {
    return () =>
      h('section', { class: 'ms-chart' }, [
        h('div', { class: 'ms-chart__head' }, [h('h3', { class: 'ms-chart__title' }, props.title)]),
        h(
          'svg',
          {
            class: 'ms-chart__svg',
            viewBox: '0 0 340 240',
            role: 'img',
            'aria-label': props.title,
          },
          [
            ...[0.33, 0.66, 1].map((lv) => {
              const pts = computeRadarVertices(
                props.axes,
                props.axes.map((a) => a.max * lv),
                170,
                120,
                82,
              );
              return h('polygon', {
                points: pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '),
                fill: 'none',
                stroke: 'var(--ms-color-border)',
              });
            }),
            ...props.series.map((s, si) => {
              const pts = computeRadarVertices(props.axes, s.data, 170, 120, 82);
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
    return () =>
      h('section', { class: 'ms-chart' }, [
        h('div', { class: 'ms-chart__head' }, [h('h3', { class: 'ms-chart__title' }, props.title)]),
        h(
          'svg',
          {
            class: 'ms-chart__svg',
            viewBox: '0 0 420 220',
            role: 'img',
            'aria-label': props.title,
          },
          props.data.map((pt, i) =>
            h('circle', {
              cx: 40 + (pt.x / 100) * 350,
              cy: 190 - (pt.y / 100) * 160,
              r: pt.size ?? 7,
              fill: pickChartColor(i),
              'fill-opacity': 0.72,
            }),
          ),
        ),
      ]);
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
      const rows = computeFunnelTrapezoids(props.stages, 280, 190, 6);
      return h('section', { class: 'ms-chart' }, [
        h('div', { class: 'ms-chart__head' }, [h('h3', { class: 'ms-chart__title' }, props.title)]),
        h(
          'svg',
          {
            class: 'ms-chart__svg',
            viewBox: '0 0 460 210',
            role: 'img',
            'aria-label': props.title,
          },
          [
            h(
              'g',
              { transform: 'translate(16, 10)' },
              rows.flatMap((r) => [
                h('polygon', { points: r.points, fill: r.color, opacity: 0.9 }),
                h(
                  'text',
                  {
                    x: 140,
                    y: r.centerY + 4,
                    'text-anchor': 'middle',
                    fill: '#fff',
                    'font-size': 11.5,
                  },
                  `${r.label} ${r.conversionFromTop}%`,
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
    unit: { type: String, default: '%' },
  },
  setup(props) {
    return () => {
      const g = computeGaugeArc(props.value, 0, 100, 140, 118, 78);
      return h('section', { class: 'ms-chart' }, [
        h('div', { class: 'ms-chart__head' }, [h('h3', { class: 'ms-chart__title' }, props.title)]),
        h(
          'svg',
          {
            class: 'ms-chart__svg',
            viewBox: '0 0 280 190',
            role: 'img',
            'aria-label': props.title,
          },
          [
            h('path', {
              d: g.trackPath,
              fill: 'none',
              stroke: 'var(--ms-color-surface-sunken)',
              'stroke-width': 14,
              'stroke-linecap': 'round',
            }),
            g.valuePath
              ? h('path', {
                  d: g.valuePath,
                  fill: 'none',
                  stroke: 'var(--ms-color-primary)',
                  'stroke-width': 14,
                  'stroke-linecap': 'round',
                })
              : null,
            h(
              'text',
              {
                x: 140,
                y: 158,
                'text-anchor': 'middle',
                fill: 'var(--ms-color-fg)',
                'font-size': 22,
                'font-weight': 700,
              },
              `${props.value}${props.unit}`,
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
      return h('section', { class: 'ms-chart' }, [
        h('div', { class: 'ms-chart__head' }, [h('h3', { class: 'ms-chart__title' }, props.title)]),
        h(
          'svg',
          {
            class: 'ms-chart__svg',
            viewBox: '0 0 360 150',
            role: 'img',
            'aria-label': props.title,
          },
          props.matrix.flatMap((row, r) =>
            row.map((val, c) =>
              h('rect', {
                x: 16 + c * 54,
                y: 12 + r * 42,
                width: 48,
                height: 36,
                rx: 4,
                fill: 'var(--ms-color-primary)',
                'fill-opacity': Math.max(0.1, val / max),
              }),
            ),
          ),
        ),
      ]);
    };
  },
});

export const CandlestickChart = defineComponent({
  name: 'MsCandlestickChart',
  props: {
    title: { type: String, default: '金融 K 线行情' },
    data: {
      type: Array as PropType<CandleDatum[]>,
      default: () => [
        { label: '01', open: 102, high: 112, low: 98, close: 109, volume: 1200 },
        { label: '02', open: 109, high: 115, low: 104, close: 106, volume: 960 },
        { label: '03', open: 106, high: 119, low: 105, close: 117, volume: 1680 },
        { label: '04', open: 117, high: 126, low: 114, close: 124, volume: 2100 },
        { label: '05', open: 124, high: 130, low: 118, close: 127, volume: 1950 },
      ],
    },
  },
  setup(props) {
    return () => {
      const lay = computeCandlestickLayout(props.data, 44, 14, 480, 150, 34);
      return h('section', { class: 'ms-chart' }, [
        h('div', { class: 'ms-chart__head' }, [h('h3', { class: 'ms-chart__title' }, props.title)]),
        h(
          'svg',
          {
            class: 'ms-chart__svg',
            viewBox: '0 0 540 220',
            role: 'img',
            'aria-label': props.title,
          },
          lay.items.flatMap((it) => {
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
            ];
          }),
        ),
      ]);
    };
  },
});

export const Sparkline = defineComponent({
  name: 'MsSparkline',
  props: {
    data: { type: Array as PropType<number[]>, default: () => [12, 18, 15, 24, 29, 26, 36] },
    width: { type: Number, default: 112 },
    height: { type: Number, default: 32 },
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
        [
          h('path', {
            d: buildAreaPath(pts, props.height - 3, true),
            fill: props.color,
            'fill-opacity': 0.16,
          }),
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

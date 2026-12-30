import {
  buildAreaPath,
  buildLinePath,
  computeCandlestickLayout,
  computeFunnelTrapezoids,
  computeGaugeArc,
  computePieArcs,
  computeRadarVertices,
  niceAxisScale,
  pickChartColor,
} from '@magic-scope/core';
import { defineElement, MsElement } from '../base';

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderCard(title: string, svgInner: string, viewBox: string): string {
  const safe = escapeHtml(title);
  return `<section class="ms-chart"><div class="ms-chart__head"><h3 class="ms-chart__title">${safe}</h3></div><svg class="ms-chart__svg" viewBox="${viewBox}" role="img" aria-label="${safe}">${svgInner}</svg></section>`;
}

export class MsLineChartElement extends MsElement {
  static observedAttributes = ['title', 'data'];
  protected override render(): void {
    const title = this.str('title', '极光折线图');
    const vals = [32, 48, 55, 72, 86, 108];
    const scale = niceAxisScale(0, 120, 5);
    const pts = vals.map((v, i) => ({ x: 40 + i * 86, y: 180 - (v / scale.max) * 150 }));
    const svg = `<path d="${buildAreaPath(pts, 180, true)}" fill="var(--ms-color-primary)" fill-opacity="0.18"/><path d="${buildLinePath(pts, true)}" fill="none" stroke="var(--ms-color-primary)" stroke-width="2.4"/>`;
    this.innerHTML = renderCard(title, svg, '0 0 520 200');
  }
}

export class MsBarChartElement extends MsElement {
  static observedAttributes = ['title'];
  protected override render(): void {
    const title = this.str('title', '极光柱状图');
    const vals = [45, 76, 62, 92, 84, 110];
    const bars = vals
      .map(
        (v, i) =>
          `<rect x="${44 + i * 76}" y="${180 - v * 1.3}" width="38" height="${v * 1.3}" rx="4" fill="${pickChartColor(i)}"/>`,
      )
      .join('');
    this.innerHTML = renderCard(title, bars, '0 0 520 200');
  }
}

export class MsPieChartElement extends MsElement {
  static observedAttributes = ['title'];
  protected override render(): void {
    const title = this.str('title', '极光环形图');
    const slices = computePieArcs(
      [
        { label: '支付宝', value: 42 },
        { label: '微信支付', value: 38 },
        { label: '银联', value: 20 },
      ],
      110,
      100,
      78,
      44,
    );
    const paths = slices
      .map(
        (s) =>
          `<path d="${s.path}" fill="${s.color}" stroke="var(--ms-color-surface)" stroke-width="2"/>`,
      )
      .join('');
    this.innerHTML = renderCard(title, paths, '0 0 240 200');
  }
}

export class MsRadarChartElement extends MsElement {
  static observedAttributes = ['title'];
  protected override render(): void {
    const title = this.str('title', '多维雷达图');
    const axes = [
      { label: '性能', max: 100 },
      { label: '无障碍', max: 100 },
      { label: '主题', max: 100 },
      { label: '体积', max: 100 },
      { label: '多端', max: 100 },
    ];
    const pts = computeRadarVertices(axes, [94, 96, 98, 90, 95], 130, 100, 72);
    const poly = `<polygon points="${pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}" fill="var(--ms-color-primary)" fill-opacity="0.22" stroke="var(--ms-color-primary)" stroke-width="2"/>`;
    this.innerHTML = renderCard(title, poly, '0 0 260 200');
  }
}

export class MsScatterChartElement extends MsElement {
  static observedAttributes = ['title'];
  protected override render(): void {
    const title = this.str('title', '气泡散点图');
    const pts = [
      [80, 130, 8],
      [170, 90, 12],
      [280, 60, 10],
      [360, 42, 14],
    ];
    const circles = pts
      .map(
        ([x, y, r], i) =>
          `<circle cx="${x}" cy="${y}" r="${r}" fill="${pickChartColor(i)}" fill-opacity="0.72"/>`,
      )
      .join('');
    this.innerHTML = renderCard(title, circles, '0 0 420 180');
  }
}

export class MsFunnelChartElement extends MsElement {
  static observedAttributes = ['title'];
  protected override render(): void {
    const title = this.str('title', '转化漏斗图');
    const rows = computeFunnelTrapezoids(
      [
        { label: '曝光', value: 1000 },
        { label: '加购', value: 480 },
        { label: '成交', value: 210 },
      ],
      280,
      160,
      6,
    );
    const inner = rows
      .map((r) => `<polygon points="${r.points}" fill="${r.color}" opacity="0.9"/>`)
      .join('');
    this.innerHTML = renderCard(
      title,
      `<g transform="translate(20,10)">${inner}</g>`,
      '0 0 320 180',
    );
  }
}

export class MsGaugeChartElement extends MsElement {
  static observedAttributes = ['title', 'value'];
  protected override render(): void {
    const title = this.str('title', '健康仪表盘');
    const value = Number(this.getAttribute('value') ?? 84);
    const g = computeGaugeArc(value, 0, 100, 130, 108, 72);
    const inner = `<path d="${g.trackPath}" fill="none" stroke="var(--ms-color-surface-sunken)" stroke-width="14" stroke-linecap="round"/><path d="${g.valuePath}" fill="none" stroke="var(--ms-color-primary)" stroke-width="14" stroke-linecap="round"/><text x="130" y="148" text-anchor="middle" fill="var(--ms-color-fg)" font-size="22" font-weight="700">${value}%</text>`;
    this.innerHTML = renderCard(title, inner, '0 0 260 175');
  }
}

export class MsHeatmapChartElement extends MsElement {
  static observedAttributes = ['title'];
  protected override render(): void {
    const title = this.str('title', '活跃热力图');
    const cells = [2, 5, 9, 7, 4, 8, 6, 3, 9, 10, 5, 7]
      .map(
        (v, i) =>
          `<rect x="${12 + (i % 6) * 52}" y="${12 + Math.floor(i / 6) * 44}" width="46" height="38" rx="4" fill="var(--ms-color-primary)" fill-opacity="${(v / 10).toFixed(2)}"/>`,
      )
      .join('');
    this.innerHTML = renderCard(title, cells, '0 0 330 110');
  }
}

export class MsCandlestickChartElement extends MsElement {
  static observedAttributes = ['title'];
  protected override render(): void {
    const title = this.str('title', '金融 K 线图');
    const lay = computeCandlestickLayout(
      [
        { label: 'D1', open: 100, high: 112, low: 96, close: 108, volume: 1200 },
        { label: 'D2', open: 108, high: 115, low: 102, close: 104, volume: 980 },
        { label: 'D3', open: 104, high: 120, low: 103, close: 118, volume: 1700 },
        { label: 'D4', open: 118, high: 125, low: 114, close: 123, volume: 1900 },
      ],
      30,
      12,
      360,
      140,
      26,
    );
    const inner = lay.items
      .map((it) => {
        const c = it.bullish ? 'var(--ms-color-success)' : 'var(--ms-color-danger)';
        return `<line x1="${it.x}" y1="${it.wickTop}" x2="${it.x}" y2="${it.wickBottom}" stroke="${c}" stroke-width="1.6"/><rect x="${it.x - lay.candleWidth / 2}" y="${it.bodyTop}" width="${lay.candleWidth}" height="${it.bodyHeight}" rx="1.5" fill="${c}"/>`;
      })
      .join('');
    this.innerHTML = renderCard(title, inner, '0 0 410 185');
  }
}

export class MsSparklineElement extends MsElement {
  static observedAttributes = ['data'];
  protected override render(): void {
    const vals = [14, 19, 17, 26, 31, 28, 38];
    const pts = vals.map((v, i) => ({ x: 3 + i * 17, y: 28 - ((v - 14) / 24) * 22 }));
    this.innerHTML = `<svg class="ms-sparkline" width="112" height="32" viewBox="0 0 112 32"><path d="${buildAreaPath(pts, 29, true)}" fill="var(--ms-color-primary)" fill-opacity="0.18"/><path d="${buildLinePath(pts, true)}" fill="none" stroke="var(--ms-color-primary)" stroke-width="1.8"/></svg>`;
  }
}

export function registerChartElements(): void {
  defineElement('ms-line-chart', MsLineChartElement);
  defineElement('ms-bar-chart', MsBarChartElement);
  defineElement('ms-pie-chart', MsPieChartElement);
  defineElement('ms-radar-chart', MsRadarChartElement);
  defineElement('ms-scatter-chart', MsScatterChartElement);
  defineElement('ms-funnel-chart', MsFunnelChartElement);
  defineElement('ms-gauge-chart', MsGaugeChartElement);
  defineElement('ms-heatmap-chart', MsHeatmapChartElement);
  defineElement('ms-candlestick-chart', MsCandlestickChartElement);
  defineElement('ms-sparkline', MsSparklineElement);
}

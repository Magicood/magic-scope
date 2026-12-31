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
  type FunnelStage,
  formatChartNumber,
  niceAxisScale,
  type PieDatum,
  pickChartColor,
  type RadarAxis,
  truncateChartLabel,
} from '@magic-scope/core';
import { defineElement, MsElement } from '../base';

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderCard(
  title: string,
  svgInner: string,
  viewBox: string,
  maxW: number,
  maxH: number,
): string {
  const safe = escapeHtml(title);
  return `<section class="ms-chart"><div class="ms-chart__head"><h3 class="ms-chart__title">${safe}</h3></div><div class="ms-chart__stage"><svg class="ms-chart__svg" viewBox="${viewBox}" style="max-inline-size:${maxW}px;max-block-size:${maxH}px" role="img" aria-label="${safe}">${svgInner}</svg></div></section>`;
}

export class MsLineChartElement extends MsElement {
  static observedAttributes = ['title', 'labels', 'data', 'smooth', 'area'];
  protected override render(): void {
    const title = this.str('title', '极光折线图');
    const labels = this.json<string[]>('labels', ['1月', '2月', '3月', '4月', '5月', '6月']);
    const vals = this.json<number[]>('data', [32, 48, 55, 72, 86, 108]);
    const smooth = this.getAttribute('smooth') !== 'false';
    const area = this.getAttribute('area') !== 'false';
    const scale = niceAxisScale(0, Math.max(10, ...vals), 5);
    const W = 560;
    const H = 220;
    const pad = { l: 48, r: 18, t: 16, b: 30 };
    const plotW = W - pad.l - pad.r;
    const plotH = H - pad.t - pad.b;
    const mapX = (i: number) =>
      vals.length <= 1 ? pad.l + plotW / 2 : pad.l + (i / (vals.length - 1)) * plotW;
    const mapY = (v: number) =>
      pad.t + plotH * (1 - (v - scale.min) / Math.max(1e-6, scale.max - scale.min));
    const pts = vals.map((v, i) => ({ x: mapX(i), y: mapY(v) }));
    const xStep = computeTickStep(labels, plotW, 11, 14);
    const grids = scale.ticks
      .map(
        (t) =>
          `<line class="ms-chart__grid" x1="${pad.l}" y1="${mapY(t)}" x2="${W - pad.r}" y2="${mapY(t)}"/><text class="ms-chart__tick" x="${pad.l - 8}" y="${mapY(t) + 4}" text-anchor="end">${formatChartNumber(t)}</text>`,
      )
      .join('');
    const xTicks = labels
      .map((l, i) =>
        i % xStep === 0 || i === labels.length - 1
          ? `<text class="ms-chart__tick" x="${mapX(i)}" y="${H - 8}" text-anchor="middle">${escapeHtml(l)}</text>`
          : '',
      )
      .join('');
    const svg = `${grids}${xTicks}${area ? `<path d="${buildAreaPath(pts, pad.t + plotH, smooth)}" fill="var(--ms-color-primary)" fill-opacity="0.16"/>` : ''}<path d="${buildLinePath(pts, smooth)}" fill="none" stroke="var(--ms-color-primary)" stroke-width="2.4"/>`;
    this.innerHTML = renderCard(title, svg, `0 0 ${W} ${H}`, 720, H);
  }
}

export class MsBarChartElement extends MsElement {
  static observedAttributes = ['title', 'labels', 'data'];
  protected override render(): void {
    const title = this.str('title', '极光柱状图');
    const labels = this.json<string[]>('labels', ['1月', '2月', '3月', '4月', '5月', '6月']);
    const vals = this.json<number[]>('data', [45, 76, 62, 92, 84, 110]);
    const scale = niceAxisScale(0, Math.max(10, ...vals), 5);
    const W = 560;
    const H = 220;
    const pad = { l: 48, r: 18, t: 16, b: 30 };
    const plotW = W - pad.l - pad.r;
    const plotH = H - pad.t - pad.b;
    const span = plotW / Math.max(1, vals.length);
    const bw = Math.max(10, Math.min(44, span * 0.56));
    const grids = scale.ticks
      .map((t) => {
        const y = pad.t + plotH * (1 - t / Math.max(1e-6, scale.max));
        return `<line class="ms-chart__grid" x1="${pad.l}" y1="${y}" x2="${W - pad.r}" y2="${y}"/><text class="ms-chart__tick" x="${pad.l - 8}" y="${y + 4}" text-anchor="end">${formatChartNumber(t)}</text>`;
      })
      .join('');
    const bars = vals
      .map((v, i) => {
        const bh = (v / Math.max(1e-6, scale.max)) * plotH;
        const cx = pad.l + span * (i + 0.5);
        return `<rect x="${cx - bw / 2}" y="${pad.t + plotH - bh}" width="${bw}" height="${Math.max(1, bh)}" rx="4" fill="${pickChartColor(i)}"/><text class="ms-chart__tick" x="${cx}" y="${H - 8}" text-anchor="middle">${escapeHtml(labels[i] ?? String(i + 1))}</text>`;
      })
      .join('');
    this.innerHTML = renderCard(title, `${grids}${bars}`, `0 0 ${W} ${H}`, 720, H);
  }
}

export class MsPieChartElement extends MsElement {
  static observedAttributes = ['title', 'data', 'donut', 'rose'];
  protected override render(): void {
    const title = this.str('title', '极光环形图');
    const data = this.json<PieDatum[]>('data', [
      { label: '支付宝支付', value: 4280 },
      { label: '微信支付', value: 3820 },
      { label: '银联云闪付', value: 1460 },
      { label: '其他渠道', value: 540 },
    ]);
    const donut = this.getAttribute('donut') !== 'false';
    const rose = this.hasAttribute('rose') && this.getAttribute('rose') !== 'false';
    const rowStep = 32;
    const svgH = Math.max(240, 48 + data.length * rowStep);
    const cx = 122;
    const cy = Math.round(svgH / 2);
    const slices = computePieArcs(data, cx, cy, 86, donut ? 48 : 0, rose);
    const startY = Math.max(30, (svgH - Math.max(0, slices.length - 1) * rowStep) / 2);
    const total = data.reduce((s, d) => s + Math.max(0, d.value), 0);
    const paths = slices
      .map(
        (s) =>
          `<path d="${s.path}" fill="${s.color}" stroke="var(--ms-color-surface)" stroke-width="2"/>`,
      )
      .join('');
    const center = donut
      ? `<text x="${cx}" y="${cy - 6}" text-anchor="middle" fill="var(--ms-color-fg-muted)" font-size="11">总计</text><text x="${cx}" y="${cy + 16}" text-anchor="middle" fill="var(--ms-color-fg)" font-size="17" font-weight="700">${formatChartNumber(total)}</text>`
      : '';
    const legend = slices
      .map((s, idx) => {
        const ry = startY + idx * rowStep;
        return `<circle cx="246" cy="${ry}" r="5" fill="${s.color}"/><text x="260" y="${ry + 4}" fill="var(--ms-color-fg)" font-size="12.5">${escapeHtml(truncateChartLabel(s.label, 146, 12.5))}</text><text x="556" y="${ry + 4}" text-anchor="end" fill="var(--ms-color-fg-muted)" font-size="12">${formatChartNumber(s.value)} (${s.percent}%)</text>`;
      })
      .join('');
    this.innerHTML = renderCard(title, `${paths}${center}${legend}`, `0 0 570 ${svgH}`, 570, svgH);
  }
}

export class MsRadarChartElement extends MsElement {
  static observedAttributes = ['title', 'axes', 'values'];
  protected override render(): void {
    const title = this.str('title', '多维雷达图');
    const axes = this.json<RadarAxis[]>('axes', [
      { label: '性能', max: 100 },
      { label: '无障碍', max: 100 },
      { label: '主题', max: 100 },
      { label: '体积', max: 100 },
      { label: '多端', max: 100 },
    ]);
    const values = this.json<number[]>('values', [94, 96, 98, 90, 95]);
    const cx = 220;
    const cy = 140;
    const R = 82;
    const rings = [0.33, 0.66, 1]
      .map((lv) => {
        const rp = computeRadarVertices(
          axes,
          axes.map((a) => a.max * lv),
          cx,
          cy,
          R,
        );
        return `<polygon points="${rp.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}" fill="none" stroke="var(--ms-color-border)"/>`;
      })
      .join('');
    const labels = axes
      .map((a, i) => {
        const lbl = computeRadarVertices(
          axes,
          axes.map((x) => x.max),
          cx,
          cy,
          R + 18,
        )[i];
        if (!lbl) return '';
        const angle = -Math.PI / 2 + (i * 2 * Math.PI) / Math.max(1, axes.length);
        const anchor = Math.cos(angle) > 0.2 ? 'start' : Math.cos(angle) < -0.2 ? 'end' : 'middle';
        const dy = Math.sin(angle) > 0.6 ? 12 : Math.sin(angle) < -0.6 ? -4 : 4;
        return `<text class="ms-chart__tick" x="${lbl.x.toFixed(1)}" y="${(lbl.y + dy).toFixed(1)}" text-anchor="${anchor}">${escapeHtml(a.label)}</text>`;
      })
      .join('');
    const pts = computeRadarVertices(axes, values, cx, cy, R);
    const poly = `<polygon points="${pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}" fill="var(--ms-color-primary)" fill-opacity="0.22" stroke="var(--ms-color-primary)" stroke-width="2"/>`;
    this.innerHTML = renderCard(title, `${rings}${poly}${labels}`, '0 0 440 280', 440, 280);
  }
}

export class MsScatterChartElement extends MsElement {
  static observedAttributes = ['title', 'data'];
  protected override render(): void {
    const title = this.str('title', '气泡散点图');
    const data = this.json<Array<{ x: number; y: number; size?: number }>>('data', [
      { x: 18, y: 42, size: 8 },
      { x: 46, y: 74, size: 12 },
      { x: 68, y: 58, size: 10 },
      { x: 85, y: 88, size: 14 },
    ]);
    const xs = niceAxisScale(0, Math.max(10, ...data.map((d) => d.x)));
    const ys = niceAxisScale(0, Math.max(10, ...data.map((d) => d.y)));
    const W = 500;
    const H = 220;
    const pad = { l: 46, r: 20, t: 16, b: 30 };
    const mapX = (x: number) =>
      pad.l + ((x - xs.min) / Math.max(1e-6, xs.max - xs.min)) * (W - pad.l - pad.r);
    const mapY = (y: number) =>
      pad.t + (H - pad.t - pad.b) * (1 - (y - ys.min) / Math.max(1e-6, ys.max - ys.min));
    const grids = ys.ticks
      .map(
        (t) =>
          `<line class="ms-chart__grid" x1="${pad.l}" y1="${mapY(t)}" x2="${W - pad.r}" y2="${mapY(t)}"/><text class="ms-chart__tick" x="${pad.l - 8}" y="${mapY(t) + 4}" text-anchor="end">${formatChartNumber(t)}</text>`,
      )
      .join('');
    const circles = data
      .map(
        (pt, i) =>
          `<circle cx="${mapX(pt.x)}" cy="${mapY(pt.y)}" r="${pt.size ?? 8}" fill="${pickChartColor(i)}" fill-opacity="0.72"/>`,
      )
      .join('');
    this.innerHTML = renderCard(title, `${grids}${circles}`, `0 0 ${W} ${H}`, 640, H);
  }
}

export class MsFunnelChartElement extends MsElement {
  static observedAttributes = ['title', 'stages'];
  protected override render(): void {
    const title = this.str('title', '转化漏斗图');
    const stages = this.json<FunnelStage[]>('stages', [
      { label: '商品曝光', value: 12000 },
      { label: '加购商品', value: 4800 },
      { label: '发起支付', value: 2400 },
      { label: '成交完成', value: 1860 },
    ]);
    const svgH = Math.max(210, stages.length * 46 + 24);
    const funnelW = 300;
    const rows = computeFunnelTrapezoids(stages, funnelW, svgH - 24, 6);
    const inner = rows
      .map(
        (r) =>
          `<polygon points="${r.points}" fill="${r.color}" opacity="0.92"/><text x="${funnelW / 2}" y="${r.centerY + 4}" text-anchor="middle" fill="#fff" font-size="11.5" font-weight="600">${escapeHtml(truncateChartLabel(`${r.label} · ${formatChartNumber(r.value)}`, 108, 11.5))}</text><text x="${funnelW + 20}" y="${r.centerY + 4}" fill="var(--ms-color-fg-muted)" font-size="12">环比 ${r.conversionFromPrev}% · 总转化 ${r.conversionFromTop}%</text>`,
      )
      .join('');
    this.innerHTML = renderCard(
      title,
      `<g transform="translate(16,12)">${inner}</g>`,
      `0 0 570 ${svgH}`,
      570,
      svgH,
    );
  }
}

export class MsGaugeChartElement extends MsElement {
  static observedAttributes = ['title', 'value', 'min', 'max', 'unit', 'label'];
  protected override render(): void {
    const title = this.str('title', '健康仪表盘');
    const value = this.num('value', 86);
    const min = this.num('min', 0);
    const max = this.num('max', 100);
    const unit = this.str('unit', '%');
    const label = this.str('label', '系统健康度');
    const g = computeGaugeArc(value, min, max, 160, 122, 80);
    const inner = `<path d="${g.trackPath}" fill="none" stroke="var(--ms-color-surface-sunken)" stroke-width="14" stroke-linecap="round"/><path d="${g.valuePath}" fill="none" stroke="var(--ms-color-primary)" stroke-width="14" stroke-linecap="round"/><text class="ms-chart__tick" x="80" y="176" text-anchor="middle">${formatChartNumber(min)}</text><text class="ms-chart__tick" x="240" y="176" text-anchor="middle">${formatChartNumber(max)}</text><text x="160" y="162" text-anchor="middle" fill="var(--ms-color-fg)" font-size="22" font-weight="700">${formatChartNumber(value)}${escapeHtml(unit)}</text><text x="160" y="198" text-anchor="middle" fill="var(--ms-color-fg-muted)" font-size="11.5">${escapeHtml(label)}</text>`;
    this.innerHTML = renderCard(title, inner, '0 0 320 212', 320, 220);
  }
}

export class MsHeatmapChartElement extends MsElement {
  static observedAttributes = ['title', 'matrix'];
  protected override render(): void {
    const title = this.str('title', '活跃热力图');
    const matrix = this.json<number[][]>('matrix', [
      [2, 5, 9, 7, 4, 8],
      [6, 3, 9, 10, 5, 7],
      [4, 8, 7, 9, 10, 6],
    ]);
    const max = Math.max(1, ...matrix.flat());
    const cells = matrix
      .flatMap((row, r) =>
        row.map(
          (v, c) =>
            `<rect x="${14 + c * 52}" y="${12 + r * 42}" width="46" height="36" rx="4" fill="var(--ms-color-primary)" fill-opacity="${Math.max(0.1, v / max).toFixed(2)}"/>`,
        ),
      )
      .join('');
    const h = matrix.length * 42 + 24;
    this.innerHTML = renderCard(title, cells, `0 0 336 ${h}`, 480, Math.min(h + 40, 260));
  }
}

export class MsCandlestickChartElement extends MsElement {
  static observedAttributes = ['title', 'data'];
  protected override render(): void {
    const title = this.str('title', '金融 K 线图');
    const data = this.json<CandleDatum[]>('data', [
      { label: '12/23', open: 100, high: 112, low: 96, close: 108, volume: 1200 },
      { label: '12/24', open: 108, high: 115, low: 102, close: 104, volume: 980 },
      { label: '12/25', open: 104, high: 120, low: 103, close: 118, volume: 1700 },
      { label: '12/26', open: 118, high: 125, low: 114, close: 123, volume: 1900 },
      { label: '12/29', open: 123, high: 132, low: 119, close: 130, volume: 2240 },
    ]);
    const lay = computeCandlestickLayout(data, 48, 14, 430, 140, 28);
    const ticks = lay.priceScale.ticks
      .map((t) => {
        const y =
          14 +
          140 *
            (1 -
              (t - lay.priceScale.min) / Math.max(1e-6, lay.priceScale.max - lay.priceScale.min));
        return `<line class="ms-chart__grid" x1="48" y1="${y}" x2="478" y2="${y}"/><text class="ms-chart__tick" x="40" y="${y + 4}" text-anchor="end">${formatChartNumber(t)}</text>`;
      })
      .join('');
    const inner = lay.items
      .map((it) => {
        const c = it.bullish ? 'var(--ms-color-success)' : 'var(--ms-color-danger)';
        return `<line x1="${it.x}" y1="${it.wickTop}" x2="${it.x}" y2="${it.wickBottom}" stroke="${c}" stroke-width="1.6"/><rect x="${it.x - lay.candleWidth / 2}" y="${it.bodyTop}" width="${lay.candleWidth}" height="${it.bodyHeight}" rx="1.5" fill="${c}"/><text class="ms-chart__tick" x="${it.x}" y="206" text-anchor="middle">${escapeHtml(it.datum.label)}</text>`;
      })
      .join('');
    this.innerHTML = renderCard(title, `${ticks}${inner}`, '0 0 496 218', 680, 260);
  }
}

export class MsSparklineElement extends MsElement {
  static observedAttributes = ['data', 'color', 'variant', 'width', 'height'];
  protected override render(): void {
    const vals = this.json<number[]>('data', [14, 19, 17, 26, 31, 28, 38]);
    const color = this.str('color', 'var(--ms-color-primary)');
    const w = this.num('width', 140);
    const h = this.num('height', 36);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const span = Math.max(1e-6, max - min);
    const pts = vals.map((v, i) => ({
      x: 3 + (i / Math.max(1, vals.length - 1)) * (w - 6),
      y: 3 + (h - 6) * (1 - (v - min) / span),
    }));
    this.innerHTML = `<svg class="ms-sparkline" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><path d="${buildAreaPath(pts, h - 3, true)}" fill="${escapeHtml(color)}" fill-opacity="0.18"/><path d="${buildLinePath(pts, true)}" fill="none" stroke="${escapeHtml(color)}" stroke-width="1.8"/></svg>`;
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

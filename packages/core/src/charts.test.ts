import { describe, expect, it } from 'vitest';
import {
  buildAreaPath,
  buildLinePath,
  computeCandlestickLayout,
  computeFunnelTrapezoids,
  computeGaugeArc,
  computePieArcs,
  computeRadarVertices,
  computeTickStep,
  estimateChartTextWidth,
  niceAxisScale,
  truncateChartLabel,
} from './charts';

describe('纯自研极光图表数学引擎 (@magic-scope/core/charts)', () => {
  it('niceAxisScale 生成整洁刻度区间', () => {
    const scale = niceAxisScale(12, 93, 5);
    expect(scale.min).toBeLessThanOrEqual(12);
    expect(scale.max).toBeGreaterThanOrEqual(93);
    expect(scale.ticks.length).toBeGreaterThanOrEqual(4);
    expect(scale.step).toBeGreaterThan(0);
  });

  it('buildLinePath / buildAreaPath 正确输出折线与平滑三次贝塞尔路径', () => {
    const pts = [
      { x: 0, y: 100 },
      { x: 50, y: 40 },
      { x: 100, y: 70 },
    ];
    expect(buildLinePath(pts, false)).toContain('L 50.00 40.00');
    expect(buildLinePath(pts, true)).toContain(' C ');
    expect(buildAreaPath(pts, 120, true)).toMatch(/Z$/);
  });

  it('computePieArcs 支持饼图 / 环形 Donut / 玫瑰图并保证占比求和近 100%', () => {
    const slices = computePieArcs(
      [
        { label: 'React', value: 45 },
        { label: 'Vue', value: 35 },
        { label: 'WC', value: 20 },
      ],
      100,
      100,
      80,
      42,
      false,
    );
    expect(slices.length).toBe(3);
    expect(slices.reduce((s, x) => s + x.percent, 0)).toBeCloseTo(100, 1);
    expect(slices[0]?.path).toContain('A 80.00 80.00');
    expect(slices[0]?.path).toContain('A 42.00 42.00');
  });

  it('computeRadarVertices / computeFunnelTrapezoids / computeGaugeArc / computeCandlestickLayout 几何合法', () => {
    const radar = computeRadarVertices(
      [
        { label: '性能', max: 100 },
        { label: '无障碍', max: 100 },
        { label: '体积', max: 100 },
        { label: '多框架', max: 100 },
      ],
      [92, 95, 88, 100],
      100,
      100,
      70,
    );
    expect(radar.length).toBe(4);

    const funnel = computeFunnelTrapezoids(
      [
        { label: '曝光', value: 1000 },
        { label: '点击', value: 420 },
        { label: '下单', value: 126 },
      ],
      280,
      180,
    );
    expect(funnel[1]?.conversionFromPrev).toBe(42);
    expect(funnel[2]?.conversionFromTop).toBe(12.6);

    const gauge = computeGaugeArc(78, 0, 100, 120, 120, 80);
    expect(gauge.ratio).toBe(0.78);
    expect(gauge.valuePath).toContain('A 80.00 80.00');

    const kline = computeCandlestickLayout(
      [
        { label: 'D1', open: 100, high: 112, low: 96, close: 108, volume: 1200 },
        { label: 'D2', open: 108, high: 115, low: 104, close: 106, volume: 980 },
        { label: 'D3', open: 106, high: 118, low: 105, close: 116, volume: 1650 },
        { label: 'D4', open: 116, high: 124, low: 112, close: 121, volume: 1900 },
        { label: 'D5', open: 121, high: 126, low: 118, close: 125, volume: 2100 },
      ],
      40,
      16,
      360,
      180,
      40,
    );
    expect(kline.items.length).toBe(5);
    expect(kline.items[0]?.bullish).toBe(true);
    expect(kline.items[1]?.bullish).toBe(false);
    expect(kline.ma5Points.length).toBe(1);
  });

  it('文本宽估算、防重叠截断与刻度步进算法能正确应对中英文混排', () => {
    expect(estimateChartTextWidth('支付宝支付', 12)).toBeGreaterThan(
      estimateChartTextWidth('Alipay', 12),
    );
    const short = truncateChartLabel('支付宝超长支付渠道名称演示文案', 90, 12);
    expect(short.endsWith('…')).toBe(true);
    expect(estimateChartTextWidth(short, 12)).toBeLessThanOrEqual(96);

    const step = computeTickStep(
      Array.from({ length: 24 }, (_, i) => `2026-12-${String(i + 1).padStart(2, '0')}`),
      400,
      11,
      14,
    );
    expect(step).toBeGreaterThan(1);
  });
});

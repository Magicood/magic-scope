import type { GridColumnDef } from '@magic-scope/core';
import {
  BarChart,
  CandlestickChart,
  DataGrid,
  EnterpriseTable,
  FunnelChart,
  GaugeChart,
  HeatmapChart,
  Input,
  LineChart,
  PieChart,
  RadarChart,
  ScatterChart,
  Select,
  Slider,
  Sparkline,
  Switch,
} from '@magic-scope/react';
import * as MsVue from '@magic-scope/vue';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createApp, h } from 'vue';
import {
  getVizCodeSources,
  VIZ_PROPS_SPEC,
  type VizCodeOptions,
  type VizId,
} from '../core/labSnippets';
import { useShowcaseTranslator } from '../core/localeCatalog';
import { useThemePrefs } from '../core/themeState';
import { CodeBlock } from '../ui/CodeBlock';

interface GridDemoRow extends Record<string, unknown> {
  id: string;
  name: string;
  region: string;
  qps: number;
  latency: string;
  status: string;
}

const GRID_COLUMNS: ReadonlyArray<GridColumnDef<GridDemoRow>> = [
  { key: 'id', title: '节点 ID', width: 120, pinned: 'left' },
  { key: 'name', title: '服务实例', width: 200 },
  { key: 'region', title: '可用区', width: 140 },
  { key: 'qps', title: '实时 QPS', width: 120, sortable: true },
  { key: 'latency', title: 'P99 延迟', width: 110 },
  { key: 'status', title: '状态', width: 100 },
];

const GRID_ROWS: ReadonlyArray<GridDemoRow> = Array.from({ length: 1200 }, (_, i) => ({
  id: `ROW-${1000 + i}`,
  name: `边缘支付节点 #${i + 1}`,
  region: i % 3 === 0 ? '华东-上海' : i % 3 === 1 ? '华南-深圳' : '亚太-新加坡',
  qps: 1200 + ((i * 137) % 8500),
  latency: `${8 + (i % 24)}ms`,
  status: i % 9 === 0 ? '降级' : '健康',
}));

const VIZ_ITEMS: ReadonlyArray<{
  id: VizId;
  label: string;
  group: 'chart' | 'table';
  wcTag: string;
  vueName: string;
}> = [
  { id: 'line', label: '折线面积图', group: 'chart', wcTag: 'ms-line-chart', vueName: 'LineChart' },
  { id: 'bar', label: '柱状堆叠图', group: 'chart', wcTag: 'ms-bar-chart', vueName: 'BarChart' },
  {
    id: 'pie',
    label: '饼图 / 环形 / 玫瑰',
    group: 'chart',
    wcTag: 'ms-pie-chart',
    vueName: 'PieChart',
  },
  {
    id: 'candlestick',
    label: '金融 K 线图',
    group: 'chart',
    wcTag: 'ms-candlestick-chart',
    vueName: 'CandlestickChart',
  },
  {
    id: 'radar',
    label: '多维雷达图',
    group: 'chart',
    wcTag: 'ms-radar-chart',
    vueName: 'RadarChart',
  },
  {
    id: 'scatter',
    label: '散点气泡图',
    group: 'chart',
    wcTag: 'ms-scatter-chart',
    vueName: 'ScatterChart',
  },
  {
    id: 'funnel',
    label: '转化漏斗图',
    group: 'chart',
    wcTag: 'ms-funnel-chart',
    vueName: 'FunnelChart',
  },
  {
    id: 'gauge',
    label: 'SLA 仪表盘',
    group: 'chart',
    wcTag: 'ms-gauge-chart',
    vueName: 'GaugeChart',
  },
  {
    id: 'heatmap',
    label: '矩阵热力图',
    group: 'chart',
    wcTag: 'ms-heatmap-chart',
    vueName: 'HeatmapChart',
  },
  {
    id: 'sparkline',
    label: '微趋势图',
    group: 'chart',
    wcTag: 'ms-sparkline',
    vueName: 'Sparkline',
  },
  {
    id: 'enterprise-table',
    label: '企业级多维表',
    group: 'table',
    wcTag: 'ms-enterprise-table',
    vueName: 'EnterpriseTable',
  },
  {
    id: 'data-grid',
    label: '万级虚拟网格',
    group: 'table',
    wcTag: 'ms-data-grid',
    vueName: 'DataGrid',
  },
];

const MONTHS = ['1月', '2月', '3月', '4月', '5月', '6月', '7月'];
const LINE_SERIES = [
  { name: 'GMV 成交额 (万)', data: [42, 58, 66, 81, 95, 118, 134] },
  { name: '复购金额 (万)', data: [24, 31, 39, 46, 57, 72, 86] },
  { name: '新客首单 (万)', data: [18, 27, 27, 35, 38, 46, 48] },
];
const CANDLES = [
  { label: '12/18', open: 102, high: 112, low: 98, close: 109, volume: 1240 },
  { label: '12/19', open: 109, high: 116, low: 104, close: 106, volume: 980 },
  { label: '12/20', open: 106, high: 119, low: 105, close: 117, volume: 1680 },
  { label: '12/23', open: 117, high: 126, low: 114, close: 124, volume: 2150 },
  { label: '12/24', open: 124, high: 129, low: 118, close: 121, volume: 1420 },
  { label: '12/25', open: 121, high: 132, low: 119, close: 130, volume: 2380 },
  { label: '12/26', open: 130, high: 138, low: 127, close: 136, volume: 2620 },
  { label: '12/29', open: 136, high: 142, low: 131, close: 139, volume: 2490 },
];

function VueVizStage({ id, opts }: { id: VizId; opts: VizCodeOptions }) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const serialized = JSON.stringify(opts);
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const o = JSON.parse(serialized) as VizCodeOptions;
    const map: Record<VizId, unknown> = {
      line: MsVue.LineChart,
      bar: MsVue.BarChart,
      pie: MsVue.PieChart,
      radar: MsVue.RadarChart,
      scatter: MsVue.ScatterChart,
      funnel: MsVue.FunnelChart,
      gauge: MsVue.GaugeChart,
      heatmap: MsVue.HeatmapChart,
      candlestick: MsVue.CandlestickChart,
      sparkline: MsVue.Sparkline,
      'enterprise-table': MsVue.EnterpriseTable,
      'data-grid': MsVue.DataGrid,
    };
    const comp = map[id] as Parameters<typeof h>[0];
    const propsMap: Partial<Record<VizId, Record<string, unknown>>> = {
      line: { smooth: o.smooth, area: o.area, height: o.chartHeight },
      bar: { stacked: o.stacked, horizontal: o.horizontal, height: o.chartHeight },
      pie: { donut: o.donut, rose: o.rose, centerLabel: o.centerLabel },
      candlestick: { showMa5: o.showMa5 },
      gauge: { value: o.gaugeVal, unit: o.gaugeUnit },
      sparkline: { variant: o.sparkVariant, width: 160, height: 42 },
      'data-grid': {
        columns: GRID_COLUMNS,
        rows: GRID_ROWS,
        rowKeyField: 'id',
        rowHeight: o.gridRowHeight,
        height: o.chartHeight,
      },
    };
    const app = createApp({ render: () => h(comp, propsMap[id]) });
    app.mount(el);
    return () => {
      app.unmount();
      el.innerHTML = '';
    };
  }, [id, serialized]);
  return <div ref={hostRef} style={{ inlineSize: '100%' }} />;
}

function WcVizStage({ tag, id, opts }: { tag: string; id: VizId; opts: VizCodeOptions }) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const serialized = JSON.stringify(opts);
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const o = JSON.parse(serialized) as VizCodeOptions;
    const node = document.createElement(tag) as HTMLElement & {
      gridColumns?: ReadonlyArray<GridColumnDef<GridDemoRow>>;
      gridRows?: ReadonlyArray<GridDemoRow>;
    };
    if (id === 'line') {
      node.setAttribute('smooth', String(o.smooth));
      node.setAttribute('area', String(o.area));
    } else if (id === 'pie') {
      node.setAttribute('donut', String(o.donut));
      node.setAttribute('rose', String(o.rose));
    } else if (id === 'gauge') {
      node.setAttribute('value', String(o.gaugeVal));
      node.setAttribute('unit', o.gaugeUnit);
    } else if (id === 'sparkline') {
      node.setAttribute('variant', o.sparkVariant);
      node.setAttribute('width', '160');
      node.setAttribute('height', '42');
    } else if (id === 'data-grid') {
      node.setAttribute('height', String(o.chartHeight));
      node.gridColumns = GRID_COLUMNS;
      node.gridRows = GRID_ROWS;
    }
    el.replaceChildren(node);
    return () => {
      el.innerHTML = '';
    };
  }, [tag, id, serialized]);
  return <div ref={hostRef} style={{ inlineSize: '100%' }} />;
}

/** 表格与数据可视化独立实验室（100% 纯自研零 ECharts / D3，全量支持三框架实时参数配置）。 */
export function DataVizLab() {
  const prefs = useThemePrefs();
  const tr = useShowcaseTranslator(prefs.locale);
  const [fw, setFw] = useState<'react' | 'vue' | 'wc'>('react');
  const [active, setActive] = useState<VizId>('line');
  const [smooth, setSmooth] = useState(true);
  const [area, setArea] = useState(true);
  const [showPoints, setShowPoints] = useState(true);
  const [stacked, setStacked] = useState(false);
  const [horizontal, setHorizontal] = useState(false);
  const [donut, setDonut] = useState(true);
  const [rose, setRose] = useState(false);
  const [centerLabel, setCenterLabel] = useState('总计');
  const [showMa5, setShowMa5] = useState(true);
  const [gaugeVal, setGaugeVal] = useState(86);
  const [gaugeUnit, setGaugeUnit] = useState('%');
  const [chartHeight, setChartHeight] = useState(280);
  const [exportable, setExportable] = useState(true);
  const [sparkVariant, setSparkVariant] = useState<'area' | 'line' | 'bar'>('area');
  const [gridSelectable, setGridSelectable] = useState(true);
  const [gridRowHeight, setGridRowHeight] = useState(38);

  const opts: VizCodeOptions = useMemo(
    () => ({
      smooth,
      area,
      showPoints,
      stacked,
      horizontal,
      donut,
      rose,
      centerLabel,
      showMa5,
      gaugeVal,
      gaugeUnit,
      chartHeight,
      exportable,
      sparkVariant,
      gridSelectable,
      gridRowHeight,
    }),
    [
      smooth,
      area,
      showPoints,
      stacked,
      horizontal,
      donut,
      rose,
      centerLabel,
      showMa5,
      gaugeVal,
      gaugeUnit,
      chartHeight,
      exportable,
      sparkVariant,
      gridSelectable,
      gridRowHeight,
    ],
  );

  const curMeta = useMemo(() => VIZ_ITEMS.find((i) => i.id === active) ?? VIZ_ITEMS[0], [active]);
  const codeSources = useMemo(() => getVizCodeSources(active, opts), [active, opts]);
  const propRows = VIZ_PROPS_SPEC[active];

  return (
    <article className="sc-view sc-lab">
      <header className="sc-studio-hero">
        <div className="sc-studio-hero__badge">
          {tr('📊 表格与数据可视化（独立大类） · 100% 纯自研零 ECharts / D3')}
        </div>
        <h1 className="sc-studio-hero__title">
          {tr('三阶表格矩阵 × ')}
          <span className="sc-studio-hero__accent">{tr('10 大纯自研极光交互图表')}</span>
        </h1>
        <p className="sc-studio-hero__desc">
          {tr(
            '所有坐标漂亮刻度算法、Catmull-Rom 贝塞尔曲线、饼/环/玫瑰扇区、K 线与 MA5 均线、漏斗转化率、十字准星提示与独立 SVG 导出全部从零手写，支持实时参数配置并同步生成 React / Vue 3 / Web Components 可运行源码。',
          )}
        </p>

        <div className="sc-studio-hero__actions">
          {(
            [
              ['react', 'React 完整实验室 (12)'],
              ['vue', 'Vue 3 原生版'],
              ['wc', 'Web Components 原生版'],
            ] as const
          ).map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              className="sc-mode-btn"
              data-active={fw === k ? '' : undefined}
              onClick={() => setFw(k)}
            >
              {tr(lbl)}
            </button>
          ))}
        </div>

        <div className="sc-icons-cats" role="tablist" aria-label={tr('图表与表格切换')}>
          {VIZ_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active === item.id}
              className="sc-mode-btn"
              data-active={active === item.id ? '' : undefined}
              onClick={() => setActive(item.id)}
            >
              {item.group === 'table' ? '▦ ' : '◈ '}
              {tr(item.label)}
            </button>
          ))}
        </div>
      </header>

      {/* 全 12 项统一实时参数配置面板（React / Vue 3 / WC 同步生效 + 实时回写下方源码） */}
      <section className="ms-biz-card sc-param-bar" aria-label={tr('实时参数配置')}>
        <div className="sc-param-bar__title">⚙ {curMeta.vueName} 实时参数配置</div>
        <div className="sc-param-bar__controls">
          {active === 'line' && (
            <>
              <Switch size="sm" checked={smooth} onChange={(e) => setSmooth(e.target.checked)}>
                smooth 平滑曲线
              </Switch>
              <Switch size="sm" checked={area} onChange={(e) => setArea(e.target.checked)}>
                area 面积填充
              </Switch>
              <Switch
                size="sm"
                checked={showPoints}
                onChange={(e) => setShowPoints(e.target.checked)}
              >
                showPoints 数据点
              </Switch>
            </>
          )}
          {active === 'bar' && (
            <>
              <Switch size="sm" checked={stacked} onChange={(e) => setStacked(e.target.checked)}>
                stacked 堆叠模式
              </Switch>
              <Switch
                size="sm"
                checked={horizontal}
                onChange={(e) => setHorizontal(e.target.checked)}
              >
                horizontal 水平条形
              </Switch>
            </>
          )}
          {active === 'pie' && (
            <>
              <Switch size="sm" checked={donut} onChange={(e) => setDonut(e.target.checked)}>
                donut 环形中心总计
              </Switch>
              <Switch size="sm" checked={rose} onChange={(e) => setRose(e.target.checked)}>
                rose 南丁格尔玫瑰
              </Switch>
              <div className="sc-param-inline">
                <span>centerLabel</span>
                <Input
                  size="sm"
                  aria-label="环形中心标题"
                  value={centerLabel}
                  onChange={(e) => setCenterLabel(e.target.value)}
                />
              </div>
            </>
          )}
          {active === 'candlestick' && (
            <Switch size="sm" checked={showMa5} onChange={(e) => setShowMa5(e.target.checked)}>
              showMa5 叠加 5 日均线
            </Switch>
          )}
          {active === 'gauge' && (
            <>
              <div className="sc-param-inline" style={{ minInlineSize: '11rem' }}>
                <span>value: {gaugeVal}</span>
                <Slider
                  size="sm"
                  min={0}
                  max={100}
                  value={gaugeVal}
                  onValueChange={setGaugeVal}
                  aria-label="调整仪表盘数值"
                />
              </div>
              <div className="sc-param-inline">
                <span>unit</span>
                <Select
                  size="sm"
                  aria-label="单位"
                  value={gaugeUnit}
                  options={[
                    { value: '%', label: '% 百分比' },
                    { value: 'ms', label: 'ms 延迟' },
                    { value: '分', label: '分 评分' },
                  ]}
                  onChange={(v) => setGaugeUnit(String(v))}
                />
              </div>
            </>
          )}
          {active === 'sparkline' && (
            <>
              <div className="sc-param-inline">
                <span>variant</span>
                <Select
                  size="sm"
                  aria-label="微图形态"
                  value={sparkVariant}
                  options={[
                    { value: 'area', label: 'area 面积微图' },
                    { value: 'line', label: 'line 纯折线' },
                    { value: 'bar', label: 'bar 微柱状图' },
                  ]}
                  onChange={(v) => setSparkVariant(v as 'area' | 'line' | 'bar')}
                />
              </div>
              <Switch size="sm" checked={smooth} onChange={(e) => setSmooth(e.target.checked)}>
                smooth 平滑
              </Switch>
            </>
          )}
          {active === 'data-grid' && (
            <>
              <Switch
                size="sm"
                checked={gridSelectable}
                onChange={(e) => setGridSelectable(e.target.checked)}
              >
                selectable 批量勾选
              </Switch>
              <div className="sc-param-inline">
                <span>rowHeight</span>
                <Select
                  size="sm"
                  aria-label="单行高度"
                  value={String(gridRowHeight)}
                  options={[
                    { value: '32', label: '32px 紧凑' },
                    { value: '38', label: '38px 标准' },
                    { value: '46', label: '46px 宽松' },
                  ]}
                  onChange={(v) => setGridRowHeight(Number(v))}
                />
              </div>
            </>
          )}
          {active !== 'sparkline' && active !== 'enterprise-table' && (
            <div className="sc-param-inline">
              <span>height</span>
              <Select
                size="sm"
                aria-label="图表高度"
                value={String(chartHeight)}
                options={[
                  { value: '240', label: '240px 紧凑' },
                  { value: '280', label: '280px 默认' },
                  { value: '340', label: '340px 宽松' },
                ]}
                onChange={(v) => setChartHeight(Number(v))}
              />
            </div>
          )}
          {curMeta.group === 'chart' && active !== 'sparkline' && (
            <Switch
              size="sm"
              checked={exportable}
              onChange={(e) => setExportable(e.target.checked)}
            >
              exportable 导出 SVG
            </Switch>
          )}
          {active === 'enterprise-table' && (
            <span className="ms-biz-muted">
              支持列头拖拽宽、左右固定、树形展开与底部汇总（详见下方完整配置表）
            </span>
          )}
        </div>
      </section>

      {fw === 'react' ? (
        <section style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {active === 'line' ? (
            <LineChart
              title="多渠道月度营收与复购趋势"
              subtitle="悬停触发十字准星与多系列数据卡，点击顶部图例可动态显隐任意系列"
              labels={MONTHS}
              series={LINE_SERIES}
              smooth={smooth}
              area={area}
              showPoints={showPoints}
              height={chartHeight}
              exportable={exportable}
            />
          ) : null}

          {active === 'bar' ? (
            <BarChart
              title="各月成交渠道柱状对比"
              subtitle="支持分组柱状 / 堆叠柱状 / 水平条形即时切换"
              labels={MONTHS}
              series={LINE_SERIES.slice(0, 2)}
              stacked={stacked}
              horizontal={horizontal}
              height={chartHeight}
              exportable={exportable}
            />
          ) : null}

          {active === 'pie' ? (
            <PieChart
              title="收银台支付渠道占比分布"
              subtitle="悬停扇区外扩高亮并实时更新中心指标"
              donut={donut}
              rose={rose}
              centerLabel={centerLabel}
              height={chartHeight}
              exportable={exportable}
              data={[
                { label: '支付宝支付', value: 4280 },
                { label: '微信支付', value: 3820 },
                { label: '银联云闪付', value: 1460 },
                { label: '信用卡分期', value: 890 },
                { label: '对公转账', value: 540 },
              ]}
            />
          ) : null}

          {active === 'candlestick' ? (
            <CandlestickChart
              title="数字资产 / 股票 OHLC K 线 + MA5 均线 + 成交量"
              subtitle="纯自研金融行情几何引擎，悬停查看开高低收与 MA5"
              data={CANDLES}
              showMa5={showMa5}
              height={chartHeight}
              exportable={exportable}
            />
          ) : null}

          {active === 'radar' ? (
            <RadarChart
              title="组件库工程维度雷达评估"
              height={chartHeight}
              exportable={exportable}
              axes={[
                { label: '运行时性能', max: 100 },
                { label: '无障碍 A11y', max: 100 },
                { label: 'OKLCH 主题', max: 100 },
                { label: '多端适配', max: 100 },
                { label: '包体积控制', max: 100 },
                { label: '自研可控度', max: 100 },
              ]}
              series={[
                { name: 'magic-scope v1', data: [96, 95, 99, 96, 94, 100] },
                { name: '传统方案基线', data: [78, 72, 65, 70, 62, 55] },
              ]}
            />
          ) : null}

          {active === 'scatter' ? (
            <ScatterChart
              title="商品客单价 × 转化率 × 销量气泡图"
              xLabel="客单价 (¥)"
              yLabel="转化率 (%)"
              height={chartHeight}
              exportable={exportable}
              data={[
                { x: 120, y: 8.4, size: 11, label: '数据线配件', group: '高转化标品' },
                { x: 299, y: 6.2, size: 14, label: '磁吸底座', group: '高转化标品' },
                { x: 680, y: 4.5, size: 10, label: '降噪耳机', group: '主力爆款' },
                { x: 1299, y: 3.8, size: 15, label: '极光平板', group: '主力爆款' },
                { x: 2699, y: 2.6, size: 16, label: '钛金属腕表', group: '旗舰高客单' },
              ]}
            />
          ) : null}

          {active === 'funnel' ? (
            <FunnelChart
              title="电商全链路转化漏斗"
              subtitle="自动计算每层环比转化率与顶层累计转化率"
              height={chartHeight}
              exportable={exportable}
              stages={[
                { label: '商品曝光', value: 120000 },
                { label: '详情浏览', value: 48600 },
                { label: '加入购物车', value: 18400 },
                { label: '发起支付', value: 9200 },
                { label: '成交完成', value: 7360 },
              ]}
            />
          ) : null}

          {active === 'gauge' ? (
            <GaugeChart
              title="核心支付网关实时可用率"
              value={gaugeVal}
              unit={gaugeUnit}
              height={chartHeight}
              exportable={exportable}
              label="低于 50% 自动切换告警色"
            />
          ) : null}

          {active === 'heatmap' ? (
            <HeatmapChart
              title="一周各时段订单热力分布"
              height={chartHeight}
              exportable={exportable}
              xLabels={['00h', '04h', '08h', '12h', '16h', '20h']}
              yLabels={['周一', '周二', '周三', '周四', '周五', '周末']}
              matrix={[
                [12, 8, 34, 72, 65, 84],
                [14, 9, 38, 76, 70, 88],
                [11, 7, 42, 81, 74, 91],
                [15, 10, 44, 79, 77, 94],
                [18, 12, 46, 85, 88, 99],
                [26, 15, 52, 92, 96, 100],
              ]}
            />
          ) : null}

          {active === 'sparkline' ? (
            <section className="ms-biz-card">
              <h3 className="ms-biz-title">内嵌微趋势图（Sparkline · 当前形态：{sparkVariant}）</h3>
              <div
                style={{ display: 'flex', flexWrap: 'wrap', gap: '1.5rem', alignItems: 'center' }}
              >
                <div>
                  <div className="ms-biz-muted">主色趋势</div>
                  <Sparkline
                    data={[14, 22, 18, 31, 29, 44, 52]}
                    variant={sparkVariant}
                    smooth={smooth}
                    width={160}
                    height={42}
                  />
                </div>
                <div>
                  <div className="ms-biz-muted">信息蓝趋势</div>
                  <Sparkline
                    data={[40, 38, 45, 36, 42, 51, 58]}
                    variant={sparkVariant}
                    smooth={smooth}
                    width={160}
                    height={42}
                    color="var(--ms-color-info)"
                  />
                </div>
                <div>
                  <div className="ms-biz-muted">正向增长</div>
                  <Sparkline
                    data={[18, 28, 22, 39, 34, 48, 42, 55]}
                    variant={sparkVariant}
                    smooth={smooth}
                    width={160}
                    height={42}
                    color="var(--ms-color-success)"
                  />
                </div>
              </div>
            </section>
          ) : null}

          {active === 'enterprise-table' ? <EnterpriseTable /> : null}
          {active === 'data-grid' ? (
            <DataGrid
              rows={GRID_ROWS}
              columns={GRID_COLUMNS}
              rowKey={(r) => r.id}
              rowHeight={gridRowHeight}
              selectable={gridSelectable}
              height={chartHeight}
            />
          ) : null}
        </section>
      ) : fw === 'vue' ? (
        <VueVizStage id={active} opts={opts} />
      ) : (
        <WcVizStage tag={curMeta.wcTag} id={active} opts={opts} />
      )}

      <div className="sc-icon-inspector__code">
        <CodeBlock sources={codeSources} preferredFramework={fw} defaultOpen />
      </div>

      <section className="ms-biz-card sc-api-spec" aria-label={tr('配置项说明')}>
        <div className="ms-biz-head">
          <h3 className="ms-biz-title">
            {curMeta.vueName} · {tr('核心配置项（Props / Attributes）')}
          </h3>
          <span className="ms-biz-muted">React / Vue 3 / Web Components 通用参数速查</span>
        </div>
        <div className="sc-api-table-wrap">
          <table className="sc-api-table">
            <thead>
              <tr>
                <th>属性名</th>
                <th>类型</th>
                <th>默认值</th>
                <th>配置说明</th>
              </tr>
            </thead>
            <tbody>
              {propRows.map((row) => (
                <tr key={row.prop}>
                  <td>
                    <code>{row.prop}</code>
                  </td>
                  <td>
                    <code>{row.type}</code>
                  </td>
                  <td>
                    <code>{row.defaultVal}</code>
                  </td>
                  <td>{row.desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </article>
  );
}

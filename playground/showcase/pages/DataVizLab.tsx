import {
  Badge,
  BarChart,
  CandlestickChart,
  DataGrid,
  type DataGridColumn,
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
import { getVizCodeSources, type VizCodeOptions, type VizId } from '../core/labSnippets';
import { useShowcaseTranslator } from '../core/localeCatalog';
import { useThemePrefs } from '../core/themeState';
import { type ExtendedVizId, VIZ_OPTION_TREES } from '../core/vizOptionTrees';
import { CodeBlock } from '../ui/CodeBlock';
import { OptionTreePanel } from '../ui/OptionTreePanel';
import { TableGallery } from './TableGallery';

interface GridDemoRow extends Record<string, unknown> {
  id: string;
  name: string;
  region: string;
  qps: number;
  latency: string;
  status: string;
}

const GRID_COLUMNS: ReadonlyArray<DataGridColumn<GridDemoRow>> = [
  { key: 'id', title: '节点 ID', width: 120, pinned: 'left', sortable: true },
  { key: 'name', title: '服务实例', width: 200, editable: true },
  { key: 'region', title: '可用区', width: 140, sortable: true },
  {
    key: 'qps',
    title: '实时 QPS',
    width: 130,
    align: 'end',
    sortable: true,
    formatter: (v) => `${Number(v).toLocaleString()} req/s`,
  },
  { key: 'latency', title: 'P99 延迟', width: 110, align: 'end' },
  {
    key: 'status',
    title: '状态',
    width: 110,
    renderCell: (v) => <Badge tone={v === '健康' ? 'success' : 'danger'}>{String(v)}</Badge>,
  },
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
  id: ExtendedVizId;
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
    id: 'table-gallery',
    label: '数据表格全场景 (8例)',
    group: 'table',
    wcTag: 'ms-table',
    vueName: 'Table',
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

function VueVizStage({ id, opts }: { id: ExtendedVizId; opts: VizCodeOptions }) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const serialized = JSON.stringify(opts);
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const o = JSON.parse(serialized) as VizCodeOptions;
    const map: Record<ExtendedVizId, unknown> = {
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
      'table-gallery': MsVue.DataGrid,
      'enterprise-table': MsVue.EnterpriseTable,
      'data-grid': MsVue.DataGrid,
    };
    const comp = map[id] as Parameters<typeof h>[0];
    const propsMap: Partial<Record<ExtendedVizId, Record<string, unknown>>> = {
      line: { smooth: o.smooth, area: o.area, height: o.chartHeight },
      bar: { stacked: o.stacked, horizontal: o.horizontal, height: o.chartHeight },
      pie: { donut: o.donut, rose: o.rose, centerLabel: o.centerLabel },
      candlestick: { showMa5: o.showMa5 },
      gauge: { value: o.gaugeVal, unit: o.gaugeUnit },
      sparkline: { variant: o.sparkVariant, width: 160, height: 42 },
      'table-gallery': {
        columns: GRID_COLUMNS,
        rows: GRID_ROWS.slice(0, 80),
        rowKeyField: 'id',
        height: 320,
      },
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

function WcVizStage({ tag, id, opts }: { tag: string; id: ExtendedVizId; opts: VizCodeOptions }) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const serialized = JSON.stringify(opts);
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const o = JSON.parse(serialized) as VizCodeOptions;
    const actualTag = id === 'table-gallery' ? 'ms-data-grid' : tag;
    const node = document.createElement(actualTag) as HTMLElement & {
      gridColumns?: ReadonlyArray<DataGridColumn<GridDemoRow>>;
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
    } else if (id === 'data-grid' || id === 'table-gallery') {
      node.setAttribute('height', String(o.chartHeight));
      node.gridColumns = GRID_COLUMNS;
      node.gridRows = id === 'table-gallery' ? GRID_ROWS.slice(0, 80) : GRID_ROWS;
    }
    el.replaceChildren(node);
    return () => {
      el.innerHTML = '';
    };
  }, [tag, id, serialized]);
  return <div ref={hostRef} style={{ inlineSize: '100%' }} />;
}

/** 表格与数据可视化独立实验室（ECharts 级配置树 + Vuetify 风格 8 大表格示例，100% 纯自研）。 */
export function DataVizLab() {
  const prefs = useThemePrefs();
  const tr = useShowcaseTranslator(prefs.locale);
  const [fw, setFw] = useState<'react' | 'vue' | 'wc'>('react');
  const [active, setActive] = useState<ExtendedVizId>('line');

  // 实时配置状态
  const [smooth, setSmooth] = useState(true);
  const [area, setArea] = useState(true);
  const [showPoints, setShowPoints] = useState(true);
  const [advancedMode, setAdvancedMode] = useState(true);
  const [xRotate, setXRotate] = useState(0);
  const [legendPos, setLegendPos] = useState<'top' | 'bottom'>('top');
  const [stacked, setStacked] = useState(false);
  const [horizontal, setHorizontal] = useState(false);
  const [donut, setDonut] = useState(true);
  const [rose, setRose] = useState(false);
  const [centerLabel, setCenterLabel] = useState('总计');
  const [showMa5, setShowMa5] = useState(true);
  const [gaugeVal, setGaugeVal] = useState(86);
  const [gaugeUnit, setGaugeUnit] = useState('%');
  const [chartHeight, setChartHeight] = useState(290);
  const [exportable, setExportable] = useState(true);
  const [sparkVariant, setSparkVariant] = useState<'area' | 'line' | 'bar'>('area');
  const [gridSelectable, setGridSelectable] = useState(true);
  const [gridRowHeight, setGridRowHeight] = useState(38);
  const [clickEventLog, setClickEventLog] = useState('');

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

  const codeSources = useMemo(() => {
    if (active === 'line' && advancedMode) {
      return {
        react: `import '@magic-scope/styles';
import { LineChart } from '@magic-scope/react/scenarios';

export function AdvancedLineDemo() {
  return (
    <LineChart
      title="月度营收趋势与目标警戒线（含函数回调配置）"
      labels={['1月', '2月', '3月', '4月', '5月', '6月', '7月']}
      xAxis={{
        name: '月份',
        axisLabel: { rotate: ${xRotate}, formatter: (val) => \`26年\${val}\` },
      }}
      yAxis={{
        name: '成交额 (万元)',
        min: 0,
        max: ({ max }) => Math.ceil(max * 1.15),
        splitNumber: 5,
        splitLine: { show: true, dashed: true },
        axisLabel: { formatter: (v) => \`¥\${v}万\` },
      }}
      legend={{ show: true, position: '${legendPos}', formatter: (name) => \`● \${name}\` }}
      tooltip={{
        formatter: ({ label, items }) =>
          \`\${label}\\n\${items?.map((i) => \`\${i.name}: ¥\${i.value}万\`).join('\\n') ?? ''}\`,
      }}
      markLine={[{ value: 100, color: 'var(--ms-color-warning)', label: (v) => \`月度目标线 ¥\${v}万\` }]}
      series={[
        {
          name: 'GMV 成交额',
          data: [42, 58, 66, 81, 95, 118, 134],
          label: { show: true, formatter: ({ value }) => \`\${value}万\` },
        },
        {
          name: '预算基准线',
          data: [50, 60, 72, 85, 96, 110, 125],
          area: false,
          lineStyle: { width: 2, dashed: true },
        },
      ]}
      smooth={${smooth}}
      area={${area}}
      showPoints={${showPoints}}
      height={${chartHeight}}
      exportable={${exportable}}
      onDatumClick={(ctx) => console.log('点击数据点:', ctx.label, ctx.items)}
    />
  );
}`,
        vue: getVizCodeSources('line', opts).vue,
        wc: getVizCodeSources('line', opts).wc,
      };
    }

    if (active === 'bar' && advancedMode) {
      return {
        react: `import '@magic-scope/styles';
import { BarChart } from '@magic-scope/react/scenarios';

export function DynamicColorBarDemo() {
  return (
    <BarChart
      title="月度达标柱状图（按值函数动态变色 + 柱顶数值标签）"
      labels={['1月', '2月', '3月', '4月', '5月', '6月', '7月']}
      yAxis={{
        name: '成交额 (万元)',
        axisLabel: { formatter: (v) => \`¥\${v}万\` },
      }}
      markLine={[{ value: 90, color: 'var(--ms-color-warning)', label: (v) => \`达标线 ¥\${v}万\` }]}
      series={[
        {
          name: '实际成交',
          data: [42, 58, 66, 81, 95, 118, 134],
          // 支持函数回调按值动态着色：达标绿 / 接近主色 / 偏低告警红
          color: ({ value }) =>
            value >= 90 ? 'var(--ms-color-success)' : value >= 60 ? 'var(--ms-color-primary)' : 'var(--ms-color-danger)',
          label: { show: true, formatter: ({ value }) => \`\${value}万\` },
        },
      ]}
      stacked={${stacked}}
      horizontal={${horizontal}}
      height={${chartHeight}}
      onDatumClick={(ctx) => console.log('点击柱子:', ctx.label, ctx.value)}
    />
  );
}`,
        vue: getVizCodeSources('bar', opts).vue,
        wc: getVizCodeSources('bar', opts).wc,
      };
    }

    if (active === 'table-gallery') {
      return getVizCodeSources('data-grid', opts);
    }
    return getVizCodeSources(active as VizId, opts);
  }, [
    active,
    advancedMode,
    xRotate,
    legendPos,
    smooth,
    area,
    showPoints,
    stacked,
    horizontal,
    chartHeight,
    exportable,
    opts,
  ]);

  const optionNodes = VIZ_OPTION_TREES[active];
  const localizedMonths = MONTHS.map((m) => tr(m));
  const localizedLineSeries = LINE_SERIES.map((s) => ({ ...s, name: tr(s.name) }));
  const fmtWan = (v: number | string) => (Number(v) === 0 ? '0' : tr(`${v}万`));
  const fmtYuanWan = (v: number | string) => (Number(v) === 0 ? '¥0' : tr(`¥${v}万`));
  const fmtYearMonth = (val: string) => {
    const idx = localizedMonths.indexOf(val);
    const origMonth = idx >= 0 ? (MONTHS[idx] ?? val) : val;
    return tr(`26年${origMonth}`);
  };

  return (
    <article className="sc-view sc-lab">
      <header className="sc-studio-hero">
        <div className="sc-studio-hero__badge">
          {tr('📊 表格与数据可视化（独立大类） · ECharts 级配置树 × Vuetify 风格 8 大表格示例')}
        </div>
        <h1 className="sc-studio-hero__title">
          {tr('全场景数据表格画廊 × ')}
          <span className="sc-studio-hero__accent">{tr('10 大纯自研函数式交互图表')}</span>
        </h1>
        <p className="sc-studio-hero__desc">
          {tr(
            '100% 纯自研零 ECharts / Vuetify 依赖：图表全面支持 xAxis / yAxis / grid / legend / tooltip / markLine 细粒度配置与 formatter / color(ctx) / min(extent) 函数回调；表格提供 8 大生产级互动示例与逐级可搜索配置项树。',
          )}
        </p>

        <div className="sc-studio-hero__actions">
          {(
            [
              ['react', 'React 完整实验室 (13)'],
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
              onClick={() => {
                setActive(item.id);
                setClickEventLog('');
              }}
            >
              {item.group === 'table' ? '▦ ' : '◈ '}
              {tr(item.label)}
            </button>
          ))}
        </div>
      </header>

      {/* 实时参数配置面板（全 13 项覆盖，含 ECharts 级函数回调切换） */}
      <section className="ms-biz-card sc-param-bar" aria-label={tr('实时参数配置')}>
        <div className="sc-param-bar__title">⚙ {curMeta.vueName} 实时参数配置</div>
        <div className="sc-param-bar__controls">
          {(active === 'line' || active === 'bar' || active === 'pie') && (
            <Switch
              size="sm"
              checked={advancedMode}
              onChange={(e) => setAdvancedMode(e.target.checked)}
            >
              进阶函数回调模式（formatter / markLine / 动态着色）
            </Switch>
          )}
          {active === 'line' && (
            <>
              <Switch size="sm" checked={smooth} onChange={(e) => setSmooth(e.target.checked)}>
                smooth
              </Switch>
              <Switch size="sm" checked={area} onChange={(e) => setArea(e.target.checked)}>
                area
              </Switch>
              <Switch
                size="sm"
                checked={showPoints}
                onChange={(e) => setShowPoints(e.target.checked)}
              >
                showPoints
              </Switch>
              <div className="sc-param-inline">
                <span>xAxis.rotate</span>
                <Select
                  size="sm"
                  aria-label="X轴标签旋转角度"
                  value={String(xRotate)}
                  options={[
                    { value: '0', label: tr('0° 水平') },
                    { value: '-25', label: tr('-25° 倾斜') },
                    { value: '-40', label: tr('-40° 防拥挤') },
                  ]}
                  onChange={(v) => setXRotate(Number(v))}
                />
              </div>
              <div className="sc-param-inline">
                <span>legend.position</span>
                <Select
                  size="sm"
                  aria-label="图例位置"
                  value={legendPos}
                  options={[
                    { value: 'top', label: tr('top 顶部') },
                    { value: 'bottom', label: tr('bottom 底部') },
                  ]}
                  onChange={(v) => setLegendPos(v as 'top' | 'bottom')}
                />
              </div>
            </>
          )}
          {active === 'bar' && (
            <>
              <Switch size="sm" checked={stacked} onChange={(e) => setStacked(e.target.checked)}>
                stacked 堆叠
              </Switch>
              <Switch
                size="sm"
                checked={horizontal}
                onChange={(e) => setHorizontal(e.target.checked)}
              >
                horizontal 水平
              </Switch>
            </>
          )}
          {active === 'pie' && (
            <>
              <Switch size="sm" checked={donut} onChange={(e) => setDonut(e.target.checked)}>
                donut 环形
              </Switch>
              <Switch size="sm" checked={rose} onChange={(e) => setRose(e.target.checked)}>
                rose 玫瑰图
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
              showMa5 5日均线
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
                    { value: '%', label: tr('% 百分比') },
                    { value: 'ms', label: tr('ms 延迟') },
                    { value: '分', label: tr('分 评分') },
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
                    { value: 'area', label: tr('area 面积') },
                    { value: 'line', label: tr('line 折线') },
                    { value: 'bar', label: tr('bar 柱状') },
                  ]}
                  onChange={(v) => setSparkVariant(v as 'area' | 'line' | 'bar')}
                />
              </div>
              <Switch size="sm" checked={smooth} onChange={(e) => setSmooth(e.target.checked)}>
                smooth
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
                    { value: '32', label: '32px compact' },
                    { value: '38', label: '38px default' },
                    { value: '46', label: '46px comfortable' },
                  ]}
                  onChange={(v) => setGridRowHeight(Number(v))}
                />
              </div>
            </>
          )}
          {active !== 'sparkline' &&
            active !== 'enterprise-table' &&
            active !== 'table-gallery' && (
              <div className="sc-param-inline">
                <span>height</span>
                <Select
                  size="sm"
                  aria-label="图表高度"
                  value={String(chartHeight)}
                  options={[
                    { value: '250', label: '250px' },
                    { value: '290', label: '290px' },
                    { value: '340', label: '340px' },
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
              exportable
            </Switch>
          )}
          {active === 'table-gallery' && (
            <span className="ms-biz-muted">
              下方包含对标 Vuetify 的 8 大独立交互表格示例（每例自带独立控参 +
              三框架源码），文末附完整树形配置手册
            </span>
          )}
          {active === 'enterprise-table' && (
            <span className="ms-biz-muted">
              支持 N 级嵌套表头、左右冻结列、列宽持久化、树形异步懒加载与底部汇总行
            </span>
          )}
        </div>
        {clickEventLog ? (
          <div className="ms-biz-muted" style={{ color: 'var(--ms-color-primary)' }}>
            ⚡ 事件回调触发：{clickEventLog}
          </div>
        ) : null}
      </section>

      {fw === 'react' ? (
        <section style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {active === 'line' ? (
            <LineChart
              title={
                advancedMode
                  ? tr('月度营收趋势与目标警戒线（xAxis / yAxis / markLine / 函数回调）')
                  : tr('多渠道月度营收与复购趋势')
              }
              subtitle={tr('悬停显示自定义格式化 Tooltip，点击任意数据列触发 onDatumClick 事件')}
              labels={localizedMonths}
              xAxis={
                advancedMode
                  ? {
                      name: tr('月份'),
                      axisLabel: { rotate: xRotate, formatter: (val) => fmtYearMonth(String(val)) },
                    }
                  : { axisLabel: { rotate: xRotate } }
              }
              yAxis={
                advancedMode
                  ? {
                      name: tr('成交额 (万元)'),
                      min: 0,
                      max: ({ max }) => Math.ceil(max * 1.15),
                      splitNumber: 5,
                      axisLabel: { formatter: (v) => fmtYuanWan(v) },
                    }
                  : undefined
              }
              legend={{
                show: true,
                position: legendPos,
                formatter: advancedMode ? (name) => name : undefined,
              }}
              tooltip={
                advancedMode
                  ? {
                      formatter: ({ label, items }) =>
                        `${label}\n${items?.map((i) => `${i.name}: ${fmtYuanWan(i.value)}`).join('\n') ?? ''}`,
                    }
                  : undefined
              }
              markLine={
                advancedMode
                  ? [
                      {
                        value: 100,
                        color: 'var(--ms-color-warning)',
                        label: (v) => `${tr('月度目标线')} ${fmtYuanWan(v)}`,
                      },
                    ]
                  : undefined
              }
              series={
                advancedMode
                  ? [
                      {
                        name: tr('GMV 成交额'),
                        data: [42, 58, 66, 81, 95, 118, 134],
                        label: { show: true, formatter: ({ value }) => fmtWan(value) },
                      },
                      {
                        name: tr('预算基准线'),
                        data: [50, 60, 72, 85, 96, 110, 125],
                        area: false,
                        lineStyle: { width: 2, dashed: true },
                      },
                    ]
                  : localizedLineSeries
              }
              smooth={smooth}
              area={area}
              showPoints={showPoints}
              height={chartHeight}
              exportable={exportable}
              onDatumClick={(ctx) =>
                setClickEventLog(
                  `onDatumClick(${ctx.label}) → ${ctx.items?.map((i) => `${i.name}:${i.value}`).join(' / ')}`,
                )
              }
            />
          ) : null}

          {active === 'bar' ? (
            <BarChart
              title={
                advancedMode
                  ? tr('月度达标柱状图（color(ctx) 函数动态变色 + 柱顶数值 + markLine）')
                  : tr('各月成交渠道柱状对比')
              }
              subtitle={tr(
                '点击任意柱体触发 onDatumClick；进阶模式自动按阈值 ≥90 绿 / ≥60 主色 / <60 告警红',
              )}
              labels={localizedMonths}
              yAxis={
                advancedMode
                  ? {
                      name: tr('成交额 (万元)'),
                      axisLabel: { formatter: (v) => fmtYuanWan(v) },
                    }
                  : undefined
              }
              markLine={
                advancedMode && !horizontal
                  ? [
                      {
                        value: 90,
                        color: 'var(--ms-color-warning)',
                        label: (v) => `${tr('达标线')} ${fmtYuanWan(v)}`,
                      },
                    ]
                  : undefined
              }
              series={
                advancedMode && !stacked
                  ? [
                      {
                        name: tr('实际成交'),
                        data: [42, 58, 66, 81, 95, 118, 134],
                        color: ({ value }) =>
                          value >= 90
                            ? 'var(--ms-color-success)'
                            : value >= 60
                              ? 'var(--ms-color-primary)'
                              : 'var(--ms-color-danger)',
                        label: { show: true, formatter: ({ value }) => fmtWan(value) },
                      },
                    ]
                  : localizedLineSeries.slice(0, 2)
              }
              stacked={stacked}
              horizontal={horizontal}
              height={chartHeight}
              exportable={exportable}
              onDatumClick={(ctx) =>
                setClickEventLog(`onDatumClick(${ctx.label} · ${ctx.seriesName}) = ${ctx.value}`)
              }
            />
          ) : null}

          {active === 'pie' ? (
            <PieChart
              title={tr('收银台支付渠道占比分布')}
              subtitle={tr('悬停扇区外扩高亮，点击任意扇区或右侧图例触发 onSliceClick 下钻回调')}
              donut={donut}
              rose={rose}
              centerLabel={tr(centerLabel)}
              height={chartHeight}
              exportable={exportable}
              valueFormatter={
                advancedMode ? (val, _lbl, pct) => `¥${val.toLocaleString()} (${pct}%)` : undefined
              }
              onSliceClick={(s) =>
                setClickEventLog(
                  `onSliceClick(${s.label}) → ¥${s.value.toLocaleString()} (${s.percent}%)`,
                )
              }
              data={[
                { label: tr('支付宝支付'), value: 4280 },
                { label: tr('微信支付'), value: 3820 },
                { label: tr('银联云闪付'), value: 1460 },
                { label: tr('信用卡分期'), value: 890 },
                { label: tr('对公转账'), value: 540 },
              ]}
            />
          ) : null}

          {active === 'candlestick' ? (
            <CandlestickChart
              title={tr('数字资产 / 股票 OHLC K 线 + MA5 均线 + 成交量')}
              subtitle={tr('纯自研金融行情几何引擎，悬停查看开高低收与 MA5')}
              data={CANDLES}
              showMa5={showMa5}
              height={chartHeight}
              exportable={exportable}
            />
          ) : null}

          {active === 'radar' ? (
            <RadarChart
              title={tr('组件库工程维度雷达评估')}
              height={chartHeight}
              exportable={exportable}
              axes={[
                { label: tr('运行时性能'), max: 100 },
                { label: tr('无障碍 A11y'), max: 100 },
                { label: tr('OKLCH 主题'), max: 100 },
                { label: tr('多端适配'), max: 100 },
                { label: tr('包体积控制'), max: 100 },
                { label: tr('自研可控度'), max: 100 },
              ]}
              series={[
                { name: 'magic-scope v1', data: [96, 95, 99, 96, 94, 100] },
                { name: tr('传统方案基线'), data: [78, 72, 65, 70, 62, 55] },
              ]}
            />
          ) : null}

          {active === 'scatter' ? (
            <ScatterChart
              title={tr('商品客单价 × 转化率 × 销量气泡图')}
              xLabel={tr('客单价 (¥)')}
              yLabel={tr('转化率 (%)')}
              height={chartHeight}
              exportable={exportable}
              data={[
                { x: 120, y: 8.4, size: 11, label: tr('数据线配件'), group: tr('高转化标品') },
                { x: 299, y: 6.2, size: 14, label: tr('磁吸底座'), group: tr('高转化标品') },
                { x: 680, y: 4.5, size: 10, label: tr('降噪耳机'), group: tr('主力爆款') },
                { x: 1299, y: 3.8, size: 15, label: tr('极光平板'), group: tr('主力爆款') },
                { x: 2699, y: 2.6, size: 16, label: tr('钛金属腕表'), group: tr('旗舰高客单') },
              ]}
            />
          ) : null}

          {active === 'funnel' ? (
            <FunnelChart
              title={tr('电商全链路转化漏斗')}
              subtitle={tr('支持 labelFormatter 函数自定义右侧转化说明，点击任意漏斗层触发回调')}
              height={chartHeight}
              exportable={exportable}
              labelFormatter={(s) =>
                `${tr('上步留存')} ${s.conversionFromPrev}% · ${tr('累计')} ${s.conversionFromTop}%`
              }
              onDatumClick={(ctx) =>
                setClickEventLog(
                  `${tr('点击漏斗层')}：${ctx.label}（${ctx.value?.toLocaleString()}）`,
                )
              }
              stages={[
                { label: tr('商品曝光'), value: 120000 },
                { label: tr('详情浏览'), value: 48600 },
                { label: tr('加入购物车'), value: 18400 },
                { label: tr('发起支付'), value: 9200 },
                { label: tr('成交完成'), value: 7360 },
              ]}
            />
          ) : null}

          {active === 'gauge' ? (
            <GaugeChart
              title={tr('核心支付网关实时可用率')}
              value={gaugeVal}
              unit={tr(gaugeUnit)}
              height={chartHeight}
              exportable={exportable}
              valueFormatter={(v) => `${v}${tr(gaugeUnit)}`}
              label={tr('支持 colorResolver(value, ratio) 自定义分段告警色')}
            />
          ) : null}

          {active === 'heatmap' ? (
            <HeatmapChart
              title={tr('一周各时段订单热力分布')}
              height={chartHeight}
              exportable={exportable}
              xLabels={['00h', '04h', '08h', '12h', '16h', '20h']}
              yLabels={['周一', '周二', '周三', '周四', '周五', '周末'].map((d) => tr(d))}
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
              <h3 className="ms-biz-title">
                {tr('内嵌微趋势图')}（Sparkline · {tr('当前形态')}：{sparkVariant}）
              </h3>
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

          {active === 'table-gallery' ? <TableGallery /> : null}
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

      {active !== 'table-gallery' && (
        <div className="sc-icon-inspector__code">
          <CodeBlock sources={codeSources} preferredFramework={fw} defaultOpen />
        </div>
      )}

      {/* ECharts 风格逐层可展开、可搜索的细粒度树形配置项手册 */}
      <OptionTreePanel
        title={`${curMeta.vueName} · 细粒度配置项手册（Option Tree）`}
        nodes={optionNodes}
      />
    </article>
  );
}

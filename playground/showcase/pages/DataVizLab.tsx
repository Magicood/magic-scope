import type { GridColumnDef } from '@magic-scope/core';
import {
  BarChart,
  CandlestickChart,
  DataGrid,
  EnterpriseTable,
  FunnelChart,
  GaugeChart,
  HeatmapChart,
  LineChart,
  PieChart,
  RadarChart,
  ScatterChart,
  Slider,
  Sparkline,
  Switch,
} from '@magic-scope/react';
import * as MsVue from '@magic-scope/vue';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createApp, h } from 'vue';
import { getVizCodeSources, VIZ_PROPS_SPEC, type VizId } from '../core/labSnippets';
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

function VueVizStage({ id }: { id: VizId }) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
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
    const props =
      id === 'data-grid'
        ? { columns: GRID_COLUMNS, rows: GRID_ROWS, rowKeyField: 'id', height: 320 }
        : undefined;
    const app = createApp({ render: () => h(comp, props) });
    app.mount(el);
    return () => {
      app.unmount();
      el.innerHTML = '';
    };
  }, [id]);
  return <div ref={hostRef} style={{ inlineSize: '100%' }} />;
}

function WcVizStage({ tag, id }: { tag: string; id: VizId }) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const node = document.createElement(tag) as HTMLElement & {
      gridColumns?: ReadonlyArray<GridColumnDef<GridDemoRow>>;
      gridRows?: ReadonlyArray<GridDemoRow>;
    };
    el.replaceChildren(node);
    if (id === 'data-grid') {
      node.setAttribute('height', '320');
      node.gridColumns = GRID_COLUMNS;
      node.gridRows = GRID_ROWS;
    }
    return () => {
      el.innerHTML = '';
    };
  }, [tag, id]);
  return <div ref={hostRef} style={{ inlineSize: '100%' }} />;
}

/** 表格与数据可视化独立实验室（100% 纯自研零 ECharts / D3）。 */
export function DataVizLab() {
  const prefs = useThemePrefs();
  const tr = useShowcaseTranslator(prefs.locale);
  const [fw, setFw] = useState<'react' | 'vue' | 'wc'>('react');
  const [active, setActive] = useState<VizId>('line');
  const [smooth, setSmooth] = useState(true);
  const [area, setArea] = useState(true);
  const [stacked, setStacked] = useState(false);
  const [horizontal, setHorizontal] = useState(false);
  const [donut, setDonut] = useState(true);
  const [rose, setRose] = useState(false);
  const [gaugeVal, setGaugeVal] = useState(86);

  const curMeta = useMemo(() => VIZ_ITEMS.find((i) => i.id === active) ?? VIZ_ITEMS[0], [active]);

  const codeSources = useMemo(
    () =>
      getVizCodeSources(active, {
        smooth,
        area,
        stacked,
        horizontal,
        donut,
        rose,
        gaugeVal,
      }),
    [active, smooth, area, stacked, horizontal, donut, rose, gaugeVal],
  );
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
            '所有坐标漂亮刻度算法、Catmull-Rom 贝塞尔曲线、饼/环/玫瑰扇区、K 线与 MA5 均线、漏斗转化率、十字准星提示与独立 SVG 导出全部从零手写，直接消费 OKLCH 主题令牌并在 React / Vue 3 / Web Components 三端运行。',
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

      {fw === 'react' ? (
        <section style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {active === 'line' ? (
            <>
              <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                <Switch size="sm" checked={smooth} onChange={(e) => setSmooth(e.target.checked)}>
                  平滑贝塞尔曲线
                </Switch>
                <Switch size="sm" checked={area} onChange={(e) => setArea(e.target.checked)}>
                  面积渐变填充
                </Switch>
              </div>
              <LineChart
                title="多渠道月度营收与复购趋势"
                subtitle="悬停触发十字准星与多系列数据卡，点击顶部图例可动态显隐任意系列"
                labels={MONTHS}
                series={LINE_SERIES}
                smooth={smooth}
                area={area}
              />
            </>
          ) : null}

          {active === 'bar' ? (
            <>
              <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                <Switch size="sm" checked={stacked} onChange={(e) => setStacked(e.target.checked)}>
                  堆叠模式
                </Switch>
                <Switch
                  size="sm"
                  checked={horizontal}
                  onChange={(e) => setHorizontal(e.target.checked)}
                >
                  水平条形图
                </Switch>
              </div>
              <BarChart
                title="各月成交渠道柱状对比"
                subtitle="支持分组柱状 / 堆叠柱状 / 水平条形即时切换"
                labels={MONTHS}
                series={LINE_SERIES.slice(0, 2)}
                stacked={stacked}
                horizontal={horizontal}
              />
            </>
          ) : null}

          {active === 'pie' ? (
            <>
              <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                <Switch size="sm" checked={donut} onChange={(e) => setDonut(e.target.checked)}>
                  环形中心总计 (Donut)
                </Switch>
                <Switch size="sm" checked={rose} onChange={(e) => setRose(e.target.checked)}>
                  南丁格尔玫瑰图 (Rose)
                </Switch>
              </div>
              <PieChart
                title="收银台支付渠道占比分布"
                subtitle="悬停扇区外扩高亮并实时更新中心指标"
                donut={donut}
                rose={rose}
                data={[
                  { label: '支付宝支付', value: 4280 },
                  { label: '微信支付', value: 3820 },
                  { label: '银联云闪付', value: 1460 },
                  { label: '信用卡分期', value: 890 },
                  { label: '对公转账', value: 540 },
                ]}
              />
            </>
          ) : null}

          {active === 'candlestick' ? (
            <CandlestickChart
              title="数字资产 / 股票 OHLC K 线 + MA5 均线 + 成交量"
              subtitle="纯自研金融行情几何引擎，悬停查看开高低收与 MA5"
              data={CANDLES}
            />
          ) : null}

          {active === 'radar' ? (
            <RadarChart
              title="组件库工程维度雷达评估"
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
            <>
              <div style={{ maxInlineSize: '18rem' }}>
                <Slider
                  size="sm"
                  min={0}
                  max={100}
                  value={gaugeVal}
                  onValueChange={setGaugeVal}
                  aria-label="调整仪表盘数值"
                />
              </div>
              <GaugeChart
                title="核心支付网关实时可用率"
                value={gaugeVal}
                unit="%"
                label="低于 50% 自动切换告警色"
              />
            </>
          ) : null}

          {active === 'heatmap' ? (
            <HeatmapChart
              title="一周各时段订单热力分布"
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
              <h3 className="ms-biz-title">内嵌微趋势图（Sparkline：折线 / 面积 / 柱状）</h3>
              <div
                style={{ display: 'flex', flexWrap: 'wrap', gap: '1.5rem', alignItems: 'center' }}
              >
                <div>
                  <div className="ms-biz-muted">面积微图</div>
                  <Sparkline
                    data={[14, 22, 18, 31, 29, 44, 52]}
                    variant="area"
                    width={150}
                    height={40}
                  />
                </div>
                <div>
                  <div className="ms-biz-muted">纯折线微图</div>
                  <Sparkline
                    data={[40, 38, 45, 36, 42, 51, 58]}
                    variant="line"
                    width={150}
                    height={40}
                    color="var(--ms-color-info)"
                  />
                </div>
                <div>
                  <div className="ms-biz-muted">微柱状图</div>
                  <Sparkline
                    data={[18, 28, 22, 39, 34, 48, 42, 55]}
                    variant="bar"
                    width={150}
                    height={40}
                    color="var(--ms-color-success)"
                  />
                </div>
              </div>
            </section>
          ) : null}

          {active === 'enterprise-table' ? <EnterpriseTable /> : null}
          {active === 'data-grid' ? (
            <DataGrid rows={GRID_ROWS} columns={GRID_COLUMNS} rowKey={(r) => r.id} height={320} />
          ) : null}
        </section>
      ) : fw === 'vue' ? (
        <VueVizStage id={active} />
      ) : (
        <WcVizStage tag={curMeta.wcTag} id={active} />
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

export type VizId =
  | 'line'
  | 'bar'
  | 'pie'
  | 'radar'
  | 'scatter'
  | 'funnel'
  | 'gauge'
  | 'heatmap'
  | 'candlestick'
  | 'sparkline'
  | 'enterprise-table'
  | 'data-grid';

export type CompId =
  | 'product-zoom'
  | 'shopping-cart'
  | 'checkout-cashier'
  | 'pricing-table'
  | 'auth-card'
  | 'comment-reviews'
  | 'address-picker'
  | 'media-lightbox'
  | 'before-after'
  | 'kpi-grid';

export interface PropSpecRow {
  readonly prop: string;
  readonly type: string;
  readonly defaultVal: string;
  readonly desc: string;
}

export interface VizCodeOptions {
  readonly smooth: boolean;
  readonly area: boolean;
  readonly stacked: boolean;
  readonly horizontal: boolean;
  readonly donut: boolean;
  readonly rose: boolean;
  readonly gaugeVal: number;
}

/** 生成 12 项表格与图表（React / Vue 3 / Web Components）的完整可运行代码（含数据、配置项与样式引入）。 */
export function getVizCodeSources(
  id: VizId,
  opts: VizCodeOptions,
): { react: string; vue: string; wc: string } {
  switch (id) {
    case 'line':
      return {
        react: `import '@magic-scope/styles';
import { LineChart, type ChartSeries } from '@magic-scope/react/scenarios';

const labels = ['1月', '2月', '3月', '4月', '5月', '6月', '7月'];
const series: ChartSeries[] = [
  { name: 'GMV 成交额 (万)', data: [42, 58, 66, 81, 95, 118, 134] },
  { name: '复购金额 (万)', data: [24, 31, 39, 46, 57, 72, 86] },
  { name: '新客首单 (万)', data: [18, 27, 27, 35, 38, 46, 48], color: '#10b981' },
];

export function RevenueLineDemo() {
  return (
    <LineChart
      title="多渠道月度营收与复购趋势"
      subtitle="悬停显示十字准星与数据卡，点击顶部图例可切换显隐"
      labels={labels}
      series={series}
      smooth={${opts.smooth}}
      area={${opts.area}}
      showPoints
      height={280}
      exportable
    />
  );
}`,
        vue: `<script setup lang="ts">
import '@magic-scope/styles';
import { LineChart } from '@magic-scope/vue';

const labels = ['1月', '2月', '3月', '4月', '5月', '6月', '7月'];
const series = [
  { name: 'GMV 成交额 (万)', data: [42, 58, 66, 81, 95, 118, 134] },
  { name: '复购金额 (万)', data: [24, 31, 39, 46, 57, 72, 86] },
];
</script>

<template>
  <LineChart
    title="多渠道月度营收与复购趋势"
    subtitle="点击图例可动态显隐对应折线"
    :labels="labels"
    :series="series"
    :smooth="${opts.smooth}"
    :area="${opts.area}"
    :height="280"
  />
</template>`,
        wc: `<script type="module">
  import '@magic-scope/styles';
  import { registerAll } from '@magic-scope/wc';
  registerAll();
</script>

<ms-line-chart
  title="多渠道月度营收趋势"
  labels='["1月","2月","3月","4月","5月","6月","7月"]'
  data='[42,58,66,81,95,118,134]'
  smooth="${opts.smooth}"
  area="${opts.area}"
></ms-line-chart>`,
      };

    case 'bar':
      return {
        react: `import '@magic-scope/styles';
import { BarChart, type ChartSeries } from '@magic-scope/react/scenarios';

const labels = ['1月', '2月', '3月', '4月', '5月', '6月', '7月'];
const series: ChartSeries[] = [
  { name: 'GMV 成交额 (万)', data: [42, 58, 66, 81, 95, 118, 134] },
  { name: '复购金额 (万)', data: [24, 31, 39, 46, 57, 72, 86] },
];

export function ChannelBarDemo() {
  return (
    <BarChart
      title="各月成交渠道柱状对比"
      subtitle="支持分组柱状 / 堆叠柱状 / 水平条形即时切换"
      labels={labels}
      series={series}
      stacked={${opts.stacked}}
      horizontal={${opts.horizontal}}
      height={280}
      exportable
    />
  );
}`,
        vue: `<script setup lang="ts">
import '@magic-scope/styles';
import { BarChart } from '@magic-scope/vue';

const labels = ['1月', '2月', '3月', '4月', '5月', '6月'];
const series = [
  { name: '线上直营', data: [42, 58, 66, 81, 95, 118] },
  { name: '线下门店', data: [24, 31, 39, 46, 57, 72] },
];
</script>

<template>
  <BarChart
    title="各月成交渠道柱状对比"
    :labels="labels"
    :series="series"
    :stacked="${opts.stacked}"
    :horizontal="${opts.horizontal}"
    :height="280"
  />
</template>`,
        wc: `<script type="module">
  import '@magic-scope/styles';
  import { registerAll } from '@magic-scope/wc';
  registerAll();
</script>

<ms-bar-chart
  title="各月成交渠道柱状对比"
  labels='["1月","2月","3月","4月","5月","6月"]'
  data='[45,76,62,92,84,110]'
></ms-bar-chart>`,
      };

    case 'pie':
      return {
        react: `import '@magic-scope/styles';
import { PieChart } from '@magic-scope/react/scenarios';

const paymentShare = [
  { label: '支付宝支付', value: 4280 },
  { label: '微信支付', value: 3820 },
  { label: '银联云闪付', value: 1460 },
  { label: '信用卡分期', value: 890 },
  { label: '对公转账', value: 540 },
];

export function PaymentPieDemo() {
  return (
    <PieChart
      title="收银台支付渠道占比分布"
      subtitle="悬停扇区外扩高亮并实时更新中心指标"
      data={paymentShare}
      donut={${opts.donut}}
      rose={${opts.rose}}
      centerLabel="总计"
      height={260}
      exportable
    />
  );
}`,
        vue: `<script setup lang="ts">
import '@magic-scope/styles';
import { PieChart } from '@magic-scope/vue';

const paymentShare = [
  { label: '支付宝支付', value: 4280 },
  { label: '微信支付', value: 3820 },
  { label: '银联云闪付', value: 1460 },
  { label: '信用卡分期', value: 890 },
  { label: '对公转账', value: 540 },
];
</script>

<template>
  <PieChart
    title="收银台支付渠道占比分布"
    :data="paymentShare"
    :donut="${opts.donut}"
    :rose="${opts.rose}"
    center-label="总计"
  />
</template>`,
        wc: `<script type="module">
  import '@magic-scope/styles';
  import { registerAll } from '@magic-scope/wc';
  registerAll();
</script>

<ms-pie-chart
  title="收银台支付渠道占比分布"
  donut="${opts.donut}"
  rose="${opts.rose}"
  data='[{"label":"支付宝支付","value":4280},{"label":"微信支付","value":3820},{"label":"银联云闪付","value":1460},{"label":"信用卡分期","value":890}]'
></ms-pie-chart>`,
      };

    case 'candlestick':
      return {
        react: `import '@magic-scope/styles';
import { CandlestickChart } from '@magic-scope/react/scenarios';

const candles = [
  { label: '12/18', open: 102, high: 112, low: 98, close: 109, volume: 1240 },
  { label: '12/19', open: 109, high: 116, low: 104, close: 106, volume: 980 },
  { label: '12/20', open: 106, high: 119, low: 105, close: 117, volume: 1680 },
  { label: '12/23', open: 117, high: 126, low: 114, close: 124, volume: 2150 },
  { label: '12/24', open: 124, high: 129, low: 118, close: 121, volume: 1420 },
  { label: '12/25', open: 121, high: 132, low: 119, close: 130, volume: 2380 },
  { label: '12/26', open: 130, high: 138, low: 127, close: 136, volume: 2620 },
  { label: '12/29', open: 136, high: 142, low: 131, close: 139, volume: 2490 },
];

export function FinanceKLineDemo() {
  return (
    <CandlestickChart
      title="数字资产 / 股票 OHLC K 线 + MA5 均线 + 成交量"
      subtitle="悬停任意交易日查看开高低收与 MA5"
      data={candles}
      showMa5
      height={300}
      exportable
    />
  );
}`,
        vue: `<script setup lang="ts">
import '@magic-scope/styles';
import { CandlestickChart } from '@magic-scope/vue';

const candles = [
  { label: '12/23', open: 102, high: 112, low: 98, close: 109, volume: 1240 },
  { label: '12/24', open: 109, high: 116, low: 104, close: 106, volume: 980 },
  { label: '12/25', open: 106, high: 119, low: 105, close: 117, volume: 1680 },
  { label: '12/26', open: 117, high: 126, low: 114, close: 124, volume: 2150 },
  { label: '12/29', open: 124, high: 132, low: 119, close: 130, volume: 2380 },
];
</script>

<template>
  <CandlestickChart title="金融 OHLC K 线 + MA5" :data="candles" show-ma5 />
</template>`,
        wc: `<script type="module">
  import '@magic-scope/styles';
  import { registerAll } from '@magic-scope/wc';
  registerAll();
</script>

<ms-candlestick-chart
  title="金融 OHLC K 线行情"
  data='[{"label":"12/23","open":102,"high":112,"low":98,"close":109,"volume":1200},{"label":"12/24","open":109,"high":115,"low":104,"close":106,"volume":980},{"label":"12/25","open":106,"high":119,"low":105,"close":117,"volume":1680},{"label":"12/26","open":117,"high":126,"low":114,"close":124,"volume":2100}]'
></ms-candlestick-chart>`,
      };

    case 'radar':
      return {
        react: `import '@magic-scope/styles';
import { RadarChart } from '@magic-scope/react/scenarios';

const axes = [
  { label: '运行时性能', max: 100 },
  { label: '无障碍 A11y', max: 100 },
  { label: 'OKLCH 主题', max: 100 },
  { label: '多端适配', max: 100 },
  { label: '包体积控制', max: 100 },
  { label: '自研可控度', max: 100 },
];

const series = [
  { name: 'magic-scope v1', data: [96, 95, 99, 96, 94, 100] },
  { name: '传统方案基线', data: [78, 72, 65, 70, 62, 55] },
];

export function QualityRadarDemo() {
  return (
    <RadarChart
      title="组件库工程维度雷达评估"
      axes={axes}
      series={series}
      height={300}
      exportable
    />
  );
}`,
        vue: `<script setup lang="ts">
import '@magic-scope/styles';
import { RadarChart } from '@magic-scope/vue';

const axes = [
  { label: '运行时性能', max: 100 },
  { label: '无障碍 A11y', max: 100 },
  { label: 'OKLCH 主题', max: 100 },
  { label: '多端适配', max: 100 },
  { label: '包体积控制', max: 100 },
  { label: '自研可控度', max: 100 },
];
const series = [
  { name: 'magic-scope', data: [96, 95, 99, 96, 94, 100] },
  { name: '传统方案基线', data: [78, 72, 65, 70, 62, 55] },
];
</script>

<template>
  <RadarChart title="组件库工程维度雷达评估" :axes="axes" :series="series" />
</template>`,
        wc: `<script type="module">
  import '@magic-scope/styles';
  import { registerAll } from '@magic-scope/wc';
  registerAll();
</script>

<ms-radar-chart
  title="多维工程能力雷达图"
  axes='[{"label":"性能","max":100},{"label":"无障碍","max":100},{"label":"主题","max":100},{"label":"体积","max":100},{"label":"多端","max":100}]'
  values='[96,95,99,94,96]'
></ms-radar-chart>`,
      };

    case 'scatter':
      return {
        react: `import '@magic-scope/styles';
import { ScatterChart, type ScatterPoint } from '@magic-scope/react/scenarios';

const points: ScatterPoint[] = [
  { x: 120, y: 8.4, size: 11, label: '数据线配件', group: '高转化标品' },
  { x: 299, y: 6.2, size: 14, label: '磁吸底座', group: '高转化标品' },
  { x: 680, y: 4.5, size: 10, label: '降噪耳机', group: '主力爆款' },
  { x: 1299, y: 3.8, size: 15, label: '极光平板', group: '主力爆款' },
  { x: 2699, y: 2.6, size: 16, label: '钛金属腕表', group: '旗舰高客单' },
];

export function BubbleScatterDemo() {
  return (
    <ScatterChart
      title="商品客单价 × 转化率 × 销量气泡图"
      xLabel="客单价 (¥)"
      yLabel="转化率 (%)"
      data={points}
      height={260}
      exportable
    />
  );
}`,
        vue: `<script setup lang="ts">
import '@magic-scope/styles';
import { ScatterChart } from '@magic-scope/vue';

const points = [
  { x: 120, y: 8.4, size: 11, label: '数据线配件' },
  { x: 680, y: 4.5, size: 10, label: '降噪耳机' },
  { x: 2699, y: 2.6, size: 16, label: '钛金属腕表' },
];
</script>

<template>
  <ScatterChart title="客单价 × 转化率气泡图" :data="points" />
</template>`,
        wc: `<script type="module">
  import '@magic-scope/styles';
  import { registerAll } from '@magic-scope/wc';
  registerAll();
</script>

<ms-scatter-chart
  title="商品客单价 × 转化率气泡图"
  data='[{"x":18,"y":42,"size":8},{"x":46,"y":74,"size":12},{"x":78,"y":88,"size":14}]'
></ms-scatter-chart>`,
      };

    case 'funnel':
      return {
        react: `import '@magic-scope/styles';
import { FunnelChart } from '@magic-scope/react/scenarios';

const stages = [
  { label: '商品曝光', value: 120000 },
  { label: '详情浏览', value: 48600 },
  { label: '加入购物车', value: 18400 },
  { label: '发起支付', value: 9200 },
  { label: '成交完成', value: 7360 },
];

export function ConversionFunnelDemo() {
  return (
    <FunnelChart
      title="电商全链路转化漏斗"
      subtitle="自动计算每层环比转化率与顶层累计转化率"
      stages={stages}
      height={250}
      exportable
    />
  );
}`,
        vue: `<script setup lang="ts">
import '@magic-scope/styles';
import { FunnelChart } from '@magic-scope/vue';

const stages = [
  { label: '商品曝光', value: 120000 },
  { label: '详情浏览', value: 48600 },
  { label: '加入购物车', value: 18400 },
  { label: '成交完成', value: 7360 },
];
</script>

<template>
  <FunnelChart title="电商全链路转化漏斗" :stages="stages" />
</template>`,
        wc: `<script type="module">
  import '@magic-scope/styles';
  import { registerAll } from '@magic-scope/wc';
  registerAll();
</script>

<ms-funnel-chart
  title="电商全链路转化漏斗"
  stages='[{"label":"商品曝光","value":120000},{"label":"加购商品","value":18400},{"label":"发起支付","value":9200},{"label":"成交完成","value":7360}]'
></ms-funnel-chart>`,
      };

    case 'gauge':
      return {
        react: `import '@magic-scope/styles';
import { GaugeChart } from '@magic-scope/react/scenarios';

export function SlaGaugeDemo() {
  return (
    <GaugeChart
      title="核心支付网关实时可用率"
      value={${opts.gaugeVal}}
      min={0}
      max={100}
      unit="%"
      label="低于 50% 自动切换告警色"
      height={220}
      exportable
    />
  );
}`,
        vue: `<script setup lang="ts">
import '@magic-scope/styles';
import { GaugeChart } from '@magic-scope/vue';
</script>

<template>
  <GaugeChart
    title="核心支付网关实时可用率"
    :value="${opts.gaugeVal}"
    :min="0"
    :max="100"
    unit="%"
    label="SLA 实时可用率"
  />
</template>`,
        wc: `<script type="module">
  import '@magic-scope/styles';
  import { registerAll } from '@magic-scope/wc';
  registerAll();
</script>

<ms-gauge-chart
  title="核心支付网关实时可用率"
  value="${opts.gaugeVal}"
  min="0"
  max="100"
  unit="%"
  label="SLA 实时可用率"
></ms-gauge-chart>`,
      };

    case 'heatmap':
      return {
        react: `import '@magic-scope/styles';
import { HeatmapChart } from '@magic-scope/react/scenarios';

const xLabels = ['00h', '04h', '08h', '12h', '16h', '20h'];
const yLabels = ['周一', '周二', '周三', '周四', '周五', '周末'];
const matrix = [
  [12, 8, 34, 72, 65, 84],
  [14, 9, 38, 76, 70, 88],
  [11, 7, 42, 81, 74, 91],
  [15, 10, 44, 79, 77, 94],
  [18, 12, 46, 85, 88, 99],
  [26, 15, 52, 92, 96, 100],
];

export function OrderHeatmapDemo() {
  return (
    <HeatmapChart
      title="一周各时段订单热力分布"
      xLabels={xLabels}
      yLabels={yLabels}
      matrix={matrix}
      height={240}
      exportable
    />
  );
}`,
        vue: `<script setup lang="ts">
import '@magic-scope/styles';
import { HeatmapChart } from '@magic-scope/vue';

const xLabels = ['00h', '04h', '08h', '12h', '16h', '20h'];
const yLabels = ['周一', '周三', '周五'];
const matrix = [
  [12, 34, 72, 65, 84, 91],
  [14, 38, 76, 70, 88, 94],
  [26, 52, 92, 96, 100, 89],
];
</script>

<template>
  <HeatmapChart title="一周各时段订单热力分布" :x-labels="xLabels" :y-labels="yLabels" :matrix="matrix" />
</template>`,
        wc: `<script type="module">
  import '@magic-scope/styles';
  import { registerAll } from '@magic-scope/wc';
  registerAll();
</script>

<ms-heatmap-chart
  title="一周各时段订单热力分布"
  matrix='[[12,34,72,65,84,91],[14,38,76,70,88,94],[26,52,92,96,100,89]]'
></ms-heatmap-chart>`,
      };

    case 'sparkline':
      return {
        react: `import '@magic-scope/styles';
import { Sparkline } from '@magic-scope/react/scenarios';

export function SparklineRowDemo() {
  return (
    <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
      <Sparkline data={[14, 22, 18, 31, 29, 44, 52]} variant="area" width={150} height={40} />
      <Sparkline data={[40, 38, 45, 36, 42, 51, 58]} variant="line" color="var(--ms-color-info)" />
      <Sparkline data={[18, 28, 22, 39, 34, 48, 55]} variant="bar" color="var(--ms-color-success)" />
    </div>
  );
}`,
        vue: `<script setup lang="ts">
import '@magic-scope/styles';
import { Sparkline } from '@magic-scope/vue';
</script>

<template>
  <Sparkline :data="[14, 22, 18, 31, 29, 44, 52]" variant="area" :width="150" :height="40" />
</template>`,
        wc: `<script type="module">
  import '@magic-scope/styles';
  import { registerAll } from '@magic-scope/wc';
  registerAll();
</script>

<ms-sparkline
  data='[14,22,18,31,29,44,52]'
  width="150"
  height="40"
  color="var(--ms-color-primary)"
></ms-sparkline>`,
      };

    case 'enterprise-table':
      return {
        react: `import '@magic-scope/styles';
import { EnterpriseTable } from '@magic-scope/react/scenarios';

export function EnterpriseTableDemo() {
  return (
    <EnterpriseTable
      storageKey="my-dept-budget-table"
      // 可自定义 columns / rows / loadChildren，不传时内置多级表头、树形懒加载与汇总行示例
      loadChildren={async (parentId) => [
        { id: \`\${parentId}-sub1\`, dept: '子项目组 A', owner: '林远', budget: 480000, spent: 312000, status: '正常' },
      ]}
    />
  );
}`,
        vue: `<script setup lang="ts">
import '@magic-scope/styles';
import { EnterpriseTable } from '@magic-scope/vue';
</script>

<template>
  <!-- 内置多级表头、固定列、列宽持久化与树形子行展开 -->
  <EnterpriseTable />
</template>`,
        wc: `<script type="module">
  import '@magic-scope/styles';
  import { registerAll } from '@magic-scope/wc';
  registerAll();
</script>

<ms-enterprise-table></ms-enterprise-table>`,
      };

    case 'data-grid':
      return {
        react: `import '@magic-scope/styles';
import { DataGrid } from '@magic-scope/react/scenarios';
import type { GridColumnDef } from '@magic-scope/core';

interface NodeRow extends Record<string, unknown> {
  id: string;
  name: string;
  region: string;
  qps: number;
  latency: string;
  status: string;
}

const columns: GridColumnDef<NodeRow>[] = [
  { key: 'id', title: '节点 ID', width: 120, pinned: 'left' },
  { key: 'name', title: '服务实例', width: 200, editable: true },
  { key: 'region', title: '可用区', width: 140 },
  { key: 'qps', title: '实时 QPS', width: 120, sortable: true },
  { key: 'latency', title: 'P99 延迟', width: 110 },
  { key: 'status', title: '状态', width: 100 },
];

const rows: NodeRow[] = Array.from({ length: 1200 }, (_, i) => ({
  id: \`ROW-\${1000 + i}\`,
  name: \`边缘支付节点 #\${i + 1}\`,
  region: i % 3 === 0 ? '华东-上海' : i % 3 === 1 ? '华南-深圳' : '亚太-新加坡',
  qps: 1200 + ((i * 137) % 8500),
  latency: \`\${8 + (i % 24)}ms\`,
  status: i % 9 === 0 ? '降级' : '健康',
}));

export function VirtualGridDemo() {
  return (
    <DataGrid
      rows={rows}
      columns={columns}
      rowKey={(row) => row.id}
      rowHeight={38}
      height={320}
      selectable
      csvFilename="edge-nodes.csv"
      onRowClick={(row) => console.log('clicked:', row.id)}
      onCellEdit={(rowId, colKey, val) => console.log('edit:', rowId, colKey, val)}
    />
  );
}`,
        vue: `<script setup lang="ts">
import '@magic-scope/styles';
import { DataGrid } from '@magic-scope/vue';

const columns = [
  { key: 'id', title: '节点 ID', width: 120, pinned: 'left' },
  { key: 'name', title: '服务实例', width: 200 },
  { key: 'region', title: '可用区', width: 140 },
  { key: 'qps', title: '实时 QPS', width: 120, sortable: true },
  { key: 'latency', title: 'P99 延迟', width: 110 },
  { key: 'status', title: '状态', width: 100 },
];

const rows = Array.from({ length: 1200 }, (_, i) => ({
  id: \`ROW-\${1000 + i}\`,
  name: \`边缘支付节点 #\${i + 1}\`,
  region: i % 3 === 0 ? '华东-上海' : i % 3 === 1 ? '华南-深圳' : '亚太-新加坡',
  qps: 1200 + ((i * 137) % 8500),
  latency: \`\${8 + (i % 24)}ms\`,
  status: i % 9 === 0 ? '降级' : '健康',
}));
</script>

<template>
  <DataGrid :columns="columns" :rows="rows" row-key-field="id" :height="320" />
</template>`,
        wc: `<script type="module">
  import '@magic-scope/styles';
  import { registerAll } from '@magic-scope/wc';
  registerAll();

  const grid = document.querySelector('ms-data-grid');
  grid.gridColumns = [
    { key: 'id', title: '节点 ID', width: 120, pinned: 'left' },
    { key: 'name', title: '服务实例', width: 200 },
    { key: 'qps', title: '实时 QPS', width: 120, sortable: true },
    { key: 'status', title: '状态', width: 100 },
  ];
  grid.gridRows = Array.from({ length: 1200 }, (_, i) => ({
    id: \`ROW-\${1000 + i}\`,
    name: \`边缘支付节点 #\${i + 1}\`,
    qps: 1200 + ((i * 137) % 8500),
    status: i % 9 === 0 ? '降级' : '健康',
  }));
</script>

<ms-data-grid height="320"></ms-data-grid>`,
      };
  }
}

/** 12 项表格与图表的核心 API / Props 配置说明表。 */
export const VIZ_PROPS_SPEC: Record<VizId, ReadonlyArray<PropSpecRow>> = {
  line: [
    {
      prop: 'labels',
      type: 'ReadonlyArray<string>',
      defaultVal: '必填',
      desc: 'X 轴分类刻度标签，长序列自动防重叠抽稀',
    },
    {
      prop: 'series',
      type: 'Array<{ name, data, color? }>',
      defaultVal: '必填',
      desc: '多系列数据数组，支持图例点击动态显隐',
    },
    {
      prop: 'smooth',
      type: 'boolean',
      defaultVal: 'true',
      desc: '开启 Catmull-Rom 三次贝塞尔平滑曲线',
    },
    { prop: 'area', type: 'boolean', defaultVal: 'true', desc: '开启折线下方透明度渐变面积填充' },
    {
      prop: 'showPoints',
      type: 'boolean',
      defaultVal: 'true',
      desc: '是否显示数据节点圆点（悬停自动放大）',
    },
    {
      prop: 'height / exportable',
      type: 'number / boolean',
      defaultVal: '280 / true',
      desc: '视图高度（px）与右上角导出独立 SVG 按钮',
    },
  ],
  bar: [
    {
      prop: 'labels',
      type: 'ReadonlyArray<string>',
      defaultVal: '必填',
      desc: '分类轴标签，水平模式下自动按标签宽度动态留白',
    },
    {
      prop: 'series',
      type: 'Array<{ name, data, color? }>',
      defaultVal: '必填',
      desc: '多系列柱状数据',
    },
    { prop: 'stacked', type: 'boolean', defaultVal: 'false', desc: '开启多系列累加堆叠柱状图' },
    { prop: 'horizontal', type: 'boolean', defaultVal: 'false', desc: '切换为水平条形图布局' },
    {
      prop: 'height / exportable',
      type: 'number / boolean',
      defaultVal: '280 / true',
      desc: '图表高度与 SVG 导出开关',
    },
  ],
  pie: [
    {
      prop: 'data',
      type: 'Array<{ label, value, color? }>',
      defaultVal: '必填',
      desc: '扇区名称、数值与可选自定义色值',
    },
    {
      prop: 'donut',
      type: 'boolean',
      defaultVal: 'true',
      desc: '环形图模式，中心实时展示总计或当前悬停占比',
    },
    {
      prop: 'rose',
      type: 'boolean',
      defaultVal: 'false',
      desc: '南丁格尔玫瑰图（外径随数值大小等比缩放）',
    },
    { prop: 'centerLabel', type: 'string', defaultVal: "'总计'", desc: '环形中心默认标题文案' },
    {
      prop: 'exportable',
      type: 'boolean',
      defaultVal: 'true',
      desc: '导出含完整图例的独立可打开 SVG 文件',
    },
  ],
  candlestick: [
    {
      prop: 'data',
      type: 'Array<{ label, open, high, low, close, volume? }>',
      defaultVal: '必填',
      desc: '标准 OHLC 金融行情与可选成交量数组',
    },
    {
      prop: 'showMa5',
      type: 'boolean',
      defaultVal: 'true',
      desc: '自动计算并叠加 5 日移动平均线（MA5）',
    },
    {
      prop: 'height',
      type: 'number',
      defaultVal: '300',
      desc: '主 K 线区（72%）+ 成交量副图（28%）总高度',
    },
    {
      prop: 'exportable',
      type: 'boolean',
      defaultVal: 'true',
      desc: '支持解析当前主题色导出独立 SVG',
    },
  ],
  radar: [
    {
      prop: 'axes',
      type: 'Array<{ label, max }>',
      defaultVal: '必填',
      desc: '各雷达维度名称及满分上限，自动按角度外扩排布防重叠',
    },
    {
      prop: 'series',
      type: 'Array<{ name, data, color? }>',
      defaultVal: '必填',
      desc: '多组对比数据（长度与 axes 对齐）',
    },
    {
      prop: 'height / exportable',
      type: 'number / boolean',
      defaultVal: '270 / true',
      desc: '最大显示高度与导出开关',
    },
  ],
  scatter: [
    {
      prop: 'data',
      type: 'Array<{ x, y, size?, label?, group? }>',
      defaultVal: '必填',
      desc: '散点/气泡坐标、半径（4-18px）与分组名',
    },
    {
      prop: 'xLabel / yLabel',
      type: 'string',
      defaultVal: "'X' / 'Y'",
      desc: 'Tooltip 中显示的横纵轴指标名称',
    },
    {
      prop: 'height / exportable',
      type: 'number / boolean',
      defaultVal: '260 / true',
      desc: '视图高度与 SVG 导出开关',
    },
  ],
  funnel: [
    {
      prop: 'stages',
      type: 'Array<{ label, value, color? }>',
      defaultVal: '必填',
      desc: '转化漏斗各阶段名称与数值，自动计算环比与总转化率',
    },
    {
      prop: 'height / exportable',
      type: 'number / boolean',
      defaultVal: '250 / true',
      desc: '最小高度（多阶段自动增高防拥挤）与导出开关',
    },
  ],
  gauge: [
    { prop: 'value', type: 'number', defaultVal: '必填', desc: '当前仪表盘指针与进度弧数值' },
    {
      prop: 'min / max',
      type: 'number',
      defaultVal: '0 / 100',
      desc: '量程下限与上限（自动标注在弧底两侧）',
    },
    { prop: 'unit', type: 'string', defaultVal: "'%'", desc: '数值后缀单位（如 %、ms、QPS）' },
    { prop: 'label', type: 'string', defaultVal: "'系统健康度'", desc: '中心数值下方说明文案' },
  ],
  heatmap: [
    {
      prop: 'xLabels / yLabels',
      type: 'ReadonlyArray<string>',
      defaultVal: '必填',
      desc: '横纵维度刻度标签（自动按最长 Y 标签动态留白）',
    },
    {
      prop: 'matrix',
      type: 'ReadonlyArray<ReadonlyArray<number>>',
      defaultVal: '必填',
      desc: '二维数值矩阵，按最大值归一化映射透明度色阶',
    },
    {
      prop: 'height / exportable',
      type: 'number / boolean',
      defaultVal: '240 / true',
      desc: '图表高度与 SVG 导出开关',
    },
  ],
  sparkline: [
    {
      prop: 'data',
      type: 'ReadonlyArray<number>',
      defaultVal: '必填',
      desc: '紧凑数值序列（适合嵌入表格单元格或 KPI 卡片）',
    },
    {
      prop: 'variant',
      type: "'area' | 'line' | 'bar'",
      defaultVal: "'area'",
      desc: '微面积 / 纯折线 / 微柱状三种形态',
    },
    { prop: 'width / height', type: 'number', defaultVal: '112 / 32', desc: '微图像素宽高' },
    {
      prop: 'color / smooth',
      type: 'string / boolean',
      defaultVal: '主色 / true',
      desc: '自定义 CSS 变量色值与平滑开关',
    },
  ],
  'enterprise-table': [
    {
      prop: 'columns',
      type: 'EnterpriseColumnDef[]',
      defaultVal: '内置示例列',
      desc: '支持多级分组表头、左右固定列与拖拽列宽',
    },
    {
      prop: 'rows',
      type: 'EnterpriseRow[]',
      defaultVal: '内置示例行',
      desc: '支持树形子行（children / hasChildren）与底部汇总行',
    },
    {
      prop: 'storageKey',
      type: 'string',
      defaultVal: '可选',
      desc: '将用户列显隐与列宽偏好自动持久化至 localStorage',
    },
    {
      prop: 'loadChildren',
      type: '(parentId) => Promise<Row[]>',
      defaultVal: '可选',
      desc: '树形节点异步懒加载回调',
    },
  ],
  'data-grid': [
    {
      prop: 'columns',
      type: 'GridColumnDef<T>[]',
      defaultVal: '必填',
      desc: '列定义：key、title、width、sortable、pinned、editable、accessor',
    },
    {
      prop: 'rows',
      type: 'ReadonlyArray<T>',
      defaultVal: '必填',
      desc: '全量行数据（支持万级数据，虚拟窗口仅渲染可视行）',
    },
    {
      prop: 'rowKey',
      type: '(row: T, index: number) => string',
      defaultVal: 'id/key/索引兜底',
      desc: '行唯一键提取器（Vue 使用 rowKeyField，默认 id）',
    },
    {
      prop: 'rowHeight / height',
      type: 'number',
      defaultVal: '38 / 420',
      desc: '单行固定像素高度与滚动视口最大高度',
    },
    {
      prop: 'selectable / csvFilename',
      type: 'boolean / string',
      defaultVal: 'true / grid.csv',
      desc: '批量勾选模式与一键导出 UTF-8 BOM CSV 文件名',
    },
    {
      prop: 'onRowClick / onCellEdit',
      type: 'Function',
      defaultVal: '可选',
      desc: '行点击与双击单元格内联编辑提交回调',
    },
  ],
};

/** 生成 10 大常用高频业务复合组件的完整可运行代码。 */
export function getCompositeCodeSources(id: CompId): { react: string; vue: string; wc: string } {
  switch (id) {
    case 'product-zoom':
      return {
        react: `import '@magic-scope/styles';
import { ProductZoomGallery } from '@magic-scope/react/scenarios';

export function ProductDetailDemo() {
  return (
    <ProductZoomGallery
      productName="Aurora Watch Pro 钛金属旗舰版"
      price={2699}
      originalPrice={3299}
      zoomScale={2.4}
      images={[
        { id: 'v1', label: '极光紫钛 · 正面', accent: '#7c3aed', bg: 'linear-gradient(135deg,#ede9fe,#c4b5fd)' },
        { id: 'v2', label: '曜石黑陶 · 表冠', accent: '#0f172a', bg: 'linear-gradient(135deg,#e2e8f0,#94a3b8)' },
        { id: 'v3', label: '樱绯玫瑰 · 侧面', accent: '#f43f5e', bg: 'linear-gradient(135deg,#ffe4e6,#fda4af)' },
      ]}
      onAddToCart={(sku) => console.log('加入购物车:', sku)}
    />
  );
}`,
        vue: `<script setup lang="ts">
import '@magic-scope/styles';
import { ProductZoomGallery } from '@magic-scope/vue';
</script>

<template>
  <ProductZoomGallery />
</template>`,
        wc: `<script type="module">
  import '@magic-scope/styles';
  import { registerAll } from '@magic-scope/wc';
  registerAll();
</script>

<ms-product-zoom-gallery></ms-product-zoom-gallery>`,
      };

    case 'shopping-cart':
      return {
        react: `import '@magic-scope/styles';
import { ShoppingCart } from '@magic-scope/react/scenarios';

export function CartPageDemo() {
  return (
    <ShoppingCart
      freeShippingThreshold={299}
      initialItems={[
        { id: 'sku-1', name: 'Aurora Watch Pro', sku: '极光紫钛 · 46mm', price: 2699, quantity: 1, selected: true, accent: '#7c3aed' },
        { id: 'sku-2', name: 'MagSafe 磁吸快充底座', sku: '冰川银 · 15W', price: 249, quantity: 2, selected: true, accent: '#0ea5e9' },
      ]}
      onCheckout={({ items, total }) => console.log('去结算:', items.length, '件 · ¥' + total)}
    />
  );
}`,
        vue: `<script setup lang="ts">
import '@magic-scope/styles';
import { ShoppingCart } from '@magic-scope/vue';
</script>

<template>
  <ShoppingCart />
</template>`,
        wc: `<script type="module">
  import '@magic-scope/styles';
  import { registerAll } from '@magic-scope/wc';
  registerAll();
</script>

<ms-shopping-cart></ms-shopping-cart>`,
      };

    case 'checkout-cashier':
      return {
        react: `import '@magic-scope/styles';
import { CheckoutCashier } from '@magic-scope/react/scenarios';

export function CashierDemo() {
  return (
    <CheckoutCashier
      orderNo="ORD-20261231-8890"
      amount={2699}
      countdownSeconds={900}
      onPay={(channel, installments) => console.log('发起支付:', channel, installments)}
    />
  );
}`,
        vue: `<script setup lang="ts">
import '@magic-scope/styles';
import { CheckoutCashier } from '@magic-scope/vue';
</script>

<template>
  <CheckoutCashier />
</template>`,
        wc: `<script type="module">
  import '@magic-scope/styles';
  import { registerAll } from '@magic-scope/wc';
  registerAll();
</script>

<ms-checkout-cashier></ms-checkout-cashier>`,
      };

    case 'pricing-table':
      return {
        react: `import '@magic-scope/styles';
import { PricingTable } from '@magic-scope/react/scenarios';

export function SaasPricingDemo() {
  return (
    <PricingTable
      onSelectTier={(tierId, billing) => console.log('选择套餐:', tierId, billing)}
    />
  );
}`,
        vue: `<script setup lang="ts">
import '@magic-scope/styles';
import { PricingTable } from '@magic-scope/vue';
</script>

<template>
  <PricingTable />
</template>`,
        wc: `<script type="module">
  import '@magic-scope/styles';
  import { registerAll } from '@magic-scope/wc';
  registerAll();
</script>

<ms-pricing-table></ms-pricing-table>`,
      };

    case 'auth-card':
      return {
        react: `import '@magic-scope/styles';
import { AuthCard } from '@magic-scope/react/scenarios';

export function LoginPageDemo() {
  return (
    <AuthCard
      onSubmitAuth={(payload) => console.log('提交认证:', payload.mode, payload.account)}
    />
  );
}`,
        vue: `<script setup lang="ts">
import '@magic-scope/styles';
import { AuthCard } from '@magic-scope/vue';
</script>

<template>
  <AuthCard />
</template>`,
        wc: `<script type="module">
  import '@magic-scope/styles';
  import { registerAll } from '@magic-scope/wc';
  registerAll();
</script>

<ms-auth-card></ms-auth-card>`,
      };

    case 'comment-reviews':
      return {
        react: `import '@magic-scope/styles';
import { CommentReviews } from '@magic-scope/react/scenarios';

export function ProductReviewsDemo() {
  return <CommentReviews />;
}`,
        vue: `<script setup lang="ts">
import '@magic-scope/styles';
import { CommentReviews } from '@magic-scope/vue';
</script>

<template>
  <CommentReviews />
</template>`,
        wc: `<script type="module">
  import '@magic-scope/styles';
  import { registerAll } from '@magic-scope/wc';
  registerAll();
</script>

<ms-comment-reviews></ms-comment-reviews>`,
      };

    case 'address-picker':
      return {
        react: `import '@magic-scope/styles';
import { AddressPicker } from '@magic-scope/react/scenarios';

export function ShippingAddressDemo() {
  return <AddressPicker />;
}`,
        vue: `<script setup lang="ts">
import '@magic-scope/styles';
import { AddressPicker } from '@magic-scope/vue';
</script>

<template>
  <AddressPicker />
</template>`,
        wc: `<script type="module">
  import '@magic-scope/styles';
  import { registerAll } from '@magic-scope/wc';
  registerAll();
</script>

<ms-address-picker></ms-address-picker>`,
      };

    case 'media-lightbox':
      return {
        react: `import '@magic-scope/styles';
import { MediaLightbox } from '@magic-scope/react/scenarios';

export function GalleryLightboxDemo() {
  return (
    <MediaLightbox
      items={[
        { id: 'm1', title: '极光紫主视觉', caption: 'OKLCH P3 广色域实拍', accent: '#7c3aed', bg: 'linear-gradient(135deg,#312e81,#7c3aed)' },
        { id: 'm2', title: '深海蓝设计稿', caption: '暗色模式高对比度校验', accent: '#0284c7', bg: 'linear-gradient(135deg,#0f172a,#0284c7)' },
      ]}
    />
  );
}`,
        vue: `<script setup lang="ts">
import '@magic-scope/styles';
import { MediaLightbox } from '@magic-scope/vue';
</script>

<template>
  <MediaLightbox />
</template>`,
        wc: `<script type="module">
  import '@magic-scope/styles';
  import { registerAll } from '@magic-scope/wc';
  registerAll();
</script>

<ms-media-lightbox></ms-media-lightbox>`,
      };

    case 'before-after':
      return {
        react: `import '@magic-scope/styles';
import { BeforeAfterSlider } from '@magic-scope/react/scenarios';

export function VisualCompareDemo() {
  return (
    <BeforeAfterSlider
      beforeLabel="重构前 · 传统样式"
      afterLabel="重构后 · Aurora OKLCH"
      initialPercent={52}
    />
  );
}`,
        vue: `<script setup lang="ts">
import '@magic-scope/styles';
import { BeforeAfterSlider } from '@magic-scope/vue';
</script>

<template>
  <BeforeAfterSlider />
</template>`,
        wc: `<script type="module">
  import '@magic-scope/styles';
  import { registerAll } from '@magic-scope/wc';
  registerAll();
</script>

<ms-before-after-slider></ms-before-after-slider>`,
      };

    case 'kpi-grid':
      return {
        react: `import '@magic-scope/styles';
import { KpiMetricGrid } from '@magic-scope/react/scenarios';

export function DashboardKpiDemo() {
  return (
    <KpiMetricGrid
      items={[
        { id: 'gmv', label: '今日实时 GMV', value: '¥1,284,920', delta: '+18.6%', positive: true, trend: [62, 74, 71, 86, 95, 112, 128] },
        { id: 'pay', label: '支付转化率', value: '6.84%', delta: '+1.2%', positive: true, trend: [5.1, 5.4, 5.9, 6.2, 6.5, 6.7, 6.84] },
        { id: 'refund', label: '售后退款率', value: '1.12%', delta: '-0.35%', positive: true, trend: [1.8, 1.6, 1.5, 1.4, 1.3, 1.2, 1.12] },
      ]}
    />
  );
}`,
        vue: `<script setup lang="ts">
import '@magic-scope/styles';
import { KpiMetricGrid } from '@magic-scope/vue';
</script>

<template>
  <KpiMetricGrid />
</template>`,
        wc: `<script type="module">
  import '@magic-scope/styles';
  import { registerAll } from '@magic-scope/wc';
  registerAll();
</script>

<ms-kpi-metric-grid></ms-kpi-metric-grid>`,
      };
  }
}

/** 10 大业务复合组件的核心 API / Props 配置说明表。 */
export const COMPOSITE_PROPS_SPEC: Record<CompId, ReadonlyArray<PropSpecRow>> = {
  'product-zoom': [
    {
      prop: 'productName / price',
      type: 'string / number',
      defaultVal: '内置旗舰示例',
      desc: '商品名称、售价与可选划线原价 originalPrice',
    },
    {
      prop: 'images',
      type: 'ProductImageItem[]',
      defaultVal: '4 张内置视角',
      desc: '多视角缩略图与局部高清放大镜头数据源',
    },
    { prop: 'zoomScale', type: 'number', defaultVal: '2.4', desc: '悬停局部放大镜倍率' },
    {
      prop: 'onAddToCart',
      type: '(sku: string) => void',
      defaultVal: '可选',
      desc: '点击加入购物车按钮的业务回调',
    },
  ],
  'shopping-cart': [
    {
      prop: 'initialItems',
      type: 'CartItem[]',
      defaultVal: '内置 3 件商品',
      desc: '购物车初始条目（支持单价、库存、勾选态与规格）',
    },
    {
      prop: 'freeShippingThreshold',
      type: 'number',
      defaultVal: '299',
      desc: '满额包邮进度条门槛金额（自动计算差额）',
    },
    {
      prop: 'onCheckout',
      type: '(payload) => void',
      defaultVal: '可选',
      desc: '提交结算回调，返回已选商品、优惠折扣与实付总额',
    },
  ],
  'checkout-cashier': [
    {
      prop: 'orderNo / amount',
      type: 'string / number',
      defaultVal: '内置订单 / 2699',
      desc: '订单编号与待支付金额',
    },
    { prop: 'countdownSeconds', type: 'number', defaultVal: '900', desc: '订单支付倒计时（秒）' },
    {
      prop: 'onPay',
      type: '(channel, installments?) => void',
      defaultVal: '可选',
      desc: '点击确认支付回调（返回支付宝/微信/银联/分期期数）',
    },
  ],
  'pricing-table': [
    {
      prop: 'tiers',
      type: 'PricingTier[]',
      defaultVal: '免费/专业/企业 3 档',
      desc: '各套餐月付/年付价格、推荐徽章与功能清单',
    },
    {
      prop: 'onSelectTier',
      type: '(tierId, billing) => void',
      defaultVal: '可选',
      desc: '用户选定套餐方案与计费周期回调',
    },
  ],
  'auth-card': [
    {
      prop: 'onSubmitAuth',
      type: '(payload) => void',
      defaultVal: '可选',
      desc: '登录/注册/手机验证码提交回调，内置 60s 倒计时与密码强度条',
    },
  ],
  'comment-reviews': [
    {
      prop: 'initialReviews',
      type: 'ReviewItem[]',
      defaultVal: '内置带星级评论',
      desc: '评价列表，自动汇总 5 星分布进度条、点赞与楼中楼回复',
    },
  ],
  'address-picker': [
    {
      prop: '内置三级联动',
      type: '省 / 市 / 区 + 地址簿',
      defaultVal: '自研 Select 联动',
      desc: '零原生 <select>，内置默认地址切换、新增与校验',
    },
  ],
  'media-lightbox': [
    {
      prop: 'items',
      type: 'LightboxMediaItem[]',
      defaultVal: '内置 4 张样图',
      desc: '灯箱画廊数据，支持点击全屏、缩放、90° 旋转与键盘方向键切图',
    },
  ],
  'before-after': [
    {
      prop: 'beforeLabel / afterLabel',
      type: 'string',
      defaultVal: '优化前 / 优化后',
      desc: '前后双图层对比标签',
    },
    {
      prop: 'initialPercent',
      type: 'number',
      defaultVal: '50',
      desc: '初始卷帘分割百分比（支持指针拖拽与方向键调节）',
    },
  ],
  'kpi-grid': [
    {
      prop: 'items',
      type: 'KpiMetricItem[]',
      defaultVal: '内置 4 项经营指标',
      desc: '核心 KPI 指标卡组（集成自研 Sparkline 微趋势图与涨跌徽章）',
    },
  ],
};

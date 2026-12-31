# 表格与数据可视化（独立大类 · 100% 纯自研）

magic-scope 将「**数据表格**」与「**数据可视化图表**」归为独立大类——**零 ECharts / D3 / Chart.js / TanStack 依赖**，全部由 `@magic-scope/core` 数学与几何引擎驱动，自动消费 28 套 OKLCH 主题令牌，并同步提供 React、Vue 3 与 Web Components 三端组件。

> 在线互动体验（悬停十字准星、点击图例显隐、一键导出 SVG、三框架切换）：打开 [表格与图表实验室](https://magicood.github.io/magic-scope/#/~charts)。

---

## 三阶表格矩阵

| 层级 | 组件 | 适用场景 |
| --- | --- | --- |
| 基础语义表 | `Table` | 常规排序、选中、分页与斑马纹展示 |
| 万级虚拟网格 | `DataGrid` | 10,000+ 行大数据虚拟滚动、冻结列与列筛选 |
| 企业级多维表 | `EnterpriseTable` | N 级分组表头、左右固定列、列宽拖拽持久化、树形异步懒加载、底部汇总行 |

---

## 10 大纯自研交互图表

| 图表组件 | 核心能力 | Web Component 标签 |
| --- | --- | --- |
| `LineChart` | 折线 / Catmull-Rom 贝塞尔平滑曲线 / 面积渐变 / 十字准星 Tooltip / 图例显隐 / 导出 SVG | `<ms-line-chart>` |
| `BarChart` | 分组柱状 / 堆叠柱状 / 水平条形图 / 悬停对比高亮 | `<ms-bar-chart>` |
| `PieChart` | 饼图 / 环形图 Donut（中心总计）/ 南丁格尔玫瑰图 Rose / 悬停外扩 | `<ms-pie-chart>` |
| `CandlestickChart` | 金融 OHLC K 线 / 阳阴线配色 / MA5 均线 / 底部成交量柱 | `<ms-candlestick-chart>` |
| `RadarChart` | 多维能力雷达网与多系列对比叠加 | `<ms-radar-chart>` |
| `ScatterChart` | 散点与多维气泡映射分布图 | `<ms-scatter-chart>` |
| `FunnelChart` | 业务转化漏斗 + 自动计算每层环比与总转化率 | `<ms-funnel-chart>` |
| `GaugeChart` | 240° 仪表盘 + 多段阈值自动变色 | `<ms-gauge-chart>` |
| `HeatmapChart` | 二维活跃热力矩阵 + 悬停格值详情 | `<ms-heatmap-chart>` |
| `Sparkline` | 折线 / 面积 / 微柱三形态微图（可嵌进 KPI 卡与表格单元格） | `<ms-sparkline>` |

```tsx
import { BarChart, LineChart, PieChart } from '@magic-scope/react/scenarios';

export function Analytics() {
  return (
    <LineChart
      title="月度营收趋势与目标警戒线"
      labels={['1月', '2月', '3月', '4月', '5月']}
      xAxis={{ name: '月份', axisLabel: { rotate: -20, formatter: (v) => `26年${v}` } }}
      yAxis={{
        name: '成交额 (万元)',
        min: 0,
        max: ({ max }) => Math.ceil(max * 1.15),
        axisLabel: { formatter: (v) => `¥${v}万` },
      }}
      markLine={[{ value: 80, label: (v) => `目标线 ¥${v}万` }]}
      tooltip={{ formatter: ({ label, items }) => `${label}\n${items?.map((i) => `${i.name}: ¥${i.value}万`).join('\n')}` }}
      series={[
        {
          name: 'GMV',
          data: [42, 58, 66, 81, 95],
          color: ({ value }) => (value >= 80 ? 'var(--ms-color-success)' : 'var(--ms-color-primary)'),
          label: { show: true, formatter: ({ value }) => `${value}万` },
        },
      ]}
      smooth
      area
    />
  );
}
```

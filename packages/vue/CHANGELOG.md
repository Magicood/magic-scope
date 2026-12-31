# @magic-scope/vue

## 0.2.0

### Minor Changes

- 全量对齐与企业级能力升级：

  - 新增 10 大 100% 纯自研交互图表（折线/柱状/饼环玫瑰/K 线/雷达/散点/漏斗/仪表盘/热力/微图），支持 ECharts 级细粒度配置（`xAxis`/`yAxis`/`grid`/`legend`/`tooltip`/`markLine` 及函数回调）、1:1 `ResizeObserver` 尺寸映射、指针跟随与边界自翻转 Tooltip，以及阿拉伯语 RTL 安全坐标系。
  - 新增 10 大高频业务复合组件（商品放大镜、购物车、多渠道收银台、SaaS 定价表、登录/OTP 卡、商品评价楼中楼、地址三级联动、媒体灯箱、对比卷帘、KPI 指标卡组）与 6 大企业重度引擎，全量对齐 React / Vue 3 / Web Components。
  - 升级 `DataGrid`（`renderCell`、`formatter`、`sortFn`、`density`、缺省 `rowKey` 安全兜底）与浮层组件 `Dialog` / `Drawer` 蒙层参数控制及边界防溢出定位。
  - 补齐 9 语种国际化内核（含 `ar-SA` RTL 自动镜像）与 34 项桌面/移动端浏览器前沿 Web API 封装，配合全新独立发布的 `@magic-scope/icons`（152 枚三态自研图标库）。

### Patch Changes

- Updated dependencies
  - @magic-scope/tokens@0.4.0
  - @magic-scope/styles@0.2.0
  - @magic-scope/core@0.2.0
  - @magic-scope/browser@0.2.0

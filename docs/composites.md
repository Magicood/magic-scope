# 常用业务复合组件（Composite Widgets）

magic-scope 将上层组件清晰划分为三层，彻底消除「复合组件」与「复杂场景引擎」的概念混淆：

1. **表格与图表（`/charts`）**：数据表格（`Table` / `DataGrid` / `EnterpriseTable`）与 10 大纯自研可视化图表。
2. **常用业务复合组件（本页）**：面向电商、SaaS、支付、社区与媒体的高频开箱即用业务组合模块（如商品放大镜、购物车、多渠道收银台、定价表、登录注册卡、楼中楼评论、地址簿、灯箱画廊、前后对比卷帘、KPI 指标卡）。
3. **企业复杂场景引擎（`/scenarios`）**：带独立底层算法内核的重度工作台（DAG 拓扑节点流、LCS Diff、RBAC 权限继承、审批流仿真、甘特排期、RFC 4180 CSV 导入清洗、审计回滚等）。

> 在线体验与源码直查：打开 [常用复合组件实验室](https://magicood.github.io/magic-scope/#/~composites)。

---

## 10 大新增高频业务复合组件

| 组件 | 业务域 | 核心交互 | Web Component |
| --- | --- | --- | --- |
| `ProductZoomGallery` | 电商详情 | 主图鼠标跟手 2.4× 局部放大镜 + 多图缩略条 + SKU 联动 | `<ms-product-zoom-gallery>` |
| `ShoppingCart` | 电商交易 | 全选/单选、步进改量、免邮门槛进度条、优惠码核销与实付核算 | `<ms-shopping-cart>` |
| `CheckoutCashier` | 金融支付 | 支付宝/微信/银联/免息分期切换、发票开关与实付回执 | `<ms-checkout-cashier>` |
| `PricingTable` | SaaS 商业化 | 月付/年付（省 20%）切换、推荐套餐高亮与方案对比 | `<ms-pricing-table>` |
| `AuthCard` | 账户认证 | 密码登录 / 短信 OTP 60s 倒计时 / 快速注册密码强度条 | `<ms-auth-card>` |
| `CommentReviews` | 社区评价 | 5 星分布进度条、筛选好评、点赞、发布评价与楼中楼回复 | `<ms-comment-reviews>` |
| `AddressPicker` | 电商履约 | 收货地址簿卡片管理 + 省市区三级联动新增地址 | `<ms-address-picker>` |
| `MediaLightbox` | 图像媒体 | 全屏灯箱放大/缩小、90° 旋转与上下张切换 | `<ms-media-lightbox>` |
| `BeforeAfterSlider` | 视觉对比 | 支持指针拖拽与方向键的前后对比卷帘 | `<ms-before-after-slider>` |
| `KpiMetricGrid` | 数据驾驶舱 | 核心经营数字、环比涨跌徽章与内嵌 `Sparkline` 微图 | `<ms-kpi-metric-grid>` |

# magic-scope

> 100% 纯自研、可发布到 npm 的**多框架 UI 组件库 + 复杂场景引擎 + 浏览器前沿能力 + AI/MCP 基础设施**（React 18/19 · Vue 3 · Web Components）。采用极光工艺设计语言（Aurora Craft），底层由框架无关的 OKLCH 主题引擎、共享样式真源、无头状态机与物理弹簧引擎统一驱动。

[![@magic-scope/react](https://img.shields.io/npm/v/@magic-scope/react.svg?label=%40magic-scope%2Freact&color=8b5cf6)](https://www.npmjs.com/package/@magic-scope/react)
[![@magic-scope/vue](https://img.shields.io/npm/v/@magic-scope/vue.svg?label=%40magic-scope%2Fvue&color=10b981)](https://www.npmjs.com/package/@magic-scope/vue)
[![@magic-scope/wc](https://img.shields.io/npm/v/@magic-scope/wc.svg?label=%40magic-scope%2Fwc&color=0ea5e9)](https://www.npmjs.com/package/@magic-scope/wc)
[![@magic-scope/tokens](https://img.shields.io/npm/v/@magic-scope/tokens.svg?label=%40magic-scope%2Ftokens&color=8b5cf6)](https://www.npmjs.com/package/@magic-scope/tokens)
![pnpm](https://img.shields.io/badge/pnpm-monorepo-f69220)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)
![license](https://img.shields.io/badge/license-Apache--2.0-blue)

## 在线体验

| 入口 | 地址 | 说明 |
| --- | --- | --- |
| **多框架交互展示站** | https://magicood.github.io/magic-scope/ | 142 组件三框架同屏实景对比、移动端抽屉与零溢出适配、34 项浏览器 API、22 场景引擎、动效物理沙箱、28 套主题自定义工坊与 AI 编排台 |
| **VitePress 技术文档站** | https://magicood.github.io/magic-scope/docs/ | 94 基础组件源码级自动抽取 Props 文档 + 快速上手、场景引擎、浏览器与移动端能力、主题动效与多端适配专题指南 |
| **Aether Ops 样板站** | https://magicood.github.io/magic-scope/vela/ | 研发与智能运维指挥台：万级监控规则网格、实时告警流与滑动处置、金丝雀灰度拓扑 Diff、敏捷发布看板甘特图、端侧工具箱 |
| **Lumina Studio 样板站** | https://magicood.github.io/magic-scope/shop/ | 双面电商与创作者造物馆：OKLCH 吸色与图像裁剪定制、瀑布流精选、真实库存扣减结算、商家万级订单履约中台 |

- **仓库:** `magic-scope` ｜ **npm scope:** `@magic-scope`
- **10 大核心包:** `@magic-scope/tokens` · `@magic-scope/styles` · `@magic-scope/icons` · `@magic-scope/core` · `@magic-scope/browser` · `@magic-scope/server` · `@magic-scope/mcp` · `@magic-scope/react` · `@magic-scope/vue` · `@magic-scope/wc`

---

## 核心特性

- **100% 逐行自研、零第三方 UI / 算法库包装**：所有状态机、RK4 弹簧物理积分、虚拟滚动窗口、LCS 行/词级 Diff、DAG 拓扑图防环引擎、OKLCH 色彩变换与浏览器能力封装均从零手写。
- **React 18/19 · Vue 3 · Web Components 148/148 全量对齐**：
  - **94 个基础组件**：完整覆盖操作、文字排版、布局、表单、数据展示、反馈、导航、浮层与基础设施，支持 `ConfigProvider` 全局 `tokens` 作用域白标、`componentDefaults` 与 `componentClassNames` 本地定制。
  - **28 大企业重度与复合场景引擎**：
    - **企业重度 6 件套**：`EnterpriseForm`（多步联动、可重复明细子表汇总、跨字段/异步校验、Zod 适配器、本地草稿恢复）、`EnterpriseTable`（N 级分组表头、左右固定列、列宽拖拽持久化、树形异步懒加载、底部汇总行）、`ApprovalWorkflow`（会签/或签条件分支与实时 SLA 路径仿真）、`PermissionMatrix`（RBAC 继承链、双角色 Diff、字段级脱敏策略）、`ImportWizard`（零依赖 RFC 4180 CSV 解析、模糊列映射、判重纠错与一键清洗）、`AuditTrail`（字段级 `before→after` Diff 与不可篡改快照回滚）。
    - **工作台 & 手势 22 件套**：`DataGrid` 万级虚拟表格、`PullToRefresh` 下拉刷新、`InfiniteScroll` 上拉加载、`SwipeAction` 滑动操作、`Masonry` 瀑布流、`NotificationCenter` 通知中心、`ChatThread` 对话流、`ProFilterBar` 多维筛选栏、`OrgChart` 组织架构图、`KanbanBoard` 敏捷看板、`FlowCanvas` 节点流、`DiffViewer` 代码对比、`RichTextComposer` 块级编辑器、`QueryBuilder` 嵌套规则构建、`GanttTimeline` 甘特排期、`JsonInspector` 审查树、`SplitWorkbench` IDE 分屏、`CalendarScheduler` 防重叠排班、`ImageCropper` 图像裁剪、`FileUploadManager` 分片秒传、`FormDesigner` 表单设计器、`CommandWorkbench` ⌘K 命令台。
  - **4 层本地化定制体系**：支持 `@layer ms.overrides` 零 `!important` 覆写、`ConfigProvider` 全局默认 props & 局部令牌、无头 `@magic-scope/core` 引擎换壳，以及 `npx @magic-scope/mcp init-theme` / `eject` 一键生成本地可自由修改的主题与组件源码。
  - **34 项全端 + 手机浏览器前沿 Web API（26 个三框架对齐组件）**：
    - 自动识别宿主环境（`iOS Safari` / `Android Chrome` / `微信 WebView` / `PWA 独立态` / `桌面端`），清晰区分「全端 / 移动优先 / 仅桌面」并提供无感降级。
    - **手机浏览器专项（5 大组件）**：`HapticPad`（Android `navigator.vibrate` + iOS 18 `checkbox[switch]` 触觉桥）、`MotionSensorCard`（陀螺仪 3D 视差 / 电子水平仪 / 摇一摇 + iOS 13+ 显式授权）、`KeyboardAvoidBar`（`VisualViewport` 软键盘高度感知与底部栏防遮挡）、`MobileCameraCapture`（前后摄切换 / 闪光灯 `torch` / `capture="environment"` 直拍兜底）、`OrientationLockBar`（横竖屏感知锁定 + PWA 主屏角标 `setAppBadge`）。
    - **跨端 & 桌面增强**：端侧内置 AI（`LanguageModel` / `Summarizer`）、`WebGPU` 算力基准、`WebAuthn Passkeys`、`OPFS` 私有磁盘、`OffscreenCanvas` 离屏转码、`Web Crypto`（AES-256-GCM / SHA-256）、`Web Audio` 频谱、升级版 `ScreenRecorder`（手机端自动切镜头/画布流并协商 iOS `video/mp4`）与 `BarcodeScanner`（iOS 保留后置取景、拍照导入与手动录入）、`Document PiP`、`EyeDropper OKLCH`、`Web Bluetooth/USB/Serial` 等。
- **OKLCH 广色域主题 + 物理动效 + 9 语种国际化（含 RTL）**：
  - `@magic-scope/tokens`：14 大极光配色家族 × 明暗 = **28 套官方预设** + **主题自定义工坊**（自定义品牌色/圆角比例/材质风格、实时 WCAG 对比度审计、CSS 变量一键导出）+ View Transitions 圆形波纹全站换肤。
  - `@magic-scope/core` + `@magic-scope/styles`：纯自研 **RK4 四阶龙格-库塔弹簧物理引擎**（`createSpring` / `springPresets` / `solveSpringCurve`）、20+ 种 Reveal 进场动效、3D 光学倾斜与双层聚光灯卡片、8 层 CSS Cascade Layers、**9 大全球内置语言包**（`zh-CN` / `zh-TW` / `en-US` / `ja-JP` / `ko-KR` / `es-ES` / `fr-FR` / `de-DE` / `ar-SA` RTL 自动镜像 + BCP-47 别名与浏览器语言自动探测）与零溢出响应式网格体系。
- **全栈协同 & 独立 MCP AI 协议服务**：
  - `@magic-scope/server`：零第三方依赖 Node.js 后端（分片秒传与断点续传、SSE 实时遥测、十万级服务端网格查询与 CSV 导出、Streamable HTTP MCP 端点）。
  - `@magic-scope/mcp`：独立零依赖 Model Context Protocol (MCP) 服务（支持 `stdio` CLI 与 HTTP JSON-RPC 2.0），零 API Key 即可为任意 AI 编程工具提供全库组件契约查询与代码审计；展示站内 AI 编排台采用访客自带 Key（BYOK，仅存浏览器本地）+ 零网络蓝图双模运行。

---

## 10 大包架构一览

| 包名 | 职责 |
| --- | --- |
| `@magic-scope/tokens` | OKLCH 派生主题引擎（14 家族 / 28 套预设 + 自定义派生 + View Transitions 换肤） |
| `@magic-scope/styles` | 框架无关共享样式真源（8 层 Cascade Layers、极光材质、容器查询与移动端适配） |
| `@magic-scope/icons` | 152 枚 100% 纯自研 24×24 几何图标库（含 24 枚金融与支付专题 · `outline` 空心 / `duotone` 双色 / `solid` 真·实心镂空 · React / Vue 3 / WC / SVG Sprite / `registerIcons()`） |
| `@magic-scope/core` | 无头状态机内核、RK4 弹簧物理引擎、i18n 与 22 大复合场景纯算法引擎 |
| `@magic-scope/browser` | 34 项全端/移动端现代 Web API 封装、宿主识别与优雅降级引擎 |
| `@magic-scope/server` | 零依赖 Node.js 全栈配套服务（分片秒传 / SSE / 服务端网格 / MCP HTTP） |
| `@magic-scope/mcp` | 独立 MCP JSON-RPC 2.0 协议服务（`stdio` / HTTP，零 API Key 开箱即用） |
| `@magic-scope/react` | React 18/19 组件包（主包 94 基础 + `/scenarios` 22 场景 + `/browser` 26 浏览器能力） |
| `@magic-scope/vue` | Vue 3 官方组件包（142/142 全量对齐、`v-model`、`v-reveal`、`MagicScope` 插件） |
| `@magic-scope/wc` | 零框架依赖原生 Web Components（142/142 `<ms-*>` 标签全量对齐，`registerAll()`） |

---

## 安装使用

### React

```bash
pnpm add @magic-scope/react @magic-scope/tokens
```

```tsx
import { applyTheme, registerProperties } from '@magic-scope/tokens';
import { arcaneDark } from '@magic-scope/tokens/themes';
import { Button } from '@magic-scope/react';
import { PullToRefresh } from '@magic-scope/react/scenarios';
import { HapticPad, CapabilityMatrix } from '@magic-scope/react/browser';
import '@magic-scope/react/styles.css';

registerProperties();
applyTheme(arcaneDark);

export function App() {
  return (
    <PullToRefresh onRefresh={async () => {}}>
      <Button variant="solid">立即体验</Button>
      <HapticPad />
      <CapabilityMatrix />
    </PullToRefresh>
  );
}
```

### Vue 3

```bash
pnpm add @magic-scope/vue @magic-scope/tokens
```

```ts
import { createApp } from 'vue';
import { arcaneDark } from '@magic-scope/tokens/themes';
import { MagicScope } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';

createApp(App).use(MagicScope, { theme: arcaneDark }).mount('#app');
```

### Web Components（原生 HTML / Svelte / Angular / Astro）

```bash
pnpm add @magic-scope/wc @magic-scope/tokens
```

```ts
import { applyTheme, registerProperties } from '@magic-scope/tokens';
import { arcaneDark } from '@magic-scope/tokens/themes';
import { registerAll } from '@magic-scope/wc';
import '@magic-scope/wc/styles.css';

registerProperties();
applyTheme(arcaneDark);
registerAll();
```

```html
<ms-button variant="solid" tone="primary">立即体验</ms-button>
<ms-haptic-pad></ms-haptic-pad>
<ms-pull-to-refresh></ms-pull-to-refresh>
```

### 独立 MCP 协议服务（无需 API Key）

```bash
npx @magic-scope/mcp
```

---

## 目录结构

```
magic-scope/
├── packages/
│   ├── tokens/     # OKLCH 主题引擎（14 家族 28 套预设 + 自定义派生）
│   ├── styles/     # 框架无关共享样式真源 + 8 层 Cascade Layers + 极光材质
│   ├── core/       # 无头内核 + RK4 弹簧物理 + 22 大复合场景与手势算法
│   ├── browser/    # 34 项全端/手机浏览器前沿 Web API 与降级引擎
│   ├── server/     # 零依赖 Node.js 配套全栈后端引擎
│   ├── mcp/        # 独立零依赖 MCP JSON-RPC 2.0 协议服务
│   ├── react/      # React 18/19（94 基础 + 22 场景 + 26 浏览器）
│   ├── vue/        # Vue 3（142/142 全量对齐）
│   └── wc/         # 原生 Web Components（142/142 `<ms-*>` 全量对齐）
├── playground/     # 组件试验场 + showcase/ 多框架交互展示工作台（桌面 & 手机端适配）
├── apps/
│   ├── demo/       # Aether Ops：研发与智能运维指挥台样板（/vela/）
│   └── shop/       # Lumina Studio：双面电商与创作者造物馆样板（/shop/）
├── registry/       # component.json 的 zod schema + manifest 索引脚本
├── scripts/        # 组件生成器、源码 Props 抽取、文档生成、体积守卫等工程脚本
└── docs/           # VitePress 文档站（/docs/）
```

## 常用命令

```bash
pnpm install
pnpm build          # 构建全部发布包（ESM + CJS + .d.ts + CSS）
pnpm typecheck      # 全仓 TypeScript strict 校验
pnpm lint           # Biome 代码检查
pnpm test           # 全仓 Vitest 自动化测试（156 组 / 2,325 项用例）
pnpm size           # 全部发布包 gzip 体积红线守卫
pnpm check:docs     # Props 源码一致性 + 展示站 94 组件完整度校验
pnpm registry       # 扫描 component.json → 生成 registry/manifest.json
pnpm play:showcase  # 启动多框架实时展示工作台
pnpm docs:dev       # 启动 VitePress 文档站
```

## License

Licensed under the [Apache License, Version 2.0](./LICENSE) (see [NOTICE](./NOTICE) for required attribution terms).

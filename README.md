# magic-scope

> 可发布到 npm 的**多框架 UI 组件库 + 溯源注册表**（React · Vue 3 · Web Components）。采用极光工艺设计语言（Aurora Craft），底层由框架无关的主题引擎、共享样式与无头逻辑内核统一驱动。

[![@magic-scope/react](https://img.shields.io/npm/v/@magic-scope/react.svg?label=%40magic-scope%2Freact&color=8b5cf6)](https://www.npmjs.com/package/@magic-scope/react)
[![@magic-scope/tokens](https://img.shields.io/npm/v/@magic-scope/tokens.svg?label=%40magic-scope%2Ftokens&color=8b5cf6)](https://www.npmjs.com/package/@magic-scope/tokens)
![pnpm](https://img.shields.io/badge/pnpm-monorepo-f69220)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)
![license](https://img.shields.io/badge/license-Apache--2.0-blue)

- **仓库:** `magic-scope` ｜ **npm scope:** `@magic-scope`
- **架构包:** `@magic-scope/tokens` · `@magic-scope/styles` · `@magic-scope/core` · `@magic-scope/browser` · `@magic-scope/server` · `@magic-scope/mcp` · `@magic-scope/react` · `@magic-scope/vue` · `@magic-scope/wc`

---

## 核心特性

- **100% 逐行自研、零第三方 UI / 算法库包装**：所有状态机、虚拟滚动窗口算法、LCS 行级/词级 Diff、DAG 防环拓扑图布局、OKLCH 色彩空间变换与浏览器能力适配均从零手写。
- **多框架同源架构**：
  - `@magic-scope/tokens`：OKLCH 派生主题引擎，6 家族 × 明暗 = 12 套预设，支持主题 / 明暗 / 密度 / 动效 / 光影五维运行时平滑切换
  - `@magic-scope/styles`：框架无关共享样式真源（8 层 Cascade Layers + 极光工艺材质层 + 容器查询防重叠排版 + 100 份组件与场景样式 + 29 种 Reveal 动效）
  - `@magic-scope/core`：零框架依赖无头内核（组件状态机、作用域安全 i18n、Toast store，以及 DataGrid 虚拟滚动 / Kanban WIP 撤销栈 / FlowCanvas 拓扑图 / LCS Diff / CommandWorkbench 模糊检索 / RichTextComposer 块级编辑器 / QueryBuilder 嵌套 SQL 构建器 / GanttTimeline 排期引擎 / JsonInspector 审查树 / SplitWorkbench 二叉树分屏 / CalendarScheduler 防重叠排程 / ImageCropper 图像裁剪 / FileUploadManager 分片队列 / FormDesigner 表单设计器共 14 大复合场景引擎）
  - `@magic-scope/browser`：28 项现代浏览器前沿 Web Platform API 探测与无感降级引擎（含端侧内置 AI Prompt/Summarizer/Translator、WebGPU 显卡算力基准、WebAuthn Passkeys 生物认证、Web Bluetooth/USB/Serial 硬件桥接、OPFS 私有高性能磁盘、OffscreenCanvas 离屏转码、Document PiP、EyeDropper OKLCH、Web Audio 频谱、BarcodeDetector、Web Crypto AES-256-GCM 等）
  - `@magic-scope/server`：零第三方依赖 Node.js 配套后端引擎（大文件分片上传 / 断点续传 / SHA-256 秒传、SSE 实时遥测与多标签页协同、十万级服务端真查询网格与 CSV 导出、可选本地磁盘 JSON 原子落盘与 Streamable HTTP MCP 端点）
  - `@magic-scope/mcp`：独立零依赖 Model Context Protocol (MCP) 服务端（支持 `stdio` CLI 与 HTTP JSON-RPC 2.0，内置全库 120+ 组件规范目录、7 个研发工具、3 项知识资源与 2 项提示模板，零 API Key 即可直接接入任意外部 AI 编程工具）
  - `@magic-scope/react`：94 个基础组件 + 21 个浏览器能力组件（`@magic-scope/react/browser`）+ 18 个复合与全栈场景组件（`@magic-scope/react/scenarios`），100% 向后兼容
  - `@magic-scope/vue`：125+ Vue 3 组件（**94/94 核心组件全量对齐** + 浏览器前沿能力 + 复杂复合场景与全栈协同、`v-model`、`v-reveal`、`MagicScope` 插件与 `toast`）
  - `@magic-scope/wc`：111 个零依赖原生 Web Components（**94/94 核心组件全量 `<ms-*>` 标签对齐** + 浏览器能力与复杂场景标签）
- **极光工艺视觉体系（Aurora Craft）**：顶部微高光棱线、明暗自适应多层物理阴影、浮层磨砂玻璃、光学流式排版比例与容器查询自适应防重叠守卫。
- **全站三框架对齐实验室**：展示站内置多框架工作台（`#/~studio`）、浏览器前沿能力实验室（`#/~browser`）、复杂场景引擎实验室（`#/~scenarios`）、全栈后端与 MCP 协议台（`#/~fullstack`）、主题画廊（`#/~theme`）与三框架通用事件速查（`#/~events`），演示、示例与事件代码同步覆盖 React / Vue 3 / Web Components。

## 安装使用

### React

```bash
pnpm add @magic-scope/react @magic-scope/tokens
```

```tsx
import { applyTheme, registerProperties } from '@magic-scope/tokens';
import { arcaneDark } from '@magic-scope/tokens/themes';
import { Button } from '@magic-scope/react';
import '@magic-scope/react/styles.css';

registerProperties();
applyTheme(arcaneDark);

export function App() {
  return <Button variant="solid">立即体验</Button>;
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
```

## 目录结构

```
magic-scope/
├── packages/
│   ├── tokens/     # 设计令牌 + OKLCH 主题引擎(@magic-scope/tokens)
│   ├── styles/     # 框架无关共享样式真源 + 极光材质层(@magic-scope/styles)
│   ├── core/       # 框架无关 headless 无头内核 + 14 大复杂场景算法(@magic-scope/core)
│   ├── browser/    # 28 项现代浏览器前沿 Web API 与降级引擎(@magic-scope/browser)
│   ├── server/     # 零依赖 Node.js 配套全栈后端引擎(@magic-scope/server)
│   ├── mcp/        # 独立零依赖 MCP JSON-RPC 2.0 协议服务(@magic-scope/mcp)
│   ├── react/      # React 18/19 组件 + /browser + /scenarios(@magic-scope/react)
│   ├── vue/        # Vue 3 组件包(@magic-scope/vue)
│   └── wc/         # 原生 Web Components 组件包(@magic-scope/wc)
├── playground/     # 组件试验场 + showcase/ 多框架实时展示工作台
├── apps/
│   ├── demo/       # Vela: SaaS 营销样板站
│   └── shop/       # Daybreak: 电商样板站
├── registry/       # component.json 的 zod schema + manifest 索引脚本
├── scripts/        # 组件生成器、props 抽取、体积守卫等工程脚本
└── docs/           # VitePress 文档站
```

## 常用命令

```bash
pnpm install
pnpm build          # 构建全部发布包(ESM + CJS + .d.ts + CSS)
pnpm typecheck      # 全仓 TypeScript strict 校验
pnpm lint           # Biome 检查
pnpm test           # 全仓 Vitest 单测(2310+ 用例)
pnpm registry       # 扫描 component.json → 生成 registry/manifest.json
pnpm play:showcase  # 启动多框架实时展示工作台
pnpm docs:dev       # 启动 VitePress 文档站
```

## License

Licensed under the [Apache License, Version 2.0](./LICENSE) (see [NOTICE](./NOTICE) for required attribution terms).

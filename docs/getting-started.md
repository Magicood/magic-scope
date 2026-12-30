# 快速上手

`magic-scope` 采用**同源分层架构**：底层样式（`@magic-scope/styles`）、令牌主题（`@magic-scope/tokens`）、无头逻辑与物理算法（`@magic-scope/core`）及现代 Web API 引擎（`@magic-scope/browser`）完全框架无关，上层提供 **React 18/19、Vue 3 与 Web Components 三框架 142/142 全量对齐**的开箱即用组件。

## 按框架接入

### 1. React 18 / 19

```bash
pnpm add @magic-scope/react @magic-scope/tokens
```

```tsx
import { applyTheme, registerProperties } from '@magic-scope/tokens';
import { arcaneDark } from '@magic-scope/tokens/themes';
import { Button, Card } from '@magic-scope/react';
import { DataGrid, PullToRefresh } from '@magic-scope/react/scenarios';
import { CapabilityMatrix, HapticPad } from '@magic-scope/react/browser';
import '@magic-scope/react/styles.css';

registerProperties();
applyTheme(arcaneDark);

export function App() {
  return (
    <Card variant="elevated">
      <Button variant="solid" tone="primary">
        开始使用
      </Button>
      <HapticPad />
    </Card>
  );
}
```

### 2. Vue 3

```bash
pnpm add @magic-scope/vue @magic-scope/tokens
```

```ts
import { createApp } from 'vue';
import { arcaneDark } from '@magic-scope/tokens/themes';
import { MagicScope } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';
import App from './App.vue';

createApp(App).use(MagicScope, { theme: arcaneDark }).mount('#app');
```

在 SFC 中可直接使用 `v-model`、`v-reveal` 与任意基础、场景及浏览器能力组件：

```vue
<script setup lang="ts">
import { Button, PullToRefresh, HapticPad } from '@magic-scope/vue';
</script>

<template>
  <PullToRefresh :on-refresh="async () => {}">
    <Button variant="solid" tone="primary">Vue 3 原生驱动</Button>
    <HapticPad />
  </PullToRefresh>
</template>
```

### 3. Web Components（原生 HTML / Svelte / Angular / Astro）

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
<ms-button variant="solid" tone="primary">零框架依赖</ms-button>
<ms-pull-to-refresh></ms-pull-to-refresh>
<ms-haptic-pad></ms-haptic-pad>
```

---

## 按需无头调用（零 UI 侵入）

如果你只需要纯逻辑、物理动画或现代浏览器 API 能力，可直接安装无头包：

```bash
pnpm add @magic-scope/core @magic-scope/browser
```

- `@magic-scope/core`：提供 RK4 弹簧物理积分（`createSpring`）、万级虚拟表格窗口、LCS Diff、DAG 拓扑图布局、甘特图排期等纯 TypeScript 算法引擎。
- `@magic-scope/browser`：提供 34 项现代 Web API 探测与移动端能力函数（`detectBrowserEnvironment`、`triggerHaptic`、`watchVisualViewport`、`encryptAesGcm`、`writeOpfsFile` 等），全量 SSR 安全。

## 独立 MCP 协议服务（接入 AI 编程工具）

无需任何 API Key，一条命令即可向外部 AI 工具（支持 MCP 的编辑器 / Agent）暴露全库组件规范与代码审计工具：

```bash
npx @magic-scope/mcp
```

## 相关链接

- [组件总览（94 基础组件）](/)
- [22 大复合场景与手势引擎](/scenarios)
- [34 项浏览器与手机端前沿能力](/browser-capabilities)
- [28 套 OKLCH 主题与 RK4 物理动效](/theming-motion)
- [多端与移动端适配规范](/responsive)
- [打开多框架实时交互展示站](https://magicood.github.io/magic-scope/)

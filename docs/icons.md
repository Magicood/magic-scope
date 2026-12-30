# 自研图标库 (`@magic-scope/icons`)

`@magic-scope/icons` 是 magic-scope 的 **100% 纯自研多框架极光几何图标体系**——零第三方图标包引用，全部 **128 枚图标** 逐一在 `24×24` 光学网格（安全区 `2..22`、线端 `round`、默认 `1.75px` 极光光学线宽）上手工构建。

> 在线检索、实时调线宽/风格/色调与三框架同屏验证：打开交互展示站 [自研图标画廊](https://magicood.github.io/magic-scope/#/~icons)。

---

## 核心特性

- **三风格单真源**：同一枚图标原生支持 `outline`（极光线条）、`duotone`（双色通透底）与 `solid`（实心强调）三种视觉风格，无需引入三份重复路径。
- **全端直出**：提供 `@magic-scope/icons/react`、`@magic-scope/icons/vue`、`@magic-scope/icons/wc`（`<ms-icon>`）、SSR 纯 SVG 字符串 `renderIconSvg()` 与内联 SVG 雪碧图 `createIconSprite()`。
- **语义令牌与无障碍**：`tone` 属性直接消费 `--ms-color-*` 主题令牌；默认作为装饰图标输出 `aria-hidden="true"`，传入 `label` 后自动切换为 `role="img"` + `<title>`。
- **企业白标扩展**：调用 `registerIcons([...])` 即可把公司自有品牌或业务图标注册进同一套 `<MsIcon>` / `<ms-icon>` / Sprite 管线。

---

## 安装与使用

```bash
pnpm add @magic-scope/icons
```

### React

```tsx
import { IconProvider, MsIcon, ShieldCheckIcon, SparklesIcon } from '@magic-scope/icons/react';

export function Toolbar() {
  return (
    <IconProvider size={20} variant="duotone" strokeWidth={1.75}>
      <MsIcon name="workflow" tone="primary" />
      <SparklesIcon tone="accent" />
      <ShieldCheckIcon tone="success" label="已通过安全校验" />
    </IconProvider>
  );
}
```

### Vue 3

```vue
<script setup lang="ts">
import { MsIcon, SparklesIcon } from '@magic-scope/icons/vue';
</script>

<template>
  <MsIcon name="workflow" :size="20" variant="duotone" tone="primary" />
  <SparklesIcon tone="accent" />
</template>
```

### Web Components（零框架依赖）

```html
<script type="module">
  import { registerIconElement } from '@magic-scope/icons/wc';
  registerIconElement();
</script>

<ms-icon name="sparkles" size="24" variant="duotone" tone="primary"></ms-icon>
<ms-icon name="loader" size="20" spin label="加载中"></ms-icon>
```

### SSR 纯 SVG 与内联雪碧图（SVG Sprite）

```ts
import { createIconSprite, registerIcons, renderIconSvg } from '@magic-scope/icons';

// 1. 生成标准 SVG 字符串
const svg = renderIconSvg('sparkles', { size: 24, variant: 'duotone', tone: 'primary' });

// 2. 编译为内联 <symbol> 雪碧图
const sprite = createIconSprite(['search', 'sparkles', 'shield-check'], 'ms-icon-', 'duotone');

// 3. 注册业务自定义图标（注册后三框架立即按 name 使用）
registerIcons([
  {
    name: 'brand-acme',
    label: 'ACME 品牌标',
    category: 'enterprise',
    keywords: ['acme', 'brand'],
    nodes: [{ tag: 'circle', attrs: { cx: 12, cy: 12, r: 8 }, fillable: true }],
  },
]);
```

---

## 10 大分类一览（128 枚）

| 分类 | 数量 | 代表图标 |
| --- | --- | --- |
| 导航与方向 (`navigation`) | 16 | `arrow-up`, `chevron-down`, `home`, `menu`, `sidebar`, `compass` |
| 操作与编辑 (`actions`) | 18 | `plus`, `close`, `check`, `search`, `filter`, `sliders`, `copy`, `download` |
| 状态与反馈 (`status`) | 12 | `info`, `check-circle`, `alert-triangle`, `bell`, `loader`, `sparkles`, `shield-check` |
| 用户与安全 (`security`) | 12 | `user`, `users`, `lock`, `key`, `eye`, `eye-off`, `fingerprint`, `crown` |
| 布局与数据 (`layout`) | 12 | `grid`, `list`, `table`, `kanban`, `layers`, `bar-chart`, `pie-chart`, `trending-up` |
| 文件与研发 (`dev`) | 14 | `file-code`, `folder`, `code`, `terminal`, `git-branch`, `database`, `cpu`, `server` |
| 通信与商业 (`communication`) | 12 | `mail`, `message-square`, `send`, `globe`, `calendar`, `clock`, `shopping-bag`, `receipt` |
| 媒体与硬件 (`media`) | 12 | `play`, `pause`, `volume`, `camera`, `image`, `video`, `mic`, `smartphone`, `bluetooth` |
| 主题与动效 (`theme`) | 12 | `sun`, `moon`, `palette`, `pipette`, `contrast`, `wand`, `zap`, `activity`, `rocket` |
| 企业与治理 (`enterprise`) | 8 | `workflow`, `history`, `stamp`, `scale`, `file-spreadsheet`, `scan`, `qr-code`, `webhook` |

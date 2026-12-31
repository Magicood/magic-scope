# @magic-scope/icons

> 100% 纯自研、零外部图标依赖的多框架极光几何图标库（React 18/19 · Vue 3 · Web Components · SSR 纯 SVG · Sprite 雪碧图）。

- **152 枚手工 24×24 光学网格图标**（含 24 枚金融、清算与支付方式专题：支付宝、微信支付、银联、芯片卡、钱包、K 线、多币种等）
- **三态原生直出**：`outline`（空心线条）、`duotone`（双色通透）、`solid`（真·实心填充 + SVG `<mask>` 内部细节镂空，深浅底色通吃）
- **主题色调与动态扩展**：支持 8 档语义 `tone`、`spin` 旋转与 `registerIcons()` 白标业务图标注册

## 安装

```bash
pnpm add @magic-scope/icons
```

## 快速上手

### React

```tsx
import { MsIcon, IconProvider, PayAlipayIcon } from '@magic-scope/icons/react';

export function Example() {
  return (
    <IconProvider size={22} variant="solid">
      <MsIcon name="pay-alipay" tone="primary" />
      <PayAlipayIcon variant="duotone" tone="info" />
    </IconProvider>
  );
}
```

### Vue 3

```vue
<script setup lang="ts">
import { MsIcon } from '@magic-scope/icons/vue';
</script>

<template>
  <MsIcon name="pay-wechat" :size="22" variant="solid" tone="success" />
</template>
```

### Web Components

```ts
import { registerIconElement } from '@magic-scope/icons/wc';
registerIconElement();
```

```html
<ms-icon name="wallet" size="24" variant="duotone" tone="primary"></ms-icon>
```

### 纯 JS / SSR / SVG Sprite

```ts
import { createIconSprite, registerIcons, renderIconSvg } from '@magic-scope/icons';

const svg = renderIconSvg('pay-alipay', { size: 24, variant: 'solid', tone: 'primary' });
const sprite = createIconSprite(['pay-alipay', 'pay-wechat'], 'ms-icon-', 'solid');
```

## 在线画廊

访问 [magic-scope 图标实验室](https://magicood.github.io/magic-scope/#/~icons) 实时预览全部 152 枚图标的空心 / 双色 / 实心三态并一键导出多框架源码与 SVG。

## License

Apache-2.0

# 自研图标库 (`@magic-scope/icons`)

`@magic-scope/icons` 是 magic-scope 的 **100% 纯自研多框架极光几何图标体系**——零第三方图标包引用，全部 **152 枚图标**（含 **24 枚金融与支付方式专题**）逐一在 `24×24` 光学网格（安全区 `2..22`、线端 `round`、默认 `1.75px` 极光光学线宽）上手工构建。

> 在线检索、一键切换空心 / 双色 / 实心三态并三框架同屏验证：打开交互展示站 [自研图标画廊](https://magicood.github.io/magic-scope/#/~icons)。

---

## 核心特性

- **真正空心 / 双色 / 实心三态单真源**：
  - `outline`（空心线条）：纯净矢量描边、零填充；
  - `duotone`（双色通透）：半透明主题色块底（默认 `0.18`）+ 锐利轮廓线；
  - `solid`（真·实心填充）：主体 100% 实心着色 + SVG `<mask>` 内部细节穿透镂空（对勾、锁孔、磁条、货币符号、支付宝/微信支付等标志在亮色、暗色或渐变背景上都清晰锐利）；纯开放线条图标自动按 `1.35×` 加粗平衡视觉重量。
- **全端直出**：提供 `@magic-scope/icons/react`、`@magic-scope/icons/vue`、`@magic-scope/icons/wc`（`<ms-icon>`）、SSR 纯 SVG 字符串 `renderIconSvg()` 与内联 SVG 雪碧图 `createIconSprite()`。
- **语义令牌与无障碍**：`tone` 属性直接消费 `--ms-color-*` 主题令牌；默认作为装饰图标输出 `aria-hidden="true"`，传入 `label` 后自动切换为 `role="img"` + `<title>`。
- **企业白标扩展**：调用 `registerIcons([...])` 即可把公司自有品牌或业务图标注册进同一套 `<MsIcon>` / `<ms-icon>` / Sprite 管线，同样支持 `fillable` 与 `cutout` 自动三态渲染。

---

## 安装与使用

```bash
pnpm add @magic-scope/icons
```

### React

```tsx
import {
  CurrencyCnyIcon,
  IconProvider,
  MsIcon,
  PayAlipayIcon,
  PayWechatIcon,
  WalletIcon,
} from '@magic-scope/icons/react';

export function PaymentBar() {
  return (
    <IconProvider size={22} variant="solid" strokeWidth={1.75}>
      <PayAlipayIcon tone="info" label="支付宝支付" />
      <PayWechatIcon tone="success" label="微信支付" />
      <WalletIcon variant="outline" tone="primary" />
      <CurrencyCnyIcon variant="duotone" tone="warning" />
      <MsIcon name="pay-unionpay" tone="danger" />
    </IconProvider>
  );
}
```

### Vue 3

```vue
<script setup lang="ts">
import { MsIcon, PayAlipayIcon, PayWechatIcon } from '@magic-scope/icons/vue';
</script>

<template>
  <PayAlipayIcon :size="22" variant="solid" tone="info" />
  <PayWechatIcon :size="22" variant="solid" tone="success" />
  <MsIcon name="wallet" :size="22" variant="outline" tone="primary" />
</template>
```

### Web Components（零框架依赖）

```html
<script type="module">
  import { registerIconElement } from '@magic-scope/icons/wc';
  registerIconElement();
</script>

<ms-icon name="pay-alipay" size="24" variant="solid" tone="info"></ms-icon>
<ms-icon name="pay-wechat" size="24" variant="solid" tone="success"></ms-icon>
<ms-icon name="wallet" size="24" variant="outline" tone="primary"></ms-icon>
<ms-icon name="loader" size="20" spin label="加载中"></ms-icon>
```

### SSR 纯 SVG 与内联雪碧图（SVG Sprite）

```ts
import { createIconSprite, registerIcons, renderIconSvg } from '@magic-scope/icons';

// 1. 生成标准 SVG 字符串（solid 模式自动输出 <defs><mask> 镂空）
const svg = renderIconSvg('pay-alipay', { size: 24, variant: 'solid', tone: 'info' });

// 2. 编译为内联 <symbol> 雪碧图（同样保留 solid <mask> 镂空）
const sprite = createIconSprite(['pay-alipay', 'pay-wechat', 'wallet'], 'ms-icon-', 'solid');

// 3. 注册业务自定义图标（注册后三框架立即按 name 使用）
registerIcons([
  {
    name: 'brand-acme',
    label: 'ACME 品牌标',
    category: 'finance',
    keywords: ['acme', 'brand'],
    nodes: [
      { tag: 'circle', attrs: { cx: 12, cy: 12, r: 9 }, fillable: true },
      { tag: 'polyline', attrs: { points: '8.5 12.2 11 14.6 15.6 9.8' }, cutout: true },
    ],
  },
]);
```

---

## 11 大分类一览（152 枚）

| 分类 | 数量 | 代表图标 |
| --- | --- | --- |
| 金融与支付 (`finance`) | 24 | `wallet`, `bank`, `vault`, `coins`, `banknote`, `currency-cny`, `currency-usd`, `currency-eur`, `candlestick-chart`, `percent-circle`, `calculator`, `savings`, `pay-alipay`, `pay-wechat`, `pay-unionpay`, `pay-card-chip`, `pay-qr`, `pay-nfc`, `pay-pos`, `pay-transfer`, `pay-refund`, `pay-installment`, `pay-escrow`, `pay-invoice` |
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

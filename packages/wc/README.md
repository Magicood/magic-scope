# @magic-scope/wc

`magic-scope` 的零框架依赖原生 Web Components 组件库（Custom Elements），可在纯 HTML、Svelte、Angular、Astro、Vue、React 中即插即用。

## 快速开始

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

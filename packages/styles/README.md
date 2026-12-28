# @magic-scope/styles

`magic-scope` 的框架无关共享样式真源，服务于 `@magic-scope/react`、`@magic-scope/vue`、`@magic-scope/wc` 及纯 HTML / Vanilla 场景。

## 引入方式

```ts
import '@magic-scope/styles';
// 或按需只引入基础层 + 动效层
import '@magic-scope/styles/base.css';
import '@magic-scope/styles/reveal.css';
```

配合 `@magic-scope/tokens` 注入 `--ms-*` 主题变量使用。

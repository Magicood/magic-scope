# @magic-scope/vue

`magic-scope` 的 Vue 3 官方组件库，与 `@magic-scope/react`、`@magic-scope/wc` 共享同一套 `@magic-scope/tokens`、`@magic-scope/styles` 和 `@magic-scope/core` 无头内核。

## 快速开始

```ts
import { applyTheme, registerProperties } from '@magic-scope/tokens';
import { arcaneDark } from '@magic-scope/tokens/themes';
import { Button, MagicScope } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';

registerProperties();
applyTheme(arcaneDark);
```

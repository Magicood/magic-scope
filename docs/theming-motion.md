# 主题系统与物理动效

## 1. OKLCH 广色域主题引擎（14 家族 · 28 套预设）

`@magic-scope/tokens` 采用 **OKLCH 感知均匀色彩空间**，只需给出极少量品牌种子色（`primary` / `accent` / `neutral`），即可自动派生出完整、对比度合规的明暗语义令牌。

> 在线调色与导出：[打开主题画廊与自定义工坊](https://magicood.github.io/magic-scope/#/~theme)

### 运行时切换预设与圆形波纹换肤

```ts
import { applyTheme, registerProperties, setTheme, withViewTransition } from '@magic-scope/tokens';
import { presetFamilies } from '@magic-scope/tokens/themes';

registerProperties();

// 14 家族（arcane / frost / ember / moss / solar / ink / cyber / sakura / abyss / pine / royal / sunset / lavender / espresso）× dark / light
withViewTransition(() => setTheme('arcane', 'dark'), { x: 240, y: 32 });
```

### 实时自定义主色、圆角与材质

```ts
import { applyCustomTokens, applyTheme, deriveTheme } from '@magic-scope/tokens';

applyTheme(
  deriveTheme({
    name: 'brand-custom',
    scheme: 'dark',
    primary: '#0EA5E9',
    accent: '#A855F7',
    neutral: '#64748B',
  }),
);

applyCustomTokens({
  radiusScale: 'rounded', // 'sharp' | 'default' | 'rounded'
  surfaceStyle: 'aurora', // 'aurora' | 'outline' | 'neon'
});
```

### 五维全局控制属性

在 `<html>` 上通过 `data-ms-*` 属性实现全站无闪切换，零 React/Vue 重渲染成本：

- `data-ms-theme`：当前主题名
- `data-ms-scheme`：`dark` / `light`
- `data-ms-density`：`compact` / `comfortable` / `spacious`
- `data-ms-motion`：`full` / `subtle` / `off`（自动协同系统 `prefers-reduced-motion`）
- `data-ms-fx`：`full` / `subtle` / `off`（控制霓虹光晕与聚光强度）

---

## 2. 纯自研 RK4 弹簧物理引擎与 20+ Reveal 动效

> 在线交互实验室：[打开动效与物理交互实验室](https://magicood.github.io/magic-scope/#/~motion)

`@magic-scope/core` 内置纯自研的四阶龙格-库塔（RK4）阻尼弹簧物理积分器（`packages/core/src/spring.ts`），无外部动画库依赖，直接驱动高帧率位移与交互手感：

```ts
import { createSpring, springPresets } from '@magic-scope/core';

const spring = createSpring({
  ...springPresets.bouncy, // gentle | snappy | bouncy | wobbly | stiff
  from: 0,
  to: 100,
  onUpdate: (value, velocity) => {
    element.style.transform = `translate3d(${value}px, 0, 0)`;
  },
});

spring.setTarget(100);
```

### 动效融入基础组件

- **Button**：内置点击水波纹（`ripple`）与流光扫光（`shine`）。
- **Card**：支持 `tilt` 3D 光学倾斜、双层鼠标追踪聚光灯（`spotlight`）与流光边框（`beam`）。
- **Reveal / `v-reveal` / `<ms-reveal>`**：20+ 种预设入场编排，支持交错延迟与 View Transitions 布局变形。

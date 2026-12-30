# 本地化定制与深度二开指南

很多团队选用组件库时最担心的不是「标准件好不好看」，而是**「拿到本地以后，产品经理提出定制交互、品牌白标、公司私有默认规范时，改起来方不方便、会不会被组件库锁死」**。

`magic-scope` 从底层架构上提供了 **4 层渐进式本地定制路径**——从 5 分钟改品牌色，到 100% 接管源码自由魔改，完全平滑过渡，绝不强绑：

---

## 定制层级总览

| 层级 | 适用需求 | 改动成本 | 升级组件库是否冲突 |
| --- | --- | --- | --- |
| **L1：令牌与 `@layer ms.overrides`** | 换品牌主色、改圆角/字体/阴影/密度/动效 | 5 分钟（1 个 CSS 文件） | 零冲突 |
| **L2：`ConfigProvider` 全局默认 props & 作用域令牌** | 全站按钮默认描边、卡片默认无阴影、局部租户白标 | 10 分钟（改根配置） | 零冲突 |
| **L3：消费 `@magic-scope/core` 无头引擎** | 保留复杂算法/状态机，UI 完全换成 Tailwind 或自有设计稿 | 中等（只写视图层） | 低冲突（API 稳定） |
| **L4：CLI `eject` / `init-theme` 本地接管源码** | 给特定组件追加业务埋点、权限码、专属 DOM 结构 | 1 条命令生成本地文件 | 完全自有，自主演进 |

---

## L1：一键生成本地白标主题（零 `!important`）

`@magic-scope/styles` 将所有组件样式放在低优先级的 CSS Cascade Layers（`@layer ms.components`）中，并专门预留了最高优先级的 **`@layer ms.overrides`** 供本地项目覆写。

你可以直接用内置 CLI 生成本地白标 CSS 文件：

```bash
npx @magic-scope/mcp init-theme --brand "#0F766E" --radius "10px" --out ./src/theme/magic-scope.local.css
```

生成的 `magic-scope.local.css` 归属 `@layer ms.overrides`，在业务入口直接引入即可覆写全库视觉，无需写任何 `!important`：

```css
@layer ms.overrides {
  :root {
    --ms-radius-md: 10px;
    --ms-shadow-sm: 0 2px 10px -2px rgb(15 23 42 / 0.08);
  }
  .acme-btn {
    font-weight: 600;
  }
}
```

---

## L2：`ConfigProvider` 全局默认 Props + 局部作用域白标

当团队规定「本项目所有按钮默认 `outline`、所有卡片默认 `outline`、某个嵌入式合作方卡片单独使用绿色主色」时，不需要每个页面手写重复 props，只需在根部或局部子树配置 `<ConfigProvider>`：

### React

```tsx
import { Button, Card, ConfigProvider } from '@magic-scope/react';

export function App() {
  return (
    <ConfigProvider
      locale="zh-CN"
      density="compact"
      tokens={{
        '--ms-color-primary': '#0F766E',
        '--ms-radius-md': '10px',
      }}
      componentDefaults={{
        Button: { variant: 'outline', shape: 'pill' },
        Card: { variant: 'outline', padding: 'sm' },
      }}
      componentClassNames={{
        Button: 'acme-btn',
        Card: 'acme-card',
      }}
    >
      {/* 默认即为 outline + pill + acme-btn；实例传 solid 仍可随时就近覆盖 */}
      <Button>遵循全局默认</Button>
      <Button variant="solid">实例优先覆盖</Button>
      <Card>自动套用本地默认配置</Card>
    </ConfigProvider>
  );
}
```

自定义封装的本地组件也可以直接调用 `useComponentConfig('MyComp', props)` 共享同一套全局配置机制（Vue 3 同步提供 `useComponentConfig()`；Web Components 支持 `<ms-config-provider tokens='{"--ms-radius-md":"12px"}'>`）。

---

## L3：只拿 `@magic-scope/core` 无头内核，完全自写 UI

如果你的业务已有严格设计稿或全套 Tailwind 类名，不想受任何预设样式约束，可以直接只装 `@magic-scope/core`——全部状态机与 28 个复杂场景引擎（多步联动表单、多级表头树形表格、条件审批流、RBAC 权限矩阵、CSV 解析清洗、LCS Diff、DAG 拓扑图、RK4 弹簧物理）均零 UI 依赖：

```ts
import { createEnterpriseFormEngine, createImportWizardEngine } from '@magic-scope/core';

// 用自有 Tailwind / 原生 HTML / 任意框架驱动表单联动与校验引擎
const form = createEnterpriseFormEngine({ steps, fields, crossRules });
const unsub = form.subscribe(() => renderMyCustomUI(form.getState()));
```

---

## L4：一键 `eject` 生成本地可自由改写的组件源码

当业务需要给某个组件加专属逻辑（如自动权限校验、点击埋点 `trackId`、定制工具栏）时，使用 `@magic-scope/mcp` CLI 一键生成归你本地仓库所有的封装源码（支持 React / Vue 3 / Web Components）：

```bash
# 列出全库组件与 28 大企业场景
npx @magic-scope/mcp list

# 生成本地可自由修改的 React / Vue 3 / Web Components 文件
npx @magic-scope/mcp eject EnterpriseForm --framework react --out ./src/components/ui
npx @magic-scope/mcp eject Button --framework vue --out ./src/components/ui
npx @magic-scope/mcp eject EnterpriseTable --framework wc --out ./src/components/ui
```

生成的源码文件完全属于你的本地仓库，可随意增删改、提交到团队 Git，并且还能继续平滑享受底层 `@magic-scope/core` 状态机升级与 `@magic-scope/tokens` 主题联动。

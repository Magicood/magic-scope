import { compileThemeToCss, deriveTheme, presetFamilies } from '@magic-scope/tokens';
import {
  MCP_BACKEND_ENDPOINTS,
  MCP_BROWSER_CAPABILITIES,
  MCP_COMPONENT_CATALOG,
  type McpComponentEntry,
  type TargetFramework,
} from './catalog';

export interface McpToolDefinition {
  readonly name: string;
  readonly description: string;
  readonly inputSchema: Record<string, unknown>;
}

export interface McpResourceDefinition {
  readonly uri: string;
  readonly name: string;
  readonly description: string;
  readonly mimeType: string;
}

export interface McpPromptDefinition {
  readonly name: string;
  readonly description: string;
  readonly arguments: ReadonlyArray<{
    readonly name: string;
    readonly description: string;
    readonly required?: boolean;
  }>;
}

export const MCP_TOOLS: ReadonlyArray<McpToolDefinition> = [
  {
    name: 'list_components',
    description:
      '查询 magic-scope 设计系统组件清单（含核心组件、现代浏览器能力组件、高复杂度业务场景与全栈协同组件），支持按框架、层级与关键词过滤。',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: '关键词（支持中英文名称、场景词如 表格/上传/画中画）',
        },
        layer: {
          type: 'string',
          enum: ['core', 'browser', 'scenario', 'fullstack'],
          description: '组件层级过滤',
        },
        framework: {
          type: 'string',
          enum: ['react', 'vue', 'wc'],
          description: '按目标框架过滤支持度',
        },
      },
    },
  },
  {
    name: 'get_component_spec',
    description:
      '获取指定组件的完整工程规格：支持框架、关键 Props、跨框架事件映射与可直接粘贴运行的 React / Vue 3 / Web Components 代码模板。',
    inputSchema: {
      type: 'object',
      required: ['componentId'],
      properties: {
        componentId: {
          type: 'string',
          description: '组件 ID 或名称（如 button / data-grid / file-upload-manager / opfs-drive）',
        },
        framework: {
          type: 'string',
          enum: ['react', 'vue', 'wc'],
          description: '优先生成的目标框架代码（默认同时返回三框架）',
        },
      },
    },
  },
  {
    name: 'compose_page_blueprint',
    description:
      '面向 AI 研发时代的「业务意图 → 多框架页面蓝图」编译器：输入业务需求描述，自动编排推荐组件树、现代浏览器 API、配套后端端点与可直接运行的 React / Vue 3 / Web Components 脚手架代码。',
    inputSchema: {
      type: 'object',
      required: ['requirement'],
      properties: {
        requirement: {
          type: 'string',
          description:
            '业务页面或工作台需求描述（如「需要支持十万级表格检索、大文件断点续传和实时监控推送的运维台」）',
        },
        framework: {
          type: 'string',
          enum: ['react', 'vue', 'wc'],
          default: 'react',
          description: '生成脚手架的目标框架',
        },
        themeFamily: {
          type: 'string',
          description: '极光主题家族（arcane / obsidian / emerald / sapphire / amber / rose）',
        },
        scheme: {
          type: 'string',
          enum: ['dark', 'light'],
          default: 'dark',
        },
      },
    },
  },
  {
    name: 'derive_aurora_theme',
    description:
      '调用 @magic-scope/tokens 的 OKLCH 极光配色派生引擎，根据任意品牌主色 HEX 生成完整明暗语义色板、CSS 变量与三框架接入代码。',
    inputSchema: {
      type: 'object',
      required: ['primary'],
      properties: {
        primary: { type: 'string', description: '品牌主色十六进制值，例如 #8B5CF6 或 #0EA5E9' },
        scheme: { type: 'string', enum: ['dark', 'light'], default: 'dark' },
        name: { type: 'string', default: 'custom-aurora', description: '主题名称标识' },
      },
    },
  },
  {
    name: 'audit_ui_code',
    description:
      '静态审查 AI 或人工编写的 UI 代码：核验 @magic-scope 包导入、是否误用硬编码色值代替 --ms-* 令牌、是否存在悬停/样式契约风险并给出精确修复建议。',
    inputSchema: {
      type: 'object',
      required: ['code'],
      properties: {
        code: { type: 'string', description: '待审查的 TSX / Vue SFC / HTML / CSS 源码' },
        framework: { type: 'string', enum: ['react', 'vue', 'wc', 'css'], default: 'react' },
      },
    },
  },
  {
    name: 'list_browser_capabilities',
    description:
      '列出 @magic-scope/browser 封装的全部 25 项现代 Web Platform API、对应 UI 组件及不支持环境下的优雅降级策略。',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: '按能力或 API 名称过滤（如 opfs / bluetooth / crypto）',
        },
      },
    },
  },
  {
    name: 'list_backend_endpoints',
    description:
      '查询 @magic-scope/server 全栈配套后端接口清单（分片秒传、断点续传、SSE 实时遥测、协同房间、十万级服务端网格、表单持久化与 HTTP MCP）。',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
];

export const MCP_RESOURCES: ReadonlyArray<McpResourceDefinition> = [
  {
    uri: 'magic-scope://catalog/overview',
    name: 'magic-scope 全景组件与能力目录',
    description: '包含核心组件、浏览器能力、复杂业务场景与配套后端端点的结构化 JSON 目录',
    mimeType: 'application/json',
  },
  {
    uri: 'magic-scope://tokens/themes',
    name: '12 套 OKLCH 极光预设主题规范',
    description: '全部 6 大家族 × 明暗双模预设与 CSS 变量约定',
    mimeType: 'application/json',
  },
  {
    uri: 'magic-scope://architecture/rules',
    name: '多框架工程架构与样式契约红线',
    description: '8 层 CSS Cascade Layers、无孤儿类、@media(hover:hover) 与三框架对齐开发规范',
    mimeType: 'text/markdown',
  },
];

export const MCP_PROMPTS: ReadonlyArray<McpPromptDefinition> = [
  {
    name: 'build-page-with-magic-scope',
    description:
      '引导 AI 编程助手基于 magic-scope 正确组装多框架页面、使用 --ms-* 令牌与后端配套接口',
    arguments: [
      { name: 'requirement', description: '页面业务需求描述', required: true },
      { name: 'framework', description: '目标框架（react / vue / wc）', required: false },
    ],
  },
  {
    name: 'migrate-component-multi-framework',
    description: '将单一框架页面或组件同步迁移为 React + Vue 3 + Web Components 三框架同源实现',
    arguments: [{ name: 'sourceCode', description: '源框架代码片段', required: true }],
  },
];

function toKebab(input: string): string {
  return input
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/[_\s]+/g, '-')
    .toLowerCase();
}

function buildFrameworkSnippets(entry: McpComponentEntry): Record<TargetFramework, string> {
  const pkgImport =
    entry.layer === 'browser'
      ? '@magic-scope/react/browser'
      : entry.layer === 'scenario' || entry.layer === 'fullstack'
        ? '@magic-scope/react/scenarios'
        : '@magic-scope/react';

  const react = `import { ${entry.name} } from '${pkgImport}';
import '@magic-scope/react/styles.css';

export function Example() {
  return <${entry.name} />;
}`;

  const vue = entry.frameworks.includes('vue')
    ? `<script setup lang="ts">
import { ${entry.name} } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';
</script>

<template>
  <${entry.name} />
</template>`
    : `<!-- ${entry.name} 当前由 React 提供完整交互视图，可通过无头引擎 @magic-scope/core 或 @magic-scope/browser 在 Vue 3 中直接驱动 -->`;

  const wcTag = `ms-${entry.id}`;
  const wc = entry.frameworks.includes('wc')
    ? `<script type="module">
import { registerAll } from '@magic-scope/wc';
import '@magic-scope/wc/styles.css';
registerAll();
</script>

<${wcTag}></${wcTag}>`
    : `<!-- ${entry.name} 可通过 @magic-scope/core / @magic-scope/browser 无头状态机在任意原生自定义元素中接入 -->`;

  return { react, vue, wc };
}

function composeBlueprint(args: {
  requirement: string;
  framework?: TargetFramework | undefined;
  themeFamily?: string | undefined;
  scheme?: 'dark' | 'light' | undefined;
}) {
  const req = args.requirement.trim();
  const low = req.toLowerCase();
  const fw: TargetFramework = args.framework ?? 'react';
  const themeFamily = args.themeFamily || 'arcane';
  const scheme = args.scheme ?? 'dark';

  const matched = MCP_COMPONENT_CATALOG.filter((item) => {
    const bag = `${item.id} ${item.name} ${item.summary} ${item.keywords.join(' ')}`.toLowerCase();
    return (
      item.keywords.some((kw) => low.includes(kw.toLowerCase())) ||
      low.includes(item.id.toLowerCase()) ||
      low.includes(item.name.toLowerCase()) ||
      (low.includes('工作台') && item.id === 'split-workbench') ||
      (low.includes('监控') &&
        (item.id === 'realtime-collab-hub' || item.id === 'server-data-grid')) ||
      (low.includes('后台') && (item.id === 'data-grid' || item.id === 'form-designer')) ||
      (low.includes('saas') && (item.id === 'data-grid' || item.id === 'kanban-board')) ||
      bag.includes(low)
    );
  });

  const chosen: McpComponentEntry[] =
    matched.length > 0
      ? matched.slice(0, 6)
      : MCP_COMPONENT_CATALOG.filter((c) =>
          ['card', 'tabs', 'data-grid', 'form-designer', 'realtime-collab-hub'].includes(c.id),
        );

  const needsServer =
    chosen.some((c) => c.layer === 'fullstack') ||
    /上传|秒传|十万|实时|推送|后端|协同|表单提交/.test(req);
  const needsBrowser =
    chosen.some((c) => c.layer === 'browser') ||
    /蓝牙|usb|串口|磁盘|opfs|压缩|吸色|画中画|加密/.test(req);

  const coreNames = chosen.filter((c) => c.layer === 'core').map((c) => c.name);
  const scenarioNames = chosen
    .filter((c) => c.layer === 'scenario' || c.layer === 'fullstack')
    .map((c) => c.name);
  const browserNames = chosen.filter((c) => c.layer === 'browser').map((c) => c.name);

  const renderReactSample = (c: McpComponentEntry): string | null => {
    if (c.name === 'Card') return null;
    if (c.layer === 'fullstack') return `        <${c.name} apiBase="/api/ms" />`;
    switch (c.name) {
      case 'Button':
        return `        <Button variant="solid" tone="primary" onClick={() => setRuns((r) => r + 1)}>执行操作 ({runs})</Button>`;
      case 'Switch':
        return `        <Switch checked={enabled} onChange={(e) => setEnabled(e.target.checked)} label="启用实时服务" />`;
      case 'Progress':
        return `        <Progress value={progress} showLabel />`;
      case 'Badge':
        return `        <Badge tone="primary">在线 · 已执行 {runs} 次</Badge>`;
      case 'Tag':
        return `        <Tag tone="info">极光主题</Tag>`;
      case 'Alert':
        return `        <Alert tone="success" title="服务状态正常">已按业务需求自动编排完成，可直接点击交互。</Alert>`;
      case 'Input':
        return `        <Input placeholder="输入搜索或筛选关键字…" />`;
      case 'Slider':
        return `        <Slider value={progress} onChange={setProgress} showValue />`;
      default:
        return `        <${c.name} />`;
    }
  };

  const renderVueSample = (c: McpComponentEntry): string | null => {
    if (c.name === 'Card') return null;
    switch (c.name) {
      case 'Button':
        return `      <Button variant="solid" tone="primary" @click="runs += 1">执行操作 ({{ runs }})</Button>`;
      case 'Switch':
        return `      <Switch v-model="enabled" label="启用实时服务" />`;
      case 'Progress':
        return `      <Progress :value="progress" show-label />`;
      case 'Badge':
        return `      <Badge tone="primary">在线 · 已执行 {{ runs }} 次</Badge>`;
      case 'Alert':
        return `      <Alert tone="success" title="服务状态正常">已按业务需求自动编排完成。</Alert>`;
      case 'Input':
        return `      <Input placeholder="输入关键字…" />`;
      default:
        return `      <${c.name} />`;
    }
  };

  const renderWcSample = (c: McpComponentEntry): string | null => {
    if (c.id === 'card') return null;
    switch (c.id) {
      case 'button':
        return `    <ms-button variant="solid" tone="primary">执行操作</ms-button>`;
      case 'badge':
        return `    <ms-badge tone="primary">运行正常</ms-badge>`;
      case 'alert':
        return `    <ms-alert tone="success" title="服务就绪">Web Components 实时预览就绪。</ms-alert>`;
      case 'switch':
        return `    <ms-switch checked label="启用实时服务"></ms-switch>`;
      case 'progress':
        return `    <ms-progress value="76"></ms-progress>`;
      default:
        return `    <ms-${c.id}></ms-${c.id}>`;
    }
  };

  let scaffold = '';
  if (fw === 'react') {
    const coreFiltered = Array.from(new Set(coreNames.filter((n) => n !== 'Card')));
    const imports = [
      `import { useState } from 'react';`,
      `import { Card, CardBody, CardHeader, CardTitle${coreFiltered.length ? `, ${coreFiltered.join(', ')}` : ''} } from '@magic-scope/react';`,
      scenarioNames.length
        ? `import { ${scenarioNames.join(', ')} } from '@magic-scope/react/scenarios';`
        : null,
      browserNames.length
        ? `import { ${browserNames.join(', ')} } from '@magic-scope/react/browser';`
        : null,
      `import '@magic-scope/react/styles.css';`,
    ]
      .filter(Boolean)
      .join('\n');

    const bodyNodes = chosen
      .map(renderReactSample)
      .filter((s): s is string => Boolean(s))
      .join('\n');

    scaffold = `${imports}

export default function GeneratedWorkspace() {
  const [enabled, setEnabled] = useState(true);
  const [runs, setRuns] = useState(1);
  const [progress, setProgress] = useState(76);

  return (
    <main style={{ display: 'grid', gap: '1rem', padding: '1rem' }}>
      <Card variant="elevated">
        <CardHeader>
          <CardTitle subtitle="由 @magic-scope/mcp 智能编排生成">${req.slice(0, 36)}</CardTitle>
        </CardHeader>
        <CardBody>
          <div style={{ display: 'grid', gap: '0.85rem' }}>
${bodyNodes || '        <p style={{ margin: 0 }}>已就绪</p>'}
          </div>
        </CardBody>
      </Card>
    </main>
  );
}`;
  } else if (fw === 'vue') {
    const vueCompatible = chosen.filter((c) => c.frameworks.includes('vue'));
    const names = Array.from(new Set(['Card', ...vueCompatible.map((c) => c.name)]));
    const vueNodes = vueCompatible
      .map(renderVueSample)
      .filter((s): s is string => Boolean(s))
      .join('\n');
    scaffold = `<script setup lang="ts">
import { ref } from 'vue';
import { ${names.join(', ')} } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';

const enabled = ref(true);
const runs = ref(1);
const progress = ref(76);
</script>

<template>
  <main style="display: grid; gap: 1rem; padding: 1rem">
    <Card variant="elevated">
      <div style="display: grid; gap: 0.85rem; padding: 0.9rem">
${vueNodes || '      <Button variant="solid" tone="primary">立即开始</Button>'}
      </div>
    </Card>
  </main>
</template>`;
  } else {
    const wcCompatible = chosen.filter((c) => c.frameworks.includes('wc'));
    const wcNodes = wcCompatible
      .map(renderWcSample)
      .filter((s): s is string => Boolean(s))
      .join('\n');
    scaffold = `<script type="module">
import { registerAll } from '@magic-scope/wc';
import '@magic-scope/wc/styles.css';
registerAll();
</script>

<main style="display: grid; gap: 1rem; padding: 1rem">
  <ms-card variant="elevated" title="${req.slice(0, 32)}">
    <div style="display: grid; gap: 0.85rem; padding: 0.9rem">
${wcNodes || '    <ms-button variant="solid" tone="primary">立即开始</ms-button>'}
    </div>
  </ms-card>
</main>`;
  }

  return {
    requirement: req,
    framework: fw,
    theme: { family: themeFamily, scheme },
    recommendedPackages: [
      '@magic-scope/tokens',
      `@magic-scope/${fw}`,
      ...(needsBrowser ? ['@magic-scope/browser'] : []),
      ...(needsServer ? ['@magic-scope/server'] : []),
    ],
    components: chosen.map((c) => ({
      id: c.id,
      name: c.name,
      layer: c.layer,
      summary: c.summary,
      frameworks: c.frameworks,
    })),
    backendEndpoints: needsServer ? MCP_BACKEND_ENDPOINTS.map((e) => `${e.method} ${e.path}`) : [],
    scaffold,
  };
}

function auditUiCode(code: string, framework = 'react') {
  const findings: Array<{ severity: 'error' | 'warning' | 'info'; rule: string; message: string }> =
    [];

  // 检查硬编码色值
  const hexMatches = code.match(/#[0-9a-fA-F]{3,8}\b/g);
  if (hexMatches && hexMatches.length > 0 && !code.includes('deriveTheme')) {
    findings.push({
      severity: 'warning',
      rule: 'prefer-ms-tokens',
      message: `检测到 ${hexMatches.length} 处硬编码十六进制色值（如 ${hexMatches[0]}），建议改用 --ms-color-* 语义令牌以保证 12 套明暗主题自动适配。`,
    });
  }

  // 检查是否漏引入样式表
  if (/@magic-scope\/(react|vue|wc)/.test(code) && !/styles\.css/.test(code)) {
    findings.push({
      severity: 'info',
      rule: 'ensure-styles-import',
      message: '未检测到 @magic-scope/<fw>/styles.css 引入，请确保应用入口已加载统一样式真源。',
    });
  }

  // 检查 CSS 悬停守卫
  if (framework === 'css' && /:hover\b/.test(code) && !/@media\s*\(hover:\s*hover\)/.test(code)) {
    findings.push({
      severity: 'error',
      rule: 'hover-media-guard',
      message:
        'CSS 中出现裸 :hover 规则，须包裹在 @media (hover: hover) 中以防止触屏设备粘滞悬停。',
    });
  }

  // 检查裸点击 div 无障碍问题
  if (/<div[^>]*onClick=/.test(code) && !/role=/.test(code)) {
    findings.push({
      severity: 'warning',
      rule: 'interactive-semantics',
      message:
        '检测到可点击的 <div> 未声明语义角色，建议直接使用 <button> 或 <Button> 以获得原生键盘焦点与无障碍支持。',
    });
  }

  // 检查 Vue 错误使用 React onClick
  if (framework === 'vue' && /\bonClick=/.test(code)) {
    findings.push({
      severity: 'error',
      rule: 'vue-event-syntax',
      message: 'Vue 3 模板中应使用 @click 而非 React 风格的 onClick=。',
    });
  }

  // 检查 Web Components 漏掉 registerAll
  if (
    framework === 'wc' &&
    /<ms-[a-z-]+/.test(code) &&
    !/registerAll|register\w+Elements/.test(code)
  ) {
    findings.push({
      severity: 'info',
      rule: 'wc-register',
      message: '使用 <ms-*> 原生自定义元素前，请确认入口已调用 registerAll() 注册标签。',
    });
  }

  return {
    passed: findings.every((f) => f.severity !== 'error'),
    score: Math.max(
      0,
      100 -
        findings.reduce(
          (acc, f) => acc + (f.severity === 'error' ? 30 : f.severity === 'warning' ? 12 : 4),
          0,
        ),
    ),
    findings,
  };
}

export function executeMcpTool(
  name: string,
  args: Record<string, unknown> = {},
): { ok: true; data: unknown } | { ok: false; error: string } {
  switch (name) {
    case 'list_components': {
      const q = String(args.query ?? '')
        .trim()
        .toLowerCase();
      const layer = args.layer ? String(args.layer) : '';
      const fw = args.framework ? (String(args.framework) as TargetFramework) : '';
      const items = MCP_COMPONENT_CATALOG.filter((c) => {
        if (layer && c.layer !== layer) return false;
        if (fw && !c.frameworks.includes(fw)) return false;
        if (!q) return true;
        return `${c.id} ${c.name} ${c.category} ${c.summary} ${c.keywords.join(' ')}`
          .toLowerCase()
          .includes(q);
      });
      return { ok: true, data: { total: items.length, items } };
    }

    case 'get_component_spec': {
      const raw = String(args.componentId ?? '').trim();
      if (!raw) return { ok: false, error: '缺少必填参数 componentId' };
      const needle = toKebab(raw);
      const entry = MCP_COMPONENT_CATALOG.find(
        (c) => c.id === needle || c.name.toLowerCase() === raw.toLowerCase(),
      );
      if (!entry) {
        return {
          ok: false,
          error: `未找到组件 "${raw}"，可先调用 list_components 检索可用组件 ID。`,
        };
      }
      const snippets = buildFrameworkSnippets(entry);
      const preferred = args.framework ? (String(args.framework) as TargetFramework) : undefined;
      return {
        ok: true,
        data: {
          ...entry,
          snippets: preferred ? { [preferred]: snippets[preferred], all: snippets } : snippets,
        },
      };
    }

    case 'compose_page_blueprint': {
      const requirement = String(args.requirement ?? '').trim();
      if (!requirement) return { ok: false, error: '缺少必填参数 requirement' };
      return {
        ok: true,
        data: composeBlueprint({
          requirement,
          framework: (args.framework as TargetFramework | undefined) ?? 'react',
          themeFamily: args.themeFamily ? String(args.themeFamily) : undefined,
          scheme: args.scheme === 'light' ? 'light' : 'dark',
        }),
      };
    }

    case 'derive_aurora_theme': {
      const primary = String(args.primary ?? '').trim();
      if (!/^#?[0-9a-fA-F]{6}$/.test(primary)) {
        return { ok: false, error: 'primary 须为 6 位十六进制颜色值，例如 #8B5CF6' };
      }
      const hex = primary.startsWith('#') ? primary : `#${primary}`;
      const neutral =
        typeof args.neutral === 'string' && /^#?[0-9a-fA-F]{6}$/.test(args.neutral)
          ? args.neutral.startsWith('#')
            ? args.neutral
            : `#${args.neutral}`
          : '#64748B';
      const scheme = args.scheme === 'light' ? 'light' : 'dark';
      const themeName = String(args.name ?? 'custom-aurora');
      const theme = deriveTheme({ name: themeName, scheme, primary: hex, neutral });
      return {
        ok: true,
        data: {
          name: theme.meta.name,
          scheme: theme.meta.colorScheme,
          color: theme.color,
          css: compileThemeToCss(theme),
          usage: {
            react: `import { applyTheme, deriveTheme } from '@magic-scope/tokens';\napplyTheme(deriveTheme({ name: '${themeName}', scheme: '${scheme}', primary: '${hex}', neutral: '${neutral}' }));`,
            vue: `import { applyTheme, deriveTheme } from '@magic-scope/tokens';\napplyTheme(deriveTheme({ name: '${themeName}', scheme: '${scheme}', primary: '${hex}', neutral: '${neutral}' }));`,
            wc: `import { applyTheme, deriveTheme } from '@magic-scope/tokens';\napplyTheme(deriveTheme({ name: '${themeName}', scheme: '${scheme}', primary: '${hex}', neutral: '${neutral}' }));`,
          },
        },
      };
    }

    case 'audit_ui_code': {
      const code = String(args.code ?? '');
      if (!code.trim()) return { ok: false, error: '缺少必填参数 code' };
      const fw = String(args.framework ?? 'react');
      return { ok: true, data: auditUiCode(code, fw) };
    }

    case 'list_browser_capabilities': {
      const q = String(args.query ?? '')
        .trim()
        .toLowerCase();
      const items = q
        ? MCP_BROWSER_CAPABILITIES.filter((b) =>
            `${b.id} ${b.name} ${b.api} ${b.component}`.toLowerCase().includes(q),
          )
        : MCP_BROWSER_CAPABILITIES;
      return { ok: true, data: { total: items.length, items } };
    }

    case 'list_backend_endpoints': {
      return {
        ok: true,
        data: { total: MCP_BACKEND_ENDPOINTS.length, endpoints: MCP_BACKEND_ENDPOINTS },
      };
    }

    default:
      return { ok: false, error: `未知 MCP 工具: ${name}` };
  }
}

export function readMcpResource(uri: string): { mimeType: string; text: string } | null {
  if (uri === 'magic-scope://catalog/overview') {
    return {
      mimeType: 'application/json',
      text: JSON.stringify(
        {
          system: 'magic-scope',
          packages: [
            '@magic-scope/tokens',
            '@magic-scope/styles',
            '@magic-scope/core',
            '@magic-scope/browser',
            '@magic-scope/server',
            '@magic-scope/mcp',
            '@magic-scope/react',
            '@magic-scope/vue',
            '@magic-scope/wc',
          ],
          components: MCP_COMPONENT_CATALOG,
          browserCapabilities: MCP_BROWSER_CAPABILITIES.length,
          backendEndpoints: MCP_BACKEND_ENDPOINTS.length,
        },
        null,
        2,
      ),
    };
  }
  if (uri === 'magic-scope://tokens/themes') {
    return {
      mimeType: 'application/json',
      text: JSON.stringify(
        {
          presets: presetFamilies,
          schemes: ['dark', 'light'],
          tokenPrefix: '--ms-*',
          cssLayers: [
            'ms.reset',
            'ms.tokens',
            'ms.theme',
            'ms.density',
            'ms.motion',
            'ms.components',
            'ms.utilities',
            'ms.overrides',
          ],
        },
        null,
        2,
      ),
    };
  }
  if (uri === 'magic-scope://architecture/rules') {
    return {
      mimeType: 'text/markdown',
      text: [
        '# magic-scope 多框架开发与样式契约规范',
        '',
        '1. **样式单一真相源**：所有组件样式集中在 `@magic-scope/styles`，通过 8 层 CSS Cascade Layers 管控优先级。',
        '2. **禁止硬编码色值**：一律消费 `--ms-color-*`、`--ms-surface-*` 等 OKLCH 派生令牌，天然适配 12 套主题。',
        '3. **防触屏粘滞悬停**：所有装饰性 `:hover` 必须包裹在 `@media (hover: hover)` 内。',
        '4. **三框架一致事件**：React `onChange` ↔ Vue 3 `v-model` / `@update:model-value` ↔ Web Components `ms-change`。',
        '5. **前后端渐进增强**：全栈组件对接 `@magic-scope/server` (`/api/ms/*`)，离线或无后端时自动降级本地运行。',
      ].join('\n'),
    };
  }
  return null;
}

export function renderMcpPrompt(
  name: string,
  args: Record<string, string> = {},
): {
  description: string;
  messages: Array<{ role: 'user'; content: { type: 'text'; text: string } }>;
} | null {
  if (name === 'build-page-with-magic-scope') {
    const req = args.requirement || '构建一个多框架极光管理后台';
    const fw = args.framework || 'react';
    return {
      description: '使用 magic-scope 设计系统构建页面',
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: `请基于 magic-scope 组件体系实现以下页面（目标框架：${fw}）：\n需求：${req}\n\n步骤要求：\n1. 先调用 list_components 和 compose_page_blueprint 确定准确组件与配套端点；\n2. 仅使用 --ms-* 设计令牌，禁止硬编码背景/文字颜色；\n3. 完成后调用 audit_ui_code 做静态契约自检。`,
          },
        },
      ],
    };
  }
  if (name === 'migrate-component-multi-framework') {
    const src = args.sourceCode || '';
    return {
      description: '单框架代码转三框架同源实现',
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: `请将下列 UI 代码基于 @magic-scope/react、@magic-scope/vue 与 @magic-scope/wc 分别输出三端同源版本，并调用 audit_ui_code 逐一校验：\n\n${src}`,
          },
        },
      ],
    };
  }
  return null;
}

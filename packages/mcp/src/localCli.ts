import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { compileThemeToCss, deriveTheme } from '@magic-scope/tokens';
import { MCP_COMPONENT_CATALOG } from './catalog';

export type LocalFramework = 'react' | 'vue' | 'wc';

export interface InitThemeOptions {
  brand?: string | undefined;
  accent?: string | undefined;
  neutral?: string | undefined;
  radiusMd?: string | undefined;
  scheme?: 'dark' | 'light' | undefined;
  outFile?: string | undefined;
}

/** 生成本地可自由编辑的 OKLCH 品牌白标覆写样式 + ConfigProvider 配置样板。 */
export function generateLocalThemeFile(opts: InitThemeOptions = {}): {
  css: string;
  providerSnippet: string;
} {
  const primary = opts.brand ?? '#0F766E';
  const accent = opts.accent ?? '#6366F1';
  const neutral = opts.neutral ?? '#1E293B';
  const radiusMd = opts.radiusMd ?? '10px';
  const scheme = opts.scheme ?? 'light';

  const derived = deriveTheme({
    name: 'local-brand',
    scheme,
    primary,
    accent,
    neutral,
  });
  const baseCss = compileThemeToCss(derived);

  const css = [
    '/* magic-scope 本地白标定制主题（归属 ms.overrides 层，天然高于库内默认样式，可自由修改） */',
    baseCss.trim(),
    '',
    '@layer ms.overrides {',
    '  :root {',
    `    --ms-radius-md: ${radiusMd};`,
    '    --ms-shadow-sm: 0 2px 10px -2px rgb(15 23 42 / 0.08);',
    '  }',
    '  /* 示例：按企业规范定制按钮与卡片，无需 !important */',
    '  .local-brand-btn { font-weight: 600; letter-spacing: 0.01em; }',
    '  .local-brand-card { border-width: 1px; }',
    '}',
    '',
  ].join('\n');

  const providerSnippet = `import { ConfigProvider } from '@magic-scope/react';
import '@magic-scope/react/styles.css';
import './magic-scope.local.css';

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <ConfigProvider
      locale="zh-CN"
      density="comfortable"
      tokens={{ '--ms-radius-md': '${radiusMd}' }}
      componentDefaults={{
        Button: { variant: 'solid', shape: 'default' },
        Card: { variant: 'outline' },
      }}
      componentClassNames={{
        Button: 'local-brand-btn',
        Card: 'local-brand-card',
      }}
    >
      {children}
    </ConfigProvider>
  );
}
`;

  return { css, providerSnippet };
}

/** 生成本地可接管（Eject / 二开）的组件源码骨架，便于团队在本地自由改写结构与样式。 */
export function generateEjectComponentSource(
  componentName: string,
  framework: LocalFramework = 'react',
): { filename: string; content: string } {
  const clean = componentName.replace(/[^a-zA-Z0-9_-]/g, '');
  const pascal = clean
    .split(/[-_]/)
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join('');
  const kebab = clean
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/_/g, '-')
    .toLowerCase();

  const meta = MCP_COMPONENT_CATALOG.find(
    (c) =>
      c.name.toLowerCase() === pascal.toLowerCase() ||
      c.id.toLowerCase() === kebab ||
      c.name.toLowerCase() === clean.toLowerCase(),
  );
  const pkgImport =
    meta?.layer === 'scenario' || meta?.layer === 'fullstack'
      ? `@magic-scope/${framework}/scenarios`
      : meta?.layer === 'browser'
        ? `@magic-scope/${framework}/browser`
        : `@magic-scope/${framework}`;
  const symbol = meta?.name ?? (pascal || 'Button');

  if (framework === 'vue') {
    return {
      filename: `Local${symbol}.ts`,
      content: `import { ${symbol} as Base${symbol}, useComponentConfig } from '@magic-scope/vue';
import { defineComponent, h } from 'vue';

/**
 * 本地二开封装：${symbol}（从 magic-scope eject 生成，可自由调整默认 props、插槽与本地样式）。
 */
export const Local${symbol} = defineComponent({
  name: 'Local${symbol}',
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    const cfg = useComponentConfig('${symbol}');
    return () =>
      h(
        Base${symbol} as never,
        {
          ...cfg.value.defaults,
          ...attrs,
          class: ['local-${kebab}', cfg.value.className, attrs.class],
        },
        slots,
      );
  },
});
`,
    };
  }

  if (framework === 'wc') {
    return {
      filename: `local-${kebab}.ts`,
      content: `import { registerAll } from '@magic-scope/wc';

registerAll();

/**
 * 本地二开封装：<local-${kebab}>（包装原生 <ms-${kebab}>，可自由注入业务默认属性与局部令牌）。
 */
export class Local${symbol}Element extends HTMLElement {
  connectedCallback(): void {
    if (this.dataset.localReady) return;
    this.dataset.localReady = '1';
    const inner = document.createElement('ms-${kebab}');
    for (const attr of Array.from(this.attributes)) {
      if (attr.name !== 'data-local-ready') inner.setAttribute(attr.name, attr.value);
    }
    inner.classList.add('local-${kebab}');
    while (this.firstChild) inner.appendChild(this.firstChild);
    this.appendChild(inner);
  }
}

if (typeof customElements !== 'undefined' && !customElements.get('local-${kebab}')) {
  customElements.define('local-${kebab}', Local${symbol}Element);
}
`,
    };
  }

  return {
    filename: `Local${symbol}.tsx`,
    content: `import { ${symbol} as Base${symbol}, type ${symbol}Props } from '${pkgImport}';
import { forwardRef } from 'react';

export interface Local${symbol}Props extends ${symbol}Props {
  /** 可在此扩展业务专属 props（例如埋点 id、权限码 permissionCode 等）。 */
  trackId?: string;
}

/**
 * 本地二开封装：${symbol}（通过 \`npx @magic-scope/mcp eject ${symbol}\` 生成）。
 * 你完全拥有此文件：可自由调整默认参数、替换子结构、覆盖 \`--ms-*\` 令牌或追加业务埋点。
 */
export const Local${symbol} = forwardRef<HTMLElement, Local${symbol}Props>(function Local${symbol}(
  { className, trackId, ...props },
  ref,
) {
  return (
    <Base${symbol}
      ref={ref as never}
      data-track-id={trackId}
      className={['local-${kebab}', className].filter(Boolean).join(' ')}
      {...(props as ${symbol}Props)}
    />
  );
});
`,
  };
}

function readFlag(args: string[], flag: string): string | undefined {
  const idx = args.indexOf(flag);
  return idx >= 0 ? args[idx + 1] : undefined;
}

/** 执行本地化脚手架子命令；返回 true 表示已处理子命令，false 表示进入默认 stdio MCP 模式。 */
export function runLocalCli(argv: string[]): boolean {
  const [cmd, ...rest] = argv;
  if (!cmd || cmd === 'serve' || cmd === 'stdio') return false;

  if (cmd === 'list') {
    const groups = new Map<string, string[]>();
    for (const item of MCP_COMPONENT_CATALOG) {
      const list = groups.get(item.layer) ?? [];
      list.push(item.name);
      groups.set(item.layer, list);
    }
    for (const [cat, names] of groups) {
      process.stdout.write(`[${cat}] (${names.length}): ${names.join(', ')}\n`);
    }
    return true;
  }

  if (cmd === 'init-theme') {
    const brand = readFlag(rest, '--brand');
    const accent = readFlag(rest, '--accent');
    const radiusMd = readFlag(rest, '--radius');
    const scheme = (readFlag(rest, '--scheme') as 'dark' | 'light' | undefined) ?? 'light';
    const outPath = resolve(readFlag(rest, '--out') ?? './magic-scope.local.css');
    const { css, providerSnippet } = generateLocalThemeFile({ brand, accent, radiusMd, scheme });
    mkdirSync(dirname(outPath), { recursive: true });
    writeFileSync(outPath, css, 'utf8');
    process.stdout.write(
      `✓ 已生成本地白标主题文件: ${outPath}\n\n推荐配合 ConfigProvider 使用：\n${providerSnippet}\n`,
    );
    return true;
  }

  if (cmd === 'eject') {
    const comp = rest.find((a) => !a.startsWith('--'));
    if (!comp) {
      process.stderr.write(
        '用法: magic-scope-mcp eject <ComponentName> [--framework react|vue|wc] [--out ./src/ui]\n',
      );
      process.exitCode = 1;
      return true;
    }
    const fw = (readFlag(rest, '--framework') as LocalFramework | undefined) ?? 'react';
    const outDir = resolve(readFlag(rest, '--out') ?? './src/components/ui');
    const { filename, content } = generateEjectComponentSource(comp, fw);
    const full = join(outDir, filename);
    mkdirSync(outDir, { recursive: true });
    writeFileSync(full, content, 'utf8');
    process.stdout.write(`✓ 已生成本地可定制组件源码: ${full}\n`);
    return true;
  }

  if (cmd === '--help' || cmd === '-h' || cmd === 'help') {
    process.stdout.write(
      [
        'magic-scope-mcp CLI (MCP Server + 本地定制脚手架)',
        '',
        '用法:',
        '  magic-scope-mcp                                     启动 JSON-RPC 2.0 stdio MCP 服务',
        '  magic-scope-mcp list                                列出全部组件与企业场景目录',
        '  magic-scope-mcp init-theme [--brand #0F766E] [--out ./magic-scope.local.css]',
        '                                                      生成本地白标主题覆盖 CSS 与 ConfigProvider 模板',
        '  magic-scope-mcp eject <Name> [--framework react|vue|wc] [--out ./src/components/ui]',
        '                                                      生成本地可自由改写的组件二开源码文件',
        '',
      ].join('\n'),
    );
    return true;
  }

  return false;
}

import type { ControlValues } from '../types';

function toPascal(id: string): string {
  return id
    .split('-')
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
    .join('');
}

function toKebab(name: string): string {
  return name
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/_/g, '-')
    .toLowerCase();
}

function formatAttrVal(val: unknown): string {
  if (typeof val === 'string') return JSON.stringify(val);
  return JSON.stringify(val);
}

/**
 * 根据实时参数面板 values 生成完整的 React / Vue 3 / Web Components 演示代码，
 * 让用户在右侧调节任意参数后都能直接复制带完整参数配置的可运行代码。
 */
export function buildInteractiveSnippet(
  id: string,
  fw: 'react' | 'vue' | 'wc',
  values: ControlValues,
): string {
  const pascal = toPascal(id);
  const entries = Object.entries(values).filter(
    ([, v]) => v !== undefined && v !== '' && v !== false,
  );

  if (fw === 'react') {
    const childEntry = entries.find(([k]) => k === 'children');
    const propEntries = entries.filter(([k]) => k !== 'children');
    const jsxProps = propEntries
      .map(([k, v]) => {
        if (v === true) return k;
        if (typeof v === 'string') return `${k}=${JSON.stringify(v)}`;
        return `${k}={${JSON.stringify(v)}}`;
      })
      .join(' ');
    const openTag = jsxProps ? `<${pascal} ${jsxProps}` : `<${pascal}`;
    if (id === 'dialog' || id === 'drawer' || id === 'alert-dialog') {
      return `import { useState } from 'react';
import { Button, ${pascal} } from '@magic-scope/react';
import '@magic-scope/react/styles.css';

export function Demo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>打开 ${pascal}</Button>
      ${openTag} open={open} onClose={() => setOpen(false)}>
        <${pascal}.Body>基于原生 dialog 顶层元素与 @magic-scope/core 托管焦点与滚动锁。</${pascal}.Body>
      </${pascal}>
    </>
  );
}`;
    }
    const body = childEntry ? `>${String(childEntry[1])}</${pascal}>` : ' />';
    return `import { ${pascal} } from '@magic-scope/react';
import '@magic-scope/react/styles.css';

export function Demo() {
  return ${openTag}${body};
}`;
  }

  if (fw === 'vue') {
    const vueProps = entries
      .map(([k, v]) => {
        if (v === true) return k;
        if (typeof v === 'string') return `${k}=${JSON.stringify(v)}`;
        return `:${k}=${JSON.stringify(String(v))}`;
      })
      .join(' ');
    const openTag = vueProps ? `<${pascal} ${vueProps}` : `<${pascal}`;
    if (id === 'dialog' || id === 'drawer') {
      return `<script setup lang="ts">
import { ref } from 'vue';
import { Button, ${pascal} } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';

const open = ref(false);
</script>

<template>
  <Button @click="open = true">打开 ${pascal}</Button>
  ${openTag} v-model:open="open" title="极光工艺面板">
    基于原生 dialog 顶层元素与 @magic-scope/core 统一托管焦点与滚动锁。
  </${pascal}>
</template>`;
    }
    return `<script setup lang="ts">
import { ${pascal} } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';
</script>

<template>
  ${openTag} />
</template>`;
  }

  const wcAttrs = entries
    .map(([k, v]) => {
      const attr = toKebab(k);
      if (v === true) return attr;
      return `${attr}=${formatAttrVal(String(v))}`;
    })
    .join(' ');
  const tag = `ms-${id}`;
  const openTag = wcAttrs ? `<${tag} ${wcAttrs}>` : `<${tag}>`;

  if (id === 'dialog' || id === 'drawer') {
    return `<script type="module">
import { registerAll } from '@magic-scope/wc';
import '@magic-scope/wc/styles.css';
registerAll();

document.querySelector('#open-btn')?.addEventListener('click', () => {
  document.querySelector('#demo-overlay')?.setAttribute('open', '');
});
</script>

<ms-button id="open-btn">打开 &lt;${tag}&gt;</ms-button>
<${tag} id="demo-overlay" title="极光工艺面板"${wcAttrs ? ` ${wcAttrs}` : ''}>
  零框架依赖原生 Custom Element。
</${tag}>`;
  }

  return `<script type="module">
import { registerAll } from '@magic-scope/wc';
import '@magic-scope/wc/styles.css';
registerAll();
</script>

${openTag}</${tag}>`;
}

/**
 * 纯自研轻量示例源码转译器：将真实 React 示例文件按声明与 JSX 结构同步生成
 * 对应的 Vue 3 SFC 与原生 Web Components 示例源码，保证「演示」与「示例」三框架全覆盖。
 */
export function buildExampleSources(
  id: string,
  reactSource: string,
  multiFramework: boolean,
): { react: string; vue?: string; wc?: string } {
  if (!multiFramework) {
    return { react: reactSource };
  }

  const pascal = toPascal(id);

  // 提取从 @magic-scope/react 引入的组件清单
  const importMatch = reactSource.match(
    /import\s*\{([^}]+)\}\s*from\s*['"]@magic-scope\/react['"]/,
  );
  const importedNames = importMatch
    ? importMatch[1]
        .split(',')
        .map((s) => s.trim().replace(/^type\s+/, ''))
        .filter((s) => s && !s.startsWith('type '))
    : [pascal];

  // 提取 return (...) 内部的 JSX 片段
  const returnMatch = reactSource.match(/return\s*\(\s*([\s\S]*?)\s*\);\s*\}/);
  const rawJsx = returnMatch?.[1]?.trim() ?? `<${pascal} />`;

  // 检测是否用了 useState
  const states: Array<{ name: string; setter: string; init: string }> = [];
  for (const m of reactSource.matchAll(
    /const\s*\[\s*(\w+)\s*,\s*(\w+)\s*\]\s*=\s*useState(?:<[^>]+>)?\(([^)]*)\)/g,
  )) {
    if (m[1] && m[2]) {
      states.push({ name: m[1], setter: m[2], init: m[3]?.trim() || 'undefined' });
    }
  }

  // 生成 Vue 3 模板
  let vueTpl = rawJsx
    .replace(/className=/g, 'class=')
    .replace(/onClick=\{\(\)\s*=>\s*(\w+)\(([^)]*)\)\}/g, (_all, fn: string, arg: string) => {
      const st = states.find((s) => s.setter === fn);
      if (st) return `@click="${st.name} = ${arg.trim()}"`;
      return `@click="${fn}(${arg.trim()})"`;
    })
    .replace(/onChange=\{\([^)]*\)\s*=>\s*(\w+)\(([^)]*)\)\}/g, (_all, fn: string, arg: string) => {
      const st = states.find((s) => s.setter === fn);
      if (st) return `@update:model-value="${st.name} = $event"`;
      return `@change="${fn}(${arg.trim()})"`;
    })
    .replace(/onClose=\{\(\)\s*=>\s*(\w+)\(false\)\}/g, (_all, fn: string) => {
      const st = states.find((s) => s.setter === fn);
      return st ? `@update:open="${st.name} = false"` : '@close="open = false"';
    })
    .replace(/(\w+)=\{(\w+)\}/g, (_all, attr: string, expr: string) => {
      if (attr === 'style') return `:style="${expr}"`;
      if (attr.startsWith('on')) return `@${attr.slice(2).toLowerCase()}="${expr}"`;
      return `:${attr}="${expr}"`;
    })
    .replace(/(\w+)=\{(true|false|\d+)\}/g, ':$1="$2"')
    .replace(/\{([A-Za-z_]\w*)\}/g, '{{ $1 }}');

  // 缩进模板
  vueTpl = vueTpl
    .split('\n')
    .map((line) => `  ${line}`)
    .join('\n');

  const vueRefs = states.map((s) => `const ${s.name} = ref(${s.init});`).join('\n');
  const vueScriptLines = [
    states.length > 0 ? `import { ref } from 'vue';` : null,
    `import { ${importedNames.join(', ')} } from '@magic-scope/vue';`,
    `import '@magic-scope/vue/styles.css';`,
    vueRefs ? `\n${vueRefs}` : null,
  ].filter(Boolean);

  const vueCode = `<script setup lang="ts">\n${vueScriptLines.join('\n')}\n</script>\n\n<template>\n${vueTpl}\n</template>`;

  // 生成 Web Components 原生 HTML 示例
  const knownTagMap = new Map(importedNames.map((n) => [n, `ms-${toKebab(n)}`]));
  let wcHtml = rawJsx
    .replace(/className=/g, 'class=')
    .replace(/style=\{\{([^}]+)\}\}/g, '')
    .replace(/\s+on[A-Z]\w*=\{[^}]*\}/g, '')
    .replace(/(\w+)=\{(true)\}/g, '$1')
    .replace(/(\w+)=\{(false)\}/g, '')
    .replace(/(\w+)=\{(\d+)\}/g, '$1="$2"')
    .replace(/(\w+)=\{"([^"]*)"\}/g, '$1="$2"')
    .replace(/(\w+)=\{'([^']*)'\}/g, '$1="$2"')
    .replace(/<>|<\/>/g, '');

  for (const [comp, customTag] of knownTagMap) {
    wcHtml = wcHtml
      .replace(new RegExp(`<${comp}(\\s|>|/)`, 'g'), `<${customTag}$1`)
      .replace(new RegExp(`</${comp}>`, 'g'), `</${customTag}>`)
      .replace(new RegExp(`<${customTag}([^>]*)/>`, 'g'), `<${customTag}$1></${customTag}>`);
  }
  wcHtml = wcHtml
    .replace(/\{[^}]*\}/g, '')
    .replace(/\n{3,}/g, '\n')
    .trim();

  const wcCode = `<script type="module">
import { registerAll } from '@magic-scope/wc';
import '@magic-scope/wc/styles.css';
registerAll();
</script>

${wcHtml || `<ms-${id}></ms-${id}>`}`;

  return { react: reactSource, vue: vueCode, wc: wcCode };
}

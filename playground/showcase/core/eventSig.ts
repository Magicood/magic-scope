export interface EventParam {
  name: string;
  type: string;
  optional: boolean;
}

/**
 * 把事件回调签名拆成逐个参数。
 * 输入如 "(value: string | string[], option?: SelectOption) => void"
 * 输出 [{name:'value',type:'string | string[]',optional:false},{name:'option',type:'SelectOption',optional:true}]
 * 顶层逗号分隔(尊重 <> () {} [] 嵌套,避免把 MouseEvent<A, B> 的逗号当分隔)。
 */
export function parseEventParams(signature: string): EventParam[] {
  const s = signature.trim();
  const open = s.indexOf('(');
  if (open < 0) return [];
  let depth = 0;
  let close = -1;
  for (let i = open; i < s.length; i++) {
    const ch = s[i];
    if (ch === '(') depth++;
    else if (ch === ')') {
      depth--;
      if (depth === 0) {
        close = i;
        break;
      }
    }
  }
  if (close < 0) return [];
  const inner = s.slice(open + 1, close).trim();
  if (!inner) return [];

  const parts: string[] = [];
  let d = 0;
  let start = 0;
  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i];
    if (ch === '<' || ch === '(' || ch === '{' || ch === '[') d++;
    else if (ch === '>' || ch === ')' || ch === '}' || ch === ']') d--;
    else if (ch === ',' && d === 0) {
      parts.push(inner.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(inner.slice(start));

  return parts.map((p) => {
    const m = /^\s*([\w$]+)(\?)?\s*:\s*([\s\S]+)$/.exec(p.trim());
    if (!m) return { name: p.trim(), type: '', optional: false };
    return { name: m[1], type: m[3].trim(), optional: m[2] === '?' };
  });
}

function toKebab(name: string): string {
  return name
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/_/g, '-')
    .toLowerCase();
}

/** 生成事件调用示例:<Name onX={(p1, p2) => { … }} />。 */
export function eventExample(
  componentName: string,
  eventName: string,
  params: EventParam[],
): string {
  const args = params.map((p) => p.name).join(', ');
  return `<${componentName}\n  ${eventName}={(${args}) => {\n    // 在此处理 ${eventName}\n  }}\n/>`;
}

/**
 * 为组件专有事件同步生成 React / Vue 3 / Web Components 三端调用示例。
 */
export function eventExampleSources(
  componentName: string,
  componentId: string,
  eventName: string,
  params: EventParam[],
  multiFramework: boolean,
): { react: string; vue?: string; wc?: string } {
  const react = eventExample(componentName, eventName, params);
  if (!multiFramework) {
    return { react };
  }

  const args = params.map((p) => p.name).join(', ');
  const stripped = eventName.replace(/^on/, '');
  const kebabEvent = toKebab(stripped);
  const vueEvent =
    eventName === 'onChange' || eventName === 'onValueChange'
      ? 'update:model-value'
      : eventName === 'onOpenChange'
        ? 'update:open'
        : kebabEvent;
  const wcEvent = `ms-${kebabEvent}`;
  const tag = `ms-${componentId}`;

  const vue = `<script setup lang="ts">
import { ${componentName} } from '@magic-scope/vue';

function handle${stripped}(${args}) {
  // 在此处理 @${vueEvent}
}
</script>

<template>
  <${componentName} @${vueEvent}="handle${stripped}" />
</template>`;

  const wc = `<${tag} id="demo-${componentId}"></${tag}>
<script type="module">
import { registerAll } from '@magic-scope/wc';
registerAll();

document.querySelector('#demo-${componentId}')?.addEventListener('${wcEvent}', (e) => {
  console.log('${wcEvent}', e.detail);
});
</script>`;

  return { react, vue, wc };
}

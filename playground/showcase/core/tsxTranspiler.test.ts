import React from 'react';
import { describe, expect, it } from 'vitest';
import { compileReactTsx, parseVueSfc, parseWebComponentSnippet } from './tsxTranspiler';

describe('纯自研三框架实时预览编译器 (tsxTranspiler)', () => {
  it('编译含 TS 接口、泛型 Hook、比较运算符、Fragment 与嵌套 JSX 的 React 代码并成功执行', () => {
    const sampleTsx = `
import React, { useState, type ReactNode } from 'react';
import { Button, Card, Badge } from '@magic-scope/react';
import '@magic-scope/react/styles.css';

interface TaskItem {
  id: string;
  label: string;
}

type Status = 'idle' | 'done';

export default function GeneratedPreview({ title = '确认台' }: { title?: string }) {
  const [status, setStatus] = useState<Status>('idle');
  const items: TaskItem[] = [{ id: '1', label: '核对配置' }] as const;
  const count: number = items.length;

  const handleClick = (next: Status): void => {
    setStatus(next);
  };

  return (
    <>
      <Card variant="elevated">
        {/* 注释应被安全忽略 */}
        <h3>{title}</h3>
        {count < 5 && <Badge tone="primary">数量 {count}</Badge>}
        <ul>
          {items.map((item) => (
            <li key={item.id}>{item.label}</li>
          ))}
        </ul>
        <Button disabled={status === 'done'} onClick={() => handleClick('done')}>
          确认提交
        </Button>
      </Card>
    </>
  );
}
`;

    const { code } = compileReactTsx(sampleTsx);
    expect(code).not.toContain('interface TaskItem');
    expect(code).not.toContain('type Status');
    expect(code).toContain('__msReact.createElement');
    expect(code).toContain('count < 5');

    const mockReq = (mod: string) => {
      if (mod === 'react') return { default: React, ...React };
      const passthrough = (props: Record<string, unknown>) =>
        React.createElement('div', null, props.children as React.ReactNode);
      return { Button: passthrough, Card: passthrough, Badge: passthrough };
    };

    // 验证生成的 JS 语法完全合法并导出可调用组件函数（即使显式写了 `import React, { useState }` 也不冲突）
    // eslint-disable-next-line no-new-func
    const factory = new Function('__msReact', '__msRequire', code) as (
      r: typeof React,
      rq: typeof mockReq,
    ) => unknown;
    const Comp = factory(React, mockReq);
    expect(typeof Comp).toBe('function');
  });

  it('解析 Vue 3 <script setup lang="ts"> + <template> + <style> 并提取全部响应绑定', () => {
    const sampleVue = `
<script setup lang="ts">
import { ref, computed } from 'vue';
import { Button, Card } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';

interface Row { id: number; name: string }
const count = ref<number>(1);
const rows = ref<Row[]>([{ id: 1, name: '节点 A' }]);
const doubled = computed(() => count.value * 2);

function inc(step: number = 1): void {
  count.value += step;
}
</script>

<template>
  <Card><Button @click="inc()">{{ doubled }}</Button></Card>
</template>

<style scoped>
.demo { padding: 8px; }
</style>
`;

    const parsed = parseVueSfc(sampleVue);
    expect(parsed.isOptionsApi).toBe(false);
    expect(parsed.template).toContain('<Card>');
    expect(parsed.styles).toContain('.demo');
    expect(parsed.scriptSetupCode).not.toContain('interface Row');
    expect(parsed.bindings).toEqual(expect.arrayContaining(['count', 'rows', 'doubled', 'inc']));
  });

  it('解析 Web Components 片段并剥离 import / registerAll()', () => {
    const sampleWc = `
<style>.box { padding: 12px; }</style>
<script type="module">
import { registerAll } from '@magic-scope/wc';
import '@magic-scope/wc/styles.css';
registerAll();
document.querySelector('ms-button')?.addEventListener('click', () => {});
</script>
<main class="box"><ms-card><ms-button>点我</ms-button></ms-card></main>
`;
    const parsed = parseWebComponentSnippet(sampleWc);
    expect(parsed.html).toContain('<ms-card>');
    expect(parsed.styles).toContain('.box');
    expect(parsed.script).not.toContain('registerAll');
    expect(parsed.script).toContain('addEventListener');
  });
});

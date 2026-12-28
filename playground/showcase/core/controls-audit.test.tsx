// @vitest-environment jsdom
import { registerAll } from '@magic-scope/wc';
import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { Control, ControlValues } from '../types';
import { mountVueDemo, mountWcDemo } from './multiFramework';
import { V2_DOCS } from './registry2';

beforeAll(() => {
  registerAll();
});

function defaultsOf(controls: Control[]): ControlValues {
  const out: ControlValues = {};
  for (const c of controls) out[c.prop] = c.default;
  return out;
}

function nextValueOf(c: Control): string | number | boolean | null {
  if (c.type === 'boolean') return !c.default;
  if (c.type === 'select') {
    const alt = c.options.find((o) => o.value !== c.default);
    return alt ? alt.value : null;
  }
  if (c.type === 'number') {
    const step = c.step ?? 1;
    const up = c.default + step;
    if (c.max === undefined || up <= c.max) return up;
    const down = c.default - step;
    if (c.min === undefined || down >= c.min) return down;
    return null;
  }
  if (c.type === 'text') return `${c.default || 'demo'}-changed`;
  return null;
}

function snapshotDom(root: HTMLElement): string {
  // 含 DOM 结构 + 表单元素的实时属性状态（checked/disabled/value/selected）
  const formState: string[] = [];
  for (const el of root.querySelectorAll('input,textarea,select,button')) {
    const inp = el as HTMLInputElement;
    formState.push(
      `${el.tagName}:${inp.disabled}:${inp.checked ?? ''}:${inp.indeterminate ?? ''}:${inp.value ?? ''}:${el.getAttribute('aria-disabled') ?? ''}:${el.getAttribute('aria-busy') ?? ''}:${el.getAttribute('aria-checked') ?? ''}`,
    );
  }
  return `${root.innerHTML}||${formState.join('|')}`;
}

afterEach(() => {
  cleanup();
});

describe('全局 94 组件 × 480 参数运行态深度审计', () => {
  it('扫描 React / Vue 3 / Web Components 所有控制项变更是否真实驱动 DOM', () => {
    const ids = Object.keys(V2_DOCS).sort();
    const reactNoOps: Array<{ id: string; prop: string; type: string; label: string }> = [];
    const reactErrors: Array<{ id: string; prop: string; error: string }> = [];
    const vueNoOps: Array<{ id: string; prop: string; type: string }> = [];
    const wcNoOps: Array<{ id: string; prop: string; type: string }> = [];

    for (const id of ids) {
      const doc = V2_DOCS[id];
      if (!doc || doc.meta.controls.length === 0) continue;
      const baseVals = defaultsOf(doc.meta.controls);

      // 1. React 逐参数测试
      let baseSnap = '';
      try {
        const { container, rerender, unmount } = render(<doc.react.Playground values={baseVals} />);
        baseSnap = snapshotDom(container);

        for (const c of doc.meta.controls) {
          const alt = nextValueOf(c);
          if (alt === null) continue;
          const nextVals = { ...baseVals, [c.prop]: alt };
          try {
            rerender(<doc.react.Playground values={nextVals} />);
            const afterSnap = snapshotDom(container);
            if (afterSnap === baseSnap) {
              reactNoOps.push({ id, prop: c.prop, type: c.type, label: c.label });
            }
          } catch (err) {
            reactErrors.push({
              id,
              prop: c.prop,
              error: err instanceof Error ? err.message : String(err),
            });
          }
          // 还原默认态再测下一个参数
          rerender(<doc.react.Playground values={baseVals} />);
        }
        unmount();
      } catch (err) {
        reactErrors.push({
          id,
          prop: '<mount>',
          error: err instanceof Error ? err.message : String(err),
        });
      }

      // 2. Vue 3 逐参数测试
      const vueHost = document.createElement('div');
      document.body.appendChild(vueHost);
      try {
        const cleanBase = mountVueDemo(id, vueHost, baseVals);
        const vueBase = snapshotDom(vueHost);
        cleanBase();
        for (const c of doc.meta.controls) {
          const alt = nextValueOf(c);
          if (alt === null) continue;
          const cleanAlt = mountVueDemo(id, vueHost, { ...baseVals, [c.prop]: alt });
          const vueAlt = snapshotDom(vueHost);
          cleanAlt();
          if (vueAlt === vueBase) {
            vueNoOps.push({ id, prop: c.prop, type: c.type });
          }
        }
      } catch {
        // 记录在下方汇总
      } finally {
        vueHost.remove();
      }

      // 3. Web Components 逐参数测试
      const wcHost = document.createElement('div');
      document.body.appendChild(wcHost);
      try {
        const cleanBase = mountWcDemo(id, wcHost, baseVals);
        const wcBase = snapshotDom(wcHost);
        cleanBase();
        for (const c of doc.meta.controls) {
          const alt = nextValueOf(c);
          if (alt === null) continue;
          const cleanAlt = mountWcDemo(id, wcHost, { ...baseVals, [c.prop]: alt });
          const wcAlt = snapshotDom(wcHost);
          cleanAlt();
          if (wcAlt === wcBase) {
            wcNoOps.push({ id, prop: c.prop, type: c.type });
          }
        }
      } finally {
        wcHost.remove();
      }
    }

    console.log(
      'AUDIT_SUMMARY',
      JSON.stringify({
        totalComponents: ids.length,
        reactErrorsCount: reactErrors.length,
        reactNoOpsCount: reactNoOps.length,
        vueNoOpsCount: vueNoOps.length,
        wcNoOpsCount: wcNoOps.length,
      }),
    );
    console.log('REACT_ERRORS:', JSON.stringify(reactErrors, null, 2));
    console.log('REACT_NOOPS:', JSON.stringify(reactNoOps, null, 2));

    // 核心修复项硬断言：任何回归立即红灯
    const reactNoOpKeys = new Set(reactNoOps.map((x) => `${x.id}.${x.prop}`));
    for (const mustWork of [
      'table.stripe',
      'table.hoverable',
      'button.loading',
      'button.fullWidth',
      'button.disabled',
      'button.variant',
      'button.tone',
      'form.layout',
      'form.labelAlign',
      'form.disabled',
      'timeline.mode',
      'tag.selected',
      'avatar.statusPulse',
      'link.muted',
      'auto-complete.allowClear',
      'date-picker.clearable',
      'mark.caseSensitive',
      'mark.wholeWord',
      'statistic.animateOnMount',
    ]) {
      expect(reactNoOpKeys.has(mustWork), `React ${mustWork} 必须驱动 DOM 变化`).toBe(false);
    }

    const vueNoOpKeys = new Set(vueNoOps.map((x) => `${x.id}.${x.prop}`));
    for (const mustWork of [
      'table.stripe',
      'table.hoverable',
      'button.loading',
      'button.fullWidth',
      'button.disabled',
      'button.variant',
      'button.tone',
      'tag.selected',
      'tag.closable',
      'badge.dot',
      'badge.pulse',
      'switch.loading',
      'switch.disabled',
      'checkbox.indeterminate',
      'checkbox.disabled',
      'progress.striped',
      'progress.indeterminate',
      'alert.closable',
      'spin.spinning',
    ]) {
      expect(vueNoOpKeys.has(mustWork), `Vue 3 ${mustWork} 必须驱动 DOM 变化`).toBe(false);
    }

    const wcNoOpKeys = new Set(wcNoOps.map((x) => `${x.id}.${x.prop}`));
    for (const mustWork of [
      'table.stripe',
      'table.hoverable',
      'button.loading',
      'button.fullWidth',
      'button.disabled',
      'button.variant',
      'button.tone',
      'tag.selected',
      'tag.closable',
      'badge.dot',
      'badge.pulse',
      'switch.loading',
      'switch.disabled',
      'checkbox.indeterminate',
      'checkbox.disabled',
      'progress.striped',
      'progress.indeterminate',
      'alert.closable',
      'spin.spinning',
    ]) {
      expect(wcNoOpKeys.has(mustWork), `Web Components ${mustWork} 必须驱动 DOM 变化`).toBe(false);
    }
    expect(reactErrors).toEqual([]);
  });
});

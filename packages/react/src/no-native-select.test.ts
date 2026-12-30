import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = join(import.meta.dirname, '../../..');
const SCAN_ROOTS = [
  'playground/showcase',
  'apps/demo',
  'apps/shop',
  'packages/react/src',
  'packages/vue/src',
  'packages/wc/src',
];

const SOURCE_EXTS = new Set(['.ts', '.tsx', '.js', '.jsx']);
const IGNORED_DIRS = new Set(['node_modules', 'dist', 'generated', '.vitepress']);

function walkSourceFiles(dir: string, out: string[] = []): string[] {
  if (!existsSync(dir)) return out;
  for (const ent of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, ent.name);
    if (ent.isDirectory()) {
      if (!IGNORED_DIRS.has(ent.name)) walkSourceFiles(full, out);
    } else if (
      SOURCE_EXTS.has(extname(ent.name)) &&
      !ent.name.includes('.test.') &&
      !ent.name.includes('.spec.')
    ) {
      out.push(full);
    }
  }
  return out;
}

describe('Dogfooding Guard — 禁止在组件库与展示站使用浏览器原生 <select> / 原生日期取色弹层', () => {
  const files = SCAN_ROOTS.flatMap((r) => walkSourceFiles(join(ROOT, r)));

  it('全仓库零原生 <select>（必须统一复用自研 Select / <ms-select>）', () => {
    const violations: string[] = [];
    const nativeSelectRe =
      /<select\b|(?:h|hEl|createElement)\(\s*['"]select['"]|\bnew\s+HTMLSelectElement/;
    for (const file of files) {
      const rel = relative(ROOT, file);
      // 跳过纯文案指南与代码生成模板字符串文件
      if (rel.includes('playground/showcase/core/')) continue;
      const lines = readFileSync(file, 'utf8').split('\n');
      lines.forEach((line, idx) => {
        if (nativeSelectRe.test(line)) {
          violations.push(`${rel}:${idx + 1}: ${line.trim()}`);
        }
      });
    }
    expect(violations).toEqual([]);
  });

  it('业务展示站、演示应用与复合/浏览器模块零原生 type="color"/"range"/"date"/"time"', () => {
    const violations: string[] = [];
    // 基础原语自身允许使用隐藏或 appearance:none 的原生 input（如 Slider、Checkbox、Switch、Radio）
    const primitiveAllowlist = [
      'packages/react/src/components/Slider/',
      'packages/react/src/components/Checkbox/',
      'packages/react/src/components/Switch/',
      'packages/react/src/components/Radio/',
      'packages/vue/src/components/inputs.ts',
      'packages/wc/src/components/inputs.ts',
      'playground/showcase/core/',
    ];
    const nativeControlRe =
      /type\s*[:=]\s*['"](?:color|range|date|time|datetime-local|checkbox|radio)['"]/;
    for (const file of files) {
      const rel = relative(ROOT, file);
      if (primitiveAllowlist.some((prefix) => rel.startsWith(prefix))) continue;
      const lines = readFileSync(file, 'utf8').split('\n');
      lines.forEach((line, idx) => {
        // 忽略静态类型字段定义（如 schema field `{ type: 'date' }`）
        if (/^\s*type\s*:\s*['"](?:date|checkbox|radio|color|range)['"],?\s*$/.test(line)) {
          // 仅当同一文件前 3 行出现 h('input' / hEl('input' / <input 才判定为 DOM 原生输入
          const prev = lines.slice(Math.max(0, idx - 3), idx + 1).join(' ');
          if (!/<input\b|(?:h|hEl)\(\s*['"]input['"]/.test(prev)) return;
        }
        if (nativeControlRe.test(line)) {
          const ctx = lines.slice(Math.max(0, idx - 2), idx + 1).join(' ');
          if (/<input\b|(?:h|hEl)\(\s*['"]input['"]/.test(ctx)) {
            violations.push(`${rel}:${idx + 1}: ${line.trim()}`);
          }
        }
      });
    }
    expect(violations).toEqual([]);
  });
});

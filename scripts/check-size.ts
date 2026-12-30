/**
 * 包体积守卫 —— 测关键产物的 gzip 体积,超阈值即失败。
 * 防异常膨胀(误打包 sourcemap / 依赖、CSS 失控);阈值留了增长余量(组件会持续增多),
 * 仅拦截暴涨。零依赖(node:zlib)。用法:pnpm size(需先 pnpm build)。
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const ROOT = join(import.meta.dirname, '..');

// 注:react 阈值随组件数增长分次上调(v1 54 组件 → v2 持续新增 Form/DatePicker/Tree/…)。
// barrel 是全量入口,库本身 tree-shakeable(sideEffects 已标),用户按需 import 远小于此;
// 阈值留余量给后续组件增长,仅拦截「误打包依赖 / CSS 失控」级别的暴涨(那会是 100KB+ 量级)。
const CHECKS = [
  { label: '@magic-scope/tokens  index.js', file: 'packages/tokens/dist/index.js', limitKb: 3 },
  { label: '@magic-scope/icons   index.cjs', file: 'packages/icons/dist/index.cjs', limitKb: 18 },
  { label: '@magic-scope/browser index.js', file: 'packages/browser/dist/index.js', limitKb: 24 },
  { label: '@magic-scope/server  index.js', file: 'packages/server/dist/index.js', limitKb: 22 },
  { label: '@magic-scope/mcp     index.js', file: 'packages/mcp/dist/index.js', limitKb: 30 },
  { label: '@magic-scope/react   index.js', file: 'packages/react/dist/index.js', limitKb: 245 },
  { label: '@magic-scope/react   styles.css', file: 'packages/react/dist/styles.css', limitKb: 98 },
  { label: '@magic-scope/vue     index.js', file: 'packages/vue/dist/index.js', limitKb: 72 },
  { label: '@magic-scope/wc      index.js', file: 'packages/wc/dist/index.js', limitKb: 72 },
  {
    label: '@magic-scope/tokens  arcane.css',
    file: 'packages/tokens/dist/css/arcane.css',
    limitKb: 4,
  },
];

let failed = false;
for (const c of CHECKS) {
  const gz = gzipSync(readFileSync(join(ROOT, c.file))).length / 1024;
  const ok = gz <= c.limitKb;
  if (!ok) {
    failed = true;
  }
  console.log(`${ok ? '✓' : '✗'} ${c.label}: ${gz.toFixed(1)}KB gz (上限 ${c.limitKb}KB)`);
}

if (failed) {
  console.error(
    '\n✗ 体积超限。若为合理增长,调高 scripts/check-size.ts 的 limitKb;否则排查膨胀源。',
  );
  process.exit(1);
}
console.log('\n✓ 体积守卫通过');

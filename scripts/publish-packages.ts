import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

/**
 * 拓扑序发布脚本：规避 @changesets/cli@2.31 + pnpm@11 在处理 `pnpm publish --json`
 * 错误对象时因 `json.error.summary` 为空抛出 TypeError 吞掉真实报错的问题，
 * 并保持与 changesets/action@v1 的 tag / Release 协议 100% 兼容。
 */
const ORDER = [
  'tokens',
  'styles',
  'icons',
  'core',
  'browser',
  'mcp',
  'server',
  'react',
  'vue',
  'wc',
] as const;

interface PkgJson {
  name: string;
  version: string;
  private?: boolean;
}

async function isPublished(name: string, version: string): Promise<boolean> {
  const url = `https://registry.npmjs.org/${encodeURIComponent(name)}`;
  try {
    const res = await fetch(url, { headers: { Accept: 'application/vnd.npm.install-v1+json' } });
    if (res.status === 404) return false;
    if (!res.ok) return false;
    const data = (await res.json()) as { versions?: Record<string, unknown> };
    return Boolean(data.versions && Object.hasOwn(data.versions, version));
  } catch {
    return false;
  }
}

async function main(): Promise<void> {
  const root = process.cwd();
  const useProvenance =
    process.env.GITHUB_ACTIONS === 'true' && process.env.NPM_CONFIG_PROVENANCE === 'true';

  const publishedNow: Array<{ name: string; version: string }> = [];
  const failed: Array<{ name: string; version: string }> = [];

  for (const dir of ORDER) {
    const pkgDir = path.join(root, 'packages', dir);
    const pkgPath = path.join(pkgDir, 'package.json');
    if (!fs.existsSync(pkgPath)) continue;

    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as PkgJson;
    if (pkg.private) continue;

    if (await isPublished(pkg.name, pkg.version)) {
      console.log(`⏭  ${pkg.name}@${pkg.version} 已在 npm 存在，跳过`);
      continue;
    }

    const args = ['publish', '--access', 'public', '--no-git-checks'];
    if (useProvenance) args.push('--provenance');

    console.log(`\n📦 Publishing ${pkg.name}@${pkg.version} ...`);
    const result = spawnSync('pnpm', args, {
      cwd: pkgDir,
      stdio: 'inherit',
      env: process.env,
    });

    if (result.status === 0) {
      publishedNow.push({ name: pkg.name, version: pkg.version });
      console.log(`✓ Published ${pkg.name}@${pkg.version}`);
    } else {
      failed.push({ name: pkg.name, version: pkg.version });
      console.error(`✗ Failed to publish ${pkg.name}@${pkg.version} (exit ${result.status})`);
      break;
    }
  }

  if (publishedNow.length > 0) {
    try {
      execFileSync('pnpm', ['exec', 'changeset', 'tag'], {
        cwd: root,
        stdio: 'inherit',
        env: process.env,
      });
    } catch {
      // tag 已存在时忽略，避免阻断已发布包的结果输出
    }
    for (const item of publishedNow) {
      console.log(`🦋  New tag:  ${item.name}@${item.version}`);
    }
  }

  if (failed.length > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

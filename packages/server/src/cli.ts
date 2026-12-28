#!/usr/bin/env node
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadLocalEnvFile } from './ai';
import { createMagicScopeServer } from './handler';

/**
 * `@magic-scope/server` 生产单进程启动入口：
 * - 自动按优先级加载环境变量文件（进程环境变量 > .env.production > .env.local > .env）
 * - 同时托管前端静态产物（MS_STATIC_DIR）与 `/api/ms/*` 配套后端 + MCP + AI 编排中转
 * - 内置优雅停机（SIGINT / SIGTERM），启动摘要绝不打印任何 API Key
 */

const cwd = process.cwd();
loadLocalEnvFile(resolve(cwd, '.env.production'));
loadLocalEnvFile(resolve(cwd, '.env.local'));
loadLocalEnvFile(resolve(cwd, '.env'));

const host = process.env.HOST || '0.0.0.0';
const port = Number(process.env.PORT || 8080);
const defaultStatic = resolve(cwd, 'playground/showcase/dist');
const staticDir =
  process.env.MS_STATIC_DIR || (existsSync(defaultStatic) ? defaultStatic : undefined);
const dataDir = process.env.MS_DATA_DIR || resolve(cwd, '.magic-scope-data');

const { server, backend } = createMagicScopeServer({
  staticDir,
  dataDir,
});

server.listen(port, host, () => {
  const aiConfigured = Boolean(process.env.MS_AI_API_KEY && process.env.MS_AI_BASE_URL);
  const hasFallback = Boolean(
    process.env.MS_AI_FALLBACK_API_KEY && process.env.MS_AI_FALLBACK_BASE_URL,
  );
  const summary = [
    `[magic-scope/server] listening on http://${host}:${port}`,
    `  staticDir : ${staticDir ?? '(API-only mode)'}`,
    `  dataDir   : ${dataDir}`,
    `  aiChannel : ${aiConfigured ? `configured (model=${process.env.MS_AI_MODEL || 'default'}, fallback=${hasFallback ? 'yes' : 'no'})` : 'unconfigured (local MCP engine only)'}`,
    `  guardrails: rate=${process.env.MS_AI_RATE_LIMIT_PER_MIN || 8}/min/ip, ipDaily=${process.env.MS_AI_IP_DAILY_LIMIT || 30}/day, siteDaily=${process.env.MS_AI_DAILY_MAX_CALLS || 200} calls / ${process.env.MS_AI_DAILY_TOKEN_BUDGET || 150000} tokens`,
  ];
  console.log(summary.join('\n'));
});

const shutdown = (signal: string) => {
  console.log(`\n[magic-scope/server] received ${signal}, shutting down gracefully...`);
  backend.close();
  server.close(() => {
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 5000).unref();
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

import { createReadStream, existsSync, statSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { extname, resolve, sep } from 'node:path';

/**
 * 零依赖生产级 SPA 静态资源托管器：
 * - 严格路径穿越防护（拒绝 `..` 与符号逃逸到 staticDir 外）
 * - 构建哈希资产（/assets/*）启用一年不可变缓存，index.html 禁用强缓存确保发版立即生效
 * - 仅响应 GET / HEAD，未命中实体文件时自动回退至 index.html 支持前端路由
 */

const MIME_MAP: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.wasm': 'application/wasm',
  '.txt': 'text/plain; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
};

export function createStaticSpaMiddleware(staticDir: string) {
  const rootDir = resolve(staticDir);
  const rootPrefix = rootDir.endsWith(sep) ? rootDir : `${rootDir}${sep}`;
  const indexHtml = resolve(rootDir, 'index.html');

  const safeResolve = (pathname: string): string | null => {
    let decoded = '/';
    try {
      decoded = decodeURIComponent(pathname);
    } catch {
      return null;
    }
    const cleanRel = decoded.replace(/^\/+/, '');
    const full = resolve(rootDir, cleanRel);
    if (full !== rootDir && !full.startsWith(rootPrefix)) {
      return null;
    }
    return full;
  };

  const streamFile = (
    req: IncomingMessage,
    res: ServerResponse,
    filePath: string,
    isImmutableAsset: boolean,
  ) => {
    const ext = extname(filePath).toLowerCase();
    const contentType = MIME_MAP[ext] ?? 'application/octet-stream';
    const stat = statSync(filePath);
    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': stat.size,
      'Cache-Control': isImmutableAsset
        ? 'public, max-age=31536000, immutable'
        : ext === '.html'
          ? 'no-cache, must-revalidate'
          : 'public, max-age=3600',
    });
    if ((req.method ?? 'GET').toUpperCase() === 'HEAD') {
      res.end();
      return;
    }
    createReadStream(filePath).pipe(res);
  };

  return (req: IncomingMessage, res: ServerResponse): boolean => {
    const method = (req.method ?? 'GET').toUpperCase();
    if (method !== 'GET' && method !== 'HEAD') {
      return false;
    }
    const rawPath = (req.url ?? '/').split('?')[0] ?? '/';
    if (rawPath.includes('\0') || /(?:^|\/|\\)(?:\.\.|%2e%2e)(?:$|\/|\\|%2f|%5c)/i.test(rawPath)) {
      res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Bad Request');
      return true;
    }
    const url = new URL(req.url ?? '/', 'http://localhost');
    const resolved = safeResolve(url.pathname);
    if (!resolved) {
      res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Bad Request');
      return true;
    }

    if (existsSync(resolved)) {
      const st = statSync(resolved);
      if (st.isFile()) {
        const isAsset = url.pathname.startsWith('/assets/');
        streamFile(req, res, resolved, isAsset);
        return true;
      }
      if (st.isDirectory()) {
        const dirIndex = resolve(resolved, 'index.html');
        if (existsSync(dirIndex) && statSync(dirIndex).isFile()) {
          streamFile(req, res, dirIndex, false);
          return true;
        }
      }
    }

    // SPA 前端路由回退（仅当不带明确静态后缀时，防止缺失资源误返 HTML）
    if (!extname(url.pathname) && existsSync(indexHtml)) {
      streamFile(req, res, indexHtml, false);
      return true;
    }

    return false;
  };
}

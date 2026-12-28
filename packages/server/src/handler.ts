import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { createMagicScopeMcpEngine } from '@magic-scope/mcp';
import { type AiComposerOptions, createAiComposer } from './ai';
import { createCollabAndFormStore } from './collab';
import { createServerGridEngine, type ServerGridRow } from './grid';
import {
  applyApiAntiScrapeHeaders,
  applySecurityHeaders,
  createSlidingWindowLimiter,
  detectBlockedScraper,
  resolveClientIp,
  verifyAdminAccess,
} from './security';
import { createSseHub } from './sse';
import { createStaticSpaMiddleware } from './static';
import { createUploadStore, type UploadStoreOptions } from './uploads';

export interface MagicScopeHandlerOptions {
  /** 路由前缀，默认 `/api/ms`。 */
  prefix?: string | undefined;
  /** 服务端网格模拟总行数，默认 100,000。 */
  gridTotalRows?: number | undefined;
  /** SSE 服务端遥测广播间隔（毫秒），0 表示关闭定时遥测。 */
  telemetryIntervalMs?: number | undefined;
  /** SSE 最大并发连接数上限（默认 200，防止连接洪泛）。 */
  sseMaxClients?: number | undefined;
  /** 可选本地 JSON 原子落盘目录（启用后协同房间、表单与 AI 日预算账本在重启后自动恢复）。 */
  dataDir?: string | undefined;
  /** 可选 AI 编排与预算熔断配置（默认自动读取环境变量 MS_AI_*）。 */
  ai?: AiComposerOptions | undefined;
  /** 可选分片上传内存防爆与 TTL 配置。 */
  uploads?: UploadStoreOptions | undefined;
  /** 是否处于 Nginx / SLB 反向代理后方并信任 X-Forwarded-For / X-Real-IP（默认读 MS_TRUST_PROXY）。 */
  trustProxy?: boolean | undefined;
  /** 单 IP 每分钟 AI 编排调用上限（默认 8 次，防公网刷爆算力）。 */
  aiRateLimitPerMin?: number | undefined;
  /** 单 IP 每分钟写接口/上传调用上限（默认 120 次）。 */
  apiRateLimitPerMin?: number | undefined;
  /** 单 IP 每分钟 MCP JSON-RPC 查询上限（默认 30 次，防批量扒库）。 */
  mcpRateLimitPerMin?: number | undefined;
  /** 单 IP 每分钟 CSV 数据导出上限（默认 10 次，防批量刷导出）。 */
  exportRateLimitPerMin?: number | undefined;
  /** 是否启用恶意采集/扫描爬虫 UA 拦截（默认 true，可通过 MS_BLOCK_SCRAPERS=false 关闭）。 */
  blockScrapers?: boolean | undefined;
  /** 可选允许跨域的 Origin 白名单（默认读 MS_CORS_ORIGINS，逗号分隔）。 */
  corsOrigins?: readonly string[] | undefined;
  /** 管理员免限口令（默认读 MS_AI_ADMIN_TOKEN；携带 X-MS-Admin-Token 校验通过后完全不限量）。 */
  adminToken?: string | undefined;
  /** 可选管理员免限 IP 白名单（默认读 MS_AI_ADMIN_IPS，逗号分隔，如公司出口 IP）。 */
  adminIps?: readonly string[] | undefined;
}

export interface MagicScopeServerOptions extends MagicScopeHandlerOptions {
  /** 可选前端静态构建产物目录（如 playground/showcase/dist），启用后单进程托管全站 + API。 */
  staticDir?: string | undefined;
}

export interface MagicScopeBackend {
  /** 可直接挂载于 Node http.createServer 或 Vite server.middlewares 的标准处理函数。 */
  handle(req: IncomingMessage, res: ServerResponse, next?: () => void): void;
  close(): void;
}

function parseIntEnv(key: string, fallback: number): number {
  const raw = process.env[key];
  if (!raw) return fallback;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
}

function sendJson(
  res: ServerResponse,
  status: number,
  body: unknown,
  extraHeaders?: Record<string, string>,
): void {
  const raw = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(raw);
}

class PayloadTooLargeError extends Error {
  constructor() {
    super('请求体超过上限');
  }
}

function readBodyBuffer(req: IncomingMessage, maxBytes = 8 * 1024 * 1024): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const parts: Buffer[] = [];
    let total = 0;
    let failed = false;
    req.on('data', (chunk: Buffer) => {
      if (failed) return;
      total += chunk.byteLength;
      if (total > maxBytes) {
        failed = true;
        reject(new PayloadTooLargeError());
        return;
      }
      parts.push(chunk);
    });
    req.on('end', () => {
      if (!failed) resolve(Buffer.concat(parts));
    });
    req.on('error', (err) => {
      if (!failed) reject(err);
    });
  });
}

async function readJsonBody<T>(req: IncomingMessage, maxBytes = 1024 * 1024): Promise<T> {
  const buf = await readBodyBuffer(req, maxBytes);
  if (buf.byteLength === 0) return {} as T;
  return JSON.parse(buf.toString('utf8')) as T;
}

/**
 * 创建可嵌入任意 Node HTTP / Vite / 独立生产服务的 `@magic-scope/server` 配套后端处理器。
 */
export function createMagicScopeHandler(options: MagicScopeHandlerOptions = {}): MagicScopeBackend {
  const prefix = (options.prefix ?? '/api/ms').replace(/\/$/, '');
  const trustProxy =
    options.trustProxy ??
    (process.env.MS_TRUST_PROXY === 'true' || process.env.MS_TRUST_PROXY === '1');
  const aiRateLimitPerMin = options.aiRateLimitPerMin ?? parseIntEnv('MS_AI_RATE_LIMIT_PER_MIN', 8);
  const apiRateLimitPerMin =
    options.apiRateLimitPerMin ?? parseIntEnv('MS_API_RATE_LIMIT_PER_MIN', 120);
  const mcpRateLimitPerMin =
    options.mcpRateLimitPerMin ?? parseIntEnv('MS_MCP_RATE_LIMIT_PER_MIN', 30);
  const exportRateLimitPerMin =
    options.exportRateLimitPerMin ?? parseIntEnv('MS_EXPORT_RATE_LIMIT_PER_MIN', 10);
  const blockScrapers = options.blockScrapers ?? process.env.MS_BLOCK_SCRAPERS !== 'false';
  const sseMaxClients = options.sseMaxClients ?? parseIntEnv('MS_SSE_MAX_CLIENTS', 200);
  const corsOrigins =
    options.corsOrigins ??
    (process.env.MS_CORS_ORIGINS
      ? process.env.MS_CORS_ORIGINS.split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : undefined);
  const adminToken = options.adminToken ?? process.env.MS_AI_ADMIN_TOKEN;
  const adminIps =
    options.adminIps ??
    (process.env.MS_AI_ADMIN_IPS
      ? process.env.MS_AI_ADMIN_IPS.split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : undefined);

  const sse = createSseHub({
    telemetryIntervalMs: options.telemetryIntervalMs,
    maxClients: sseMaxClients,
  });
  const uploads = createUploadStore({
    maxFileBytes: parseIntEnv('MS_UPLOAD_MAX_FILE_MB', 50) * 1024 * 1024,
    maxTotalMemoryBytes: parseIntEnv('MS_UPLOAD_MAX_MEM_MB', 128) * 1024 * 1024,
    sessionTtlMs: parseIntEnv('MS_UPLOAD_TTL_MIN', 15) * 60 * 1000,
    ...options.uploads,
  });
  const grid = createServerGridEngine(options.gridTotalRows ?? 100_000);
  const store = createCollabAndFormStore(options.dataDir);
  const mcp = createMagicScopeMcpEngine();
  const ai = createAiComposer({
    dataDir: options.dataDir,
    ...options.ai,
  });
  const aiLimiter = createSlidingWindowLimiter({
    maxRequests: aiRateLimitPerMin,
    windowMs: 60_000,
  });
  const apiLimiter = createSlidingWindowLimiter({
    maxRequests: apiRateLimitPerMin,
    windowMs: 60_000,
  });
  const mcpLimiter = createSlidingWindowLimiter({
    maxRequests: mcpRateLimitPerMin,
    windowMs: 60_000,
  });
  const exportLimiter = createSlidingWindowLimiter({
    maxRequests: exportRateLimitPerMin,
    windowMs: 60_000,
  });
  const adminVerifyLimiter = createSlidingWindowLimiter({
    maxRequests: 6,
    windowMs: 60_000,
  });
  const startedAt = Date.now();

  const dispatch = async (req: IncomingMessage, res: ServerResponse, subPath: string, url: URL) => {
    const method = (req.method ?? 'GET').toUpperCase();
    applySecurityHeaders(req, res, corsOrigins);
    applyApiAntiScrapeHeaders(res);

    if (blockScrapers) {
      const scrape = detectBlockedScraper(req, subPath);
      if (scrape.blocked) {
        sendJson(res, 403, { error: scrape.reason ?? 'Forbidden' });
        return;
      }
    }

    if (method === 'OPTIONS' && subPath !== '/mcp') {
      res.writeHead(204);
      res.end();
      return;
    }

    const clientIp = resolveClientIp(req, trustProxy);

    // 1. 健康探针与能力/风控遥测声明（不含任何密钥）
    if (method === 'GET' && subPath === '/health') {
      const aiTel = ai.getTelemetry();
      sendJson(res, 200, {
        ok: true,
        service: '@magic-scope/server',
        version: '0.1.0',
        startedAt,
        sseClients: sse.getClientCount(),
        capabilities: [
          'chunk-upload',
          'sha256-dedup',
          'sse-realtime',
          'server-grid-100k',
          'forms-store',
          'mcp-jsonrpc-http',
          'ai-blueprint',
          'production-guardrails',
        ],
        aiProviderConfigured: aiTel.configured,
        ai: aiTel,
        security: {
          trustProxy,
          publicAiMode: aiTel.publicMode,
          aiRateLimitPerMin,
          apiRateLimitPerMin,
          mcpRateLimitPerMin,
          exportRateLimitPerMin,
          sseMaxClients: sse.getMaxClients(),
          ssrfGuardEnabled: true,
          antiScrapeEnabled: blockScrapers,
          adminBypassConfigured: Boolean(adminToken?.trim() || (adminIps && adminIps.length > 0)),
        },
        uploads: uploads.getStats(),
      });
      return;
    }

    // 2. SSE 实时推送与多端协同流（含并发上限保护）
    if (method === 'GET' && subPath === '/events') {
      const client = sse.attach(res);
      if (!client) {
        sendJson(res, 503, { error: '实时推送通道并发连接已达上限，请稍后重试' });
      }
      return;
    }

    // 对写操作与高消耗端点执行通用 IP 频控
    if (method !== 'GET' && method !== 'HEAD' && subPath !== '/ai/compose') {
      const apiRl = apiLimiter.consume(clientIp);
      if (!apiRl.allowed) {
        sendJson(
          res,
          429,
          {
            error: `请求过于频繁，请在 ${apiRl.retryAfterSec} 秒后重试`,
            retryAfterSec: apiRl.retryAfterSec,
          },
          { 'Retry-After': String(apiRl.retryAfterSec) },
        );
        return;
      }
    }

    // 3. 大文件分片上传 / 秒传 / 断点续传 / 内存防爆保护
    if (method === 'GET' && subPath === '/uploads') {
      sendJson(res, 200, { items: uploads.listCompleted(), stats: uploads.getStats() });
      return;
    }
    const delUploadMatch = subPath.match(/^\/uploads\/([a-fA-F0-9]{16,64})$/);
    if (method === 'DELETE' && delUploadMatch?.[1]) {
      const removed = uploads.removeByHash(delUploadMatch[1]);
      sendJson(res, 200, { ok: true, removed });
      return;
    }
    if (method === 'POST' && subPath === '/uploads/init') {
      const body = await readJsonBody<{
        filename?: string;
        size?: number;
        sha256?: string;
        totalChunks?: number;
        mimeType?: string;
      }>(req);
      const init = uploads.init({
        filename: body.filename || 'untitled.bin',
        size: Number(body.size ?? 0),
        sha256: String(body.sha256 ?? ''),
        totalChunks: Number(body.totalChunks ?? 1),
        mimeType: body.mimeType,
      });
      if (init.ok === false) {
        sendJson(res, init.status, { error: init.error });
        return;
      }
      if (init.instant && init.record) {
        sse.broadcast('upload', { type: 'instant', record: init.record });
      }
      sendJson(res, 200, init);
      return;
    }
    const chunkMatch = subPath.match(/^\/uploads\/([^/]+)\/chunk\/(\d+)$/);
    if (method === 'PUT' && chunkMatch?.[1] && chunkMatch[2]) {
      const buf = await readBodyBuffer(req, 8 * 1024 * 1024);
      const resInfo = uploads.putChunk(chunkMatch[1], Number(chunkMatch[2]), buf);
      if (!resInfo.ok) {
        sendJson(res, resInfo.status, { error: resInfo.error });
        return;
      }
      sendJson(res, 200, { received: resInfo.received, total: resInfo.total });
      return;
    }
    const completeMatch = subPath.match(/^\/uploads\/([^/]+)\/complete$/);
    if (method === 'POST' && completeMatch?.[1]) {
      const result = uploads.complete(completeMatch[1]);
      if (!result.ok) {
        sendJson(res, 400, { error: result.error });
        return;
      }
      sse.broadcast('upload', { type: 'completed', record: result.record });
      sendJson(res, 200, result.record);
      return;
    }

    // 4. 服务端十万级数据网格按需查询与 CSV 导出（导出附带专项防刷限流）
    if (method === 'GET' && subPath === '/grid/export.csv') {
      const expRl = exportLimiter.consume(clientIp);
      if (!expRl.allowed) {
        sendJson(
          res,
          429,
          { error: `导出过于频繁，请在 ${expRl.retryAfterSec} 秒后再试` },
          { 'Retry-After': String(expRl.retryAfterSec) },
        );
        return;
      }
      const csv = grid.exportCsv({ q: url.searchParams.get('q') ?? undefined }, 2000);
      res.writeHead(200, {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="magic-scope-grid-export.csv"',
        'Cache-Control': 'no-store',
      });
      res.end(csv);
      return;
    }
    if (method === 'GET' && subPath === '/grid/query') {
      const sortKey = url.searchParams.get('sortKey') as keyof ServerGridRow | null;
      const sortDir = url.searchParams.get('sortDir') === 'desc' ? 'desc' : 'asc';
      const result = grid.query({
        q: url.searchParams.get('q') ?? undefined,
        sortKey: sortKey || undefined,
        sortDir,
        offset: Number(url.searchParams.get('offset') ?? 0),
        limit: Number(url.searchParams.get('limit') ?? 50),
      });
      sendJson(res, 200, result);
      return;
    }

    // 5. 多端实时协同房间
    const collabMatch = subPath.match(/^\/collab\/([^/]+)$/);
    if (collabMatch?.[1]) {
      const roomId = decodeURIComponent(collabMatch[1]);
      if (method === 'GET') {
        sendJson(res, 200, store.getRoom(roomId));
        return;
      }
      if (method === 'POST') {
        const body = await readJsonBody<{ patch?: Record<string, unknown>; actor?: string }>(req);
        const next = store.patchRoom(roomId, body.patch ?? {}, body.actor ?? 'client');
        sse.broadcast('collab', next);
        sendJson(res, 200, next);
        return;
      }
    }

    // 6. 表单设计器持久化与提交收集
    if (method === 'GET' && subPath === '/forms') {
      sendJson(res, 200, {
        forms: store.listForms(),
        submissions: store.listSubmissions(),
      });
      return;
    }
    if (method === 'POST' && subPath === '/forms') {
      const body = await readJsonBody<{
        id?: string;
        title?: string;
        fields?: Array<Record<string, unknown>>;
      }>(req);
      const saved = store.saveForm({
        id: body.id,
        title: body.title ?? '自定义表单',
        fields: body.fields ?? [],
      });
      sse.broadcast('form', { type: 'saved', form: saved });
      sendJson(res, 200, saved);
      return;
    }
    const subMatch = subPath.match(/^\/forms\/([^/]+)\/submit$/);
    if (method === 'POST' && subMatch?.[1]) {
      const body = await readJsonBody<{ values?: Record<string, unknown> }>(req);
      const rec = store.submitForm(decodeURIComponent(subMatch[1]), body.values ?? {});
      sse.broadcast('form', { type: 'submitted', submission: rec });
      sendJson(res, 200, rec);
      return;
    }

    // 7. Streamable HTTP MCP (JSON-RPC 2.0) 端点 —— 供任意外部 AI 客户端/浏览器工作台直连
    if (subPath === '/mcp') {
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept');
      if (method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
      }
      if (method === 'GET') {
        sendJson(res, 200, {
          ok: true,
          protocol: 'MCP JSON-RPC 2.0 (Streamable HTTP)',
          serverInfo: mcp.serverInfo,
          protocolVersion: mcp.protocolVersion,
          toolsCount: mcp.listTools().length,
          resourcesCount: mcp.listResources().length,
          promptsCount: mcp.listPrompts().length,
        });
        return;
      }
      if (method === 'POST') {
        const mcpRl = mcpLimiter.consume(clientIp);
        if (!mcpRl.allowed) {
          sendJson(
            res,
            429,
            {
              jsonrpc: '2.0',
              error: {
                code: -32029,
                message: `MCP 调用过于频繁，请在 ${mcpRl.retryAfterSec} 秒后重试`,
              },
            },
            { 'Retry-After': String(mcpRl.retryAfterSec) },
          );
          return;
        }
        const payload = await readJsonBody<unknown>(req);
        const reply = await mcp.handlePayload(payload);
        if (reply === null) {
          res.writeHead(202);
          res.end();
          return;
        }
        sse.broadcast('mcp', {
          method:
            typeof payload === 'object' && payload && 'method' in payload
              ? String((payload as { method?: unknown }).method)
              : 'batch',
          at: Date.now(),
        });
        sendJson(res, 200, reply);
        return;
      }
    }

    // 7.5 管理员免限通行证校验端点（严格 6 次/分防口令暴力破解）
    if (method === 'POST' && subPath === '/admin/verify') {
      const verifyRl = adminVerifyLimiter.consume(clientIp);
      if (!verifyRl.allowed) {
        sendJson(
          res,
          429,
          {
            ok: false,
            isAdmin: false,
            error: `验证尝试过多，请在 ${verifyRl.retryAfterSec} 秒后再试`,
          },
          { 'Retry-After': String(verifyRl.retryAfterSec) },
        );
        return;
      }
      const admin = verifyAdminAccess(req, { adminToken, adminIps, trustProxy });
      if (!admin.isAdmin) {
        sendJson(res, 403, {
          ok: false,
          isAdmin: false,
          error: adminToken?.trim()
            ? '管理员通行口令不正确'
            : '服务端尚未配置 MS_AI_ADMIN_TOKEN（或 MS_AI_ADMIN_IPS）',
        });
        return;
      }
      sendJson(res, 200, {
        ok: true,
        isAdmin: true,
        method: admin.method,
        adminModel: ai.getAdminModel(),
      });
      return;
    }

    // 8. AI 页面编排端点（含管理员免限通道、每分钟 IP 限流、每日 Token/次数预算熔断、BYOK SSRF 防护）
    if (method === 'POST' && subPath === '/ai/compose') {
      const admin = verifyAdminAccess(req, { adminToken, adminIps, trustProxy });
      let aiRl = {
        allowed: true,
        limit: aiRateLimitPerMin,
        remaining: aiRateLimitPerMin,
        retryAfterSec: 0,
      };
      if (!admin.isAdmin) {
        aiRl = aiLimiter.consume(clientIp);
        if (!aiRl.allowed) {
          sendJson(
            res,
            429,
            {
              mode: 'local-mcp-blueprint',
              channel: 'local-mcp',
              errorCode: 'IP_RATE_LIMITED',
              retryAfterSec: aiRl.retryAfterSec,
              notice: `⏳ 为保护公共算力资源，单 IP 每分钟最多调用 ${aiRl.limit} 次 AI 编排，请在 ${aiRl.retryAfterSec} 秒后再试（可先切换纯本地零网络模式继续使用）。`,
              blueprint: null,
            },
            {
              'Retry-After': String(aiRl.retryAfterSec),
              'X-RateLimit-Limit': String(aiRl.limit),
              'X-RateLimit-Remaining': '0',
            },
          );
          return;
        }
      }

      const body = await readJsonBody<{
        requirement?: string;
        framework?: 'react' | 'vue' | 'wc';
        themeFamily?: string;
        scheme?: 'dark' | 'light';
        pageContext?: string;
        override?: { apiKey?: string; baseUrl?: string; model?: string };
      }>(req, 64 * 1024);
      const requirement = String(body.requirement ?? '').trim();
      if (!requirement) {
        sendJson(res, 400, { error: '请提供业务页面需求描述 requirement' });
        return;
      }
      const headerKey =
        typeof req.headers['x-ms-ai-key'] === 'string' ? req.headers['x-ms-ai-key'] : undefined;
      const headerUrl =
        typeof req.headers['x-ms-ai-base-url'] === 'string'
          ? req.headers['x-ms-ai-base-url']
          : undefined;
      const headerModel =
        typeof req.headers['x-ms-ai-model'] === 'string' ? req.headers['x-ms-ai-model'] : undefined;

      const composed = await ai.compose({
        requirement,
        framework: body.framework ?? 'react',
        themeFamily: body.themeFamily,
        scheme: body.scheme,
        pageContext: body.pageContext,
        clientIp,
        isAdmin: admin.isAdmin,
        override:
          body.override ??
          (headerKey && headerUrl
            ? { apiKey: headerKey, baseUrl: headerUrl, model: headerModel }
            : undefined),
      });
      sse.broadcast('ai', {
        mode: composed.mode,
        channel: composed.channel ?? null,
        model: composed.model ?? null,
        unlimitedAdmin: Boolean(composed.unlimitedAdmin),
        quotaExhausted: Boolean(composed.quotaExhausted),
        totalTokens: composed.usage?.totalTokens ?? 0,
        at: Date.now(),
      });
      sendJson(
        res,
        200,
        composed,
        admin.isAdmin
          ? { 'X-MS-Admin-Mode': 'unlimited' }
          : {
              'X-RateLimit-Limit': String(aiRl.limit),
              'X-RateLimit-Remaining': String(aiRl.remaining),
            },
      );
      return;
    }

    sendJson(res, 404, { error: `未知接口：${method} ${subPath}` });
  };

  return {
    handle(req, res, next) {
      const rawUrl = req.url ?? '/';
      if (!rawUrl.startsWith(prefix)) {
        next?.();
        return;
      }
      const url = new URL(rawUrl, 'http://localhost');
      const subPath = url.pathname.slice(prefix.length) || '/';
      void dispatch(req, res, subPath, url).catch((err: unknown) => {
        if (!res.headersSent) {
          if (err instanceof PayloadTooLargeError) {
            sendJson(res, 413, { error: err.message });
            return;
          }
          sendJson(res, 500, { error: err instanceof Error ? err.message : '服务端内部异常' });
        }
      });
    },
    close() {
      sse.closeAll();
      uploads.close();
    },
  };
}

/** 独立启动一个完整的 Node HTTP 生产后端服务（可选同时静态托管前端构建产物与边缘防爬）。 */
export function createMagicScopeServer(options: MagicScopeServerOptions = {}): {
  server: Server;
  backend: MagicScopeBackend;
} {
  const backend = createMagicScopeHandler(options);
  const serveStatic = options.staticDir ? createStaticSpaMiddleware(options.staticDir) : null;
  const blockScrapers = options.blockScrapers ?? process.env.MS_BLOCK_SCRAPERS !== 'false';

  const server = createServer((req, res) => {
    backend.handle(req, res, () => {
      if (blockScrapers) {
        const rawPath = (req.url ?? '/').split('?')[0] ?? '/';
        const scrape = detectBlockedScraper(req, rawPath);
        if (scrape.blocked) {
          applySecurityHeaders(req, res);
          sendJson(res, 403, { error: scrape.reason ?? 'Forbidden' });
          return;
        }
      }
      if (serveStatic) {
        applySecurityHeaders(req, res);
        if (serveStatic(req, res)) return;
      }
      sendJson(res, 404, { error: 'Not Found' });
    });
  });
  return { server, backend };
}

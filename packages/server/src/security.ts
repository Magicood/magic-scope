import { createHash, timingSafeEqual } from 'node:crypto';
import { lookup } from 'node:dns/promises';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { isIP } from 'node:net';
import { join } from 'node:path';

/**
 * 生产安全防护模块（纯零依赖）：
 * 1. 客户端真实 IP 解析（仅在显式开启 trustProxy 时信任反向代理头，防伪造绕过）
 * 2. 有界内存滑动窗口 IP 限流器（防止高频刷爆自有算力或上传接口）
 * 3. 每日 Token 与调用次数预算熔断器（北京时间 00:00 自动翻日，可选原子落盘防重启清零）
 * 4. BYOK 自定义地址 SSRF 防护（拦截私网/回环/云元数据 IP 与非法协议）
 * 5. 通用安全响应头与严格 CORS 白名单
 */

export interface RateLimitResult {
  readonly allowed: boolean;
  readonly limit: number;
  readonly remaining: number;
  readonly retryAfterSec: number;
}

export interface SlidingWindowLimiter {
  consume(key: string, now?: number): RateLimitResult;
}

export function resolveClientIp(req: IncomingMessage, trustProxy: boolean): string {
  if (trustProxy) {
    const xff = req.headers['x-forwarded-for'];
    if (typeof xff === 'string' && xff.trim()) {
      const first = xff.split(',')[0]?.trim();
      if (first) return first;
    }
    const realIp = req.headers['x-real-ip'];
    if (typeof realIp === 'string' && realIp.trim()) {
      return realIp.trim();
    }
  }
  return req.socket?.remoteAddress || 'unknown';
}

export function createSlidingWindowLimiter(options: {
  readonly maxRequests: number;
  readonly windowMs: number;
  readonly maxTrackedKeys?: number | undefined;
}): SlidingWindowLimiter {
  const maxRequests = Math.max(1, options.maxRequests);
  const windowMs = Math.max(1000, options.windowMs);
  const maxKeys = Math.max(64, options.maxTrackedKeys ?? 4096);
  const buckets = new Map<string, number[]>();

  return {
    consume(key, now = Date.now()) {
      const cutoff = now - windowMs;
      let list = buckets.get(key);
      if (list) {
        let firstValid = 0;
        while (firstValid < list.length && (list[firstValid] ?? 0) <= cutoff) {
          firstValid += 1;
        }
        if (firstValid > 0) {
          list = list.slice(firstValid);
        }
      } else {
        list = [];
      }

      if (list.length >= maxRequests) {
        buckets.set(key, list);
        const oldest = list[0] ?? now;
        const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
        return {
          allowed: false,
          limit: maxRequests,
          remaining: 0,
          retryAfterSec,
        };
      }

      list.push(now);
      // 刷新 LRU 位置并在桶数过多时驱逐最旧键，防止海量随机 IP 撑爆内存
      buckets.delete(key);
      buckets.set(key, list);
      if (buckets.size > maxKeys) {
        const oldestKey = buckets.keys().next().value;
        if (oldestKey !== undefined) buckets.delete(oldestKey);
      }

      return {
        allowed: true,
        limit: maxRequests,
        remaining: Math.max(0, maxRequests - list.length),
        retryAfterSec: 0,
      };
    },
  };
}

export interface DailyBudgetOptions {
  /** 站点每日最大 Token 消耗上限（保护自有算力，默认 150,000）。 */
  readonly dailyTokenBudget?: number | undefined;
  /** 站点每日最大 AI 推理总次数（默认 200）。 */
  readonly dailyMaxCalls?: number | undefined;
  /** 单个客户端 IP 每日最大 AI 推理次数（默认 30）。 */
  readonly perIpDailyLimit?: number | undefined;
  /** 可选持久化目录，启用后重启服务仍保留当日预算账本。 */
  readonly dataDir?: string | undefined;
}

interface BudgetLedger {
  day: string;
  callsToday: number;
  tokensToday: number;
  ipCalls: Record<string, number>;
}

export interface DailyBudgetSnapshot {
  readonly day: string;
  readonly callsToday: number;
  readonly dailyMaxCalls: number;
  readonly remainingCalls: number;
  readonly tokensToday: number;
  readonly dailyTokenBudget: number;
  readonly remainingTokens: number;
  readonly perIpDailyLimit: number;
  readonly budgetExhausted: boolean;
}

export type BudgetCheckResult =
  | { readonly allowed: true }
  | {
      readonly allowed: false;
      readonly errorCode: 'DAILY_BUDGET_REACHED' | 'IP_DAILY_LIMIT_REACHED';
      readonly retryAfterSec: number;
      readonly notice: string;
    };

export interface DailyAiBudgetGuard {
  checkBeforeCall(clientIp: string, now?: number): BudgetCheckResult;
  recordUsage(clientIp: string, tokens: number, now?: number): void;
  getSnapshot(now?: number): DailyBudgetSnapshot;
}

function getBeijingDay(now = Date.now()): string {
  const shifted = new Date(now + 8 * 3600_000);
  return shifted.toISOString().slice(0, 10);
}

function secondsUntilBeijingMidnight(now = Date.now()): number {
  const msInDay = 86_400_000;
  const shiftedMs = now + 8 * 3600_000;
  const remainMs = msInDay - (shiftedMs % msInDay);
  return Math.max(60, Math.ceil(remainMs / 1000));
}

export function createDailyAiBudgetGuard(options: DailyBudgetOptions = {}): DailyAiBudgetGuard {
  const dailyTokenBudget = Math.max(1000, options.dailyTokenBudget ?? 150_000);
  const dailyMaxCalls = Math.max(1, options.dailyMaxCalls ?? 200);
  const perIpDailyLimit = Math.max(1, options.perIpDailyLimit ?? 30);
  const ledgerFile = options.dataDir ? join(options.dataDir, 'ai-budget.json') : null;

  let ledger: BudgetLedger = {
    day: getBeijingDay(),
    callsToday: 0,
    tokensToday: 0,
    ipCalls: {},
  };

  if (ledgerFile && existsSync(ledgerFile)) {
    try {
      const parsed = JSON.parse(readFileSync(ledgerFile, 'utf8')) as Partial<BudgetLedger>;
      if (parsed.day === ledger.day) {
        ledger = {
          day: parsed.day,
          callsToday: Number(parsed.callsToday) || 0,
          tokensToday: Number(parsed.tokensToday) || 0,
          ipCalls:
            parsed.ipCalls && typeof parsed.ipCalls === 'object'
              ? { ...(parsed.ipCalls as Record<string, number>) }
              : {},
        };
      }
    } catch {
      // 账本损坏时自动重建当日账本
    }
  }

  const flush = () => {
    if (!ledgerFile || !options.dataDir) return;
    try {
      mkdirSync(options.dataDir, { recursive: true });
      const tmp = `${ledgerFile}.tmp`;
      writeFileSync(tmp, JSON.stringify(ledger, null, 2), 'utf8');
      renameSync(tmp, ledgerFile);
    } catch {
      // 忽略只读文件系统持久化异常
    }
  };

  const ensureDay = (now: number) => {
    const today = getBeijingDay(now);
    if (ledger.day !== today) {
      ledger = { day: today, callsToday: 0, tokensToday: 0, ipCalls: {} };
      flush();
    }
  };

  return {
    checkBeforeCall(clientIp, now = Date.now()) {
      ensureDay(now);
      if (ledger.tokensToday >= dailyTokenBudget || ledger.callsToday >= dailyMaxCalls) {
        return {
          allowed: false,
          errorCode: 'DAILY_BUDGET_REACHED',
          retryAfterSec: secondsUntilBeijingMidnight(now),
          notice:
            `🛡️ 站点今日公共算力保护额度已达上限（今日已用 ${ledger.callsToday}/${dailyMaxCalls} 次、` +
            `${ledger.tokensToday.toLocaleString()}/${dailyTokenBudget.toLocaleString()} Tokens），已自动切换为纯本地零网络 MCP 蓝图引擎继续提供服务。` +
            '次日 00:00 自动恢复，或在「国内通道 / 部署」填入你自己的 API Key 立即继续。',
        };
      }

      const ipCount = ledger.ipCalls[clientIp] ?? 0;
      if (ipCount >= perIpDailyLimit) {
        return {
          allowed: false,
          errorCode: 'IP_DAILY_LIMIT_REACHED',
          retryAfterSec: secondsUntilBeijingMidnight(now),
          notice:
            `🛡️ 当前访问者今日公共算力体验次数已达上限（${ipCount}/${perIpDailyLimit} 次/日），已平滑降级为本地 MCP 蓝图引擎。` +
            '如需继续调用实时大模型，可在「国内通道 / 部署」填入个人直连 API Key。',
        };
      }

      return { allowed: true };
    },

    recordUsage(clientIp, tokens, now = Date.now()) {
      ensureDay(now);
      ledger.callsToday += 1;
      ledger.tokensToday += Math.max(0, Math.round(tokens));
      const ipKeys = Object.keys(ledger.ipCalls);
      if (ipKeys.length > 4096 && !(clientIp in ledger.ipCalls)) {
        const dropKey = ipKeys[0];
        if (dropKey) delete ledger.ipCalls[dropKey];
      }
      ledger.ipCalls[clientIp] = (ledger.ipCalls[clientIp] ?? 0) + 1;
      flush();
    },

    getSnapshot(now = Date.now()) {
      ensureDay(now);
      const remainingCalls = Math.max(0, dailyMaxCalls - ledger.callsToday);
      const remainingTokens = Math.max(0, dailyTokenBudget - ledger.tokensToday);
      return {
        day: ledger.day,
        callsToday: ledger.callsToday,
        dailyMaxCalls,
        remainingCalls,
        tokensToday: ledger.tokensToday,
        dailyTokenBudget,
        remainingTokens,
        perIpDailyLimit,
        budgetExhausted: remainingCalls === 0 || remainingTokens === 0,
      };
    },
  };
}

function isPrivateOrReservedIpv4(ip: string): boolean {
  const parts = ip.split('.').map((p) => Number(p));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a = 0, b = 0, c = 0] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8 私网
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 运营商级 NAT
  if (a === 127) return true; // 127.0.0.0/8 本机回环
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 云元数据 / 链路本地
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 私网
  if (a === 192 && b === 0 && c === 0) return true; // 192.0.0.0/24
  if (a === 192 && b === 0 && c === 2) return true; // TEST-NET-1
  if (a === 192 && b === 168) return true; // 192.168.0.0/16 私网
  if (a === 198 && (b === 18 || b === 19)) return true; // 基准测试私网
  if (a >= 224) return true; // 组播与保留段
  return false;
}

export function isPrivateOrReservedIp(rawIp: string): boolean {
  const ip =
    rawIp
      .trim()
      .replace(/^\[|\]$/g, '')
      .split('%')[0] ?? '';
  const kind = isIP(ip);
  if (kind === 4) return isPrivateOrReservedIpv4(ip);
  if (kind !== 6) return true;

  const lower = ip.toLowerCase();
  if (lower === '::' || lower === '::1') return true;
  // IPv4 映射地址 ::ffff:a.b.c.d 或十六进制形式
  if (lower.startsWith('::ffff:')) {
    const mapped = lower.slice(7);
    if (isIP(mapped) === 4) return isPrivateOrReservedIpv4(mapped);
    const hexMatch = mapped.match(/^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
    if (hexMatch?.[1] && hexMatch[2]) {
      const hi = Number.parseInt(hexMatch[1], 16);
      const lo = Number.parseInt(hexMatch[2], 16);
      const dotted = `${(hi >> 8) & 255}.${hi & 255}.${(lo >> 8) & 255}.${lo & 255}`;
      return isPrivateOrReservedIpv4(dotted);
    }
    return true;
  }
  // fc00::/7 唯一本地地址 (ULA), fe80::/10 链路本地, ff00::/8 组播
  if (
    lower.startsWith('fc') ||
    lower.startsWith('fd') ||
    lower.startsWith('fe8') ||
    lower.startsWith('fe9') ||
    lower.startsWith('fea') ||
    lower.startsWith('feb') ||
    lower.startsWith('ff')
  ) {
    return true;
  }
  return false;
}

export interface SsrfGuardOptions {
  /** 是否允许本机回环地址（如本地开发接入 Ollama，生产环境默认 false）。 */
  readonly allowLocal?: boolean | undefined;
  /** 可注入自定义 DNS 解析器（便于单元测试）。 */
  readonly dnsLookup?: ((hostname: string) => Promise<string[]>) | undefined;
}

const BLOCKED_HOST_PATTERNS = [
  /^metadata\.google\.internal$/i,
  /^metadata\.goog$/i,
  /^instance-data$/i,
  /\.local$/i,
  /\.internal$/i,
];

function isLoopbackHost(host: string): boolean {
  const h = host.toLowerCase().replace(/^\[|\]$/g, '');
  return h === 'localhost' || h === '127.0.0.1' || h === '::1';
}

/**
 * 校验浏览器用户传入的 BYOK `baseUrl`，阻断一切内网/元数据 SSRF 攻击。
 * （注：管理员通过服务端 `.env` 配置的自有算力主/备通道不走此限制，可直连 VPC 内网算力节点。）
 */
export async function validateByokBaseUrl(
  rawUrl: string,
  options: SsrfGuardOptions = {},
): Promise<
  | { readonly ok: true; readonly normalizedUrl: string }
  | { readonly ok: false; readonly reason: string }
> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { ok: false, reason: '自定义通道地址格式非法，请填写完整 URL' };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, reason: '自定义通道地址不允许携带内嵌凭据' };
  }

  const host = parsed.hostname.replace(/^\[|\]$/g, '');
  const allowLocal = Boolean(options.allowLocal);

  if (parsed.protocol !== 'https:') {
    if (!(parsed.protocol === 'http:' && allowLocal && isLoopbackHost(host))) {
      return {
        ok: false,
        reason: '出于公网安全策略，自定义通道仅允许使用 HTTPS 协议',
      };
    }
  }

  if (allowLocal && isLoopbackHost(host)) {
    return { ok: true, normalizedUrl: parsed.toString().replace(/\/$/, '') };
  }

  if (isLoopbackHost(host) || BLOCKED_HOST_PATTERNS.some((p) => p.test(host))) {
    return { ok: false, reason: '安全拦截：自定义通道禁止指向本机、内网或云元数据地址' };
  }

  if (isIP(host) !== 0) {
    if (isPrivateOrReservedIp(host)) {
      return { ok: false, reason: '安全拦截：自定义通道禁止指向私有或保留 IP 网段' };
    }
    return { ok: true, normalizedUrl: parsed.toString().replace(/\/$/, '') };
  }

  try {
    const ips = options.dnsLookup
      ? await options.dnsLookup(host)
      : (await lookup(host, { all: true })).map((entry) => entry.address);

    if (ips.length === 0) {
      return { ok: false, reason: '自定义通道域名无法解析，请检查地址是否正确' };
    }
    for (const ip of ips) {
      if (isPrivateOrReservedIp(ip)) {
        return {
          ok: false,
          reason: '安全拦截：自定义通道域名解析到了内网或保留地址，已拒绝服务端代发请求',
        };
      }
    }
  } catch {
    return { ok: false, reason: '自定义通道域名 DNS 解析失败，请检查网络与域名拼写' };
  }

  return { ok: true, normalizedUrl: parsed.toString().replace(/\/$/, '') };
}

export interface AdminAuthOptions {
  readonly adminToken?: string | undefined;
  readonly adminIps?: readonly string[] | undefined;
  readonly trustProxy: boolean;
}

export interface AdminAuthResult {
  readonly isAdmin: boolean;
  readonly method: 'token' | 'ip' | null;
}

function constantTimeEquals(a: string, b: string): boolean {
  const ha = createHash('sha256').update(a).digest();
  const hb = createHash('sha256').update(b).digest();
  return timingSafeEqual(ha, hb);
}

/**
 * 校验当前请求是否具备管理员免限权限（口令采用 SHA-256 + timingSafeEqual 恒定时间比对防计时攻击）。
 */
export function verifyAdminAccess(
  req: IncomingMessage,
  options: AdminAuthOptions,
): AdminAuthResult {
  const expectedToken = options.adminToken?.trim();
  const rawHeader = req.headers['x-ms-admin-token'];
  const providedToken = typeof rawHeader === 'string' ? rawHeader.trim() : '';

  if (expectedToken && providedToken && constantTimeEquals(providedToken, expectedToken)) {
    return { isAdmin: true, method: 'token' };
  }

  if (options.adminIps && options.adminIps.length > 0) {
    const clientIp = resolveClientIp(req, options.trustProxy).replace(/^::ffff:/, '');
    for (const allowed of options.adminIps) {
      const norm = allowed.trim().replace(/^::ffff:/, '');
      if (norm && norm === clientIp) {
        return { isAdmin: true, method: 'ip' };
      }
    }
  }

  return { isAdmin: false, method: null };
}

const SCRAPER_UA_PATTERNS: ReadonlyArray<RegExp> = [
  /scrapy/i,
  /httrack/i,
  /webcopier/i,
  /sitesucker/i,
  /offline\s+explorer/i,
  /\bwget\b/i,
  /python-requests/i,
  /python-urllib/i,
  /aiohttp/i,
  /bytespider/i,
  /gptbot/i,
  /ccbot/i,
  /amazonbot/i,
  /ahrefsbot/i,
  /semrushbot/i,
  /mj12bot/i,
  /dotbot/i,
  /petalbot/i,
  /sqlmap/i,
  /nikto/i,
  /masscan/i,
  /nuclei/i,
  /zgrab/i,
];

/**
 * 识别恶意采集器、漏洞扫描器与 AI 训练抓取爬虫（放行正常浏览器、健康探针与合法客户端）。
 */
export function detectBlockedScraper(
  req: IncomingMessage,
  pathname: string,
): { readonly blocked: boolean; readonly reason?: string | undefined } {
  if (pathname === '/health' || pathname === '/api/ms/health' || pathname === '/robots.txt') {
    return { blocked: false };
  }
  const ua = typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'].trim() : '';
  for (const pattern of SCRAPER_UA_PATTERNS) {
    if (pattern.test(ua)) {
      return { blocked: true, reason: '检测到自动化采集或扫描特征，访问已被拒绝' };
    }
  }
  return { blocked: false };
}

export function applyApiAntiScrapeHeaders(res: ServerResponse): void {
  res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
}

export function applySecurityHeaders(
  req: IncomingMessage,
  res: ServerResponse,
  corsOrigins?: readonly string[] | undefined,
): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-DNS-Prefetch-Control', 'off');

  const origin = req.headers.origin;
  if (origin && corsOrigins && corsOrigins.length > 0) {
    if (corsOrigins.includes('*') || corsOrigins.includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
      res.setHeader(
        'Access-Control-Allow-Headers',
        'Content-Type, X-MS-AI-Key, X-MS-AI-Base-Url, X-MS-AI-Model, X-MS-Admin-Token',
      );
    }
  }
}

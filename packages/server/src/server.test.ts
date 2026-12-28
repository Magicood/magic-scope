import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createAiComposer, createMagicScopeServer, validateByokBaseUrl } from './index';

describe('@magic-scope/server 配套后端全链路集成测试', () => {
  const { server, backend } = createMagicScopeServer({
    gridTotalRows: 20_000,
    telemetryIntervalMs: 0,
  });
  let baseUrl = '';

  beforeAll(async () => {
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}/api/ms`;
  });

  afterAll(async () => {
    backend.close();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('GET /health 返回服务状态、安全防线配置与后端能力清单', async () => {
    const res = await fetch(`${baseUrl}/health`);
    expect(res.status).toBe(200);
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('x-frame-options')).toBe('SAMEORIGIN');
    const json = (await res.json()) as {
      ok: boolean;
      capabilities: string[];
      security: { ssrfGuardEnabled: boolean; aiRateLimitPerMin: number };
      uploads: { maxFileBytes: number; maxTotalMemoryBytes: number };
    };
    expect(json.ok).toBe(true);
    expect(json.capabilities).toContain('chunk-upload');
    expect(json.capabilities).toContain('sse-realtime');
    expect(json.capabilities).toContain('production-guardrails');
    expect(json.security.ssrfGuardEnabled).toBe(true);
    expect(json.security.aiRateLimitPerMin).toBeGreaterThan(0);
    expect(json.uploads.maxTotalMemoryBytes).toBeGreaterThan(0);
  });

  it('分片上传 → 断点续传恢复 → SHA-256 完整性校验 → 秒传命中', async () => {
    const part0 = Buffer.from('magic-scope-chunk-0-');
    const part1 = Buffer.from('magic-scope-chunk-1!');
    const full = Buffer.concat([part0, part1]);
    const sha256 = createHash('sha256').update(full).digest('hex');

    // 初始化上传
    const init1 = (await (
      await fetch(`${baseUrl}/uploads/init`, {
        method: 'POST',
        body: JSON.stringify({ filename: 'bundle.bin', size: full.length, sha256, totalChunks: 2 }),
      })
    ).json()) as { instant: boolean; uploadId: string; uploadedChunks: number[] };
    expect(init1.instant).toBe(false);
    expect(init1.uploadedChunks).toEqual([]);

    // 先传第 0 片
    const put0 = await fetch(`${baseUrl}/uploads/${init1.uploadId}/chunk/0`, {
      method: 'PUT',
      body: part0,
    });
    expect(put0.status).toBe(200);

    // 模拟断网后重新 init → 返回已收到的分片 [0]（断点续传）
    const resume = (await (
      await fetch(`${baseUrl}/uploads/init`, {
        method: 'POST',
        body: JSON.stringify({ filename: 'bundle.bin', size: full.length, sha256, totalChunks: 2 }),
      })
    ).json()) as { instant: boolean; uploadId: string; uploadedChunks: number[] };
    expect(resume.uploadId).toBe(init1.uploadId);
    expect(resume.uploadedChunks).toEqual([0]);

    // 补传第 1 片并合并校验
    const put1 = await fetch(`${baseUrl}/uploads/${init1.uploadId}/chunk/1`, {
      method: 'PUT',
      body: part1,
    });
    expect(put1.status).toBe(200);
    const done = (await (
      await fetch(`${baseUrl}/uploads/${init1.uploadId}/complete`, { method: 'POST' })
    ).json()) as { sha256: string; size: number };
    expect(done.sha256).toBe(sha256);
    expect(done.size).toBe(full.length);

    // 再次上传同指纹文件 → 触发秒传！
    const instant = (await (
      await fetch(`${baseUrl}/uploads/init`, {
        method: 'POST',
        body: JSON.stringify({ filename: 'copy.bin', size: full.length, sha256, totalChunks: 2 }),
      })
    ).json()) as { instant: boolean };
    expect(instant.instant).toBe(true);
  });

  it('服务端万级数据网格查询、多端协同房间与表单持久化提交', async () => {
    const gridRes = (await (
      await fetch(`${baseUrl}/grid/query?q=上海&sortKey=p99Ms&sortDir=asc&offset=0&limit=10`)
    ).json()) as { total: number; filtered: number; rows: Array<{ p99Ms: number }> };
    expect(gridRes.total).toBe(20_000);
    expect(gridRes.filtered).toBeGreaterThan(1000);
    expect(gridRes.rows.length).toBe(10);
    expect((gridRes.rows[0]?.p99Ms ?? 0) <= (gridRes.rows[9]?.p99Ms ?? 999)).toBe(true);

    const collab = (await (
      await fetch(`${baseUrl}/collab/test-room`, {
        method: 'POST',
        body: JSON.stringify({ patch: { banner: '协同更新' }, actor: 'tab-A' }),
      })
    ).json()) as { version: number; payload: { banner: string } };
    expect(collab.version).toBe(1);
    expect(collab.payload.banner).toBe('协同更新');

    const savedForm = (await (
      await fetch(`${baseUrl}/forms`, {
        method: 'POST',
        body: JSON.stringify({ title: '客户反馈表', fields: [{ name: 'email', type: 'text' }] }),
      })
    ).json()) as { id: string; title: string };
    expect(savedForm.title).toBe('客户反馈表');

    const submitted = (await (
      await fetch(`${baseUrl}/forms/${savedForm.id}/submit`, {
        method: 'POST',
        body: JSON.stringify({ values: { email: 'ops@example.com' } }),
      })
    ).json()) as { formId: string };
    expect(submitted.formId).toBe(savedForm.id);
  });

  it('POST /mcp 与 POST /ai/compose 完整响应 MCP JSON-RPC 2.0 与页面蓝图编排', async () => {
    const meta = (await (await fetch(`${baseUrl}/mcp`)).json()) as {
      ok: boolean;
      toolsCount: number;
    };
    expect(meta.ok).toBe(true);
    expect(meta.toolsCount).toBe(7);

    const rpc = (await (
      await fetch(`${baseUrl}/mcp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 7,
          method: 'tools/call',
          params: { name: 'list_components', arguments: { framework: 'vue' } },
        }),
      })
    ).json()) as { result: { structuredContent: { total: number } } };
    expect(rpc.result.structuredContent.total).toBeGreaterThan(15);

    const compose = (await (
      await fetch(`${baseUrl}/ai/compose`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requirement: '需要支持大文件秒传与十万级表格检索的研发平台',
          framework: 'vue',
        }),
      })
    ).json()) as { mode: string; blueprint: { scaffold: string } };
    expect(compose.mode).toBe('local-mcp-blueprint');
    expect(compose.blueprint.scaffold).toContain('@magic-scope/vue');

    const csvRes = await fetch(`${baseUrl}/grid/export.csv?q=上海`);
    expect(csvRes.status).toBe(200);
    const csvText = await csvRes.text();
    expect(csvText).toContain('id,service,region,status');
    expect(csvText).toContain('华东-上海');
  });

  it('AI 编排引擎在额度耗尽(429 insufficient_quota)、成功推理与主备故障转移时工作准确', async () => {
    const okComposer = createAiComposer({
      allowPublicServerKey: true,
      apiKey: 'test-key-mock',
      baseUrl: 'https://mock.local/v1',
      model: 'test-model',
      fetchImpl: (async () =>
        new Response(
          JSON.stringify({
            choices: [
              { message: { content: '```tsx\nexport function Demo() { return null; }\n```' } },
            ],
            usage: { prompt_tokens: 120, completion_tokens: 80, total_tokens: 200 },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        )) as typeof fetch,
    });
    const okRes = await okComposer.compose({ requirement: '监控台', framework: 'react' });
    expect(okRes.mode).toBe('llm');
    expect(okRes.llmCode).toBe('export function Demo() { return null; }');
    expect(okRes.usage?.totalTokens).toBe(200);
    expect(okComposer.getTelemetry().totalTokensUsed).toBe(200);

    const quotaComposer = createAiComposer({
      allowPublicServerKey: true,
      apiKey: 'test-key-mock',
      baseUrl: 'https://mock.local/v1',
      model: 'test-model',
      fetchImpl: (async () =>
        new Response(
          JSON.stringify({
            error: {
              code: 'insufficient_quota',
              type: 'insufficient_quota',
              message: 'You exceeded your current quota',
            },
          }),
          { status: 429, headers: { 'Content-Type': 'application/json' } },
        )) as typeof fetch,
    });
    const qRes = await quotaComposer.compose({ requirement: '监控台', framework: 'vue' });
    expect(qRes.mode).toBe('local-mcp-blueprint');
    expect(qRes.quotaExhausted).toBe(true);
    expect(qRes.errorCode).toBe('QUOTA_EXHAUSTED');
    expect(qRes.notice).toContain('额度已用完');
    expect(quotaComposer.getTelemetry().status).toBe('quota_exhausted');

    let hitCount = 0;
    const failoverComposer = createAiComposer({
      allowPublicServerKey: true,
      apiKey: 'primary-key',
      baseUrl: 'https://overseas.mock/v1',
      model: 'primary-m',
      fallbackApiKey: 'domestic-key',
      fallbackBaseUrl: 'https://domestic.mock/v1',
      fallbackModel: 'domestic-m',
      fetchImpl: (async (url: string | URL | Request) => {
        hitCount += 1;
        if (String(url).includes('overseas.mock')) {
          return new Response(
            JSON.stringify({ error: { code: 'insufficient_quota', message: 'quota exceeded' } }),
            { status: 429 },
          );
        }
        return new Response(
          JSON.stringify({
            choices: [{ message: { content: 'export const FallbackOk = () => null;' } }],
            usage: { prompt_tokens: 50, completion_tokens: 30, total_tokens: 80 },
          }),
          { status: 200 },
        );
      }) as typeof fetch,
    });
    const fbRes = await failoverComposer.compose({ requirement: '列表页', framework: 'react' });
    expect(hitCount).toBe(2);
    expect(fbRes.mode).toBe('llm');
    expect(fbRes.channel).toBe('server-fallback');
    expect(fbRes.model).toBe('domestic-m');
  });

  it('生产安全防线：自有算力每日预算熔断、单 IP 日上限、持久化恢复与 BYOK SSRF 严格拦截', async () => {
    const tmpData = mkdtempSync(join(tmpdir(), 'ms-budget-'));
    try {
      let upstreamCalls = 0;
      const mockFetch = (async () => {
        upstreamCalls += 1;
        return new Response(
          JSON.stringify({
            choices: [{ message: { content: 'export const Ok = () => null;' } }],
            usage: { prompt_tokens: 300, completion_tokens: 300, total_tokens: 600 },
          }),
          { status: 200 },
        );
      }) as typeof fetch;

      const guarded = createAiComposer({
        allowPublicServerKey: true,
        apiKey: 'cluster-key',
        baseUrl: 'http://10.0.0.8:8000/v1', // 管理员配置的内网自有算力节点应被显式信任
        model: 'self-hosted-72b',
        dailyTokenBudget: 1000,
        dailyMaxCalls: 10,
        perIpDailyLimit: 2,
        dataDir: tmpData,
        fetchImpl: mockFetch,
      });

      const r1 = await guarded.compose({
        requirement: '工单页',
        framework: 'react',
        clientIp: '203.0.113.10',
      });
      expect(r1.mode).toBe('llm');
      expect(r1.budget?.tokensToday).toBe(600);

      const r2 = await guarded.compose({
        requirement: '报表页',
        framework: 'react',
        clientIp: '203.0.113.10',
      });
      expect(r2.mode).toBe('llm');
      expect(r2.budget?.tokensToday).toBe(1200);

      // 超出 1000 token 日预算后，后续调用必须被熔断，绝不再请求自有算力集群！
      const r3 = await guarded.compose({
        requirement: '第三页',
        framework: 'react',
        clientIp: '203.0.113.99',
      });
      expect(r3.mode).toBe('local-mcp-blueprint');
      expect(r3.errorCode).toBe('DAILY_BUDGET_REACHED');
      expect(upstreamCalls).toBe(2);

      // 模拟服务重启后重新加载同一 dataDir，当日预算账本不得清零
      const restarted = createAiComposer({
        allowPublicServerKey: true,
        apiKey: 'cluster-key',
        baseUrl: 'http://10.0.0.8:8000/v1',
        model: 'self-hosted-72b',
        dailyTokenBudget: 1000,
        dataDir: tmpData,
        fetchImpl: mockFetch,
      });
      expect(restarted.getTelemetry().budget.budgetExhausted).toBe(true);
      const r4 = await restarted.compose({
        requirement: '重启后尝试',
        framework: 'react',
        clientIp: '203.0.113.55',
      });
      expect(r4.errorCode).toBe('DAILY_BUDGET_REACHED');
      expect(upstreamCalls).toBe(2);

      // BYOK SSRF 拦截测试（元数据 IP / 本机 / 内网 / DNS 指向私网 / 302 重定向）
      expect((await validateByokBaseUrl('http://169.254.169.254/latest/meta-data')).ok).toBe(false);
      expect((await validateByokBaseUrl('https://127.0.0.1:8080/v1')).ok).toBe(false);
      expect((await validateByokBaseUrl('https://10.0.0.5/v1')).ok).toBe(false);
      expect((await validateByokBaseUrl('https://metadata.google.internal/v1')).ok).toBe(false);
      expect(
        (
          await validateByokBaseUrl('https://evil.example/v1', {
            dnsLookup: async () => ['192.168.1.2'],
          })
        ).ok,
      ).toBe(false);
      expect(
        (
          await validateByokBaseUrl('https://api.public.example/v1', {
            dnsLookup: async () => ['1.1.1.1'],
          })
        ).ok,
      ).toBe(true);

      // BYOK 触发 SSRF 时直接拦截且零出站请求
      const ssrfRes = await guarded.compose({
        requirement: '探测内网',
        framework: 'react',
        override: { apiKey: 'k', baseUrl: 'http://169.254.169.254/latest', model: 'm' },
      });
      expect(ssrfRes.errorCode).toBe('SSRF_BLOCKED');
      expect(upstreamCalls).toBe(2);

      // BYOK 遇到 302 重定向禁止跟随
      const redirectComposer = createAiComposer({
        ssrfGuard: { dnsLookup: async () => ['8.8.8.8'] },
        fetchImpl: (async () =>
          new Response(null, {
            status: 302,
            headers: { Location: 'http://169.254.169.254/latest' },
          })) as typeof fetch,
      });
      const redirRes = await redirectComposer.compose({
        requirement: '重定向测试',
        framework: 'react',
        override: { apiKey: 'k', baseUrl: 'https://relay.example/v1', model: 'm' },
      });
      expect(redirRes.errorCode).toBe('SSRF_REDIRECT_BLOCKED');
    } finally {
      rmSync(tmpData, { recursive: true, force: true });
    }
  });

  it('生产防爆：IP 每分钟限流(429)、上传内存上限(413)与静态托管路径穿越防护(400)', async () => {
    const tmpStatic = mkdtempSync(join(tmpdir(), 'ms-static-'));
    writeFileSync(join(tmpStatic, 'index.html'), '<!doctype html><html><body>OK</body></html>');

    const { server: prodSrv, backend: prodBackend } = createMagicScopeServer({
      gridTotalRows: 100,
      telemetryIntervalMs: 0,
      trustProxy: true,
      aiRateLimitPerMin: 2,
      staticDir: tmpStatic,
      uploads: { maxFileBytes: 2048, maxTotalMemoryBytes: 3072, sessionTtlMs: 10_000 },
    });

    await new Promise<void>((resolve) => prodSrv.listen(0, '127.0.0.1', () => resolve()));
    const addr = prodSrv.address() as AddressInfo;
    const origin = `http://127.0.0.1:${addr.port}`;

    try {
      // 1. 同一代理 IP 连续调 AI 超过 2 次/分钟 → 第 3 次返回 429 + Retry-After
      const postAi = (ip: string) =>
        fetch(`${origin}/api/ms/ai/compose`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': ip },
          body: JSON.stringify({ requirement: '登录页', framework: 'react' }),
        });
      expect((await postAi('198.51.100.1')).status).toBe(200);
      expect((await postAi('198.51.100.1')).status).toBe(200);
      const blocked = await postAi('198.51.100.1');
      expect(blocked.status).toBe(429);
      expect(Number(blocked.headers.get('retry-after'))).toBeGreaterThan(0);
      // 其他真实 IP 不受影响
      expect((await postAi('198.51.100.2')).status).toBe(200);

      // 2. 单文件超过 maxFileBytes(2048) → 返回 413 拒绝，防止 OOM
      const tooBig = await fetch(`${origin}/api/ms/uploads/init`, {
        method: 'POST',
        body: JSON.stringify({
          filename: 'huge.iso',
          size: 10_000,
          sha256: 'a'.repeat(64),
          totalChunks: 1,
        }),
      });
      expect(tooBig.status).toBe(413);

      // 3. 静态托管正常返回 SPA index.html，并拒绝路径穿越
      const home = await fetch(`${origin}/`);
      expect(home.status).toBe(200);
      expect(await home.text()).toContain('<body>OK</body>');

      const spaRoute = await fetch(`${origin}/table`);
      expect(spaRoute.status).toBe(200);
      expect(await spaRoute.text()).toContain('<body>OK</body>');

      const traversal = await fetch(`${origin}/%2e%2e%2fpackage.json`);
      expect(traversal.status).toBe(400);
    } finally {
      prodBackend.close();
      await new Promise<void>((resolve) => prodSrv.close(() => resolve()));
      rmSync(tmpStatic, { recursive: true, force: true });
    }
  });

  it('管理员免限通行证(X-MS-Admin-Token)：绕过分钟频控与日预算熔断，且不消耗公共访客额度', async () => {
    let llmHits = 0;
    const { server: adminSrv, backend: adminBackend } = createMagicScopeServer({
      gridTotalRows: 50,
      telemetryIntervalMs: 0,
      trustProxy: true,
      aiRateLimitPerMin: 1,
      adminToken: 'super-secret-admin-pass-2026',
      ai: {
        allowPublicServerKey: true,
        apiKey: 'cluster-key',
        baseUrl: 'http://192.168.10.8:8000/v1',
        model: 'lan-72b',
        dailyTokenBudget: 1000,
        dailyMaxCalls: 1,
        perIpDailyLimit: 1,
        fetchImpl: (async () => {
          llmHits += 1;
          return new Response(
            JSON.stringify({
              choices: [{ message: { content: 'export const AdminPage = () => null;' } }],
              usage: { prompt_tokens: 400, completion_tokens: 400, total_tokens: 800 },
            }),
            { status: 200 },
          );
        }) as typeof fetch,
      },
    });

    await new Promise<void>((resolve) => adminSrv.listen(0, '127.0.0.1', () => resolve()));
    const addr = adminSrv.address() as AddressInfo;
    const origin = `http://127.0.0.1:${addr.port}/api/ms`;

    try {
      // 错误口令返回 403，正确口令返回 200
      const badVerify = await fetch(`${origin}/admin/verify`, {
        method: 'POST',
        headers: { 'X-MS-Admin-Token': 'wrong-token' },
      });
      expect(badVerify.status).toBe(403);

      const okVerify = await fetch(`${origin}/admin/verify`, {
        method: 'POST',
        headers: { 'X-MS-Admin-Token': 'super-secret-admin-pass-2026' },
      });
      expect(okVerify.status).toBe(200);
      expect(((await okVerify.json()) as { isAdmin: boolean }).isAdmin).toBe(true);

      // 管理员连续调用 3 次（远超 1 次/分 和 1 次/日 公共上限）仍全部 200 直通
      for (let i = 0; i < 3; i += 1) {
        const res = await fetch(`${origin}/ai/compose`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Forwarded-For': '203.0.113.7',
            'X-MS-Admin-Token': 'super-secret-admin-pass-2026',
          },
          body: JSON.stringify({ requirement: `管理员测试 ${i}`, framework: 'react' }),
        });
        expect(res.status).toBe(200);
        expect(res.headers.get('x-ms-admin-mode')).toBe('unlimited');
        const json = (await res.json()) as {
          mode: string;
          unlimitedAdmin?: boolean;
          budget?: { callsToday: number; tokensToday: number };
        };
        expect(json.mode).toBe('llm');
        expect(json.unlimitedAdmin).toBe(true);
        // 管理员消耗绝不计入普通访客每日额度池
        expect(json.budget?.callsToday).toBe(0);
        expect(json.budget?.tokensToday).toBe(0);
      }
      expect(llmHits).toBe(3);

      // 此时普通访客仍完整保留自己的公共日额度（1 次成功，第 2 次被分钟频控 429）
      const guest1 = await fetch(`${origin}/ai/compose`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '203.0.113.88' },
        body: JSON.stringify({ requirement: '访客请求', framework: 'react' }),
      });
      expect(guest1.status).toBe(200);
      const guest2 = await fetch(`${origin}/ai/compose`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '203.0.113.88' },
        body: JSON.stringify({ requirement: '访客第2次', framework: 'react' }),
      });
      expect(guest2.status).toBe(429);
    } finally {
      adminBackend.close();
      await new Promise<void>((resolve) => adminSrv.close(() => resolve()));
    }
  });

  it('推理模型遇空响应时自动放大预算重试，遇不支持 reasoning_effort 时自动剥离重试', async () => {
    let attempts = 0;
    const retryComposer = createAiComposer({
      allowPublicServerKey: true,
      apiKey: 'k',
      baseUrl: 'https://mock.local/v1',
      model: 'reasoner',
      reasoningEffort: 'none',
      fetchImpl: (async (_url: string | URL | Request, init?: RequestInit) => {
        attempts += 1;
        const body = JSON.parse(String(init?.body ?? '{}')) as {
          reasoning_effort?: string;
          max_tokens?: number;
        };
        if (attempts === 1) {
          // 第 1 次模拟偶发空响应（思维链耗尽）
          expect(body.reasoning_effort).toBe('none');
          return new Response(
            JSON.stringify({
              choices: [
                {
                  finish_reason: 'length',
                  message: { content: '', reasoning_content: 'thinking...' },
                },
              ],
            }),
            { status: 200 },
          );
        }
        // 第 2 次重试应已放大 max_tokens 并返回正常代码
        expect((body.max_tokens ?? 0) >= 4096).toBe(true);
        return new Response(
          JSON.stringify({
            choices: [
              {
                finish_reason: 'stop',
                message: {
                  content: '```tsx\nexport default function Retried() { return null; }\n```',
                },
              },
            ],
            usage: { prompt_tokens: 40, completion_tokens: 30, total_tokens: 70 },
          }),
          { status: 200 },
        );
      }) as typeof fetch,
    });

    const res = await retryComposer.compose({ requirement: '重试校验', framework: 'react' });
    expect(attempts).toBe(2);
    expect(res.mode).toBe('llm');
    expect(res.llmCode).toContain('Retried');
  });

  it('应用层防爬盾：拦截 Scrapy/GPTBot/python-requests 采集爬虫(403)、响应 X-Robots-Tag 并限制批量导出与 MCP 频次', async () => {
    const tmpStatic = mkdtempSync(join(tmpdir(), 'ms-antiscrape-'));
    writeFileSync(join(tmpStatic, 'index.html'), '<!doctype html><html><body>HOME</body></html>');
    writeFileSync(join(tmpStatic, 'robots.txt'), 'User-agent: *\nDisallow: /api/\n');

    const { server: srv, backend: be } = createMagicScopeServer({
      gridTotalRows: 50,
      telemetryIntervalMs: 0,
      staticDir: tmpStatic,
      exportRateLimitPerMin: 2,
      mcpRateLimitPerMin: 2,
    });
    await new Promise<void>((resolve) => srv.listen(0, '127.0.0.1', () => resolve()));
    const addr = srv.address() as AddressInfo;
    const origin = `http://127.0.0.1:${addr.port}`;

    try {
      // 1. 常见采集/训练爬虫被直接 403 拦截（静态站与 API 均生效）
      const botHome = await fetch(`${origin}/`, {
        headers: { 'User-Agent': 'Scrapy/2.11 (+https://scrapy.org)' },
      });
      expect(botHome.status).toBe(403);
      const botApi = await fetch(`${origin}/api/ms/grid/query`, {
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; GPTBot/1.0)' },
      });
      expect(botApi.status).toBe(403);
      const pyReq = await fetch(`${origin}/api/ms/mcp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'python-requests/2.32.0' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
      });
      expect(pyReq.status).toBe(403);

      // 2. robots.txt 与健康检查探针放行，且 API 自动返回 X-Robots-Tag: noindex
      const robots = await fetch(`${origin}/robots.txt`, {
        headers: { 'User-Agent': 'GPTBot/1.0' },
      });
      expect(robots.status).toBe(200);
      const health = await fetch(`${origin}/api/ms/health`);
      expect(health.status).toBe(200);
      expect(health.headers.get('x-robots-tag')).toBe('noindex, nofollow, noarchive');

      // 3. 批量 CSV 导出与 MCP 专项限流（前 2 次 200，第 3 次 429）
      expect((await fetch(`${origin}/api/ms/grid/export.csv`)).status).toBe(200);
      expect((await fetch(`${origin}/api/ms/grid/export.csv`)).status).toBe(200);
      expect((await fetch(`${origin}/api/ms/grid/export.csv`)).status).toBe(429);

      const callMcp = () =>
        fetch(`${origin}/api/ms/mcp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
        });
      expect((await callMcp()).status).toBe(200);
      expect((await callMcp()).status).toBe(200);
      expect((await callMcp()).status).toBe(429);
    } finally {
      be.close();
      await new Promise<void>((resolve) => srv.close(() => resolve()));
      rmSync(tmpStatic, { recursive: true, force: true });
    }
  });

  it('公开合规默认策略(BYOK-Only)：未显式开启公共算力时，匿名访客绝不消耗服务端密钥，仅访客自带 Key 或管理员可用', async () => {
    let upstreamHits = 0;
    const { server: byokSrv, backend: byokBe } = createMagicScopeServer({
      gridTotalRows: 50,
      telemetryIntervalMs: 0,
      adminToken: 'owner-private-pass',
      ai: {
        // 默认不传 allowPublicServerKey（即 false）
        apiKey: 'owner-secret-key',
        baseUrl: 'https://private-owner.example/v1',
        model: 'owner-private-model',
        ssrfGuard: { dnsLookup: async () => ['1.1.1.1'] },
        fetchImpl: (async (url: string | URL | Request) => {
          upstreamHits += 1;
          const isByok = String(url).includes('visitor-byok.example');
          return new Response(
            JSON.stringify({
              choices: [
                {
                  message: {
                    content: isByok
                      ? 'export default function VisitorByok() { return null; }'
                      : 'export default function OwnerPrivate() { return null; }',
                  },
                },
              ],
              usage: { prompt_tokens: 20, completion_tokens: 20, total_tokens: 40 },
            }),
            { status: 200 },
          );
        }) as typeof fetch,
      },
    });

    await new Promise<void>((resolve) => byokSrv.listen(0, '127.0.0.1', () => resolve()));
    const addr = byokSrv.address() as AddressInfo;
    const origin = `http://127.0.0.1:${addr.port}/api/ms`;

    try {
      // 1. /health 不泄露站长私有模型名，且声明 publicMode = byok-only
      const health = (await (await fetch(`${origin}/health`)).json()) as {
        aiProviderConfigured: boolean;
        ai: { publicMode: string; configured: boolean; model: string | null };
        security: { publicAiMode: string };
      };
      expect(health.aiProviderConfigured).toBe(false);
      expect(health.ai.publicMode).toBe('byok-only');
      expect(health.ai.configured).toBe(false);
      expect(health.ai.model).toBeNull();
      expect(health.security.publicAiMode).toBe('byok-only');

      // 2. 匿名访客未带 Key → 必须返回 BYOK_REQUIRED 且 0 次上游请求
      const anon = (await (
        await fetch(`${origin}/ai/compose`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ requirement: '订单页', framework: 'react' }),
        })
      ).json()) as { mode: string; errorCode?: string; notice?: string };
      expect(anon.mode).toBe('local-mcp-blueprint');
      expect(anon.errorCode).toBe('BYOK_REQUIRED');
      expect(anon.notice).toContain('不提供公共大模型算力');
      expect(upstreamHits).toBe(0);

      // 3. 访客自带合法 BYOK Key → 仅调用访客自己的通道
      const byok = (await (
        await fetch(`${origin}/ai/compose`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            requirement: '订单页',
            framework: 'react',
            override: {
              apiKey: 'sk-visitor-own-key',
              baseUrl: 'https://visitor-byok.example/v1',
              model: 'deepseek-chat',
            },
          }),
        })
      ).json()) as { mode: string; channel?: string; llmCode?: string };
      expect(byok.mode).toBe('llm');
      expect(byok.channel).toBe('user-byok');
      expect(byok.llmCode).toContain('VisitorByok');
      expect(upstreamHits).toBe(1);

      // 4. 站长携带管理员口令 → 校验返回私有模型名，并可正常调用服务端私有算力
      const verify = (await (
        await fetch(`${origin}/admin/verify`, {
          method: 'POST',
          headers: { 'X-MS-Admin-Token': 'owner-private-pass' },
        })
      ).json()) as { ok: boolean; isAdmin: boolean; adminModel: string | null };
      expect(verify.ok).toBe(true);
      expect(verify.adminModel).toBe('owner-private-model');

      const ownerCall = (await (
        await fetch(`${origin}/ai/compose`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-MS-Admin-Token': 'owner-private-pass',
          },
          body: JSON.stringify({ requirement: '站长私有测试', framework: 'react' }),
        })
      ).json()) as { mode: string; channel?: string; unlimitedAdmin?: boolean; llmCode?: string };
      expect(ownerCall.mode).toBe('llm');
      expect(ownerCall.channel).toBe('server-primary');
      expect(ownerCall.unlimitedAdmin).toBe(true);
      expect(ownerCall.llmCode).toContain('OwnerPrivate');
      expect(upstreamHits).toBe(2);
    } finally {
      byokBe.close();
      await new Promise<void>((resolve) => byokSrv.close(() => resolve()));
    }
  });
});

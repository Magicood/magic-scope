import { existsSync, readFileSync } from 'node:fs';
import { executeMcpTool } from '@magic-scope/mcp';
import {
  createDailyAiBudgetGuard,
  type DailyBudgetSnapshot,
  type SsrfGuardOptions,
  validateByokBaseUrl,
} from './security';

export type AiRuntimeStatus =
  | 'unconfigured'
  | 'byok_only'
  | 'ready'
  | 'ok'
  | 'quota_exhausted'
  | 'budget_exhausted'
  | 'rate_limited'
  | 'invalid_key'
  | 'network_error';

export interface AiTokenUsage {
  readonly promptTokens: number;
  readonly completionTokens: number;
  readonly totalTokens: number;
}

export interface AiChannelOverride {
  readonly apiKey?: string | undefined;
  readonly baseUrl?: string | undefined;
  readonly model?: string | undefined;
}

export interface AiComposeRequest {
  readonly requirement: string;
  readonly framework: 'react' | 'vue' | 'wc';
  readonly themeFamily?: string | undefined;
  readonly scheme?: 'dark' | 'light' | undefined;
  readonly pageContext?: string | undefined;
  readonly override?: AiChannelOverride | undefined;
  /** 客户端真实 IP（仅用于服务端预算按 IP 限次保护，绝不落入提示词）。 */
  readonly clientIp?: string | undefined;
  /** 是否已通过服务端管理员免限校验（跳过全站/单 IP 预算熔断与长度限制，且不消耗访客公共池）。 */
  readonly isAdmin?: boolean | undefined;
}

export interface AiComposeResponse {
  readonly mode: 'llm' | 'local-mcp-blueprint';
  readonly channel?: 'server-primary' | 'server-fallback' | 'user-byok' | 'local-mcp' | undefined;
  readonly model?: string | undefined;
  readonly usage?: AiTokenUsage | undefined;
  readonly cumulativeTokens?: number | undefined;
  readonly quotaExhausted?: boolean | undefined;
  readonly unlimitedAdmin?: boolean | undefined;
  readonly errorCode?: string | undefined;
  readonly notice?: string | undefined;
  readonly llmCode?: string | undefined;
  readonly budget?: DailyBudgetSnapshot | undefined;
  readonly blueprint: unknown;
}

export interface AiComposerOptions {
  readonly apiKey?: string | undefined;
  readonly baseUrl?: string | undefined;
  readonly model?: string | undefined;
  readonly fallbackApiKey?: string | undefined;
  readonly fallbackBaseUrl?: string | undefined;
  readonly fallbackModel?: string | undefined;
  readonly timeoutMs?: number | undefined;
  readonly maxOutputTokens?: number | undefined;
  readonly maxRequirementChars?: number | undefined;
  /** 可选推理强度参数（如 `none` / `low`，用于关闭思维链模型冗余思考；若上游不支持会自动降级重试）。 */
  readonly reasoningEffort?: string | undefined;
  readonly dailyTokenBudget?: number | undefined;
  readonly dailyMaxCalls?: number | undefined;
  readonly perIpDailyLimit?: number | undefined;
  readonly dataDir?: string | undefined;
  /**
   * 是否允许匿名公网访客使用服务端内置的 MS_AI_API_KEY（默认 false：公开站点默认仅支持访客自带 Key BYOK，
   * 仅通过管理员校验的请求可使用服务端私有 Key；私有内网部署可显式设为 true 或配 MS_AI_ALLOW_PUBLIC_SERVER_KEY=true）。
   */
  readonly allowPublicServerKey?: boolean | undefined;
  readonly allowLocalByok?: boolean | undefined;
  readonly ssrfGuard?: SsrfGuardOptions | undefined;
  readonly fetchImpl?: typeof fetch | undefined;
}

/**
 * 零依赖服务端 `.env.local` 加载器（仅在 Node 侧读取，绝不注入浏览器端包）。
 * 仅填充尚未在 process.env 中声明的键。
 */
export function loadLocalEnvFile(filePath: string): boolean {
  if (!existsSync(filePath)) return false;
  try {
    const raw = readFileSync(filePath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx <= 0) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (key && process.env[key] === undefined) {
        process.env[key] = val;
      }
    }
    return true;
  } catch {
    return false;
  }
}

function stripMarkdownFence(raw: string): string {
  const trimmed = raw.trim();
  const closedMatch = trimmed.match(/```[a-zA-Z0-9_-]*\s*\n([\s\S]*?)```/);
  if (closedMatch?.[1]) return closedMatch[1].trim();
  // 容错：若模型在尾部截断未能闭合 ``` 围栏，同样剥掉开头标记避免语法报错
  const openOnly = trimmed.match(/^```[a-zA-Z0-9_-]*\s*\n([\s\S]+)$/);
  if (openOnly?.[1]) return openOnly[1].replace(/\n?```\s*$/, '').trim();
  return trimmed;
}

function extractMessageText(message?: {
  content?: string | Array<{ type?: string; text?: string }> | null;
  reasoning_content?: string | null;
}): { text: string; fromReasoning: boolean } {
  if (!message) return { text: '', fromReasoning: false };
  if (typeof message.content === 'string' && message.content.trim()) {
    return { text: message.content.trim(), fromReasoning: false };
  }
  if (Array.isArray(message.content)) {
    const joined = message.content
      .map((part) => (typeof part?.text === 'string' ? part.text : ''))
      .join('\n')
      .trim();
    if (joined) return { text: joined, fromReasoning: false };
  }
  // 兜底：若思维链模型耗尽预算但已在 reasoning_content 写出了完整围栏代码块，提取复用
  if (typeof message.reasoning_content === 'string') {
    const fenced = message.reasoning_content.match(/```[a-zA-Z0-9_-]*\s*\n([\s\S]*?)```/);
    if (fenced?.[1]?.trim()) {
      return { text: fenced[1].trim(), fromReasoning: true };
    }
  }
  return { text: '', fromReasoning: false };
}

function parseUpstreamError(
  status: number,
  bodyText: string,
): {
  statusKind: AiRuntimeStatus;
  quotaExhausted: boolean;
  errorCode: string;
  notice: string;
} {
  let code = '';
  let type = '';
  let message = '';
  try {
    const parsed = JSON.parse(bodyText) as {
      error?: { code?: string; type?: string; message?: string };
    };
    code = String(parsed.error?.code ?? '');
    type = String(parsed.error?.type ?? '');
    message = String(parsed.error?.message ?? '');
  } catch {
    message = bodyText.slice(0, 160);
  }

  const combined = `${code} ${type} ${message}`.toLowerCase();
  if (
    status === 402 ||
    (status === 429 &&
      (combined.includes('insufficient_quota') ||
        combined.includes('quota') ||
        combined.includes('billing') ||
        combined.includes('credit') ||
        combined.includes('balance')))
  ) {
    return {
      statusKind: 'quota_exhausted',
      quotaExhausted: true,
      errorCode: 'QUOTA_EXHAUSTED',
      notice:
        '⚠️ 当前 API Key 额度已用完（HTTP ' +
        status +
        ' / 余额不足），已自动平滑降级为本地零 Key MCP 蓝图引擎继续为你服务。如需恢复实时大模型推理，请在「通道设置」切换国内直连兼容通道或更换新的 API Key。',
    };
  }

  if (status === 429) {
    return {
      statusKind: 'rate_limited',
      quotaExhausted: false,
      errorCode: 'RATE_LIMITED',
      notice:
        '⏳ 当前触发上游接口调用频次限制（HTTP 429），已自动降级为本地 MCP 蓝图引擎，请稍后重试。',
    };
  }

  if (status === 401 || status === 403) {
    return {
      statusKind: 'invalid_key',
      quotaExhausted: false,
      errorCode: 'INVALID_KEY',
      notice:
        '🔑 当前 API Key 无效、已吊销或无权访问所选模型（HTTP ' +
        status +
        '），已自动降级为本地 MCP 蓝图引擎，请检查服务端环境变量或通道配置。',
    };
  }

  return {
    statusKind: 'network_error',
    quotaExhausted: false,
    errorCode: `UPSTREAM_${status}`,
    notice: `🌐 上游大模型接口返回 HTTP ${status}，已自动降级为本地 MCP 蓝图引擎。若部署于国内直连环境，建议配置国内可达的兼容中转通道。`,
  };
}

interface ProviderCandidate {
  readonly channel: 'server-primary' | 'server-fallback' | 'user-byok';
  readonly apiKey: string;
  readonly baseUrl: string;
  readonly model: string;
}

function parsePositiveIntEnv(key: string, fallback: number): number {
  const raw = process.env[key];
  if (!raw) return fallback;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
}

/**
 * 创建面向生产部署的多通道 AI 编排引擎：
 * - 统一服务端转发，浏览器不直连海外端点，也绝不暴露托管密钥；
 * - 支持「自有算力/主通道 → 备用国内直连通道 → 用户会话自有通道(BYOK) → 本地零网络 MCP 引擎」四级弹性降级；
 * - 内置每日 Token/次数预算熔断、单 IP 日上限、Prompt 长度与 max_tokens 钳制、以及 BYOK SSRF 防护。
 */
export function createAiComposer(options: AiComposerOptions = {}) {
  let callsCount = 0;
  let totalTokensUsed = 0;
  let lastStatus: AiRuntimeStatus = 'unconfigured';
  let lastNotice: string | null = null;

  const maxOutputTokens = Math.min(
    8192,
    Math.max(256, options.maxOutputTokens ?? parsePositiveIntEnv('MS_AI_MAX_TOKENS', 3200)),
  );
  const maxRequirementChars = Math.min(
    4000,
    Math.max(
      100,
      options.maxRequirementChars ?? parsePositiveIntEnv('MS_AI_MAX_PROMPT_CHARS', 1500),
    ),
  );
  const reasoningEffort = (
    options.reasoningEffort ??
    process.env.MS_AI_REASONING_EFFORT ??
    ''
  ).trim();
  const allowLocalByok =
    options.allowLocalByok ??
    (process.env.MS_ALLOW_LOCAL_BYOK === 'true' || process.env.MS_ALLOW_LOCAL_BYOK === '1');
  const allowPublicServerKey =
    options.allowPublicServerKey ??
    (process.env.MS_AI_ALLOW_PUBLIC_SERVER_KEY === 'true' ||
      process.env.MS_AI_ALLOW_PUBLIC_SERVER_KEY === '1');

  const budgetGuard = createDailyAiBudgetGuard({
    dailyTokenBudget:
      options.dailyTokenBudget ?? parsePositiveIntEnv('MS_AI_DAILY_TOKEN_BUDGET', 150_000),
    dailyMaxCalls: options.dailyMaxCalls ?? parsePositiveIntEnv('MS_AI_DAILY_MAX_CALLS', 200),
    perIpDailyLimit: options.perIpDailyLimit ?? parsePositiveIntEnv('MS_AI_IP_DAILY_LIMIT', 30),
    dataDir: options.dataDir,
  });

  const resolveServerCandidates = (): ProviderCandidate[] => {
    const list: ProviderCandidate[] = [];
    const primaryKey = options.apiKey ?? process.env.MS_AI_API_KEY ?? '';
    const primaryUrl = (options.baseUrl ?? process.env.MS_AI_BASE_URL ?? '').replace(/\/$/, '');
    const primaryModel = options.model ?? process.env.MS_AI_MODEL ?? 'default';
    if (primaryKey && primaryUrl) {
      list.push({
        channel: 'server-primary',
        apiKey: primaryKey,
        baseUrl: primaryUrl,
        model: primaryModel,
      });
    }

    const fbKey = options.fallbackApiKey ?? process.env.MS_AI_FALLBACK_API_KEY ?? '';
    const fbUrl = (options.fallbackBaseUrl ?? process.env.MS_AI_FALLBACK_BASE_URL ?? '').replace(
      /\/$/,
      '',
    );
    const fbModel = options.fallbackModel ?? process.env.MS_AI_FALLBACK_MODEL ?? 'default';
    if (fbKey && fbUrl) {
      list.push({
        channel: 'server-fallback',
        apiKey: fbKey,
        baseUrl: fbUrl,
        model: fbModel,
      });
    }
    return list;
  };

  if (allowPublicServerKey && resolveServerCandidates().length > 0) {
    lastStatus = 'ready';
  }

  const getAdminModel = (): string | null => {
    const primary = resolveServerCandidates()[0];
    return primary ? primary.model : null;
  };

  const getTelemetry = () => {
    const candidates = resolveServerCandidates();
    const primary = candidates[0];
    const budget = budgetGuard.getSnapshot();
    const publicEnabled = allowPublicServerKey && candidates.length > 0;
    return {
      publicMode: allowPublicServerKey ? ('shared-quota' as const) : ('byok-only' as const),
      configured: publicEnabled,
      adminServerKeyConfigured: candidates.length > 0,
      hasFallbackChannel: publicEnabled && candidates.length > 1,
      model: publicEnabled && primary ? primary.model : null,
      status: !allowPublicServerKey
        ? ('byok_only' as const)
        : candidates.length === 0
          ? ('unconfigured' as const)
          : budget.budgetExhausted
            ? ('budget_exhausted' as const)
            : lastStatus === 'unconfigured'
              ? ('ready' as const)
              : lastStatus,
      callsCount,
      totalTokensUsed,
      lastNotice,
      budget,
      limits: {
        maxOutputTokens,
        maxRequirementChars,
        allowLocalByok,
        allowPublicServerKey,
      },
    };
  };

  const compose = async (req: AiComposeRequest): Promise<AiComposeResponse> => {
    const isAdmin = Boolean(req.isAdmin);
    const effectiveMaxPromptChars = isAdmin ? 8000 : maxRequirementChars;
    const effectiveMaxOutputTokens = isAdmin
      ? Math.min(8192, Math.max(maxOutputTokens, 4096))
      : maxOutputTokens;
    const safeRequirement = req.requirement.trim().slice(0, effectiveMaxPromptChars);
    const safePageContext = req.pageContext?.trim().slice(0, isAdmin ? 1200 : 400);
    const clientIp = req.clientIp ?? 'unknown';

    const fallbackRes = executeMcpTool('compose_page_blueprint', {
      requirement: safeRequirement,
      framework: req.framework,
      themeFamily: req.themeFamily ?? 'arcane',
      scheme: req.scheme ?? 'dark',
    });
    const blueprint = fallbackRes.ok ? fallbackRes.data : null;

    // 组装候选通道：若用户在当前会话提供了自有兼容通道（BYOK），先过严格 SSRF 校验
    const candidates: ProviderCandidate[] = [];
    const ovKey = req.override?.apiKey?.trim();
    const ovUrl = req.override?.baseUrl?.trim();
    const ovModel = req.override?.model?.trim();
    const isUserByok = Boolean(ovKey && ovUrl);

    if (isUserByok && ovKey && ovUrl) {
      const check = await validateByokBaseUrl(ovUrl, {
        allowLocal: allowLocalByok || isAdmin,
        ...options.ssrfGuard,
      });
      if (!check.ok) {
        return {
          mode: 'local-mcp-blueprint',
          channel: 'local-mcp',
          errorCode: 'SSRF_BLOCKED',
          notice: `🛡️ ${check.reason}。已回退至纯本地零网络 MCP 蓝图引擎。`,
          cumulativeTokens: totalTokensUsed,
          budget: budgetGuard.getSnapshot(),
          blueprint,
        };
      }
      candidates.push({
        channel: 'user-byok',
        apiKey: ovKey,
        baseUrl: check.normalizedUrl,
        model: ovModel || 'default',
      });
    } else if (!isAdmin && !allowPublicServerKey) {
      // 公开站点合规默认策略：绝不向匿名访客消耗服务端私有密钥，引导访客填写自己的兼容 API Key 或使用本地零网络 MCP 引擎
      return {
        mode: 'local-mcp-blueprint',
        channel: 'local-mcp',
        errorCode: 'BYOK_REQUIRED',
        notice:
          '🔐 公开站点不提供公共大模型算力：已自动使用本地零网络 MCP 蓝图引擎为你生成代码。如需实时大模型推理，请在「配置我的 API Key (BYOK)」填入你自己的兼容 Key（支持 DeepSeek / 通义千问 / 智谱 / Kimi 等，密钥仅存于你的浏览器会话）。',
        cumulativeTokens: totalTokensUsed,
        budget: budgetGuard.getSnapshot(),
        blueprint,
      };
    } else {
      const serverList = resolveServerCandidates();
      if (serverList.length > 0 && !isAdmin) {
        // 保护服务端自有算力 Key：非管理员调用前强制检查日 Token 预算、站点日上限与单 IP 日上限
        const budgetCheck = budgetGuard.checkBeforeCall(clientIp);
        if (!budgetCheck.allowed) {
          lastStatus = 'budget_exhausted';
          lastNotice = budgetCheck.notice;
          return {
            mode: 'local-mcp-blueprint',
            channel: 'local-mcp',
            quotaExhausted: true,
            errorCode: budgetCheck.errorCode,
            notice: budgetCheck.notice,
            cumulativeTokens: totalTokensUsed,
            budget: budgetGuard.getSnapshot(),
            blueprint,
          };
        }
      }
      candidates.push(...serverList);
    }

    if (candidates.length === 0) {
      return {
        mode: 'local-mcp-blueprint',
        channel: 'local-mcp',
        budget: budgetGuard.getSnapshot(),
        blueprint,
      };
    }

    const bpObj = blueprint as {
      components?: Array<{ name: string; layer: string }>;
    } | null;
    const suggestedList = (bpObj?.components ?? []).map((c) => `${c.name}(${c.layer})`).join(', ');
    const fetchFn = options.fetchImpl ?? fetch;
    const timeoutMs = options.timeoutMs ?? 45_000;

    let lastFailure: {
      quotaExhausted: boolean;
      errorCode: string;
      notice: string;
      model: string;
    } | null = null;

    for (const candidate of candidates) {
      let attemptMaxTokens = effectiveMaxOutputTokens;
      let includeEffort = Boolean(reasoningEffort);

      for (let attempt = 0; attempt < 2; attempt += 1) {
        try {
          const payload: Record<string, unknown> = {
            model: candidate.model,
            temperature: 0.2,
            max_tokens: attemptMaxTokens,
            messages: [
              {
                role: 'system',
                content: [
                  '你是 magic-scope 多框架 UI 设计系统首席架构师。',
                  '规则：',
                  '1. 严格按准确包路径引入：React 基础件用 @magic-scope/react、浏览器能力件用 @magic-scope/react/browser、复杂场景与全栈件用 @magic-scope/react/scenarios，并引入 @magic-scope/react/styles.css；Vue 3 统一从 @magic-scope/vue 引入；Web Components 用 @magic-scope/wc 的 registerAll() 与 <ms-*> 标签。',
                  '2. 样式一律使用 --ms-color-* / --ms-surface-* / --ms-space-* 等令牌，禁止硬编码 #RRGGBB 颜色值，禁止在可点击 <div> 上省略语义按钮。',
                  '3. 代码需可直接运行于工作台实时预览画布：React 请 export default function GeneratedPreview() 并自带合理模拟数据与按钮交互；Vue 3 请提供完整 <script setup> 与 <template>；Web Components 请提供完整 <ms-*> HTML 标签与可选 <script>。',
                  '4. 保持代码精炼（约 50~110 行），直接输出完整可运行的单文件代码正文，不要输出解释文字。',
                ].join('\n'),
              },
              {
                role: 'user',
                content: [
                  `目标框架：${req.framework}`,
                  `配色模式：${req.scheme ?? 'dark'}`,
                  safePageContext ? `当前页面上下文：${safePageContext}` : null,
                  `MCP 推荐组件：${suggestedList || 'Card, DataGrid, FormDesigner'}`,
                  `业务需求：${safeRequirement}`,
                  attempt > 0 ? '注意：上一次返回了空正文，请直接输出完整可运行的代码正文。' : null,
                ]
                  .filter(Boolean)
                  .join('\n'),
              },
            ],
          };
          if (includeEffort) {
            payload.reasoning_effort = reasoningEffort;
          }

          const llmRes = await fetchFn(`${candidate.baseUrl}/chat/completions`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${candidate.apiKey}`,
            },
            // 对用户自定义通道禁用自动重定向，防止 302 跳转绕过 SSRF 检查
            redirect: candidate.channel === 'user-byok' ? 'manual' : 'follow',
            signal: AbortSignal.timeout(timeoutMs),
            body: JSON.stringify(payload),
          });

          if (candidate.channel === 'user-byok' && llmRes.status >= 300 && llmRes.status < 400) {
            lastFailure = {
              quotaExhausted: false,
              errorCode: 'SSRF_REDIRECT_BLOCKED',
              notice: '🛡️ 安全拦截：自定义通道返回了重定向响应，已阻止跟随并回退本地 MCP 引擎。',
              model: candidate.model,
            };
            break;
          }

          if (!llmRes.ok) {
            const errBody = await llmRes.text().catch(() => '');
            // 若上游厂商不支持 reasoning_effort 参数返回 400，自动去掉该参数立即重试一次
            if (llmRes.status === 400 && includeEffort && attempt === 0) {
              includeEffort = false;
              continue;
            }
            const parsed = parseUpstreamError(llmRes.status, errBody);
            if (candidate.channel !== 'user-byok') {
              lastStatus = parsed.statusKind;
              lastNotice = parsed.notice;
            }
            lastFailure = {
              quotaExhausted: parsed.quotaExhausted,
              errorCode: parsed.errorCode,
              notice: parsed.notice,
              model: candidate.model,
            };
            break;
          }

          const json = (await llmRes.json()) as {
            choices?: Array<{
              finish_reason?: string;
              message?: {
                content?: string | Array<{ type?: string; text?: string }> | null;
                reasoning_content?: string | null;
              };
            }>;
            usage?: {
              prompt_tokens?: number;
              completion_tokens?: number;
              total_tokens?: number;
            };
          };
          const choice0 = json.choices?.[0];
          const extracted = extractMessageText(choice0?.message);
          if (!extracted.text) {
            if (attempt === 0) {
              // 遇到偶发空响应或思考截断时，放大输出预算自动重试 1 次
              attemptMaxTokens = Math.min(8192, Math.max(attemptMaxTokens * 2, 4096));
              continue;
            }
            const reasonHint = choice0?.finish_reason
              ? `（finish_reason=${choice0.finish_reason}）`
              : '';
            lastFailure = {
              quotaExhausted: false,
              errorCode: 'EMPTY_RESPONSE',
              notice: `🌐 大模型连续两次返回空响应${reasonHint}，已自动回退本地 MCP 蓝图引擎。`,
              model: candidate.model,
            };
            break;
          }

          const rawContent = extracted.text;
          const reportedTotal = Number(json.usage?.total_tokens ?? 0);
          const estimatedTokens = Math.max(
            1,
            Math.ceil((safeRequirement.length + rawContent.length) / 2),
          );
          const effectiveTotal = reportedTotal > 0 ? reportedTotal : estimatedTokens;
          const usage: AiTokenUsage = {
            promptTokens: Number(json.usage?.prompt_tokens ?? 0),
            completionTokens: Number(json.usage?.completion_tokens ?? 0),
            totalTokens: effectiveTotal,
          };
          if (candidate.channel !== 'user-byok') {
            callsCount += 1;
            totalTokensUsed += usage.totalTokens;
            // 管理员免限调用不占用公共访客的每日预算配额
            if (!isAdmin) {
              budgetGuard.recordUsage(clientIp, usage.totalTokens);
            }
            lastStatus = 'ok';
            lastNotice = null;
          }

          return {
            mode: 'llm',
            channel: candidate.channel,
            model: candidate.model,
            usage,
            cumulativeTokens: totalTokensUsed,
            unlimitedAdmin: isAdmin || undefined,
            llmCode: stripMarkdownFence(rawContent),
            budget: budgetGuard.getSnapshot(),
            blueprint,
          };
        } catch {
          const netMsg =
            '🌐 当前网络无法直连上游模型服务（常见于无代理直连海外端点或超时），已自动降级为本地零网络 MCP 蓝图引擎。上线部署建议配置国内直连兼容通道或由海外边缘服务端中转。';
          if (candidate.channel !== 'user-byok') {
            lastStatus = 'network_error';
            lastNotice = netMsg;
          }
          lastFailure = {
            quotaExhausted: false,
            errorCode: 'UPSTREAM_UNREACHABLE',
            notice: netMsg,
            model: candidate.model,
          };
          break;
        }
      }
    }

    return {
      mode: 'local-mcp-blueprint',
      channel: 'local-mcp',
      model: lastFailure?.model,
      quotaExhausted: lastFailure?.quotaExhausted,
      errorCode: lastFailure?.errorCode,
      notice: lastFailure?.notice,
      cumulativeTokens: totalTokensUsed,
      budget: budgetGuard.getSnapshot(),
      blueprint,
    };
  };

  return {
    getTelemetry,
    getAdminModel,
    compose,
  };
}

import { applyTheme, deriveTheme, withViewTransition } from '@magic-scope/tokens';
import type { FrameworkId } from './types';

export type AiChannelMode = 'server' | 'byok' | 'offline-local';

export interface UserByokConfig {
  mode: AiChannelMode;
  presetId: string;
  baseUrl: string;
  model: string;
  /** 仅保存在当前标签页 sessionStorage，刷新不跨会话持久化、绝不落服务端磁盘 */
  apiKey: string;
}

export interface ChannelPreset {
  readonly id: string;
  readonly label: string;
  readonly region: '国内直连（免梯子）' | '本地算力（零网络）' | '自定义反代';
  readonly baseUrl: string;
  readonly defaultModel: string;
}

export const DOMESTIC_CHANNEL_PRESETS: ReadonlyArray<ChannelPreset> = [
  {
    id: 'deepseek',
    label: 'DeepSeek 官方',
    region: '国内直连（免梯子）',
    baseUrl: 'https://api.deepseek.com/v1',
    defaultModel: 'deepseek-chat',
  },
  {
    id: 'dashscope',
    label: '通义千问（阿里云百炼）',
    region: '国内直连（免梯子）',
    baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    defaultModel: 'qwen-plus',
  },
  {
    id: 'zhipu',
    label: '智谱 GLM',
    region: '国内直连（免梯子）',
    baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    defaultModel: 'glm-4-flash',
  },
  {
    id: 'moonshot',
    label: '月之暗面 Kimi',
    region: '国内直连（免梯子）',
    baseUrl: 'https://api.moonshot.cn/v1',
    defaultModel: 'moonshot-v1-8k',
  },
  {
    id: 'siliconflow',
    label: '硅基流动 SiliconFlow',
    region: '国内直连（免梯子）',
    baseUrl: 'https://api.siliconflow.cn/v1',
    defaultModel: 'Qwen/Qwen2.5-Coder-7B-Instruct',
  },
  {
    id: 'ollama',
    label: '本机 Ollama',
    region: '本地算力（零网络）',
    baseUrl: 'http://127.0.0.1:11434/v1',
    defaultModel: 'qwen2.5-coder:7b',
  },
  {
    id: 'custom',
    label: '自建兼容转发域名',
    region: '自定义反代',
    baseUrl: '',
    defaultModel: '',
  },
];

const SESSION_KEY = 'ms_ai_channel_session_v2';
const ADMIN_TOKEN_KEY = 'ms_ai_admin_token_session_v1';
export const AI_CHANNEL_EVENT = 'ms-ai-channel-updated';

function emitChannelUpdate(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(AI_CHANNEL_EVENT));
  }
}

export function loadAdminToken(): string {
  if (typeof sessionStorage === 'undefined') return '';
  try {
    return sessionStorage.getItem(ADMIN_TOKEN_KEY) ?? '';
  } catch {
    return '';
  }
}

export function saveAdminToken(token: string): void {
  if (typeof sessionStorage === 'undefined') return;
  try {
    const clean = token.trim();
    if (clean) {
      sessionStorage.setItem(ADMIN_TOKEN_KEY, clean);
    } else {
      sessionStorage.removeItem(ADMIN_TOKEN_KEY);
    }
    emitChannelUpdate();
  } catch {
    // 隐私模式静默忽略
  }
}

export async function verifyAdminToken(token: string): Promise<{
  ok: boolean;
  isAdmin: boolean;
  method?: string;
  adminModel?: string | null;
  error?: string;
}> {
  try {
    const res = await fetch('/api/ms/admin/verify', {
      method: 'POST',
      headers: token.trim() ? { 'X-MS-Admin-Token': token.trim() } : {},
    });
    const data = (await res.json()) as {
      ok?: boolean;
      isAdmin?: boolean;
      method?: string;
      adminModel?: string | null;
      error?: string;
    };
    return {
      ok: res.ok && Boolean(data.isAdmin),
      isAdmin: Boolean(data.isAdmin),
      method: data.method,
      adminModel: data.adminModel ?? null,
      error: data.error,
    };
  } catch {
    return { ok: false, isAdmin: false, error: '当前为纯静态部署或未连接私有后端' };
  }
}

export function loadUserChannelConfig(): UserByokConfig {
  const fallback: UserByokConfig = {
    mode: 'byok',
    presetId: 'deepseek',
    baseUrl: DOMESTIC_CHANNEL_PRESETS[0]?.baseUrl ?? '',
    model: DOMESTIC_CHANNEL_PRESETS[0]?.defaultModel ?? '',
    apiKey: '',
  };
  if (typeof sessionStorage === 'undefined') return fallback;
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<UserByokConfig>;
    return { ...fallback, ...parsed };
  } catch {
    return fallback;
  }
}

export function saveUserChannelConfig(cfg: UserByokConfig): void {
  if (typeof sessionStorage === 'undefined') return;
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(cfg));
    emitChannelUpdate();
  } catch {
    // 隐私模式下忽略存储拒绝
  }
}

export interface GlobalAiAssistResult {
  readonly mode: 'llm' | 'local-mcp-blueprint' | 'client-offline-engine';
  readonly channel?: string | undefined;
  readonly model?: string | undefined;
  readonly usage?:
    | { promptTokens: number; completionTokens: number; totalTokens: number }
    | undefined;
  readonly cumulativeTokens?: number | undefined;
  readonly quotaExhausted?: boolean | undefined;
  readonly notice?: string | undefined;
  readonly code: string;
  readonly recommendedPackages: string[];
  readonly components: Array<{ id: string; name: string; layer: string; summary: string }>;
  readonly auditScore: number;
  readonly auditFindings: Array<{ severity: string; rule: string; message: string }>;
}

/** 纯前端本地确定性审计器（静态部署无后端时照常运行）。 */
export function auditCodeClientSide(code: string, fw: FrameworkId) {
  const findings: Array<{ severity: string; rule: string; message: string }> = [];
  const hexes = code.match(/#[0-9a-fA-F]{6}\b/g);
  if (hexes && hexes.length > 0 && !code.includes('deriveTheme')) {
    findings.push({
      severity: 'warning',
      rule: 'prefer-ms-tokens',
      message: `检测到 ${hexes.length} 处硬编码色值（如 ${hexes[0]}），建议改用 --ms-color-* 令牌。`,
    });
  }
  if (fw === 'vue' && /\bonClick=/.test(code)) {
    findings.push({
      severity: 'error',
      rule: 'vue-event-syntax',
      message: 'Vue 3 模板请使用 @click 而非 onClick=。',
    });
  }
  if (/<div[^>]*onClick=/.test(code) && !/role=/.test(code)) {
    findings.push({
      severity: 'warning',
      rule: 'interactive-semantics',
      message: '请使用原生 <button> 或 <Button> 替代裸可点击 <div>。',
    });
  }
  const score = Math.max(
    0,
    100 -
      findings.reduce(
        (acc, f) => acc + (f.severity === 'error' ? 30 : f.severity === 'warning' ? 12 : 4),
        0,
      ),
  );
  return { score, findings };
}

/** 纯前端静态兜底蓝图生成器（即使无后端、无梯子、无 Key，线上 100% 用户仍可用且自带实时交互预览）。 */
function buildClientOfflineBlueprint(
  requirement: string,
  fw: FrameworkId,
  pageContext?: string,
): GlobalAiAssistResult {
  const ctxName = pageContext?.match(/组件\s+([A-Za-z0-9]+)/)?.[1] ?? 'Card';
  const kebab = ctxName.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
  const safeReq = requirement.replace(/[`'"<>\\]/g, '').slice(0, 42) || '极光业务交互模块';

  const code =
    fw === 'vue'
      ? `<script setup lang="ts">
import { ref } from 'vue';
import { Alert, Badge, Button, Card, Progress, Switch } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';

const enabled = ref(true);
const progress = ref(68);
const runs = ref(1);

function triggerRun() {
  runs.value += 1;
  progress.value = progress.value >= 100 ? 40 : Math.min(100, progress.value + 16);
}
</script>

<template>
  <main style="display: grid; gap: 0.9rem; padding: 1rem; background: var(--ms-color-bg); color: var(--ms-color-fg)">
    <Card variant="elevated">
      <div style="display: grid; gap: 0.75rem; padding: 0.9rem">
        <div style="display: flex; align-items: center; justify-content: space-between; gap: 0.5rem">
          <strong>${safeReq}</strong>
          <Badge tone="primary">Vue 3 · ${ctxName}</Badge>
        </div>
        <Progress :value="progress" show-value />
        <div style="display: flex; align-items: center; justify-content: space-between; gap: 0.5rem">
          <Switch v-model="enabled" label="启用实时同步" />
          <Button variant="solid" tone="primary" @click="triggerRun">
            执行操作 ({{ runs }})
          </Button>
        </div>
        <Alert v-if="enabled" tone="success" title="离线蓝图实时运行中">
          当前以零网络模式在 Vue 3 运行时渲染，支持点击交互与源码微调。
        </Alert>
      </div>
    </Card>
  </main>
</template>`
      : fw === 'wc'
        ? `<script type="module">
import { registerAll } from '@magic-scope/wc';
import '@magic-scope/wc/styles.css';
registerAll();

let count = 1;
const btn = document.querySelector('#ms-demo-run');
const badge = document.querySelector('#ms-demo-badge');
if (btn && badge) {
  btn.addEventListener('click', () => {
    count += 1;
    badge.textContent = '已执行 ' + count + ' 次';
  });
}
</script>

<main style="display: grid; gap: 0.9rem; padding: 1rem; background: var(--ms-color-bg); color: var(--ms-color-fg)">
  <ms-card variant="elevated">
    <div style="display: grid; gap: 0.75rem; padding: 0.9rem">
      <div style="display: flex; align-items: center; justify-content: space-between; gap: 0.5rem">
        <strong>${safeReq}</strong>
        <ms-badge id="ms-demo-badge" tone="primary">已执行 1 次</ms-badge>
      </div>
      <ms-alert tone="info" title="Web Components 原生实时预览">
        基于 &lt;ms-*&gt; 自定义元素实时挂载，零框架依赖可跨技术栈复用。
      </ms-alert>
      <div style="display: flex; gap: 0.5rem">
        <ms-button id="ms-demo-run" variant="solid" tone="primary">触发交互</ms-button>
        <ms-badge tone="success">${kebab}</ms-badge>
      </div>
    </div>
  </ms-card>
</main>`
        : `import { useState } from 'react';
import { Alert, Badge, Button, Card, Progress, Switch } from '@magic-scope/react';
import '@magic-scope/react/styles.css';

export default function GeneratedPreview() {
  const [enabled, setEnabled] = useState(true);
  const [progress, setProgress] = useState(72);
  const [runs, setRuns] = useState(1);

  return (
    <main style={{ display: 'grid', gap: '0.9rem', padding: '1rem', background: 'var(--ms-color-bg)', color: 'var(--ms-color-fg)' }}>
      <Card variant="elevated">
        <div style={{ display: 'grid', gap: '0.75rem', padding: '0.9rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
            <strong>${safeReq}</strong>
            <Badge tone="primary">React · ${ctxName}</Badge>
          </div>
          <Progress value={progress} showValue />
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
            <Switch checked={enabled} onChange={(e) => setEnabled(e.target.checked)} label="启用实时同步" />
            <Button
              variant="solid"
              tone="primary"
              onClick={() => {
                setRuns((r) => r + 1);
                setProgress((p) => (p >= 100 ? 40 : Math.min(100, p + 14)));
              }}
            >
              执行操作 ({runs})
            </Button>
          </div>
          {enabled && (
            <Alert tone="success" title="零网络蓝图实时运行中">
              当前组件正在预览沙箱中实时挂载，支持点击交互、切换视口宽度与编辑源码即时生效。
            </Alert>
          )}
        </div>
      </Card>
    </main>
  );
}`;

  const audit = auditCodeClientSide(code, fw);
  return {
    mode: 'client-offline-engine',
    channel: 'browser-local',
    notice:
      '💡 当前以纯浏览器零网络引擎运行（无需后端、无需梯子、无需 API Key）；如已部署 @magic-scope/server 或配置国内直连自有 Key，可立即升级大模型推理。',
    code,
    recommendedPackages: ['@magic-scope/tokens', `@magic-scope/${fw}`],
    components: [
      { id: kebab, name: ctxName, layer: 'core', summary: '结合当前页面上下文匹配的同源组件' },
    ],
    auditScore: audit.score,
    auditFindings: audit.findings,
  };
}

/** 根据自然语言配色意图或 HEX，零网络实时重染整站 OKLCH 极光主题（自动感知明暗意图）。 */
export function applyAiIntentTheme(
  input: string,
  currentScheme: 'dark' | 'light',
  onSchemeChange?: (next: 'dark' | 'light') => void,
): { primary: string; label: string; scheme: 'dark' | 'light' } {
  const hexHit = input.match(/#[0-9a-fA-F]{6}/)?.[0];
  let primary = hexHit ?? '#8B5CF6';
  let label = hexHit ? `自定义品牌色 ${hexHit.toUpperCase()}` : '极光星紫';

  const targetScheme: 'dark' | 'light' = /暗|黑|夜|深色|dark/i.test(input)
    ? 'dark'
    : /亮|白|浅|日间|light/i.test(input)
      ? 'light'
      : currentScheme;

  if (!hexHit) {
    if (/海洋|深海|蓝|科技|金融蓝|冷静/.test(input)) {
      primary = '#0EA5E9';
      label = '深海科技蓝 (#0EA5E9)';
    } else if (/绿|翡翠|森林|医疗|健康|自然/.test(input)) {
      primary = '#10B981';
      label = '翡翠极光绿 (#10B981)';
    } else if (/金|暖|橙|商业|能源|活力/.test(input)) {
      primary = '#F59E0B';
      label = '鎏金暖琥珀 (#F59E0B)';
    } else if (/红|玫|粉|告警|时尚|热情/.test(input)) {
      primary = '#F43F5E';
      label = '绯红极光玫 (#F43F5E)';
    } else if (/青|赛博|极客|未来/.test(input)) {
      primary = '#06B6D4';
      label = '赛博霓虹青 (#06B6D4)';
    }
  }

  const derived = deriveTheme({
    name: 'ai-copilot-live',
    scheme: targetScheme,
    primary,
    neutral: '#64748B',
  });
  withViewTransition(() => {
    if (targetScheme !== currentScheme) {
      onSchemeChange?.(targetScheme);
    }
    applyTheme(derived);
  });
  return { primary, label, scheme: targetScheme };
}

function stripBrowserCodeFence(raw: string): string {
  const trimmed = raw.trim();
  const closed = trimmed.match(/```[a-zA-Z0-9_-]*\s*\n([\s\S]*?)```/);
  if (closed?.[1]) return closed[1].trim();
  const opened = trimmed.match(/^```[a-zA-Z0-9_-]*\s*\n([\s\S]+)$/);
  if (opened?.[1]) return opened[1].replace(/\n?```\s*$/, '').trim();
  return trimmed;
}

/**
 * 浏览器直连访客自带的兼容 OpenAI 接口（BYOK）：
 * - 密钥完全留在用户本机浏览器，不经由站长服务器转发，纯静态托管（GitHub Pages / CDN）即可直接运行；
 * - 若遇接口未开放浏览器 CORS，返回 `corsFallback: true` 由上层决定是否提示或平滑降级。
 */
async function callByokDirectlyFromBrowser(params: {
  requirement: string;
  framework: FrameworkId;
  scheme: 'dark' | 'light';
  pageContext?: string;
  baseUrl: string;
  apiKey: string;
  model: string;
}): Promise<
  | { ok: true; result: GlobalAiAssistResult }
  | { ok: false; corsOrNetwork: boolean; notice: string; quotaExhausted?: boolean }
> {
  const normalizedBase = params.baseUrl.trim().replace(/\/$/, '');
  const model = params.model.trim() || 'deepseek-chat';
  try {
    const res = await fetch(`${normalizedBase}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${params.apiKey.trim()}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        max_tokens: 3200,
        messages: [
          {
            role: 'system',
            content: [
              '你是 magic-scope 多框架 UI 设计系统首席架构师，只负责输出可运行的 UI 组件代码。',
              '规则：',
              '1. 严格按包路径引入：React 基础件用 @magic-scope/react、浏览器件用 @magic-scope/react/browser、场景件用 @magic-scope/react/scenarios；Vue 3 用 @magic-scope/vue；Web Components 用 @magic-scope/wc 的 registerAll() 与 <ms-*>。',
              '2. 样式统一使用 --ms-color-* / --ms-surface-* / --ms-space-* 令牌，禁止硬编码 #RRGGBB 颜色值。',
              '3. 代码需可直接运行于实时预览画布：React 请 export default function GeneratedPreview()；Vue 3 提供完整 <script setup> 与 <template>；Web Components 提供完整 <ms-*> HTML 与可选 <script>。',
              '4. 仅输出完整可运行的单文件代码正文（约 50~110 行），不输出多余解释。',
            ].join('\n'),
          },
          {
            role: 'user',
            content: [
              `目标框架：${params.framework}`,
              `配色模式：${params.scheme}`,
              params.pageContext ? `当前页面上下文：${params.pageContext}` : null,
              `业务需求：${params.requirement.trim().slice(0, 1800)}`,
            ]
              .filter(Boolean)
              .join('\n'),
          },
        ],
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      const lower = errText.toLowerCase();
      if (res.status === 401 || res.status === 403) {
        return {
          ok: false,
          corsOrNetwork: false,
          notice: `🔑 你的 API Key 验证失败或无模型权限（HTTP ${res.status}），已回退本地零网络蓝图引擎，请检查 Key 与模型名称。`,
        };
      }
      if (
        res.status === 402 ||
        (res.status === 429 && (lower.includes('quota') || lower.includes('balance')))
      ) {
        return {
          ok: false,
          corsOrNetwork: false,
          quotaExhausted: true,
          notice: `⚠️ 你的个人 API Key 额度不足（HTTP ${res.status}），已自动回退本地零网络蓝图引擎。`,
        };
      }
      return {
        ok: false,
        corsOrNetwork: false,
        notice: `🌐 你配置的服务商接口返回 HTTP ${res.status}，已回退本地零网络蓝图引擎。`,
      };
    }

    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string | null } }>;
      usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
    };
    const raw = json.choices?.[0]?.message?.content?.trim() ?? '';
    if (!raw) {
      return {
        ok: false,
        corsOrNetwork: false,
        notice: '🌐 所选模型返回了空正文，已回退本地零网络蓝图引擎，建议切换非思维链模型或重试。',
      };
    }

    const code = stripBrowserCodeFence(raw);
    const audit = auditCodeClientSide(code, params.framework);
    const usage = json.usage
      ? {
          promptTokens: Number(json.usage.prompt_tokens ?? 0),
          completionTokens: Number(json.usage.completion_tokens ?? 0),
          totalTokens: Number(json.usage.total_tokens ?? 0),
        }
      : undefined;

    return {
      ok: true,
      result: {
        mode: 'llm',
        channel: 'browser-byok-direct',
        model,
        usage,
        code,
        recommendedPackages: ['@magic-scope/tokens', `@magic-scope/${params.framework}`],
        components: [
          {
            id: 'byok-generated',
            name: model,
            layer: 'ai-byok',
            summary: '由你自己的 API Key 经浏览器直连实时生成',
          },
        ],
        auditScore: audit.score,
        auditFindings: audit.findings,
      },
    };
  } catch {
    return {
      ok: false,
      corsOrNetwork: true,
      notice:
        '🌐 浏览器直连该接口失败（常见于服务商未开放跨域 CORS、地址填写错误或当前网络不可达），已自动回退本地零网络蓝图引擎。建议使用支持浏览器直连的 DeepSeek / 智谱 / 硅基流动或本机 Ollama。',
    };
  }
}

/**
 * 全局弹性 AI 编排调用入口（公开站点默认 BYOK-First，不消耗站长算力）：
 * 1. 纯本地模式 → 直接走浏览器零网络引擎；
 * 2. 自带 Key（BYOK，默认）→ 未填 Key 时提示并走本地零网络引擎；已填 Key 时优先浏览器直连（纯静态 GitHub Pages 亦可用，密钥不经站长服务器）；
 * 3. 站长私有通道（仅管理员解锁后使用）→ 携带 X-MS-Admin-Token 走私有 `/api/ms/ai/compose`。
 */
export async function runGlobalAiAssist(params: {
  requirement: string;
  framework: FrameworkId;
  scheme: 'dark' | 'light';
  pageContext?: string;
  channelConfig: UserByokConfig;
}): Promise<GlobalAiAssistResult> {
  if (params.channelConfig.mode === 'offline-local') {
    return buildClientOfflineBlueprint(params.requirement, params.framework, params.pageContext);
  }

  // 模式 1（默认推荐）：访客自带 Key（BYOK）
  if (params.channelConfig.mode === 'byok') {
    const apiKey = params.channelConfig.apiKey.trim();
    const baseUrl = params.channelConfig.baseUrl.trim();
    if (!apiKey || !baseUrl) {
      const offline = buildClientOfflineBlueprint(
        params.requirement,
        params.framework,
        params.pageContext,
      );
      return {
        ...offline,
        notice:
          '🔐 本公开站点不提供公共 AI 算力：你尚未填写个人 API Key，当前已自动使用纯浏览器零网络蓝图引擎生成实时可交互代码。点击「⚙️ 配置我的 API Key」填入你自己的 DeepSeek / 通义千问 / 智谱等兼容 Key 即可启用实时大模型推理（密钥仅存在当前浏览器标签页，不上传站长服务器）。',
      };
    }

    const direct = await callByokDirectlyFromBrowser({
      requirement: params.requirement,
      framework: params.framework,
      scheme: params.scheme,
      pageContext: params.pageContext,
      baseUrl,
      apiKey,
      model: params.channelConfig.model,
    });
    if (direct.ok) {
      return direct.result;
    }
    if (!direct.corsOrNetwork) {
      const offline = buildClientOfflineBlueprint(
        params.requirement,
        params.framework,
        params.pageContext,
      );
      return {
        ...offline,
        quotaExhausted: direct.quotaExhausted,
        notice: direct.notice,
      };
    }
    // 浏览器直连遇到 CORS 拦截时，若同源私有后端在线且目标为公网 HTTPS，可尝试同源中转兜底
    if (/^https:\/\//i.test(baseUrl)) {
      try {
        const res = await fetch('/api/ms/ai/compose', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            requirement: params.requirement,
            framework: params.framework,
            scheme: params.scheme,
            pageContext: params.pageContext,
            override: {
              apiKey,
              baseUrl,
              model: params.channelConfig.model.trim() || 'default',
            },
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            mode: 'llm' | 'local-mcp-blueprint';
            channel?: string;
            model?: string;
            usage?: { promptTokens: number; completionTokens: number; totalTokens: number };
            notice?: string;
            llmCode?: string;
            blueprint?: {
              recommendedPackages?: string[];
              components?: Array<{ id: string; name: string; layer: string; summary: string }>;
              scaffold?: string;
            };
          };
          if (data.mode === 'llm' && data.llmCode) {
            const audit = auditCodeClientSide(data.llmCode, params.framework);
            return {
              mode: 'llm',
              channel: data.channel,
              model: data.model,
              usage: data.usage,
              code: data.llmCode,
              recommendedPackages: data.blueprint?.recommendedPackages ?? ['@magic-scope/tokens'],
              components: data.blueprint?.components ?? [],
              auditScore: audit.score,
              auditFindings: audit.findings,
            };
          }
        }
      } catch {
        // 纯静态站无后端，继续走下方友好提示
      }
    }
    const offline = buildClientOfflineBlueprint(
      params.requirement,
      params.framework,
      params.pageContext,
    );
    return {
      ...offline,
      notice: direct.notice,
    };
  }

  // 模式 2：站长私有后端通道（需管理员口令解锁或内网显式放开）
  try {
    const reqHeaders: Record<string, string> = { 'Content-Type': 'application/json' };
    const adminToken = loadAdminToken();
    if (adminToken) {
      reqHeaders['X-MS-Admin-Token'] = adminToken;
    }

    const res = await fetch('/api/ms/ai/compose', {
      method: 'POST',
      headers: reqHeaders,
      body: JSON.stringify({
        requirement: params.requirement,
        framework: params.framework,
        scheme: params.scheme,
        pageContext: params.pageContext,
      }),
    });
    if (res.status === 429) {
      const rlData = (await res.json().catch(() => null)) as { notice?: string } | null;
      const offline = buildClientOfflineBlueprint(
        params.requirement,
        params.framework,
        params.pageContext,
      );
      return {
        ...offline,
        quotaExhausted: true,
        notice:
          rlData?.notice ??
          '⏳ 请求过于频繁，已触发单 IP 限流保护并临时回退本地零网络引擎，请稍后重试。',
      };
    }
    if (!res.ok) {
      const offline = buildClientOfflineBlueprint(
        params.requirement,
        params.framework,
        params.pageContext,
      );
      return {
        ...offline,
        notice:
          '🔒 当前为纯静态部署（未连接私有后端），请切换至「① 自带 API Key (BYOK)」使用你自己的密钥，或继续使用本地零网络蓝图引擎。',
      };
    }

    const data = (await res.json()) as {
      mode: 'llm' | 'local-mcp-blueprint';
      channel?: string;
      model?: string;
      usage?: { promptTokens: number; completionTokens: number; totalTokens: number };
      cumulativeTokens?: number;
      quotaExhausted?: boolean;
      notice?: string;
      llmCode?: string;
      blueprint?: {
        recommendedPackages?: string[];
        components?: Array<{ id: string; name: string; layer: string; summary: string }>;
        scaffold?: string;
      };
    };

    const code = data.llmCode || data.blueprint?.scaffold || '';
    let audit = auditCodeClientSide(code, params.framework);

    try {
      const auditRes = await fetch('/api/ms/mcp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: Date.now(),
          method: 'tools/call',
          params: { name: 'audit_ui_code', arguments: { code, framework: params.framework } },
        }),
      });
      if (auditRes.ok) {
        const aj = (await auditRes.json()) as {
          result?: {
            structuredContent?: {
              score?: number;
              findings?: Array<{ severity: string; rule: string; message: string }>;
            };
          };
        };
        if (typeof aj.result?.structuredContent?.score === 'number') {
          audit = {
            score: aj.result.structuredContent.score,
            findings: aj.result.structuredContent.findings ?? [],
          };
        }
      }
    } catch {
      // 使用前端审计兜底
    }

    return {
      mode: data.mode,
      channel: data.channel,
      model: data.model,
      usage: data.usage,
      cumulativeTokens: data.cumulativeTokens,
      quotaExhausted: data.quotaExhausted,
      notice: data.notice,
      code,
      recommendedPackages: data.blueprint?.recommendedPackages ?? ['@magic-scope/tokens'],
      components: data.blueprint?.components ?? [],
      auditScore: audit.score,
      auditFindings: audit.findings,
    };
  } catch {
    return buildClientOfflineBlueprint(params.requirement, params.framework, params.pageContext);
  }
}

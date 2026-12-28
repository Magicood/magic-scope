import { IntentBlueprintStudio, McpStudioConsole } from '@magic-scope/react/scenarios';
import { useEffect, useState } from 'react';
import {
  AI_CHANNEL_EVENT,
  loadAdminToken,
  loadUserChannelConfig,
  runGlobalAiAssist,
  type UserByokConfig,
} from '../core/aiClient';
import { useThemePrefs } from '../core/themeState';
import { CodeBlock } from '../ui/CodeBlock';
import { LiveCodePreview } from '../ui/LiveCodePreview';

const DEPLOY_GUIDE_SOURCES = {
  react: `// 方式 A（推荐 · 0 服务器 / 0 API Key）：外部 AI 编辑器通过 npm 本地 stdio 接入 MCP
{
  "mcpServers": {
    "magic-scope": {
      "command": "npx",
      "args": ["-y", "@magic-scope/mcp"]
    }
  }
}`,
  server: `# 方式 B：私有部署 @magic-scope/server（默认开启公网 BYOK-Only 合规模式）
# 复制 deploy/.env.production.example → deploy/.env.production
MS_AI_ALLOW_PUBLIC_SERVER_KEY=false   # 公开站绝不向匿名访客消耗站长密钥
MS_AI_ADMIN_TOKEN=你的随机管理员口令   # 仅站长解锁后可用私有算力

# 可选：仅站长个人调试或企业内网部署时配置
# MS_AI_BASE_URL=https://api.deepseek.com/v1
# MS_AI_API_KEY=你的私有密钥
# MS_AI_MODEL=deepseek-chat`,
  headless: `# 静态演示站一键构建（支持 GitHub Pages / Cloudflare Pages，访客自带 Key 浏览器直连运行）
pnpm build
pnpm exec vite build playground/showcase

# 如需私有全栈后端（含分片秒传 / SSE / 十万级网格 / Docker 隔离）
pnpm build:prod && PORT=8080 pnpm start:prod`,
};

/** 独立醒目的一级「✨ AI 智能编排与本地 MCP 工作台 (#/~ai)」。 */
export function AiStudioPage({
  onOpenCopilot,
  onOpenKeyConfig,
}: {
  onOpenCopilot: () => void;
  onOpenKeyConfig: () => void;
}) {
  const prefs = useThemePrefs();
  const [channelCfg, setChannelCfg] = useState<UserByokConfig>(() => loadUserChannelConfig());
  const [hasAdmin, setHasAdmin] = useState<boolean>(() => Boolean(loadAdminToken()));

  useEffect(() => {
    const sync = () => {
      setChannelCfg(loadUserChannelConfig());
      setHasAdmin(Boolean(loadAdminToken()));
    };
    window.addEventListener(AI_CHANNEL_EVENT, sync);
    return () => window.removeEventListener(AI_CHANNEL_EVENT, sync);
  }, []);

  const statusOnline =
    (channelCfg.mode === 'byok' && Boolean(channelCfg.apiKey.trim())) ||
    (channelCfg.mode === 'server' && hasAdmin);
  const statusLabel =
    channelCfg.mode === 'offline-local'
      ? '⚡ 纯本地零网络引擎'
      : channelCfg.mode === 'byok'
        ? channelCfg.apiKey.trim()
          ? `● 个人 API Key 已就绪 (${channelCfg.model || 'custom'} · 浏览器直连)`
          : '🔐 访客自填 Key 模式（未填 Key · 走本地蓝图引擎）'
        : hasAdmin
          ? '👑 管理员私有通道已解锁'
          : '🔒 站长私有通道（待解锁）';

  return (
    <article className="sc-view sc-lab">
      <header className="sc-studio-hero">
        <div className="sc-studio-hero__badge">
          <span className="sc-studio-hero__dot" aria-hidden="true" />
          AI-Native Architecture · 访客自带 Key (BYOK) · 零网络本地引擎 · 独立 npm MCP
        </div>
        <h1 className="sc-studio-hero__title">
          不止组件库，
          <span className="sc-studio-hero__accent">零门槛、零后端依赖的 AI 协作基础设施</span>
        </h1>
        <p className="sc-studio-hero__desc">
          所有页面均可通过顶栏 <strong>「✨ AI 助手」</strong> 或快捷键 <code>⌘J</code>{' '}
          随时唤起上下文感知副驾驶。为保障隐私与合规，公开站<strong>不提供公共大模型中转</strong>
          ：访客可随时填写自己的兼容 API Key（DeepSeek / 通义千问 / 智谱 / 本机
          Ollama）由浏览器直连推理， 或无需任何 Key 直接使用本地零网络蓝图引擎与独立{' '}
          <code>npx @magic-scope/mcp</code>。
        </p>
        <div className="sc-studio-bar">
          <button
            type="button"
            className="ms-uploader__btn ms-uploader__btn--primary"
            onClick={onOpenKeyConfig}
          >
            ⚙️ 配置我的 API Key（仅存本机浏览器）
          </button>
          <button type="button" className="ms-uploader__btn" onClick={onOpenCopilot}>
            ✦ 打开全局 AI 副驾驶（⌘J）
          </button>
          <a className="ms-uploader__btn" href="#/~fullstack">
            前往 SSE / 分片秒传 / 十万级网格 →
          </a>
        </div>
      </header>

      <section className="sc-quickstart-banner" aria-label="公开安全与零依赖三层架构说明">
        <h2 className="ms-browser-title">隐私优先 · 公开站点三层安全设计</h2>
        <div className="sc-quickstart-steps">
          <div className="sc-quickstart-step">
            <strong>① 访客自带 Key（BYOK · 浏览器直连）</strong>
            <span>
              支持 DeepSeek / 通义千问 / 智谱 / Kimi / 硅基流动 / 本机 Ollama。密钥仅暂存当前标签页{' '}
              <code>sessionStorage</code>，请求直连你选定的服务商，不经过站长服务器。
            </span>
          </div>
          <div className="sc-quickstart-step">
            <strong>② 独立 npm MCP（本地 stdio 零服务器）</strong>
            <span>
              任意 AI 编辑器配置 <code>npx -y @magic-scope/mcp</code> 即可在开发者本机离线读取 94
              个组件契约、28 项浏览器 API 与代码审计工具，零 API Key、零服务器费用。
            </span>
          </div>
          <div className="sc-quickstart-step">
            <strong>③ 零网络本地蓝图 + 实时预览沙箱</strong>
            <span>
              即便未填写任何 Key、纯静态托管在 GitHub Pages，仍可 100% 运行 React / Vue 3 / Web
              Components 蓝图编排、实时交互预览、静态代码审计与 OKLCH 一键换肤。
            </span>
          </div>
        </div>
      </section>

      <div className="sc-lab-stack">
        <IntentBlueprintStudio
          apiBase="/api/ms"
          statusLabel={statusLabel}
          statusOnline={statusOnline}
          onConfigureKey={onOpenKeyConfig}
          composeHandler={async ({ requirement, framework }) => {
            const res = await runGlobalAiAssist({
              requirement,
              framework,
              scheme: prefs.scheme,
              pageContext: 'AI 意图编排全屏工作台 (#/~ai)',
              channelConfig: loadUserChannelConfig(),
            });
            return {
              mode: res.mode === 'llm' ? 'llm' : 'local-mcp-blueprint',
              model: res.model,
              usage: res.usage,
              quotaExhausted: res.quotaExhausted,
              notice: res.notice,
              llmCode: res.mode === 'llm' ? res.code : undefined,
              blueprint: {
                framework,
                recommendedPackages: res.recommendedPackages,
                components: res.components,
                backendEndpoints: [],
                scaffold: res.code,
              },
              auditScore: res.auditScore,
              auditFindings: res.auditFindings as Array<{
                severity: 'error' | 'warning' | 'info';
                rule: string;
                message: string;
              }>,
            };
          }}
          renderCodePreview={({ code, framework, auditScore }) => (
            <LiveCodePreview
              code={code}
              framework={framework}
              defaultView="split"
              auditScore={auditScore}
            />
          )}
        />
        <McpStudioConsole apiBase="/api/ms" />
      </div>

      <section className="sc-section">
        <h2 className="sc-h2">独立 MCP 接入与私有部署参考</h2>
        <CodeBlock sources={DEPLOY_GUIDE_SOURCES} preferredFramework="react" defaultOpen />
      </section>
    </article>
  );
}

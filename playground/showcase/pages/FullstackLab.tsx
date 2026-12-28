import {
  FileUploadManager,
  FormDesigner,
  IntentBlueprintStudio,
  McpStudioConsole,
  RealtimeCollabHub,
  ServerDataGrid,
} from '@magic-scope/react/scenarios';
import * as MsVue from '@magic-scope/vue';
import { useEffect, useRef, useState } from 'react';
import { createApp, defineComponent, h } from 'vue';
import {
  AI_CHANNEL_EVENT,
  loadAdminToken,
  loadUserChannelConfig,
  runGlobalAiAssist,
  type UserByokConfig,
} from '../core/aiClient';
import { FULLSTACK_GUIDES } from '../core/scenarioGuides';
import { useThemePrefs } from '../core/themeState';
import type { FrameworkId } from '../core/types';
import { LiveCodePreview } from '../ui/LiveCodePreview';
import { UsageGuidePanel } from '../ui/UsageGuidePanel';

type FullstackTab = 'blueprint' | 'mcp' | 'realtime' | 'upload' | 'grid' | 'forms';

function VueFullstackMini() {
  const hostRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const Panel = defineComponent({
      name: 'VueFullstackPanel',
      setup() {
        return () =>
          h('div', { class: 'sc-lab-stack' }, [
            h(MsVue.RealtimeCollabHub, { apiBase: '/api/ms', roomId: 'aurora-studio' }),
            h(MsVue.FileUploadManager),
            h(MsVue.FormDesigner),
          ]);
      },
    });
    const app = createApp(Panel);
    app.mount(el);
    return () => {
      app.unmount();
      el.innerHTML = '';
    };
  }, []);
  return <div ref={hostRef} />;
}

function WcFullstackMini() {
  const hostRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    el.innerHTML = `
      <div class="sc-lab-stack">
        <ms-form-designer></ms-form-designer>
        <ms-calendar-scheduler></ms-calendar-scheduler>
      </div>
    `;
    return () => {
      el.innerHTML = '';
    };
  }, []);
  return <div ref={hostRef} />;
}

/** 全栈后端协同 + 独立 MCP 协议实验室（直接对接挂载在当前展示站的 @magic-scope/server）。 */
export function FullstackLab({ onOpenKeyConfig }: { onOpenKeyConfig?: () => void }) {
  const prefs = useThemePrefs();
  const [fw, setFw] = useState<FrameworkId>('react');
  const [tab, setTab] = useState<FullstackTab>('blueprint');
  const [channelCfg, setChannelCfg] = useState<UserByokConfig>(() => loadUserChannelConfig());
  const [hasAdmin, setHasAdmin] = useState<boolean>(() => Boolean(loadAdminToken()));
  const [health, setHealth] = useState<{
    ok: boolean;
    capabilities: string[];
    aiProviderConfigured?: boolean;
    ai?: { publicMode?: string; model?: string | null; status?: string };
  } | null>(null);

  useEffect(() => {
    const sync = () => {
      setChannelCfg(loadUserChannelConfig());
      setHasAdmin(Boolean(loadAdminToken()));
    };
    window.addEventListener(AI_CHANNEL_EVENT, sync);
    return () => window.removeEventListener(AI_CHANNEL_EVENT, sync);
  }, []);

  useEffect(() => {
    void fetch('/api/ms/health')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setHealth(data);
      })
      .catch(() => setHealth(null));
  }, []);

  const aiStatusOnline =
    (channelCfg.mode === 'byok' && Boolean(channelCfg.apiKey.trim())) ||
    (channelCfg.mode === 'server' && hasAdmin);
  const aiStatusLabel =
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
          @magic-scope/server + @magic-scope/mcp · 零第三方依赖全栈与 AI 协议引擎
        </div>
        <h1 className="sc-studio-hero__title">
          不止前端组件，
          <span className="sc-studio-hero__accent">自带全栈后端协同与独立 MCP 协议</span>
        </h1>
        <p className="sc-studio-hero__desc">
          配套纯手写零依赖 Node.js 后端 <code>@magic-scope/server</code> 已直连本展示站{' '}
          <code>/api/ms/*</code>：提供真实大文件分片上传/断点续传/SHA-256 秒传、SSE
          实时服务端遥测与多标签页协同、十万级服务端真查询网格、表单 Schema 持久化，以及独立可分发的{' '}
          <code>@magic-scope/mcp</code>（stdio CLI + HTTP JSON-RPC 2.0）供任意 AI 研发工具接入。
          {health?.ok
            ? ` 当前后端在线（${health.capabilities.length} 项能力就绪 · 公开 AI 模式：访客自带 Key / 本地零网络 MCP）。`
            : ' 当前为纯静态演示模式（AI 编排支持访客自带 Key 浏览器直连与本地蓝图预览；后端联动需启动 @magic-scope/server）。'}
        </p>

        <div className="sc-studio-bar">
          <fieldset className="sc-studio-modes" aria-label="全栈实验室框架切换">
            {(
              [
                ['react', 'React 全栈控制台'],
                ['vue', 'Vue 3 协同适配'],
                ['wc', 'Web Components 适配'],
              ] as const
            ).map(([k, lab]) => (
              <button
                key={k}
                type="button"
                className="sc-mode-btn"
                data-active={fw === k ? '' : undefined}
                onClick={() => setFw(k)}
              >
                {lab}
              </button>
            ))}
          </fieldset>

          {fw === 'react' && (
            <fieldset className="sc-studio-modes sc-studio-modes--wrap" aria-label="全栈能力切换">
              {(
                [
                  ['blueprint', '✨ AI 意图编排'],
                  ['mcp', 'MCP 协议台'],
                  ['realtime', 'SSE 实时协同'],
                  ['upload', '分片秒传'],
                  ['grid', '十万级网格'],
                  ['forms', '表单持久化'],
                ] as const
              ).map(([k, lab]) => (
                <button
                  key={k}
                  type="button"
                  className="sc-mode-btn"
                  data-active={tab === k ? '' : undefined}
                  onClick={() => setTab(k)}
                >
                  {lab}
                </button>
              ))}
            </fieldset>
          )}
        </div>
      </header>

      {fw === 'vue' ? (
        <VueFullstackMini />
      ) : fw === 'wc' ? (
        <WcFullstackMini />
      ) : (
        <div className="sc-lab-stack">
          {tab === 'blueprint' && (
            <IntentBlueprintStudio
              apiBase="/api/ms"
              statusLabel={aiStatusLabel}
              statusOnline={aiStatusOnline}
              onConfigureKey={onOpenKeyConfig}
              composeHandler={async ({ requirement, framework }) => {
                const res = await runGlobalAiAssist({
                  requirement,
                  framework,
                  scheme: prefs.scheme,
                  pageContext: '全栈实验室 AI 编排 (#/~fullstack)',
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
          )}
          {tab === 'mcp' && <McpStudioConsole apiBase="/api/ms" />}
          {tab === 'realtime' && <RealtimeCollabHub apiBase="/api/ms" roomId="aurora-studio" />}
          {tab === 'upload' && <FileUploadManager apiBase="/api/ms" />}
          {tab === 'grid' && <ServerDataGrid apiBase="/api/ms" />}
          {tab === 'forms' && <FormDesigner apiBase="/api/ms" />}
        </div>
      )}

      {FULLSTACK_GUIDES[tab] && (
        <UsageGuidePanel
          key={`${tab}-${fw}`}
          guide={FULLSTACK_GUIDES[tab]}
          preferredFramework={fw}
          defaultOpen
        />
      )}
    </article>
  );
}

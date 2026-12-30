import { useEffect, useState } from 'react';
import {
  type AiChannelMode,
  applyAiIntentTheme,
  auditCodeClientSide,
  DOMESTIC_CHANNEL_PRESETS,
  type GlobalAiAssistResult,
  loadAdminToken,
  loadUserChannelConfig,
  runGlobalAiAssist,
  saveAdminToken,
  saveUserChannelConfig,
  type UserByokConfig,
  verifyAdminToken,
} from '../core/aiClient';
import { findCatalog } from '../core/catalog';
import { setPrefs, useThemePrefs } from '../core/themeState';
import type { FrameworkId } from '../core/types';
import { LiveCodePreview } from './LiveCodePreview';

export type CopilotTab = 'compose' | 'theme' | 'audit' | 'channel';

export interface GlobalAiCopilotProps {
  open: boolean;
  onClose: () => void;
  activeId: string;
  initialTab?: CopilotTab;
}

function describeCurrentContext(activeId: string): {
  label: string;
  contextText: string;
  prompts: string[];
} {
  if (activeId === '~browser') {
    return {
      label: '浏览器前沿能力实验室',
      contextText: '用户正在浏览 @magic-scope/browser（34 项全端/移动现代 Web API）',
      prompts: [
        '结合 OpfsDrive 和 ImageTranscoder 做一个离线图片压缩与本地草稿箱',
        '用 WebCryptoVault + PasskeyGuard 做一个安全密钥保险箱页面',
      ],
    };
  }
  if (activeId === '~scenarios') {
    return {
      label: '复杂场景引擎实验室',
      contextText: '用户正在浏览 @magic-scope/core 22 大复合场景引擎',
      prompts: [
        '组合 DataGrid、QueryBuilder 和 DiffViewer 做一个研发配置发布台',
        '用 CalendarScheduler 和 KanbanBoard 搭建团队排期协同台',
      ],
    };
  }
  if (activeId === '~fullstack' || activeId === '~ai') {
    return {
      label: 'AI 编排与全栈实验室',
      contextText: '用户正在浏览 @magic-scope/server 与 @magic-scope/mcp',
      prompts: [
        '构建支持十万级服务端查询、大文件秒传与 SSE 实时推送的监控后台',
        '搭建带表单设计器持久化和权限审批的运营中台',
      ],
    };
  }
  const comp = findCatalog(activeId);
  if (comp) {
    return {
      label: `组件 ${comp.name}`,
      contextText: `用户正在查看核心组件 ${comp.name}（id: ${comp.id}，${comp.summary}）`,
      prompts: [
        `基于 ${comp.name} 构建一个带交互状态和极光主题的完整业务卡片`,
        `展示 ${comp.name} 在 Vue 3 下的 v-model 与事件处理最佳实践`,
        `将 ${comp.name} 搭配表单校验和 Toast 提示做成可复用模块`,
      ],
    };
  }
  return {
    label: '多框架极光工作台',
    contextText: '用户正在浏览 magic-scope 多框架工作台（React / Vue 3 / Web Components）',
    prompts: [
      '生成一个包含导航栏、数据概览卡与筛选表格的极光仪表盘',
      '构建带主题切换、命令面板与实时通知的全栈控制台',
    ],
  };
}

/**
 * 全局页面感知 AI 副驾驶抽屉（任意页面点击顶栏「✨ AI 助手」或按 ⌘J 随唤随用）：
 * 公开站点默认 BYOK-First（访客填写自己的 API Key，浏览器直连服务商，不消耗站长算力），
 * 同时内置零网络本地引擎与站长私有管理员通道。
 */
export function GlobalAiCopilot({
  open,
  onClose,
  activeId,
  initialTab = 'compose',
}: GlobalAiCopilotProps) {
  const prefs = useThemePrefs();
  const ctx = describeCurrentContext(activeId);
  const [tab, setTab] = useState<CopilotTab>(initialTab);
  const [fw, setFw] = useState<FrameworkId>('react');
  const [prompt, setPrompt] = useState('');
  const [themePrompt, setThemePrompt] = useState('深海科技蓝极光金融工作台');
  const [themeFeedback, setThemeFeedback] = useState('');
  const [auditInput, setAuditInput] = useState(
    `<div onClick={save} style={{ color: '#ff0055' }}>保存</div>`,
  );
  const [auditResult, setAuditResult] = useState<{
    score: number;
    findings: Array<{ severity: string; rule: string; message: string }>;
  } | null>(null);

  const [channelCfg, setChannelCfg] = useState<UserByokConfig>(() => loadUserChannelConfig());
  const [adminTokenInput, setAdminTokenInput] = useState<string>(() => loadAdminToken());
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [adminModel, setAdminModel] = useState<string | null>(null);
  const [adminMsg, setAdminMsg] = useState('');
  const [serverAi, setServerAi] = useState<{
    publicMode: 'byok-only' | 'shared-quota';
    configured: boolean;
    model: string | null;
    status: string;
    totalTokensUsed: number;
    ratePerMin: number;
    budget?: {
      callsToday: number;
      dailyMaxCalls: number;
      tokensToday: number;
      dailyTokenBudget: number;
      perIpDailyLimit: number;
      budgetExhausted: boolean;
    };
  }>({
    publicMode: 'byok-only',
    configured: false,
    model: null,
    status: 'byok_only',
    totalTokensUsed: 0,
    ratePerMin: 8,
  });
  const [result, setResult] = useState<GlobalAiAssistResult | null>(null);
  const [resultFw, setResultFw] = useState<FrameworkId>('react');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
    }
  }, [open, initialTab]);

  useEffect(() => {
    if (!open) return;
    void fetch('/api/ms/health')
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          d: {
            ai?: {
              publicMode?: 'byok-only' | 'shared-quota';
              configured?: boolean;
              model?: string | null;
              status?: string;
              totalTokensUsed?: number;
              budget?: {
                callsToday: number;
                dailyMaxCalls: number;
                tokensToday: number;
                dailyTokenBudget: number;
                perIpDailyLimit: number;
                budgetExhausted: boolean;
              };
            };
            security?: { aiRateLimitPerMin?: number };
          } | null,
        ) => {
          if (d?.ai) {
            setServerAi({
              publicMode: d.ai.publicMode ?? 'byok-only',
              configured: Boolean(d.ai.configured),
              model: d.ai.model ?? null,
              status: d.ai.status ?? 'byok_only',
              totalTokensUsed: d.ai.totalTokensUsed ?? 0,
              ratePerMin: d.security?.aiRateLimitPerMin ?? 8,
              budget: d.ai.budget,
            });
          }
        },
      )
      .catch(() => {});

    const storedAdmin = loadAdminToken();
    if (storedAdmin) {
      void verifyAdminToken(storedAdmin).then((res) => {
        if (res.isAdmin) {
          setAdminUnlocked(true);
          setAdminModel(res.adminModel ?? null);
          setAdminMsg(
            res.method === 'ip'
              ? '✓ 已命中管理员 IP 白名单，站长私有通道自动生效'
              : '✓ 管理员私有通道已解锁（仅当前标签页有效）',
          );
        }
      });
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, open]);

  const updateChannel = (patch: Partial<UserByokConfig>) => {
    setChannelCfg((prev) => {
      const next = { ...prev, ...patch };
      saveUserChannelConfig(next);
      return next;
    });
  };

  const handleCompose = async (text?: string) => {
    const req = (text ?? prompt).trim() || ctx.prompts[0] || '构建极光业务页面';
    setPrompt(req);
    setBusy(true);
    try {
      const res = await runGlobalAiAssist({
        requirement: req,
        framework: fw,
        scheme: prefs.scheme,
        pageContext: ctx.contextText,
        channelConfig: channelCfg,
      });
      setResult(res);
      setResultFw(fw);
      if (typeof res.cumulativeTokens === 'number') {
        setServerAi((prev) => ({
          ...prev,
          status: res.quotaExhausted ? 'quota_exhausted' : res.mode === 'llm' ? 'ok' : prev.status,
          totalTokensUsed: res.cumulativeTokens ?? prev.totalTokensUsed,
        }));
      }
    } finally {
      setBusy(false);
    }
  };

  if (!open) return null;

  return (
    <div className="sc-copilot-backdrop" role="presentation">
      <button
        type="button"
        className="sc-copilot-scrim"
        aria-label="关闭全局 AI 助手"
        onClick={onClose}
      />
      <aside className="sc-copilot" role="dialog" aria-label="magic-scope 全局 AI 助手">
        <header className="sc-copilot__head">
          <div>
            <div className="sc-copilot__eyebrow">✦ 全局 AI 副驾驶 · ⌘J 随时唤起</div>
            <h2 className="sc-copilot__title">当前上下文：{ctx.label}</h2>
          </div>
          <div className="sc-copilot__head-ops">
            <button
              type="button"
              className="sc-codebtn"
              onClick={() => {
                window.location.hash = '#/~ai';
                onClose();
              }}
              title="打开全屏 AI 编排工作室"
            >
              全屏工作台 ↗
            </button>
            <button type="button" className="sc-codebtn" onClick={onClose}>
              关闭 ✕
            </button>
          </div>
        </header>

        <div className="sc-copilot__status-bar">
          <span
            className="ms-uploader__status"
            data-online={
              channelCfg.mode === 'byok'
                ? channelCfg.apiKey.trim()
                  ? ''
                  : undefined
                : channelCfg.mode === 'server' && (adminUnlocked || serverAi.configured)
                  ? ''
                  : undefined
            }
          >
            {channelCfg.mode === 'offline-local'
              ? '⚡ 纯本地零网络引擎（零 Key / 零网络）'
              : channelCfg.mode === 'byok'
                ? channelCfg.apiKey.trim()
                  ? `● 个人 API Key 已就绪 (${channelCfg.model || 'custom'} · 浏览器直连)`
                  : '🔐 访客自填 Key 模式（未填 Key · 走本地零网络引擎）'
                : adminUnlocked
                  ? `👑 管理员私有通道 (${adminModel || serverAi.model || 'private'})`
                  : serverAi.configured
                    ? `● 私有内网服务端就绪 (${serverAi.model})`
                    : '🔒 站长私有通道（需输入管理员口令解锁）'}
          </span>
          <button
            type="button"
            className="sc-codebtn"
            onClick={() => setTab(tab === 'channel' ? 'compose' : 'channel')}
          >
            ⚙️ 配置我的 API Key
          </button>
        </div>

        <nav className="sc-copilot__tabs" aria-label="AI 助手模式">
          {(
            [
              ['compose', '代码编排'],
              ['theme', '一键换肤'],
              ['audit', '代码审计'],
              ['channel', '我的 API Key'],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              className="sc-mode-btn"
              data-active={tab === k ? '' : undefined}
              onClick={() => setTab(k)}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="sc-copilot__body">
          {tab === 'compose' && (
            <>
              <div className="sc-copilot__chips">
                {ctx.prompts.map((p) => (
                  <button
                    key={p}
                    type="button"
                    className="sc-copilot__chip"
                    onClick={() => void handleCompose(p)}
                  >
                    ✦ {p}
                  </button>
                ))}
              </div>

              <div className="sc-copilot__row">
                {(['react', 'vue', 'wc'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    className={`ms-form-designer__btn ${fw === f ? 'ms-form-designer__btn--primary' : ''}`}
                    onClick={() => setFw(f)}
                  >
                    {f === 'react' ? 'React' : f === 'vue' ? 'Vue 3' : 'Web Components'}
                  </button>
                ))}
                <button
                  type="button"
                  className="ms-uploader__btn ms-uploader__btn--primary"
                  disabled={busy}
                  onClick={() => void handleCompose()}
                >
                  {busy ? '生成中…' : '立即生成'}
                </button>
              </div>

              <textarea
                className="ms-opfs__textarea"
                placeholder={`描述需求（已自动携带「${ctx.label}」上下文）…`}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
              />

              {result?.notice && (
                <div className="ms-ai-notice ms-ai-notice--warn" role="alert">
                  <span>{result.notice}</span>
                </div>
              )}

              {result?.mode === 'llm' && (
                <div className="ms-ai-notice ms-ai-notice--ok" role="status">
                  <span>
                    ✓ 实时模型 <code>{result.model}</code>（{result.channel}）
                  </span>
                  {result.usage && (
                    <span className="ms-uploader__meta">
                      消耗 {result.usage.totalTokens} tokens
                    </span>
                  )}
                </div>
              )}

              {result && (
                <LiveCodePreview
                  code={result.code}
                  framework={resultFw}
                  defaultView="preview"
                  auditScore={result.auditScore}
                  compact
                />
              )}
            </>
          )}

          {tab === 'theme' && (
            <div className="ms-fullstack-hub__box">
              <strong className="ms-uploader__name">自然语言 / 品牌色一键重染整站（零网络）</strong>
              <p className="ms-browser-sub">
                输入氛围词（如「深海科技蓝」「翡翠医疗绿」「鎏金商业暖」）或任意 #RRGGBB
                品牌主色，经 OKLCH 引擎实时重染全站三框架组件。
              </p>
              <div className="sc-copilot__chips">
                {[
                  '深海科技蓝金融暗色',
                  '翡翠极光绿医疗系统',
                  '鎏金暖琥珀商业后台',
                  '赛博霓虹青开发者暗色',
                  '极光星紫经典亮色',
                ].map((mood) => (
                  <button
                    key={mood}
                    type="button"
                    className="sc-copilot__chip"
                    onClick={() => {
                      setThemePrompt(mood);
                      const applied = applyAiIntentTheme(mood, prefs.scheme, (scheme) =>
                        setPrefs({ scheme }),
                      );
                      setThemeFeedback(
                        `✓ 已应用 ${applied.label} · ${applied.scheme === 'dark' ? '暗色' : '亮色'}（整站三框架已实时换肤）`,
                      );
                    }}
                  >
                    🎨 {mood}
                  </button>
                ))}
              </div>
              <input
                type="text"
                className="ms-form-designer__input"
                value={themePrompt}
                onChange={(e) => setThemePrompt(e.target.value)}
                placeholder="输入氛围词或 #0EA5E9…"
              />
              <button
                type="button"
                className="ms-uploader__btn ms-uploader__btn--primary"
                onClick={() => {
                  const applied = applyAiIntentTheme(themePrompt, prefs.scheme, (scheme) =>
                    setPrefs({ scheme }),
                  );
                  setThemeFeedback(
                    `✓ 已应用 ${applied.label} · ${applied.scheme === 'dark' ? '暗色' : '亮色'}（整站三框架已实时换肤）`,
                  );
                }}
              >
                立即重染整站极光主题
              </button>
              {themeFeedback && (
                <div className="ms-ai-notice ms-ai-notice--ok">{themeFeedback}</div>
              )}
            </div>
          )}

          {tab === 'audit' && (
            <div className="ms-fullstack-hub__box">
              <strong className="ms-uploader__name">MCP 契约与样式红线即时审计（零网络）</strong>
              <p className="ms-browser-sub">
                粘贴任意 React / Vue 3 / Web Components
                片段，立即检测硬编码色值、无障碍语义与跨框架事件语法错误。
              </p>
              <textarea
                className="ms-opfs__textarea"
                value={auditInput}
                onChange={(e) => setAuditInput(e.target.value)}
              />
              <button
                type="button"
                className="ms-uploader__btn ms-uploader__btn--primary"
                onClick={() => setAuditResult(auditCodeClientSide(auditInput, fw))}
              >
                执行静态审计
              </button>
              {auditResult && (
                <div className="ms-ai-findings">
                  <strong>综合合规得分：{auditResult.score} / 100</strong>
                  {auditResult.findings.length === 0 ? (
                    <span>✓ 全部符合 magic-scope 设计令牌与无障碍规范！</span>
                  ) : (
                    auditResult.findings.map((f) => (
                      <div key={`${f.rule}-${f.message}`}>
                        [{f.severity.toUpperCase()}] {f.rule}: {f.message}
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {tab === 'channel' && (
            <div className="ms-fullstack-hub__box">
              <strong className="ms-uploader__name">个人 API Key（BYOK）与运行模式配置</strong>
              <p className="ms-browser-sub">
                公开演示站不提供公共大模型算力，也不中转海外大模型。填写你自己的兼容 OpenAI 协议的
                API Key 后，请求直接从当前浏览器发往你选定的服务商（密钥仅存本标签页{' '}
                <code>sessionStorage</code>，关闭即销毁，绝不上传至站长服务器）。
              </p>

              <div className="sc-copilot__row">
                {(
                  [
                    ['byok', '① 个人 API Key (BYOK)'],
                    ['offline-local', '② 纯本地零网络'],
                    ['server', '③ 站长私有通道'],
                  ] as const
                ).map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    className={`ms-form-designer__btn ${channelCfg.mode === m ? 'ms-form-designer__btn--primary' : ''}`}
                    onClick={() => updateChannel({ mode: m as AiChannelMode })}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {channelCfg.mode === 'byok' && (
                <>
                  <p className="ms-browser-sub">
                    一键选择常用合规服务商或本机 Ollama（自动填入接口地址与推荐模型，只需粘贴你的
                    Key）：
                  </p>
                  <div className="sc-copilot__chips">
                    {DOMESTIC_CHANNEL_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        className="sc-copilot__chip"
                        data-active={channelCfg.presetId === preset.id ? '' : undefined}
                        onClick={() =>
                          updateChannel({
                            presetId: preset.id,
                            baseUrl: preset.baseUrl,
                            model: preset.defaultModel,
                          })
                        }
                      >
                        {preset.label} · {preset.region}
                      </button>
                    ))}
                  </div>
                  <input
                    type="url"
                    className="ms-form-designer__input"
                    value={channelCfg.baseUrl}
                    placeholder="兼容 Base URL（如 https://api.deepseek.com/v1）"
                    onChange={(e) => updateChannel({ baseUrl: e.target.value })}
                  />
                  <input
                    type="text"
                    className="ms-form-designer__input"
                    value={channelCfg.model}
                    placeholder="模型名称（如 deepseek-chat / qwen-plus / glm-4-flash）"
                    onChange={(e) => updateChannel({ model: e.target.value })}
                  />
                  <div className="sc-copilot__row">
                    <input
                      type="password"
                      className="ms-form-designer__input"
                      value={channelCfg.apiKey}
                      placeholder="粘贴你自己的 API Key（仅存当前标签页内存）"
                      onChange={(e) => updateChannel({ apiKey: e.target.value })}
                    />
                    {channelCfg.apiKey.trim() && (
                      <button
                        type="button"
                        className="sc-codebtn"
                        onClick={() => updateChannel({ apiKey: '' })}
                      >
                        清除 Key
                      </button>
                    )}
                  </div>
                  <div className="ms-ai-notice ms-ai-notice--ok">
                    <span>
                      {channelCfg.apiKey.trim()
                        ? `✓ 已就绪：切回「代码编排」即可直接通过 ${channelCfg.model || '所选模型'} 实时生成三框架可交互代码。`
                        : '💡 未填 Key 时也可以直接体验：系统会自动使用纯浏览器零网络蓝图引擎、代码审计与 OKLCH 一键换肤。'}
                    </span>
                  </div>
                </>
              )}

              {channelCfg.mode === 'offline-local' && (
                <div className="ms-ai-notice ms-ai-notice--ok">
                  <span>
                    ✓ 已启用纯浏览器确定性引擎：零网络请求、零费用、无需 API
                    Key，即使在纯静态页面上也能 100% 运行三框架蓝图编排、代码审计与 OKLCH 一键换肤。
                  </span>
                </div>
              )}

              {channelCfg.mode === 'server' && (
                <div className="ms-fullstack-hub__box">
                  <strong className="ms-uploader__name">👑 站长私有通道（仅管理员可用）</strong>
                  <p className="ms-browser-sub">
                    公开站点默认已关闭公共算力（<code>MS_AI_ALLOW_PUBLIC_SERVER_KEY=false</code>
                    ）。仅当你部署了自己的私有 <code>@magic-scope/server</code> 并输入{' '}
                    <code>MS_AI_ADMIN_TOKEN</code> 解锁后，才可使用服务端私有密钥。
                  </p>
                  <div className="sc-copilot__row">
                    <input
                      type="password"
                      className="ms-form-designer__input"
                      value={adminTokenInput}
                      placeholder="输入管理员通行口令（MS_AI_ADMIN_TOKEN）"
                      onChange={(e) => setAdminTokenInput(e.target.value)}
                    />
                    <button
                      type="button"
                      className="ms-uploader__btn ms-uploader__btn--primary"
                      onClick={() => {
                        void verifyAdminToken(adminTokenInput).then((res) => {
                          if (res.isAdmin) {
                            saveAdminToken(adminTokenInput);
                            setAdminUnlocked(true);
                            setAdminModel(res.adminModel ?? null);
                            setAdminMsg('✓ 管理员私有通道已解锁（仅当前标签页有效）');
                          } else {
                            saveAdminToken('');
                            setAdminUnlocked(false);
                            setAdminModel(null);
                            setAdminMsg(res.error ?? '口令验证失败');
                          }
                        });
                      }}
                    >
                      验证解锁
                    </button>
                    {adminUnlocked && (
                      <button
                        type="button"
                        className="sc-codebtn"
                        onClick={() => {
                          saveAdminToken('');
                          setAdminTokenInput('');
                          setAdminUnlocked(false);
                          setAdminModel(null);
                          setAdminMsg('已退出管理员私有通道');
                        }}
                      >
                        退出
                      </button>
                    )}
                  </div>
                  {adminMsg && (
                    <div
                      className={`ms-ai-notice ${adminUnlocked ? 'ms-ai-notice--ok' : 'ms-ai-notice--warn'}`}
                    >
                      {adminMsg}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}

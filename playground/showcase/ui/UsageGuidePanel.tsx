import { useEffect, useRef, useState } from 'react';
import {
  type ImplSourceTab,
  type ScenarioImplBundle,
  sliceSourceFile,
} from '../core/scenarioSourceRegistry';
import type { FrameworkId } from '../core/types';
import { CodeBlock, type CodeTabId } from './CodeBlock';

export interface GuideApiRow {
  readonly name: string;
  readonly type: string;
  readonly desc: string;
}

export interface UsageGuideSpec {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  /** 环境前提（例如 HTTPS / localhost / 需用户点击触发） */
  readonly requirement?: string;
  /** 不支持或离线时的自动降级策略 */
  readonly fallback?: string;
  /** 核心 Props / 回调 / 底层引擎函数说明 */
  readonly apis: ReadonlyArray<GuideApiRow>;
  /** React / Vue 3 / Web Components / 纯 JS 内核 / Node 后端多端完整可运行示例代码 */
  readonly sources: Partial<Record<CodeTabId, string>>;
  /** 真实组件与无头内核仓库源码懒加载注册（Vite ?raw 直读，永不漂移） */
  readonly impl?: ScenarioImplBundle;
}

type GuideView = 'demo' | 'impl' | 'api';

const IMPL_TABS: ReadonlyArray<{ id: ImplSourceTab; label: string }> = [
  { id: 'react', label: 'React 实现' },
  { id: 'vue', label: 'Vue 3 实现' },
  { id: 'wc', label: 'Web Components 实现' },
  { id: 'core', label: '@magic-scope/core 引擎' },
];

/** 真实实现源码查看器：按需 `?raw` 直读仓库源文件，带文件路径、行数、复制与 eject 命令提示。 */
function ImplementationSourceViewer({
  bundle,
  preferredFramework,
}: {
  bundle: ScenarioImplBundle;
  preferredFramework?: FrameworkId;
}) {
  const availableTabs = IMPL_TABS.filter((t) => Boolean(bundle.files[t.id]));
  const initialTab: ImplSourceTab =
    preferredFramework && bundle.files[preferredFramework]
      ? preferredFramework
      : (availableTabs[0]?.id ?? 'react');

  const [tab, setTab] = useState<ImplSourceTab>(initialTab);
  const [code, setCode] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const prevFwRef = useRef<FrameworkId | undefined>(preferredFramework);

  useEffect(() => {
    if (preferredFramework !== prevFwRef.current) {
      prevFwRef.current = preferredFramework;
      if (preferredFramework && bundle.files[preferredFramework]) {
        setTab(preferredFramework);
      }
    }
  }, [preferredFramework, bundle]);

  useEffect(() => {
    if (!bundle.files[tab] && availableTabs[0]) {
      setTab(availableTabs[0].id);
    }
  }, [availableTabs, bundle, tab]);

  const entry = bundle.files[tab];

  useEffect(() => {
    if (!entry) return;
    let cancelled = false;
    setLoading(true);
    entry
      .load()
      .then((mod) => {
        if (cancelled) return;
        setCode(sliceSourceFile(mod.default, entry.startMarker, entry.endMarker));
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) {
          setCode('// 源码加载失败，请刷新重试');
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [entry]);

  const lineCount = code ? code.split('\n').length : 0;
  const ejectCmd =
    tab === 'core'
      ? `npx @magic-scope/mcp list`
      : `npx @magic-scope/mcp eject ${bundle.ejectName} --framework ${tab}`;

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      // 忽略剪贴板权限拒绝
    }
  };

  return (
    <div className="sc-impl-box" data-ms-i18n-native>
      <div className="sc-codeblock__bar">
        <div className="sc-codeblock__tabs">
          {availableTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              className="sc-codetab"
              data-active={tab === t.id ? '' : undefined}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="sc-codeblock__actions">
          <button type="button" className="sc-codebtn" onClick={copyCode} disabled={!code}>
            {copied ? '已复制 ✓' : '复制实现源码'}
          </button>
        </div>
      </div>

      {entry && (
        <div className="sc-impl-meta">
          <span className="sc-impl-path">
            源文件：<code>{entry.path}</code>
            {lineCount > 0 ? ` · ${lineCount} 行` : ''}
          </span>
          <span className="sc-impl-eject">
            本地弹出定制：<code>{ejectCmd}</code>
          </span>
        </div>
      )}

      <pre className="sc-code sc-code--demo sc-code--impl">
        <code>{loading ? '// 正在加载仓库真实源码…' : code}</code>
      </pre>
    </div>
  );
}

/**
 * 能力与场景专用「示例源码 + 真实实现源码（仓源直读）+ API 使用说明」三视图文档台，直接挂在实景演示下方。
 */
export function UsageGuidePanel({
  guide,
  preferredFramework,
  defaultOpen = false,
}: {
  guide: UsageGuideSpec;
  preferredFramework?: FrameworkId;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const [view, setView] = useState<GuideView>('demo');
  const hasImpl = Boolean(guide.impl && Object.keys(guide.impl.files).length > 0);

  return (
    <section className="sc-guide" data-open={open ? '' : undefined}>
      <div className="sc-guide__head">
        <div className="sc-guide__meta">
          <span className="sc-guide__badge">{hasImpl ? '源码与说明' : '使用说明'}</span>
          <strong className="sc-guide__title">{guide.title}</strong>
          {guide.requirement && <span className="sc-guide__pill">{guide.requirement}</span>}
        </div>
        <div className="sc-guide__head-actions">
          {open && (
            <div className="sc-guide__views" role="tablist" aria-label="源码与说明视图切换">
              <button
                type="button"
                role="tab"
                aria-selected={view === 'demo'}
                className="sc-codetab"
                data-active={view === 'demo' ? '' : undefined}
                onClick={() => setView('demo')}
              >
                示例源码
              </button>
              {hasImpl && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={view === 'impl'}
                  className="sc-codetab"
                  data-active={view === 'impl' ? '' : undefined}
                  onClick={() => setView('impl')}
                >
                  组件实现源码
                </button>
              )}
              <button
                type="button"
                role="tab"
                aria-selected={view === 'api'}
                className="sc-codetab"
                data-active={view === 'api' ? '' : undefined}
                onClick={() => setView('api')}
              >
                API 与使用说明
              </button>
            </div>
          )}
          <button
            type="button"
            className="sc-codebtn"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? '收起 ▲' : '查看示例与源码 ▼'}
          </button>
        </div>
      </div>

      {open && (
        <div className="sc-guide__body">
          {view === 'demo' && (
            <>
              <p className="sc-guide__summary">
                <strong>与上方实景 1:1 对应：</strong>
                {guide.summary}
              </p>
              <div className="sc-guide__code">
                <CodeBlock
                  sources={guide.sources}
                  preferredFramework={preferredFramework}
                  defaultOpen
                />
              </div>
            </>
          )}

          {view === 'impl' && guide.impl && (
            <>
              <p className="sc-guide__summary">
                <strong>仓库真实源文件直读（零伪代码、永不漂移）：</strong>
                可切换查看 React / Vue 3 / Web Components 组件层以及 <code>@magic-scope/core</code>{' '}
                纯自研无头引擎的完整实现源码。
              </p>
              <ImplementationSourceViewer
                bundle={guide.impl}
                preferredFramework={preferredFramework}
              />
            </>
          )}

          {view === 'api' && (
            <>
              <p className="sc-guide__summary">{guide.summary}</p>
              {guide.fallback && (
                <p className="sc-guide__fallback">
                  <strong>降级策略：</strong>
                  {guide.fallback}
                </p>
              )}
              {guide.apis.length > 0 && (
                <div className="sc-table-wrap">
                  <table className="sc-proptable sc-guide__table">
                    <thead>
                      <tr>
                        <th>Props / 函数 / 端点</th>
                        <th>类型 / 签名</th>
                        <th>说明</th>
                      </tr>
                    </thead>
                    <tbody>
                      {guide.apis.map((row) => (
                        <tr key={row.name}>
                          <td>
                            <code className="sc-code-name">{row.name}</code>
                          </td>
                          <td>
                            <code className="sc-code-type">{row.type}</code>
                          </td>
                          <td>{row.desc}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}

import * as MsCore from '@magic-scope/core';
import * as MsReact from '@magic-scope/react';
import * as MsBrowser from '@magic-scope/react/browser';
import * as MsScenarios from '@magic-scope/react/scenarios';
import * as MsTokens from '@magic-scope/tokens';
import * as MsVue from '@magic-scope/vue';
import * as MsWc from '@magic-scope/wc';
import React, {
  Component,
  type ErrorInfo,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import * as VueMod from 'vue';
import { compileReactTsx, parseVueSfc, parseWebComponentSnippet } from '../core/tsxTranspiler';
import type { FrameworkId } from '../core/types';

export interface LiveCodePreviewProps {
  code: string;
  framework: FrameworkId;
  defaultView?: 'preview' | 'split' | 'code';
  auditScore?: number | null;
  compact?: boolean;
}

type PreviewView = 'preview' | 'split' | 'code';
type ViewportPreset = 'auto' | 'tablet' | 'mobile';

const REACT_ALIASES: Record<string, string> = {
  CardContent: 'CardBody',
  Modal: 'Dialog',
  Typography: 'Paragraph',
  TextField: 'Input',
  CheckboxGroup: 'Checkbox',
};

function makeFallbackComponent(name: string) {
  const Shim = (props: Record<string, unknown>) =>
    React.createElement(
      'div',
      {
        className: 'sc-live-shim',
        style: props.style as React.CSSProperties | undefined,
      },
      props.children
        ? (props.children as ReactNode)
        : React.createElement('span', { className: 'sc-live-shim__tag' }, `<${name} />`),
    );
  Shim.displayName = `PreviewShim(${name})`;
  return Shim;
}

/** 构造安全受控的预览模块加载器：优先命中真实 @magic-scope 三框架导出，缺失导出做智能别名与容错兜底。 */
function createPreviewRequire(): (modPath: string) => Record<string, unknown> {
  const mergedReact: Record<string, unknown> = {
    ...(MsScenarios as Record<string, unknown>),
    ...(MsBrowser as Record<string, unknown>),
    ...(MsReact as Record<string, unknown>),
  };

  const makeSmartProxy = (primary: Record<string, unknown>, fallback?: Record<string, unknown>) =>
    new Proxy(primary, {
      get(target, prop: string | symbol) {
        if (typeof prop === 'symbol') return Reflect.get(target, prop);
        if (prop === '__esModule') return true;
        if (prop === 'default') return target;
        if (prop in target) return target[prop];
        const aliased = REACT_ALIASES[prop];
        if (aliased && aliased in target) return target[aliased];
        if (fallback && prop in fallback) return fallback[prop];
        if (aliased && fallback && aliased in fallback) return fallback[aliased];
        if (/^[A-Z]/.test(prop)) return makeFallbackComponent(prop);
        return undefined;
      },
    });

  const reactNs = makeSmartProxy(MsReact as Record<string, unknown>, mergedReact);
  const browserNs = makeSmartProxy(MsBrowser as Record<string, unknown>, mergedReact);
  const scenariosNs = makeSmartProxy(MsScenarios as Record<string, unknown>, mergedReact);
  const vueNs = makeSmartProxy(MsVue as Record<string, unknown>);

  return (modPath: string): Record<string, unknown> => {
    const clean = modPath.trim();
    if (clean === 'react')
      return { default: React, ...(React as unknown as Record<string, unknown>) };
    if (clean === 'vue')
      return { default: VueMod, ...(VueMod as unknown as Record<string, unknown>) };
    if (clean === '@magic-scope/react') return reactNs;
    if (clean === '@magic-scope/react/browser') return browserNs;
    if (clean === '@magic-scope/react/scenarios') return scenariosNs;
    if (clean === '@magic-scope/vue') return vueNs;
    if (clean === '@magic-scope/wc') return MsWc as unknown as Record<string, unknown>;
    if (clean === '@magic-scope/tokens' || clean === '@magic-scope/tokens/themes') {
      // 预览沙箱隔离全局换肤副作用，避免生成代码改写宿主展示站明暗主题
      return {
        ...(MsTokens as unknown as Record<string, unknown>),
        applyTheme: () => {},
        setTheme: () => {},
        registerProperties: () => {},
      };
    }
    if (clean === '@magic-scope/core') return MsCore as unknown as Record<string, unknown>;
    return makeSmartProxy({});
  };
}

class PreviewErrorBoundary extends Component<
  { resetKey: string; children: ReactNode; onOpenCode: () => void },
  { error: Error | null }
> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  override componentDidUpdate(prevProps: { resetKey: string }) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.error) {
      this.setState({ error: null });
    }
  }

  override componentDidCatch(_err: Error, _info: ErrorInfo) {
    // 已通过界面友好呈现，避免污染父级页面
  }

  override render() {
    if (this.state.error) {
      return (
        <div className="sc-live-err" role="alert">
          <strong>预览运行时异常</strong>
          <p>{this.state.error.message}</p>
          <button type="button" className="sc-codebtn" onClick={this.props.onOpenCode}>
            切到源码微调 ↗
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function ReactLiveStage({
  code,
  runKey,
  onOpenCode,
}: {
  code: string;
  runKey: number;
  onOpenCode: () => void;
}) {
  const compiled = useMemo(() => {
    try {
      const { code: jsBody } = compileReactTsx(code);
      const req = createPreviewRequire();
      // eslint-disable-next-line no-new-func
      const runner = new Function('__msReact', '__msRequire', jsBody) as (
        r: typeof React,
        rq: (p: string) => Record<string, unknown>,
      ) => unknown;
      const Comp = runner(React, req);
      if (typeof Comp === 'function') {
        return { Comp: Comp as React.ComponentType, error: null };
      }
      if (React.isValidElement(Comp)) {
        const ElementWrap = () => Comp;
        return { Comp: ElementWrap as React.ComponentType, error: null };
      }
      return {
        Comp: null,
        error:
          '未检测到可渲染的 React 导出组件（需包含 export default function / export function）',
      };
    } catch (err) {
      return {
        Comp: null,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  }, [code]);

  if (compiled.error || !compiled.Comp) {
    return (
      <div className="sc-live-err" role="alert">
        <strong>React 实时编译提示</strong>
        <p>{compiled.error ?? '无法解析组件'}</p>
        <button type="button" className="sc-codebtn" onClick={onOpenCode}>
          查看或编辑源码 ↗
        </button>
      </div>
    );
  }

  const LiveComp = compiled.Comp;
  return (
    <PreviewErrorBoundary resetKey={`${code}:${runKey}`} onOpenCode={onOpenCode}>
      <LiveComp key={runKey} />
    </PreviewErrorBoundary>
  );
}

function VueLiveStage({ code, onOpenCode }: { code: string; onOpenCode: () => void }) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    setError(null);
    el.innerHTML = '';

    let app: VueMod.App<Element> | null = null;
    let styleEl: HTMLStyleElement | null = null;

    try {
      const sfc = parseVueSfc(code);
      const req = createPreviewRequire();

      if (sfc.styles.trim()) {
        styleEl = document.createElement('style');
        styleEl.textContent = sfc.styles;
        el.appendChild(styleEl);
      }

      const mountTarget = document.createElement('div');
      el.appendChild(mountTarget);

      let componentDef: Record<string, unknown>;
      if (sfc.isOptionsApi) {
        const runnerBody = [
          'let __msDefault = {};',
          'const __msExports = {};',
          sfc.scriptSetupCode,
          'return __msDefault;',
        ].join('\n');
        // eslint-disable-next-line no-new-func
        const opts = new Function('__msRequire', runnerBody)(req) as Record<string, unknown>;
        componentDef = { ...opts, template: sfc.template };
      } else {
        const returnObj = sfc.bindings.length > 0 ? `{ ${sfc.bindings.join(', ')} }` : '{}';
        const setupBody = [sfc.scriptSetupCode, `return ${returnObj};`].join('\n');
        // eslint-disable-next-line no-new-func
        const setupFn = new Function('__msRequire', setupBody) as (
          rq: (p: string) => Record<string, unknown>,
        ) => Record<string, unknown>;
        componentDef = {
          template: sfc.template,
          setup() {
            return setupFn(req);
          },
        };
      }

      app = VueMod.createApp(componentDef);
      app.config.errorHandler = (err) => {
        setError(err instanceof Error ? err.message : String(err));
      };
      // 自动注册全部 @magic-scope/vue 组件，模板中可直接使用 <Button> / <Card> / <Table> 等标签
      for (const [name, comp] of Object.entries(MsVue)) {
        if (/^[A-Z]/.test(name) && (typeof comp === 'object' || typeof comp === 'function')) {
          app.component(name, comp as VueMod.Component);
        }
      }
      app.mount(mountTarget);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }

    return () => {
      if (app) {
        try {
          app.unmount();
        } catch {
          // 忽略卸载期清理异常
        }
      }
      if (styleEl) styleEl.remove();
      el.innerHTML = '';
    };
  }, [code]);

  return (
    <>
      {error && (
        <div className="sc-live-err" role="alert">
          <strong>Vue 3 实时渲染提示</strong>
          <p>{error}</p>
          <button type="button" className="sc-codebtn" onClick={onOpenCode}>
            查看或编辑源码 ↗
          </button>
        </div>
      )}
      <div ref={hostRef} className="sc-live-mount" />
    </>
  );
}

function WcLiveStage({ code, onOpenCode }: { code: string; onOpenCode: () => void }) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    setError(null);
    el.innerHTML = '';

    try {
      const parsed = parseWebComponentSnippet(code);
      if (parsed.styles.trim()) {
        const styleEl = document.createElement('style');
        styleEl.textContent = parsed.styles;
        el.appendChild(styleEl);
      }

      const content = document.createElement('div');
      content.className = 'sc-live-wc-root';
      content.innerHTML =
        parsed.html ||
        '<ms-card variant="elevated"><p style="margin:0;padding:0.75rem">已挂载 Web Components 预览容器</p></ms-card>';
      el.appendChild(content);

      if (parsed.script) {
        // 将脚本内的 document 查询限定在当前预览根节点，避免影响父展示站 DOM
        const scopedDoc = new Proxy(document, {
          get(target, prop: string | symbol) {
            if (prop === 'querySelector') return (sel: string) => content.querySelector(sel);
            if (prop === 'querySelectorAll') return (sel: string) => content.querySelectorAll(sel);
            if (prop === 'getElementById') {
              return (id: string) => content.querySelector(`#${CSS.escape(id)}`);
            }
            const val = Reflect.get(target, prop, target);
            return typeof val === 'function' ? val.bind(target) : val;
          },
        });
        // eslint-disable-next-line no-new-func
        const runScript = new Function('document', 'root', 'MsWc', parsed.script) as (
          d: Document,
          r: HTMLElement,
          wc: typeof MsWc,
        ) => void;
        runScript(scopedDoc, content, MsWc);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }

    return () => {
      el.innerHTML = '';
    };
  }, [code]);

  return (
    <>
      {error && (
        <div className="sc-live-err" role="alert">
          <strong>Web Components 预览提示</strong>
          <p>{error}</p>
          <button type="button" className="sc-codebtn" onClick={onOpenCode}>
            查看或编辑源码 ↗
          </button>
        </div>
      )}
      <div ref={hostRef} className="sc-live-mount" />
    </>
  );
}

/**
 * AI 生成代码的三框架实时可交互预览画布：
 * 支持 React (TSX) / Vue 3 (SFC) / Web Components 浏览器内零 CDN 实时编译挂载、
 * 响应式视口宽度切换、异常边界隔离与实时改码重跑。
 */
export function LiveCodePreview({
  code,
  framework,
  defaultView = 'preview',
  auditScore,
  compact = false,
}: LiveCodePreviewProps) {
  const [draft, setDraft] = useState(code);
  const [view, setView] = useState<PreviewView>(defaultView);
  const [viewport, setViewport] = useState<ViewportPreset>('auto');
  const [runKey, setRunKey] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    void framework;
    setDraft(code);
    setRunKey((k) => k + 1);
  }, [code, framework]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(draft);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      // 忽略剪贴板权限拒绝
    }
  };

  const fwLabel =
    framework === 'react'
      ? 'React 实时预览'
      : framework === 'vue'
        ? 'Vue 3 实时预览'
        : 'Web Components 实时预览';

  return (
    <div className={`sc-live-card ${compact ? 'sc-live-card--compact' : ''}`}>
      <div className="sc-live-bar">
        <div className="sc-live-bar__group">
          <button
            type="button"
            className="sc-mode-btn"
            data-active={view === 'preview' ? '' : undefined}
            onClick={() => setView('preview')}
          >
            👁 实时预览
          </button>
          {!compact && (
            <button
              type="button"
              className="sc-mode-btn"
              data-active={view === 'split' ? '' : undefined}
              onClick={() => setView('split')}
            >
              ⚡ 预览 + 源码
            </button>
          )}
          <button
            type="button"
            className="sc-mode-btn"
            data-active={view === 'code' ? '' : undefined}
            onClick={() => setView('code')}
          >
            {'</>'} 源码
          </button>
          {typeof auditScore === 'number' && (
            <span className="ms-uploader__badge ms-uploader__badge--instant">
              MCP 审计 {auditScore}/100
            </span>
          )}
        </div>

        <div className="sc-live-bar__group">
          {view !== 'code' && (
            <fieldset className="sc-live-vp" aria-label="预览视口宽度">
              {(
                [
                  ['auto', '自适应'],
                  ['tablet', '768'],
                  ['mobile', '390'],
                ] as const
              ).map(([vp, label]) => (
                <button
                  key={vp}
                  type="button"
                  className="sc-live-vp__btn"
                  data-active={viewport === vp ? '' : undefined}
                  onClick={() => setViewport(vp)}
                >
                  {label}
                </button>
              ))}
            </fieldset>
          )}
          <button
            type="button"
            className="sc-codebtn"
            onClick={() => setRunKey((k) => k + 1)}
            title="重置状态并重新运行实时预览"
          >
            ↻ 重跑
          </button>
          <button type="button" className="sc-codebtn" onClick={() => void handleCopy()}>
            {copied ? '已复制 ✓' : '复制'}
          </button>
        </div>
      </div>

      <div className={`sc-live-body sc-live-body--${view}`}>
        {view !== 'code' && (
          <section className="sc-live-stage" aria-label={fwLabel}>
            <div className={`sc-live-frame sc-live-frame--${viewport}`}>
              {framework === 'react' ? (
                <ReactLiveStage code={draft} runKey={runKey} onOpenCode={() => setView('code')} />
              ) : framework === 'vue' ? (
                <VueLiveStage key={runKey} code={draft} onOpenCode={() => setView('code')} />
              ) : (
                <WcLiveStage key={runKey} code={draft} onOpenCode={() => setView('code')} />
              )}
            </div>
          </section>
        )}

        {view !== 'preview' && (
          <div className="sc-live-editor">
            <textarea
              className="sc-live-textarea"
              aria-label="可编辑生成源码（实时同步预览）"
              spellCheck={false}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
          </div>
        )}
      </div>
    </div>
  );
}

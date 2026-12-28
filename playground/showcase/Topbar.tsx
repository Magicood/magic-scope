import { withViewTransition } from '@magic-scope/tokens';
import { useEffect, useRef, useState } from 'react';
import { type Density, type Scheme, setPrefs, type Tri, useThemePrefs } from './core/themeState';

interface SegProps<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}

function Segmented<T extends string>({ label, value, options, onChange }: SegProps<T>) {
  return (
    <fieldset className="sc-seg" aria-label={label}>
      <span className="sc-seg__label">{label}</span>
      <div className="sc-seg__track">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            className="sc-seg__btn"
            aria-pressed={value === o.value}
            data-active={value === o.value ? '' : undefined}
            onClick={() => onChange(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export interface TopbarProps {
  activeId: string;
  query: string;
  onQuery: (q: string) => void;
  onOpenCommand: () => void;
  onOpenAi: () => void;
}

/** 极光工艺单行顶栏:品牌 + 主实验室导航 + 搜索/全局AI/⌘K + 明暗快切与外观参数浮层（严控单行不折行）。 */
export function Topbar({ activeId, query, onQuery, onOpenCommand, onOpenAi }: TopbarProps) {
  const prefs = useThemePrefs();
  const [panelOpen, setPanelOpen] = useState(false);
  const popRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!panelOpen) return;
    const onDown = (e: MouseEvent) => {
      if (popRef.current && !popRef.current.contains(e.target as Node)) {
        setPanelOpen(false);
      }
    };
    window.addEventListener('mousedown', onDown);
    return () => window.removeEventListener('mousedown', onDown);
  }, [panelOpen]);

  return (
    <header className="sc-topbar">
      <a className="sc-topbar__brand" href="#/~studio">
        <span className="sc-topbar__spark" aria-hidden="true">
          ✦
        </span>
        <strong>magic-scope</strong>
        <span className="sc-topbar__tag">React · Vue · WC</span>
      </a>

      <nav className="sc-topbar__nav" aria-label="主导航">
        <a
          className="sc-topbar__pill"
          href="#/~studio"
          data-active={activeId === '~studio' ? '' : undefined}
        >
          工作台
        </a>
        <a
          className="sc-topbar__pill sc-topbar__pill--ai"
          href="#/~ai"
          data-active={activeId === '~ai' ? '' : undefined}
        >
          ✦ AI 编排
        </a>
        <a
          className="sc-topbar__pill"
          href="#/~browser"
          data-active={activeId === '~browser' ? '' : undefined}
        >
          浏览器
        </a>
        <a
          className="sc-topbar__pill"
          href="#/~scenarios"
          data-active={activeId === '~scenarios' ? '' : undefined}
        >
          场景
        </a>
        <a
          className="sc-topbar__pill"
          href="#/~fullstack"
          data-active={activeId === '~fullstack' ? '' : undefined}
        >
          全栈
        </a>
        <a
          className="sc-topbar__pill"
          href="#/~theme"
          data-active={activeId === '~theme' ? '' : undefined}
        >
          主题
        </a>
        <a
          className="sc-topbar__pill"
          href="#/~events"
          data-active={activeId === '~events' ? '' : undefined}
        >
          事件
        </a>
      </nav>

      <div className="sc-topbar__right">
        <label className="sc-search">
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
            <circle cx="7" cy="7" r="5" fill="none" stroke="currentColor" strokeWidth="1.6" />
            <path
              d="M11 11l3.5 3.5"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
          <input
            type="search"
            placeholder="筛组件…"
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            aria-label="搜索组件"
          />
        </label>

        <button
          type="button"
          className="sc-ai-trigger"
          onClick={onOpenAi}
          title="在当前任意页面随时唤起全局 AI 副驾驶 (⌘J)"
        >
          <span>✦ AI 助手</span>
          <kbd>⌘J</kbd>
        </button>

        <button
          type="button"
          className="sc-cmd-trigger"
          onClick={onOpenCommand}
          title="打开全局命令工作台"
        >
          <kbd>⌘K</kbd>
        </button>

        <Segmented<Scheme>
          label="配色"
          value={prefs.scheme}
          options={[
            { value: 'dark', label: '暗' },
            { value: 'light', label: '亮' },
          ]}
          onChange={(v) => withViewTransition(() => setPrefs({ scheme: v }))}
        />

        <div className="sc-appearance" ref={popRef}>
          <button
            type="button"
            className="sc-cmd-trigger"
            aria-expanded={panelOpen}
            onClick={() => setPanelOpen((o) => !o)}
          >
            外观 ▾
          </button>
          {panelOpen && (
            <div className="sc-appearance__pop" role="dialog" aria-label="全局外观调节">
              <Segmented<Density>
                label="密度"
                value={prefs.density}
                options={[
                  { value: 'compact', label: '紧' },
                  { value: 'comfortable', label: '中' },
                  { value: 'spacious', label: '松' },
                ]}
                onChange={(v) => setPrefs({ density: v })}
              />
              <Segmented<Tri>
                label="动效"
                value={prefs.motion}
                options={[
                  { value: 'full', label: '全' },
                  { value: 'subtle', label: '弱' },
                  { value: 'off', label: '关' },
                ]}
                onChange={(v) => setPrefs({ motion: v })}
              />
              <Segmented<Tri>
                label="光影"
                value={prefs.fx}
                options={[
                  { value: 'full', label: '强' },
                  { value: 'subtle', label: '弱' },
                  { value: 'off', label: '关' },
                ]}
                onChange={(v) => setPrefs({ fx: v })}
              />
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

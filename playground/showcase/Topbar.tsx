import { detectBrowserLocale, listLocalePacks } from '@magic-scope/core';
import { withViewTransition } from '@magic-scope/tokens';
import { useEffect, useRef, useState } from 'react';
import { getShowcaseText, shortLocaleCode } from './core/showcaseI18n';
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
  menuOpen: boolean;
  onToggleMenu: () => void;
  onQuery: (q: string) => void;
  onOpenCommand: () => void;
  onOpenAi: () => void;
}

/** 极光工艺极简顶栏:移动端抽屉按钮 + 品牌 + 4 项高频主入口 + 合一搜索/⌘K + 全局AI + 9 语种切换 + 明暗快切与外观浮层（全视口零遮挡不溢出）。 */
export function Topbar({
  activeId,
  query,
  menuOpen,
  onToggleMenu,
  onQuery,
  onOpenCommand,
  onOpenAi,
}: TopbarProps) {
  const prefs = useThemePrefs();
  const txt = getShowcaseText(prefs.locale);
  const locales = listLocalePacks();
  const [panelOpen, setPanelOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const popRef = useRef<HTMLDivElement | null>(null);
  const langRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!panelOpen && !langOpen) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (panelOpen && popRef.current && !popRef.current.contains(target)) {
        setPanelOpen(false);
      }
      if (langOpen && langRef.current && !langRef.current.contains(target)) {
        setLangOpen(false);
      }
    };
    window.addEventListener('mousedown', onDown);
    return () => window.removeEventListener('mousedown', onDown);
  }, [panelOpen, langOpen]);

  const nextScheme: Scheme = prefs.scheme === 'dark' ? 'light' : 'dark';

  const pickLocale = (nextLocale: string) => {
    setPrefs({ locale: nextLocale });
    setLangOpen(false);
  };

  return (
    <header className="sc-topbar">
      <button
        type="button"
        className="sc-menu-btn"
        aria-label={menuOpen ? txt.topbar.closeMenu : txt.topbar.openMenu}
        aria-expanded={menuOpen}
        onClick={onToggleMenu}
      >
        {menuOpen ? (
          <svg viewBox="0 0 18 18" width="18" height="18" aria-hidden="true">
            <path
              d="M4 4l10 10M14 4L4 14"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
        ) : (
          <svg viewBox="0 0 18 18" width="18" height="18" aria-hidden="true">
            <path
              d="M2.5 4.5h13M2.5 9h13M2.5 13.5h13"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
        )}
      </button>

      <a className="sc-topbar__brand" href="#/~studio">
        <span className="sc-topbar__spark" aria-hidden="true">
          ✦
        </span>
        <strong>magic-scope</strong>
        <span className="sc-topbar__tag">React · Vue · WC</span>
      </a>

      <nav className="sc-topbar__nav" aria-label="Main navigation">
        <a
          className="sc-topbar__pill"
          href="#/~studio"
          data-active={activeId === '~studio' ? '' : undefined}
        >
          {txt.nav.studio}
        </a>
        <a
          className="sc-topbar__pill sc-topbar__pill--ai"
          href="#/~ai"
          data-active={activeId === '~ai' ? '' : undefined}
        >
          {txt.nav.ai}
        </a>
        <a
          className="sc-topbar__pill"
          href="#/~theme"
          data-active={activeId === '~theme' ? '' : undefined}
        >
          {txt.nav.theme}
        </a>
        <a
          className="sc-topbar__pill"
          href="#/~events"
          data-active={activeId === '~events' ? '' : undefined}
        >
          {txt.nav.events}
        </a>
      </nav>

      <div className="sc-topbar__right">
        <div className="sc-search">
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
            placeholder={txt.topbar.searchPlaceholder}
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            aria-label={txt.topbar.searchPlaceholder}
          />
          <button type="button" className="sc-search__kbd" onClick={onOpenCommand} title="⌘K">
            <kbd>⌘K</kbd>
          </button>
        </div>

        <button
          type="button"
          className="sc-search-icon-btn"
          onClick={onOpenCommand}
          aria-label={txt.topbar.searchPlaceholder}
          title="⌘K"
        >
          <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
            <circle cx="7" cy="7" r="5" fill="none" stroke="currentColor" strokeWidth="1.7" />
            <path
              d="M11 11l3.5 3.5"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
            />
          </svg>
        </button>

        <button type="button" className="sc-ai-trigger" onClick={onOpenAi} title="AI Copilot (⌘J)">
          <span>
            {txt.topbar.aiShort}
            <span className="sc-ai-trigger__extra">{txt.topbar.aiExtra}</span>
          </span>
          <kbd>⌘J</kbd>
        </button>

        <div className="sc-locale" ref={langRef}>
          <button
            type="button"
            className="sc-cmd-trigger sc-locale__trigger"
            aria-expanded={langOpen}
            aria-label={txt.topbar.language}
            title={`${txt.topbar.language} (${prefs.locale})`}
            onClick={() => {
              setPanelOpen(false);
              setLangOpen((o) => !o);
            }}
          >
            <span aria-hidden="true">🌐</span>
            <span className="sc-locale__code">{shortLocaleCode(prefs.locale)}</span>
          </button>
          {langOpen && (
            <div className="sc-locale__pop" role="dialog" aria-label={txt.topbar.language}>
              <div className="sc-locale__grid">
                {locales.map((pack) => (
                  <button
                    key={pack.locale}
                    type="button"
                    className="sc-locale__opt"
                    data-active={prefs.locale === pack.locale ? '' : undefined}
                    onClick={() => pickLocale(pack.locale)}
                  >
                    <span className="sc-locale__name">{pack.label}</span>
                    <span className="sc-locale__meta">
                      {pack.locale}
                      {pack.dir === 'rtl' ? ' · RTL' : ''}
                    </span>
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="sc-locale__auto"
                onClick={() => pickLocale(detectBrowserLocale('zh-CN'))}
              >
                ↺ {txt.topbar.autoDetect}
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          className="sc-theme-toggle"
          onClick={(e) =>
            withViewTransition(() => setPrefs({ scheme: nextScheme }), {
              x: e.clientX,
              y: e.clientY,
            })
          }
          title={prefs.scheme === 'dark' ? txt.topbar.toLight : txt.topbar.toDark}
          aria-label={prefs.scheme === 'dark' ? txt.topbar.toLight : txt.topbar.toDark}
        >
          {prefs.scheme === 'dark' ? '☀' : '☾'}
        </button>

        <div className="sc-appearance" ref={popRef}>
          <button
            type="button"
            className="sc-cmd-trigger"
            aria-expanded={panelOpen}
            onClick={() => {
              setLangOpen(false);
              setPanelOpen((o) => !o);
            }}
          >
            {txt.topbar.appearance} ▾
          </button>
          {panelOpen && (
            <div className="sc-appearance__pop" role="dialog" aria-label={txt.topbar.appearance}>
              <div className="sc-appearance__lang">
                <span className="sc-seg__label">🌐 {txt.topbar.language}</span>
                <div className="sc-appearance__lang-grid">
                  {locales.map((pack) => (
                    <button
                      key={pack.locale}
                      type="button"
                      className="sc-lang-chip"
                      aria-pressed={prefs.locale === pack.locale}
                      data-active={prefs.locale === pack.locale ? '' : undefined}
                      onClick={() => setPrefs({ locale: pack.locale })}
                    >
                      {pack.label}
                    </button>
                  ))}
                </div>
              </div>
              <Segmented<Scheme>
                label={txt.topbar.scheme}
                value={prefs.scheme}
                options={[
                  { value: 'dark', label: txt.topbar.dark },
                  { value: 'light', label: txt.topbar.light },
                ]}
                onChange={(v) => withViewTransition(() => setPrefs({ scheme: v }))}
              />
              <Segmented<Density>
                label={txt.topbar.density}
                value={prefs.density}
                options={[
                  { value: 'compact', label: txt.topbar.compact },
                  { value: 'comfortable', label: txt.topbar.comfortable },
                  { value: 'spacious', label: txt.topbar.spacious },
                ]}
                onChange={(v) => setPrefs({ density: v })}
              />
              <Segmented<Tri>
                label={txt.topbar.motion}
                value={prefs.motion}
                options={[
                  { value: 'full', label: txt.topbar.full },
                  { value: 'subtle', label: txt.topbar.subtle },
                  { value: 'off', label: txt.topbar.off },
                ]}
                onChange={(v) => setPrefs({ motion: v })}
              />
              <Segmented<Tri>
                label={txt.topbar.fx}
                value={prefs.fx}
                options={[
                  { value: 'full', label: txt.topbar.fxHigh },
                  { value: 'subtle', label: txt.topbar.subtle },
                  { value: 'off', label: txt.topbar.off },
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

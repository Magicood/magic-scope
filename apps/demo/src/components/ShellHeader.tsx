import { applyDocumentLocale, listLocalePacks } from '@magic-scope/core';
import { ColorPicker } from '@magic-scope/react';
import {
  applyCustomTokens,
  applyTheme,
  deriveTheme,
  type RadiusScalePreset,
  resetCustomTokens,
  type SurfaceStylePreset,
  setDensity,
  setFx,
  setMotion,
  withViewTransition,
} from '@magic-scope/tokens';
import { presetFamilies } from '@magic-scope/tokens/themes';
import { useEffect, useRef, useState } from 'react';

export interface AetherPrefs {
  family: string;
  scheme: 'dark' | 'light';
  density: 'compact' | 'comfortable' | 'spacious';
  motion: 'full' | 'subtle' | 'off';
  fx: 'full' | 'subtle' | 'off';
  radiusScale: RadiusScalePreset;
  surfaceStyle: SurfaceStylePreset;
  locale: string;
}

export interface ShellHeaderProps {
  route: string;
  prefs: AetherPrefs;
  unreadCount: number;
  onUpdatePrefs: (patch: Partial<AetherPrefs>) => void;
  onOpenCommand: () => void;
  onOpenNotifications: () => void;
}

export function ShellHeader({
  route,
  prefs,
  unreadCount,
  onUpdatePrefs,
  onOpenCommand,
  onOpenNotifications,
}: ShellHeaderProps) {
  const [popOpen, setPopOpen] = useState(false);
  const [customHex, setCustomHex] = useState('#7C3AED');
  const popRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!popOpen) return;
    const onDown = (e: MouseEvent) => {
      if (popRef.current && !popRef.current.contains(e.target as Node)) {
        setPopOpen(false);
      }
    };
    window.addEventListener('mousedown', onDown);
    return () => window.removeEventListener('mousedown', onDown);
  }, [popOpen]);

  const inWorkspace = route.startsWith('/app');

  return (
    <>
      <header className="ae-header">
        <a className="ae-brand" href="#/">
          <span className="ae-brand__mark" aria-hidden="true">
            ✦
          </span>
          <span>Aether Ops</span>
          <span className="ae-brand__badge">magic-scope</span>
        </a>

        <nav className="ae-nav" aria-label="主导航">
          <a className="ae-nav__link" href="#/" data-active={!inWorkspace ? '' : undefined}>
            总览
          </a>
          <a
            className="ae-nav__link"
            href="#/app/telemetry"
            data-active={route.startsWith('/app/telemetry') ? '' : undefined}
          >
            监控台
          </a>
          <a
            className="ae-nav__link"
            href="#/app/incidents"
            data-active={route.startsWith('/app/incidents') ? '' : undefined}
          >
            告警与协同
          </a>
          <a
            className="ae-nav__link"
            href="#/app/topology"
            data-active={route.startsWith('/app/topology') ? '' : undefined}
          >
            灰度发布
          </a>
          <a
            className="ae-nav__link ae-nav__link--ext"
            href="../"
            title="返回 magic-scope 主展示站"
          >
            展示站 ↗
          </a>
        </nav>

        <div className="ae-header__right">
          <button
            type="button"
            className="ae-chip-btn"
            onClick={onOpenCommand}
            title="唤起全局命令台 (⌘K)"
          >
            <kbd>⌘K</kbd>
          </button>

          <button
            type="button"
            className="ae-chip-btn ae-bell-btn"
            onClick={onOpenNotifications}
            aria-label="打开消息通知中心"
          >
            <span>通知</span>
            {unreadCount > 0 ? <span className="ae-bell-badge">{unreadCount}</span> : null}
          </button>

          <button
            type="button"
            className="ae-icon-btn"
            aria-label={prefs.scheme === 'dark' ? '切换为亮色模式' : '切换为暗色模式'}
            title={prefs.scheme === 'dark' ? '切换为亮色模式' : '切换为暗色模式'}
            onClick={(e) =>
              withViewTransition(
                () => onUpdatePrefs({ scheme: prefs.scheme === 'dark' ? 'light' : 'dark' }),
                { x: e.clientX, y: e.clientY },
              )
            }
          >
            {prefs.scheme === 'dark' ? '☀' : '☾'}
          </button>

          <div className="ae-pop-wrap" ref={popRef}>
            <button
              type="button"
              className="ae-chip-btn"
              aria-expanded={popOpen}
              onClick={() => setPopOpen((o) => !o)}
            >
              外观 ▾
            </button>

            {popOpen && (
              <div className="ae-pop-panel" role="dialog" aria-label="14 主题家族与自定义外观调节">
                <div className="ae-pop-row">
                  <span className="ae-pop-label">界面语言 · i18n（9 种全球语言 + RTL）</span>
                  <div className="ae-swatch-grid">
                    {listLocalePacks().map((pack) => (
                      <button
                        key={pack.locale}
                        type="button"
                        className="ae-swatch-btn"
                        data-active={prefs.locale === pack.locale ? '' : undefined}
                        onClick={() => {
                          applyDocumentLocale(pack.locale);
                          onUpdatePrefs({ locale: pack.locale });
                        }}
                      >
                        {pack.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="ae-pop-row">
                  <span className="ae-pop-label">OKLCH 主题家族（14 家族 · 28 预设）</span>
                  <div className="ae-swatch-grid ae-swatch-grid--4">
                    {presetFamilies.map((f) => (
                      <button
                        key={f.name}
                        type="button"
                        className="ae-swatch-btn"
                        data-active={prefs.family === f.name ? '' : undefined}
                        onClick={(e) => {
                          resetCustomTokens();
                          withViewTransition(() => onUpdatePrefs({ family: f.name }), {
                            x: e.clientX,
                            y: e.clientY,
                          });
                        }}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="ae-pop-row">
                  <span className="ae-pop-label">实时自定义品牌主色</span>
                  <div className="ae-custom-color-row">
                    <ColorPicker
                      size="sm"
                      format="hex"
                      alpha={false}
                      aria-label="实时自定义品牌主色"
                      value={customHex}
                      presets={['#7C3AED', '#2563EB', '#0F766E', '#E11D48', '#D97706']}
                      onChange={(hex) => {
                        setCustomHex(hex);
                        applyTheme(
                          deriveTheme({
                            name: 'aether-custom',
                            scheme: prefs.scheme,
                            primary: hex,
                            neutral: '#64748B',
                          }),
                        );
                      }}
                    />
                    <code>{customHex.toUpperCase()}</code>
                  </div>
                </div>

                <div className="ae-pop-row">
                  <span className="ae-pop-label">圆角与材质</span>
                  <div className="ae-swatch-grid">
                    {(
                      [
                        ['sharp', '锐利'],
                        ['default', '默认'],
                        ['rounded', '柔和'],
                      ] as const
                    ).map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        className="ae-swatch-btn"
                        data-active={prefs.radiusScale === val ? '' : undefined}
                        onClick={() => {
                          applyCustomTokens({ radiusScale: val });
                          onUpdatePrefs({ radiusScale: val });
                        }}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <div className="ae-swatch-grid">
                    {(
                      [
                        ['aurora', '极光'],
                        ['outline', '线框'],
                        ['neon', '霓虹'],
                      ] as const
                    ).map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        className="ae-swatch-btn"
                        data-active={prefs.surfaceStyle === val ? '' : undefined}
                        onClick={() => {
                          applyCustomTokens({ surfaceStyle: val });
                          onUpdatePrefs({ surfaceStyle: val });
                        }}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="ae-pop-row">
                  <span className="ae-pop-label">密度 · 动效 · 光影</span>
                  <div className="ae-swatch-grid">
                    {(
                      [
                        ['compact', '紧'],
                        ['comfortable', '中'],
                        ['spacious', '松'],
                      ] as const
                    ).map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        className="ae-swatch-btn"
                        data-active={prefs.density === val ? '' : undefined}
                        onClick={() => {
                          setDensity(val);
                          onUpdatePrefs({ density: val });
                        }}
                      >
                        密度 {label}
                      </button>
                    ))}
                  </div>
                  <div className="ae-swatch-grid">
                    {(
                      [
                        ['full', '全'],
                        ['subtle', '弱'],
                        ['off', '关'],
                      ] as const
                    ).map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        className="ae-swatch-btn"
                        data-active={prefs.motion === val ? '' : undefined}
                        onClick={() => {
                          setMotion(val);
                          setFx(val);
                          onUpdatePrefs({ motion: val, fx: val });
                        }}
                      >
                        动效 {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <nav className="ae-mobile-nav" aria-label="移动端主导航">
        <a className="ae-mobile-nav__item" href="#/" data-active={!inWorkspace ? '' : undefined}>
          总览
        </a>
        <a
          className="ae-mobile-nav__item"
          href="#/app/telemetry"
          data-active={route.startsWith('/app/telemetry') ? '' : undefined}
        >
          监控台
        </a>
        <a
          className="ae-mobile-nav__item"
          href="#/app/incidents"
          data-active={route.startsWith('/app/incidents') ? '' : undefined}
        >
          告警协同
        </a>
        <a
          className="ae-mobile-nav__item"
          href="#/app/topology"
          data-active={route.startsWith('/app/topology') ? '' : undefined}
        >
          灰度拓扑
        </a>
        <a
          className="ae-mobile-nav__item"
          href="#/app/delivery"
          data-active={route.startsWith('/app/delivery') ? '' : undefined}
        >
          敏捷看板
        </a>
        <a
          className="ae-mobile-nav__item"
          href="#/app/edge"
          data-active={route.startsWith('/app/edge') ? '' : undefined}
        >
          端侧工具
        </a>
      </nav>
    </>
  );
}

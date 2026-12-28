import { setDensity, setFx, setMotion, withViewTransition } from '@magic-scope/tokens';
import { presetFamilies } from '@magic-scope/tokens/themes';
import { useEffect, useRef, useState } from 'react';

export interface AetherPrefs {
  family: string;
  scheme: 'dark' | 'light';
  density: 'compact' | 'comfortable' | 'spacious';
  motion: 'full' | 'subtle' | 'off';
  fx: 'full' | 'subtle' | 'off';
}

export interface ShellHeaderProps {
  route: string;
  prefs: AetherPrefs;
  onUpdatePrefs: (patch: Partial<AetherPrefs>) => void;
  onOpenCommand: () => void;
}

export function ShellHeader({ route, prefs, onUpdatePrefs, onOpenCommand }: ShellHeaderProps) {
  const [popOpen, setPopOpen] = useState(false);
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
    <header className="ae-header">
      <a className="ae-brand" href="#/">
        <span className="ae-brand__mark" aria-hidden="true">
          ✦
        </span>
        <span>Aether Ops</span>
        <span className="ae-brand__badge">magic-scope v0.3</span>
      </a>

      <nav className="ae-nav" aria-label="主导航">
        <a className="ae-nav__link" href="#/" data-active={!inWorkspace ? '' : undefined}>
          能力总览
        </a>
        <a
          className="ae-nav__link"
          href="#/app/telemetry"
          data-active={inWorkspace ? '' : undefined}
        >
          指挥台工作区
        </a>
        <a className="ae-nav__link" href="../" title="返回 magic-scope 主展示站">
          组件展示站 ↗
        </a>
      </nav>

      <div className="ae-header__right">
        <button
          type="button"
          className="ae-chip-btn"
          onClick={onOpenCommand}
          title="唤起全局命令台 (⌘K)"
        >
          <span>快速跳转</span>
          <kbd>⌘K</kbd>
        </button>

        <button
          type="button"
          className="ae-icon-btn"
          aria-label={prefs.scheme === 'dark' ? '切换为亮色模式' : '切换为暗色模式'}
          title={prefs.scheme === 'dark' ? '切换为亮色模式' : '切换为暗色模式'}
          onClick={() =>
            withViewTransition(() =>
              onUpdatePrefs({ scheme: prefs.scheme === 'dark' ? 'light' : 'dark' }),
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
            主题与外观 ▾
          </button>

          {popOpen && (
            <div className="ae-pop-panel" role="dialog" aria-label="OKLCH 主题与五维外观调节">
              <div className="ae-pop-row">
                <span className="ae-pop-label">OKLCH 主题家族（6 套预设）</span>
                <div className="ae-swatch-grid">
                  {presetFamilies.map((f) => (
                    <button
                      key={f.name}
                      type="button"
                      className="ae-swatch-btn"
                      data-active={prefs.family === f.name ? '' : undefined}
                      onClick={() => withViewTransition(() => onUpdatePrefs({ family: f.name }))}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="ae-pop-row">
                <span className="ae-pop-label">密度</span>
                <div className="ae-swatch-grid">
                  {(
                    [
                      ['compact', '紧凑'],
                      ['comfortable', '默认'],
                      ['spacious', '宽松'],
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
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="ae-pop-row">
                <span className="ae-pop-label">动效强度</span>
                <div className="ae-swatch-grid">
                  {(
                    [
                      ['full', '完整'],
                      ['subtle', '克制'],
                      ['off', '关闭'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      className="ae-swatch-btn"
                      data-active={prefs.motion === val ? '' : undefined}
                      onClick={() => {
                        setMotion(val);
                        onUpdatePrefs({ motion: val });
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="ae-pop-row">
                <span className="ae-pop-label">极光光影</span>
                <div className="ae-swatch-grid">
                  {(
                    [
                      ['full', '强光'],
                      ['subtle', '微光'],
                      ['off', '无光'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      className="ae-swatch-btn"
                      data-active={prefs.fx === val ? '' : undefined}
                      onClick={() => {
                        setFx(val);
                        onUpdatePrefs({ fx: val });
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

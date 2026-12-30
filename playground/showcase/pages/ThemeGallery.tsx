import { pickScreenColor } from '@magic-scope/browser';
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  ColorPicker,
  Input,
  Kbd,
  Progress,
  Slider,
  Switch,
  Tag,
} from '@magic-scope/react';
import {
  applyCustomTokens,
  applyTheme,
  compileThemeToCss,
  deriveTheme,
  type FontPreset,
  getTheme,
  presetFamilies,
  type RadiusScalePreset,
  resetCustomTokens,
  type SurfaceStylePreset,
  withViewTransition,
} from '@magic-scope/tokens';
import * as MsVue from '@magic-scope/vue';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createApp, defineComponent, h, ref } from 'vue';
import { useShowcaseTranslator } from '../core/localeCatalog';
import { type Scheme, setPrefs, type Tri, useThemePrefs } from '../core/themeState';
import type { FrameworkId } from '../core/types';
import { CodeBlock } from '../ui/CodeBlock';

interface SavedCustomTheme {
  id: string;
  name: string;
  primary: string;
  accent: string;
  neutral: string;
  radiusScale: RadiusScalePreset;
  surfaceStyle: SurfaceStylePreset;
  fontPreset: FontPreset;
  glowIntensity: number;
}

const CUSTOM_STORAGE_KEY = 'ms-custom-themes-v1';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const n = Number.parseInt(full, 16);
  if (Number.isNaN(n)) return [124, 58, 237];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
}

function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return Number(((hi + 0.05) / (lo + 0.05)).toFixed(2));
}

function loadSavedThemes(): SavedCustomTheme[] {
  try {
    const raw = localStorage.getItem(CUSTOM_STORAGE_KEY);
    if (raw) return JSON.parse(raw) as SavedCustomTheme[];
  } catch {
    /* noop */
  }
  return [];
}

function Seg<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: [T, string][];
  onChange: (v: T) => void;
}) {
  return (
    <fieldset className="sc-seg2" aria-label={label}>
      <span className="sc-gallery__diallabel">{label}</span>
      {options.map(([v, lab]) => (
        <button
          key={v}
          type="button"
          className="sc-seg2__btn"
          data-active={value === v ? '' : undefined}
          aria-pressed={value === v}
          onClick={() => onChange(v)}
        >
          {lab}
        </button>
      ))}
    </fieldset>
  );
}

function VueThemeSampler() {
  const hostRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const Panel = defineComponent({
      name: 'VueThemeSamplerPanel',
      setup() {
        const text = ref('Vue 3 主题采样');
        const on = ref(true);
        const val = ref(48);
        return () =>
          h('div', { class: 'sc-sampler' }, [
            h('div', { class: 'sc-sampler__row' }, [
              h(MsVue.Button, null, () => '主操作'),
              h(MsVue.Button, { variant: 'outline' }, () => '描边'),
              h(MsVue.Button, { variant: 'ghost' }, () => '文本'),
              h(MsVue.Kbd, { keys: ['⌘', 'K'] }),
            ]),
            h('div', { class: 'sc-sampler__row' }, [
              h(MsVue.Badge, { tone: 'primary' }, () => 'Primary'),
              h(MsVue.Badge, { tone: 'accent' }, () => 'Accent'),
              h(MsVue.Badge, { tone: 'success', variant: 'solid' }, () => 'Success'),
              h(MsVue.Badge, { tone: 'warning', variant: 'solid' }, () => 'Warning'),
              h(MsVue.Badge, { tone: 'danger', variant: 'solid' }, () => 'Danger'),
              h(MsVue.Tag, { tone: 'primary' }, () => 'Vue 3'),
              h(MsVue.Tag, { tone: 'success' }, () => '实时换肤'),
            ]),
            h('div', { class: 'sc-sampler__row' }, [
              h(MsVue.Avatar, { name: 'Mira Chen' }),
              h(MsVue.Avatar, { name: 'Jonas Park', shape: 'square' }),
              h(MsVue.Input, {
                modelValue: text.value,
                'onUpdate:modelValue': (v: string) => {
                  text.value = v;
                },
                style: { inlineSize: '12rem' },
              }),
              h(MsVue.Switch, {
                modelValue: on.value,
                'onUpdate:modelValue': (v: boolean) => {
                  on.value = v;
                },
              }),
            ]),
            h('div', { class: 'sc-sampler__row', style: { alignItems: 'stretch' } }, [
              h(MsVue.Card, { variant: 'elevated', style: { maxInlineSize: '15rem' } }, () => [
                h('strong', null, 'Vue 3 采样卡片'),
                h(
                  'p',
                  { style: { margin: '0.4rem 0 0', color: 'var(--ms-color-fg-muted)' } },
                  '共享同一套 OKLCH 令牌，切色零闪烁。',
                ),
              ]),
              h(
                'div',
                { style: { display: 'grid', gap: '0.75rem', flex: 1, minInlineSize: '12rem' } },
                [
                  h(
                    MsVue.Alert,
                    { tone: 'info' },
                    () => 'Vue 3 组件实时跟随全局主题与自定义覆写。',
                  ),
                  h(MsVue.Progress, { value: val.value }),
                  h(MsVue.Slider, {
                    modelValue: val.value,
                    'onUpdate:modelValue': (v: number) => {
                      val.value = v;
                    },
                    showValue: true,
                  }),
                ],
              ),
            ]),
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

function WcThemeSampler() {
  const hostRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    el.innerHTML = `
      <div class="sc-sampler">
        <div class="sc-sampler__row">
          <ms-button>主操作</ms-button>
          <ms-button variant="outline">描边</ms-button>
          <ms-button variant="ghost">文本</ms-button>
          <ms-kbd keys="⌘,K"></ms-kbd>
        </div>
        <div class="sc-sampler__row">
          <ms-badge tone="primary">Primary</ms-badge>
          <ms-badge tone="accent">Accent</ms-badge>
          <ms-badge tone="success" variant="solid">Success</ms-badge>
          <ms-badge tone="warning" variant="solid">Warning</ms-badge>
          <ms-badge tone="danger" variant="solid">Danger</ms-badge>
          <ms-tag tone="primary">Web Components</ms-tag>
          <ms-tag tone="success">实时换肤</ms-tag>
        </div>
        <div class="sc-sampler__row">
          <ms-avatar name="Mira Chen"></ms-avatar>
          <ms-avatar name="Jonas Park" shape="square"></ms-avatar>
          <ms-input value="WC 主题采样" style="inline-size:12rem"></ms-input>
          <ms-switch checked></ms-switch>
        </div>
        <div class="sc-sampler__row" style="align-items:stretch">
          <ms-card variant="elevated" title="WC 采样卡片" style="max-inline-size:15rem">
            原生自定义元素直享全局 OKLCH CSS 变量，零框架运行时。
          </ms-card>
          <div style="display:grid;gap:0.75rem;flex:1;min-inline-size:12rem">
            <ms-alert tone="info">Web Components 组件同步响应明暗与自定义令牌。</ms-alert>
            <ms-progress value="66"></ms-progress>
            <ms-slider value="44" show-value></ms-slider>
          </div>
        </div>
      </div>
    `;
    return () => {
      el.innerHTML = '';
    };
  }, []);
  return <div ref={hostRef} />;
}

const TRI_LABEL: Record<Tri, string> = { full: '全', subtle: '弱', off: '关' };

/** 预设画廊与主题自定义工坊：14 大预设家族（28 套明暗主题） + OKLCH 自定义色板/圆角/材质/字族/辉光/WCAG 对比度/本地保存与导出。 */
export function ThemeGallery() {
  const prefs = useThemePrefs();
  const tr = useShowcaseTranslator(prefs.locale);
  const [fw, setFw] = useState<FrameworkId>('react');

  // 自定义主题工坊状态
  const [customActive, setCustomActive] = useState(false);
  const [customPrimary, setCustomPrimary] = useState('#7C3AED');
  const [customAccent, setCustomAccent] = useState('#EC4899');
  const [customNeutral, setCustomNeutral] = useState('#1E1B2E');
  const [radiusScale, setRadiusScale] = useState<RadiusScalePreset>('default');
  const [surfaceStyle, setSurfaceStyle] = useState<SurfaceStylePreset>('aurora');
  const [fontPreset, setFontPreset] = useState<FontPreset>('sans');
  const [glowIntensity, setGlowIntensity] = useState(0.7);
  const [themeLabelInput, setThemeLabelInput] = useState('');
  const [savedThemes, setSavedThemes] = useState<SavedCustomTheme[]>(loadSavedThemes);
  const [exportTab, setExportTab] = useState<'ts' | 'css' | 'json'>('ts');
  const [copiedExport, setCopiedExport] = useState(false);

  const familyLabel = presetFamilies.find((f) => f.name === prefs.family)?.label ?? prefs.family;
  const themeExport = `${prefs.family}${prefs.scheme === 'dark' ? 'Dark' : 'Light'}`;

  const safePrimary = /^#[0-9a-fA-F]{6}$/.test(customPrimary) ? customPrimary : '#7C3AED';
  const safeAccent = /^#[0-9a-fA-F]{6}$/.test(customAccent) ? customAccent : '#EC4899';
  const safeNeutral = /^#[0-9a-fA-F]{6}$/.test(customNeutral) ? customNeutral : '#1E1B2E';

  const derivedCustom = useMemo(
    () =>
      deriveTheme({
        name: 'custom',
        label: '自定义主题',
        scheme: prefs.scheme,
        primary: safePrimary,
        accent: safeAccent,
        neutral: safeNeutral,
      }),
    [prefs.scheme, safeAccent, safeNeutral, safePrimary],
  );

  // 计算实时 WCAG 对比度（按钮文字对比度 + 正文背景对比度）
  const bgProbeHex = prefs.scheme === 'dark' ? '#0D0E14' : '#FAFAFC';
  const fgProbeHex = prefs.scheme === 'dark' ? '#F8FAFC' : '#111827';
  const onPrimaryProbe = prefs.scheme === 'dark' ? '#09090F' : '#FFFFFF';
  const primaryContrast = useMemo(
    () => contrastRatio(customPrimary, onPrimaryProbe),
    [customPrimary, onPrimaryProbe],
  );
  const textContrast = useMemo(
    () => contrastRatio(fgProbeHex, bgProbeHex),
    [bgProbeHex, fgProbeHex],
  );

  const applyLiveCustom = (
    patch?: Partial<{
      primary: string;
      accent: string;
      neutral: string;
      radiusScale: RadiusScalePreset;
      surfaceStyle: SurfaceStylePreset;
      fontPreset: FontPreset;
      glowIntensity: number;
    }>,
  ) => {
    const p = patch?.primary ?? customPrimary;
    const a = patch?.accent ?? customAccent;
    const n = patch?.neutral ?? customNeutral;
    const r = patch?.radiusScale ?? radiusScale;
    const s = patch?.surfaceStyle ?? surfaceStyle;
    const f = patch?.fontPreset ?? fontPreset;
    const g = patch?.glowIntensity ?? glowIntensity;
    setCustomActive(true);
    const theme = deriveTheme({
      name: 'custom',
      label: '自定义主题',
      scheme: prefs.scheme,
      primary: p,
      accent: a,
      neutral: n,
    });
    applyTheme(theme);
    applyCustomTokens({ radiusScale: r, surfaceStyle: s, fontPreset: f, glowIntensity: g });
  };

  const resetAllCustom = () => {
    setCustomActive(false);
    setRadiusScale('default');
    setSurfaceStyle('aurora');
    setFontPreset('sans');
    setGlowIntensity(0.7);
    resetCustomTokens();
    setPrefs({ family: prefs.family, scheme: prefs.scheme });
  };

  const handleSaveCustom = () => {
    const name = themeLabelInput.trim() || `我的灵感 ${savedThemes.length + 1}`;
    const entry: SavedCustomTheme = {
      id: `ct-${Date.now()}`,
      name,
      primary: customPrimary,
      accent: customAccent,
      neutral: customNeutral,
      radiusScale,
      surfaceStyle,
      fontPreset,
      glowIntensity,
    };
    const next = [entry, ...savedThemes].slice(0, 8);
    setSavedThemes(next);
    setThemeLabelInput('');
    try {
      localStorage.setItem(CUSTOM_STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* noop */
    }
  };

  const handleDeleteSaved = (id: string) => {
    const next = savedThemes.filter((t) => t.id !== id);
    setSavedThemes(next);
    try {
      localStorage.setItem(CUSTOM_STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* noop */
    }
  };

  const exportSnippet = useMemo(() => {
    if (exportTab === 'css') {
      return compileThemeToCss(derivedCustom);
    }
    if (exportTab === 'json') {
      return JSON.stringify(
        {
          scheme: prefs.scheme,
          primary: customPrimary,
          accent: customAccent,
          neutral: customNeutral,
          radiusScale,
          surfaceStyle,
          fontPreset,
          glowIntensity,
        },
        null,
        2,
      );
    }
    return `import { applyTheme, applyCustomTokens, deriveTheme, registerProperties } from '@magic-scope/tokens';

registerProperties();

const myTheme = deriveTheme({
  name: 'brand-custom',
  scheme: '${prefs.scheme}',
  primary: '${customPrimary}',
  accent: '${customAccent}',
  neutral: '${customNeutral}',
});

applyTheme(myTheme);
applyCustomTokens({
  radiusScale: '${radiusScale}',
  surfaceStyle: '${surfaceStyle}',
  fontPreset: '${fontPreset}',
  glowIntensity: ${glowIntensity},
});`;
  }, [
    customAccent,
    customNeutral,
    customPrimary,
    derivedCustom,
    exportTab,
    fontPreset,
    glowIntensity,
    prefs.scheme,
    radiusScale,
    surfaceStyle,
  ]);

  const themeSources = {
    react: `import { applyTheme, registerProperties } from '@magic-scope/tokens';
import { ${themeExport} } from '@magic-scope/tokens/themes';
import { ConfigProvider, Button } from '@magic-scope/react';
import '@magic-scope/react/styles.css';

registerProperties();
applyTheme(${themeExport});

export function App() {
  return (
    <ConfigProvider density="${prefs.density}" motion="${prefs.motion}" fx="${prefs.fx}">
      <Button>极光主题已就绪</Button>
    </ConfigProvider>
  );
}`,
    vue: `<script setup lang="ts">
import { ${themeExport} } from '@magic-scope/tokens/themes';
import { applyTheme, registerProperties } from '@magic-scope/tokens';
import { ConfigProvider, Button } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';

registerProperties();
applyTheme(${themeExport});
</script>

<template>
  <ConfigProvider density="${prefs.density}" motion="${prefs.motion}" fx="${prefs.fx}">
    <Button>极光主题已就绪</Button>
  </ConfigProvider>
</template>`,
    wc: `<script type="module">
import { applyTheme, registerProperties } from '@magic-scope/tokens';
import { ${themeExport} } from '@magic-scope/tokens/themes';
import { registerAll } from '@magic-scope/wc';
import '@magic-scope/wc/styles.css';

registerProperties();
applyTheme(${themeExport});
registerAll();
</script>

<ms-config-provider density="${prefs.density}" motion="${prefs.motion}" fx="${prefs.fx}">
  <ms-button>极光主题已就绪</ms-button>
</ms-config-provider>`,
  };

  return (
    <article className="sc-view sc-gallery">
      <header className="sc-view__head">
        <div className="sc-view__crumb">
          主题 Theme
          <span className="sc-badge-src" title="配色数据源自 @magic-scope/tokens presetFamilies">
            14 家族 · 28 预设 + 自由工坊
          </span>
          <span className="sc-badge-fw">React · Vue 3 · Web Components</span>
        </div>
        <h1 className="sc-h1">预设画廊 & 主题自定义工坊</h1>
        <p className="sc-summary">
          14 大 OKLCH 广色域配色家族（28 套明暗预设）×
          自由调色/圆角/材质/字族/连续辉光工坊，点击任意色卡从鼠标处圆形波纹全站换肤。
        </p>
      </header>

      <section className="sc-section">
        <div className="sc-section__head">
          <h2 className="sc-h2">14 大极光预设家族（28 套明暗主题）</h2>
          {customActive ? (
            <Button size="sm" variant="outline" onClick={resetAllCustom}>
              恢复预设默认
            </Button>
          ) : null}
        </div>
        <div className="sc-swatches">
          {presetFamilies.map((f) => {
            const t = getTheme(f.name, prefs.scheme);
            const primary = t?.color.primary ?? '#888';
            const hexMatch = primary.match(/#[0-9A-Fa-f]{6}/);
            const hexLabel = hexMatch ? hexMatch[0].toUpperCase() : f.name;
            return (
              <button
                key={f.name}
                type="button"
                className="sc-swatch"
                data-active={!customActive && prefs.family === f.name ? '' : undefined}
                aria-pressed={!customActive && prefs.family === f.name}
                onClick={(e) => {
                  setCustomActive(false);
                  withViewTransition(() => setPrefs({ family: f.name }), {
                    x: e.clientX,
                    y: e.clientY,
                  });
                }}
              >
                <span className="sc-swatch__preview" style={{ background: t?.color.bg ?? '#111' }}>
                  <span style={{ background: primary }} />
                  <span style={{ background: t?.color.accent ?? '#888' }} />
                  <span style={{ background: t?.color.success ?? '#888' }} />
                </span>
                <span className="sc-swatch__meta">
                  <span className="sc-swatch__label">{f.label}</span>
                  <code className="sc-swatch__hex">{hexLabel}</code>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="sc-section">
        <div className="sc-gallery__dials">
          <Seg<Scheme>
            label="明暗"
            value={prefs.scheme}
            options={[
              ['dark', '暗'],
              ['light', '亮'],
            ]}
            onChange={(v) => withViewTransition(() => setPrefs({ scheme: v }))}
          />
          <Seg<Tri>
            label="动效"
            value={prefs.motion}
            options={[
              ['full', '全'],
              ['subtle', '弱'],
              ['off', '关'],
            ]}
            onChange={(v) => setPrefs({ motion: v })}
          />
          <Seg<Tri>
            label="光影"
            value={prefs.fx}
            options={[
              ['full', '强'],
              ['subtle', '弱'],
              ['off', '关'],
            ]}
            onChange={(v) => setPrefs({ fx: v })}
          />
          <p className="sc-gallery__active" aria-live="polite" data-ms-i18n-native>
            <span>{tr('当前')}</span>
            <code>{customActive ? tr('自定义工坊') : tr(familyLabel)}</code>
            <code>{prefs.scheme === 'dark' ? tr('暗') : tr('亮')}</code>
            <code>
              {tr('动效')} {tr(TRI_LABEL[prefs.motion])}
            </code>
            <code>
              {tr('光影')} {tr(TRI_LABEL[prefs.fx])}
            </code>
          </p>
        </div>
      </section>

      {/* —— 主题自定义工坊 —— */}
      <section className="sc-section">
        <div className="sc-section__head">
          <h2 className="sc-h2">主题自定义工坊 Theme Customizer Studio</h2>
          <div className="sc-section__tools">
            <Button
              size="sm"
              variant="outline"
              onClick={async () => {
                const picked = await pickScreenColor();
                if (picked?.hex) {
                  setCustomPrimary(picked.hex);
                  applyLiveCustom({ primary: picked.hex });
                }
              }}
            >
              ◎ 屏幕吸管取主色
            </Button>
            <Button size="sm" variant="outline" onClick={resetAllCustom}>
              重置为默认
            </Button>
          </div>
        </div>

        <div className="sc-customizer">
          <div className="sc-customizer__panel">
            <div className="sc-customizer__colors">
              <div className="sc-color-slot">
                <span>品牌主色 Primary</span>
                <div className="sc-color-slot__row">
                  <ColorPicker
                    size="sm"
                    format="hex"
                    alpha={false}
                    aria-label="品牌主色 Primary"
                    value={customPrimary}
                    presets={['#7C3AED', '#2563EB', '#0F766E', '#E11D48', '#D97706', '#059669']}
                    onChange={(hex) => {
                      setCustomPrimary(hex);
                      applyLiveCustom({ primary: hex });
                    }}
                  />
                  <Input
                    size="sm"
                    aria-label="品牌主色 HEX"
                    value={customPrimary}
                    onChange={(e) => {
                      setCustomPrimary(e.target.value);
                      if (/^#[0-9a-fA-F]{6}$/.test(e.target.value)) {
                        applyLiveCustom({ primary: e.target.value });
                      }
                    }}
                  />
                </div>
              </div>

              <div className="sc-color-slot">
                <span>强调辅色 Accent</span>
                <div className="sc-color-slot__row">
                  <ColorPicker
                    size="sm"
                    format="hex"
                    alpha={false}
                    aria-label="强调辅色 Accent"
                    value={customAccent}
                    presets={['#06B6D4', '#EC4899', '#F59E0B', '#10B981', '#8B5CF6', '#3B82F6']}
                    onChange={(hex) => {
                      setCustomAccent(hex);
                      applyLiveCustom({ accent: hex });
                    }}
                  />
                  <Input
                    size="sm"
                    aria-label="强调辅色 HEX"
                    value={customAccent}
                    onChange={(e) => {
                      setCustomAccent(e.target.value);
                      if (/^#[0-9a-fA-F]{6}$/.test(e.target.value)) {
                        applyLiveCustom({ accent: e.target.value });
                      }
                    }}
                  />
                </div>
              </div>

              <div className="sc-color-slot">
                <span>中性底色 Neutral</span>
                <div className="sc-color-slot__row">
                  <ColorPicker
                    size="sm"
                    format="hex"
                    alpha={false}
                    aria-label="中性底色 Neutral"
                    value={customNeutral}
                    presets={['#64748B', '#71717A', '#78716C', '#6B7280', '#475569', '#52525B']}
                    onChange={(hex) => {
                      setCustomNeutral(hex);
                      applyLiveCustom({ neutral: hex });
                    }}
                  />
                  <Input
                    size="sm"
                    aria-label="中性底色 HEX"
                    value={customNeutral}
                    onChange={(e) => {
                      setCustomNeutral(e.target.value);
                      if (/^#[0-9a-fA-F]{6}$/.test(e.target.value)) {
                        applyLiveCustom({ neutral: e.target.value });
                      }
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="sc-customizer__dials">
              <Seg<RadiusScalePreset>
                label="圆角几何"
                value={radiusScale}
                options={[
                  ['sharp', '锐利'],
                  ['default', '默认'],
                  ['rounded', '柔和'],
                  ['pill', '胶囊'],
                ]}
                onChange={(v) => {
                  setRadiusScale(v);
                  applyLiveCustom({ radiusScale: v });
                }}
              />
              <Seg<SurfaceStylePreset>
                label="表面材质"
                value={surfaceStyle}
                options={[
                  ['aurora', '极光'],
                  ['solid', '实体'],
                  ['outline', '线框'],
                  ['neon', '霓虹'],
                ]}
                onChange={(v) => {
                  setSurfaceStyle(v);
                  applyLiveCustom({ surfaceStyle: v });
                }}
              />
              <Seg<FontPreset>
                label="字体风格"
                value={fontPreset}
                options={[
                  ['sans', '无衬线'],
                  ['serif', '衬线'],
                  ['mono', '等宽'],
                ]}
                onChange={(v) => {
                  setFontPreset(v);
                  applyLiveCustom({ fontPreset: v });
                }}
              />
            </div>

            <div className="sc-customizer__glow">
              <div className="sc-motion-ctrl__top">
                <span>连续辉光强度 Glow Intensity</span>
                <code>{Math.round(glowIntensity * 100)}%</code>
              </div>
              <Slider
                min={0}
                max={160}
                step={5}
                value={Math.round(glowIntensity * 100)}
                onValueChange={(v) => {
                  const next = Number((v / 100).toFixed(2));
                  setGlowIntensity(next);
                  applyLiveCustom({ glowIntensity: next });
                }}
                aria-label="辉光强度"
              />
            </div>

            <div className="sc-customizer__wcag">
              <div className="sc-wcag-item">
                <span>主色按钮对比度</span>
                <strong>{primaryContrast}:1</strong>
                <Badge tone={primaryContrast >= 4.5 ? 'success' : 'warning'} variant="solid">
                  {primaryContrast >= 7 ? 'AAA' : primaryContrast >= 4.5 ? 'AA' : '偏低'}
                </Badge>
              </div>
              <div className="sc-wcag-item">
                <span>正文画布对比度</span>
                <strong>{textContrast}:1</strong>
                <Badge tone="success" variant="solid">
                  AAA
                </Badge>
              </div>
            </div>

            <div className="sc-customizer__save">
              <Input
                value={themeLabelInput}
                placeholder="给这套自定义主题命名（如：星云蓝绿）…"
                onChange={(e) => setThemeLabelInput(e.target.value)}
              />
              <Button size="sm" onClick={handleSaveCustom}>
                保存到本地主题
              </Button>
            </div>

            {savedThemes.length > 0 ? (
              <div className="sc-saved-themes">
                {savedThemes.map((st) => (
                  <div key={st.id} className="sc-saved-chip">
                    <button
                      type="button"
                      className="sc-saved-chip__apply"
                      onClick={() => {
                        setCustomPrimary(st.primary);
                        setCustomAccent(st.accent);
                        setCustomNeutral(st.neutral);
                        setRadiusScale(st.radiusScale);
                        setSurfaceStyle(st.surfaceStyle);
                        setFontPreset(st.fontPreset);
                        setGlowIntensity(st.glowIntensity);
                        applyLiveCustom(st);
                      }}
                    >
                      <span className="sc-saved-chip__dot" style={{ background: st.primary }} />
                      <span>{st.name}</span>
                    </button>
                    <button
                      type="button"
                      className="sc-saved-chip__del"
                      aria-label={`删除 ${st.name}`}
                      onClick={() => handleDeleteSaved(st.id)}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          <div className="sc-customizer__export">
            <div className="sc-section__head">
              <strong>一键导出自定义主题</strong>
              <div className="sc-section__tools">
                <fieldset className="sc-seg2" aria-label="导出格式">
                  {(
                    [
                      ['ts', 'TypeScript'],
                      ['css', 'CSS Variables'],
                      ['json', 'JSON'],
                    ] as const
                  ).map(([k, lab]) => (
                    <button
                      key={k}
                      type="button"
                      className="sc-seg2__btn"
                      data-active={exportTab === k ? '' : undefined}
                      onClick={() => setExportTab(k)}
                    >
                      {lab}
                    </button>
                  ))}
                </fieldset>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    try {
                      await navigator.clipboard?.writeText(exportSnippet);
                      setCopiedExport(true);
                      setTimeout(() => setCopiedExport(false), 1400);
                    } catch {
                      /* noop */
                    }
                  }}
                >
                  {copiedExport ? '已复制 ✓' : '复制代码'}
                </Button>
              </div>
            </div>
            <pre className="sc-export-pre">
              <code>{exportSnippet}</code>
            </pre>
          </div>
        </div>
      </section>

      <section className="sc-section">
        <div className="sc-section__head">
          <h2 className="sc-h2">采样 Sampler</h2>
          <fieldset className="sc-seg2" aria-label="主题采样框架">
            {(
              [
                ['react', 'React'],
                ['vue', 'Vue 3'],
                ['wc', 'Web Components'],
              ] as const
            ).map(([k, lab]) => (
              <button
                key={k}
                type="button"
                className="sc-seg2__btn"
                data-active={fw === k ? '' : undefined}
                aria-pressed={fw === k}
                onClick={() => setFw(k)}
              >
                {lab}
              </button>
            ))}
          </fieldset>
        </div>

        {fw === 'vue' ? (
          <VueThemeSampler />
        ) : fw === 'wc' ? (
          <WcThemeSampler />
        ) : (
          <div className="sc-sampler">
            <div className="sc-sampler__row">
              <Button>主操作</Button>
              <Button variant="outline">描边</Button>
              <Button variant="ghost">文本</Button>
              <Kbd>⌘ K</Kbd>
            </div>
            <div className="sc-sampler__row">
              <Badge tone="primary">Primary</Badge>
              <Badge tone="accent">Accent</Badge>
              <Badge tone="success" variant="solid">
                Success
              </Badge>
              <Badge tone="warning" variant="solid">
                Warning
              </Badge>
              <Badge tone="danger" variant="solid">
                Danger
              </Badge>
              <Tag tone="primary">标签</Tag>
              <Tag tone="success">已完成</Tag>
            </div>
            <div className="sc-sampler__row">
              <Avatar name="Mira Chen" />
              <Avatar name="Jonas Park" shape="square" />
              <Input placeholder="输入点什么…" style={{ inlineSize: '12rem' }} />
              <Switch defaultChecked />
            </div>
            <div className="sc-sampler__row" style={{ alignItems: 'stretch' }}>
              <Card variant="elevated" style={{ maxInlineSize: '15rem' }}>
                <strong>示例卡片</strong>
                <p style={{ margin: '0.4rem 0 0', color: 'var(--ms-color-fg-muted)' }}>
                  卡片表面、圆角、字族与辉光实时跟随上方自定义工坊。
                </p>
              </Card>
              <div style={{ display: 'grid', gap: '0.75rem', flex: 1, minInlineSize: '12rem' }}>
                <Alert variant="info">提示组件会随配色与材质实时变化。</Alert>
                <Progress value={66} />
                <Slider defaultValue={40} showValue aria-label="采样滑块" />
              </div>
            </div>
          </div>
        )}
      </section>

      <section className="sc-section">
        <h2 className="sc-h2">三框架主题接入代码</h2>
        <CodeBlock sources={themeSources} preferredFramework={fw} defaultOpen />
      </section>
    </article>
  );
}

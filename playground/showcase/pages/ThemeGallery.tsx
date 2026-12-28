import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  Input,
  Kbd,
  Progress,
  Slider,
  Switch,
  Tag,
} from '@magic-scope/react';
import { getTheme, presetFamilies, withViewTransition } from '@magic-scope/tokens';
import * as MsVue from '@magic-scope/vue';
import { useEffect, useRef, useState } from 'react';
import { createApp, defineComponent, h, ref } from 'vue';
import { type Scheme, setPrefs, type Tri, useThemePrefs } from '../core/themeState';
import type { FrameworkId } from '../core/types';
import { CodeBlock } from '../ui/CodeBlock';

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
                  h(MsVue.Alert, { tone: 'info' }, () => 'Vue 3 组件实时跟随全局主题。'),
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
            <ms-alert tone="info">Web Components 组件同步响应明暗与动效设置。</ms-alert>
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

/** 预设画廊:配色 × 明暗 × 动效 × 光影 四维正交,支持 React / Vue 3 / Web Components 同源实时采样。 */
export function ThemeGallery() {
  const prefs = useThemePrefs();
  const [fw, setFw] = useState<FrameworkId>('react');
  const familyLabel = presetFamilies.find((f) => f.name === prefs.family)?.label ?? prefs.family;
  const themeExport = `${prefs.family}${prefs.scheme === 'dark' ? 'Dark' : 'Light'}`;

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
            预设源自 tokens
          </span>
          <span className="sc-badge-fw">React · Vue 3 · Web Components</span>
        </div>
        <h1 className="sc-h1">预设画廊 Theme Gallery</h1>
        <p className="sc-summary">
          配色 × 明暗 × 动效 × 光影,四个维度彼此正交,任意组合即时预览,整站同步换肤。
        </p>
        <p className="sc-desc">
          选一套配色,下面的 React / Vue 3 / Web Components 采样器与整个展示站随之换肤,经 View
          Transitions 平滑过渡。偏好会记住,刷新后保持。
        </p>
      </header>

      <section className="sc-section">
        <h2 className="sc-h2">配色 Palette</h2>
        <div className="sc-swatches">
          {presetFamilies.map((f) => {
            const t = getTheme(f.name, prefs.scheme);
            const primary = t?.color.primary ?? '#888';
            const hexMatch = primary.match(/#[0-9A-Fa-f]{6}/);
            const hexLabel = hexMatch ? hexMatch[0].toUpperCase() : primary;
            return (
              <button
                key={f.name}
                type="button"
                className="sc-swatch"
                data-active={prefs.family === f.name ? '' : undefined}
                aria-pressed={prefs.family === f.name}
                onClick={() => withViewTransition(() => setPrefs({ family: f.name }))}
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
          <p className="sc-gallery__active" aria-live="polite">
            <span>当前</span>
            <code>{familyLabel}</code>
            <code>{prefs.scheme === 'dark' ? '暗' : '亮'}</code>
            <code>动效 {TRI_LABEL[prefs.motion]}</code>
            <code>光影 {TRI_LABEL[prefs.fx]}</code>
          </p>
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
                  卡片表面与文字会随主题换肤。
                </p>
              </Card>
              <div style={{ display: 'grid', gap: '0.75rem', flex: 1, minInlineSize: '12rem' }}>
                <Alert variant="info">提示组件会随配色变化。</Alert>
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

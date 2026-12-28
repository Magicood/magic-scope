import {
  BarcodeScanner,
  BrowserAiProbe,
  CapabilityMatrix,
  DeviceTelemetry,
  EyeDropper,
  FileSystemExplorer,
  GeolocationRadar,
  HardwareBridge,
  IdlePresenceDetector,
  ImageTranscoder,
  NativeShareButton,
  OpfsDrive,
  PasskeyGuard,
  PipWindow,
  ScreenRecorder,
  TabSyncBadge,
  VoiceInput,
  WakeLockSwitch,
  WebAudioVisualizer,
  WebCryptoVault,
  WebGpuBench,
} from '@magic-scope/react/browser';
import { applyTheme, deriveTheme } from '@magic-scope/tokens';
import * as MsVue from '@magic-scope/vue';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { createApp, defineComponent, h } from 'vue';
import { BROWSER_GUIDES, type BrowserGuideKey } from '../core/browserGuides';
import { setPrefs, useThemePrefs } from '../core/themeState';
import { CodeBlock } from '../ui/CodeBlock';
import { UsageGuidePanel } from '../ui/UsageGuidePanel';

type LabFw = 'react' | 'vue' | 'wc';
type BrowserGroup = 'all' | 'window' | 'media' | 'device';

const QUICKSTART_INSTALL = {
  react: `pnpm add @magic-scope/react @magic-scope/browser @magic-scope/tokens

import {
  BrowserAiProbe,
  EyeDropper,
  OpfsDrive,
  WebCryptoVault,
} from '@magic-scope/react/browser';
import '@magic-scope/react/styles.css';`,
  vue: `pnpm add @magic-scope/vue @magic-scope/browser @magic-scope/tokens

import {
  EyeDropper,
  HardwareBridge,
  OpfsDrive,
  WebCryptoVault,
} from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';`,
  wc: `pnpm add @magic-scope/wc @magic-scope/browser @magic-scope/tokens

import { registerAll } from '@magic-scope/wc';
import '@magic-scope/wc/styles.css';

// 一键注册 <ms-eye-dropper> / <ms-opfs-drive> / <ms-crypto-vault> / <ms-hardware-bridge>
registerAll();`,
  headless: `pnpm add @magic-scope/browser

// 零 UI 侵入，直接在任意框架或原生 JS 中按需调用底层函数：
import {
  probeBrowserCapabilities,
  writeOpfsFile,
  encryptAesGcm,
  transcodeImageBlob,
  summarizeWithBrowserAi,
} from '@magic-scope/browser';`,
};

function GuidedCard({
  guideKey,
  fw,
  defaultOpen = false,
  children,
}: {
  guideKey: BrowserGuideKey;
  fw: LabFw;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="sc-guide-wrap">
      {children}
      <UsageGuidePanel
        guide={BROWSER_GUIDES[guideKey]}
        preferredFramework={fw}
        defaultOpen={defaultOpen}
      />
    </div>
  );
}

function VueBrowserMini() {
  const hostRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const Panel = defineComponent({
      name: 'VueBrowserPanel',
      setup() {
        return () =>
          h('div', { class: 'sc-lab-stack' }, [
            h(MsVue.CapabilityMatrix, { title: 'Vue 3 浏览器能力探测矩阵（28 项 Web API）' }),
            h('div', { class: 'sc-lab-grid-2' }, [h(MsVue.HardwareBridge), h(MsVue.OpfsDrive)]),
            h('div', { class: 'sc-lab-grid-2' }, [
              h(MsVue.EyeDropper, { defaultColor: '#0EA5E9' }),
              h(MsVue.WebCryptoVault),
            ]),
            h('div', { class: 'sc-lab-grid-2' }, [
              h(MsVue.DeviceTelemetry),
              h(MsVue.IdlePresenceDetector, { thresholdSeconds: 10 }),
            ]),
            h('div', { class: 'sc-lab-pills' }, [
              h(MsVue.WakeLockSwitch),
              h(MsVue.NativeShareButton, { title: 'magic-scope Vue 3 浏览器能力实验室' }),
              h(MsVue.TabSyncBadge, { channel: 'ms-showcase-vue' }),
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

function WcBrowserMini() {
  const hostRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    el.innerHTML = `
      <div class="sc-lab-stack">
        <ms-capability-matrix title="Web Components 原生能力探测矩阵（28 项 Web API）"></ms-capability-matrix>
        <div class="sc-lab-grid-2">
          <ms-hardware-bridge></ms-hardware-bridge>
          <ms-opfs-drive></ms-opfs-drive>
        </div>
        <div class="sc-lab-grid-2">
          <ms-eye-dropper value="#10B981"></ms-eye-dropper>
          <ms-crypto-vault></ms-crypto-vault>
        </div>
        <ms-device-telemetry></ms-device-telemetry>
        <div class="sc-lab-pills">
          <ms-wake-lock></ms-wake-lock>
          <ms-share-button title="magic-scope Web Components"></ms-share-button>
          <ms-tab-sync channel="ms-showcase-wc"></ms-tab-sync>
        </div>
      </div>
    `;
    return () => {
      el.innerHTML = '';
    };
  }, []);
  return <div ref={hostRef} />;
}

function LiveFocusTimer() {
  const [sec, setSec] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setSec((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const mm = String(Math.floor(sec / 60)).padStart(2, '0');
  const ss = String(sec % 60).padStart(2, '0');

  return (
    <div className="sc-pip-demo">
      <div className="sc-pip-demo__clock">
        {mm}:{ss}
      </div>
      <p className="ms-browser-sub">即使切换去其他桌面应用，置顶小窗中的专注计时器仍可实时交互</p>
      <div className="sc-lab-pills">
        <button
          type="button"
          className="ms-browser-btn ms-browser-btn--primary"
          onClick={() => setRunning((r) => !r)}
        >
          {running ? '暂停计时' : '开始专注'}
        </button>
        <button
          type="button"
          className="ms-browser-btn"
          onClick={() => {
            setRunning(false);
            setSec(25 * 60);
          }}
        >
          重置 25:00
        </button>
      </div>
    </div>
  );
}

/** 浏览器前沿能力实验室：28 项现代 Web Platform API 探测 + 21 个组件 + 逐项使用说明与四端代码。 */
export function BrowserLab() {
  const prefs = useThemePrefs();
  const [fw, setFw] = useState<LabFw>('react');
  const [group, setGroup] = useState<BrowserGroup>('all');
  const [customSeed, setCustomSeed] = useState<string | null>(null);

  return (
    <article className="sc-view sc-lab">
      <header className="sc-studio-hero">
        <div className="sc-studio-hero__badge">
          <span className="sc-studio-hero__dot" aria-hidden="true" />
          @magic-scope/browser · 28 项现代 Web Platform API 组件化与使用文档
        </div>
        <h1 className="sc-studio-hero__title">
          把浏览器前沿底层能力，
          <span className="sc-studio-hero__accent">装进开箱即用的 UI 组件</span>
        </h1>
        <p className="sc-studio-hero__desc">
          提供「开箱即用 UI 组件」与「零 UI 侵入纯 JS 无头引擎」两层用法。每一项能力下方均附有
          <strong>专属使用说明、浏览器环境前提、自动降级策略、API 表与四端复制代码</strong>。
        </p>
        <div className="sc-studio-bar">
          <fieldset className="sc-studio-modes" aria-label="实验室框架切换">
            {(
              [
                ['react', 'React 完整实验室 (21)'],
                ['vue', 'Vue 3 原生版'],
                ['wc', 'Web Components 原生版'],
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
            <fieldset className="sc-studio-modes" aria-label="按领域筛选能力">
              {(
                [
                  ['all', '全部能力'],
                  ['window', '窗口与色彩'],
                  ['media', '音视频与算力'],
                  ['device', '端侧 AI 与硬件磁盘'],
                ] as const
              ).map(([k, lab]) => (
                <button
                  key={k}
                  type="button"
                  className="sc-mode-btn"
                  data-active={group === k ? '' : undefined}
                  onClick={() => setGroup(k)}
                >
                  {lab}
                </button>
              ))}
            </fieldset>
          )}

          {customSeed && (
            <button
              type="button"
              className="ms-browser-btn"
              onClick={() => {
                setCustomSeed(null);
                setPrefs({ family: prefs.family });
              }}
            >
              已应用吸取色 {customSeed} · 恢复预设主题
            </button>
          )}
        </div>
      </header>

      <section className="sc-quickstart-banner" aria-label="浏览器前沿能力快速上手">
        <div className="ms-browser-head">
          <div>
            <h2 className="ms-browser-title">快速上手：如何使用这些浏览器能力？</h2>
            <p className="ms-browser-sub">
              直接安装对应包即可复用；点击下方任意能力卡片底部的「查看用法与代码 ▼」获取该项专属
              Props、降级说明与四端代码
            </p>
          </div>
        </div>
        <div className="sc-quickstart-steps">
          <div className="sc-quickstart-step">
            <strong>① UI 组件直插（推荐）</strong>
            <span>
              React 从 <code>@magic-scope/react/browser</code> 引入；Vue 3 从{' '}
              <code>@magic-scope/vue</code> 引入；原生/任意框架用 <code>&lt;ms-*&gt;</code> 标签。
            </span>
          </div>
          <div className="sc-quickstart-step">
            <strong>② 纯 JS 无头调用</strong>
            <span>
              仅需逻辑时直接安装 <code>@magic-scope/browser</code>，调用 <code>writeOpfsFile</code>
              、<code>encryptAesGcm</code>、<code>transcodeImageBlob</code> 等纯函数。
            </span>
          </div>
          <div className="sc-quickstart-step">
            <strong>③ 环境前提与自动降级</strong>
            <span>
              加密、Passkey、OPFS、外设与录屏要求 <code>HTTPS / localhost</code>{' '}
              并由用户点击触发；不支持的环境与 SSR 阶段均自动安全降级。
            </span>
          </div>
        </div>
        <div className="sc-guide__code">
          <CodeBlock sources={QUICKSTART_INSTALL} preferredFramework={fw} defaultOpen />
        </div>
      </section>

      {fw === 'vue' ? (
        <div className="sc-lab-stack">
          <VueBrowserMini />
          <UsageGuidePanel guide={BROWSER_GUIDES.hardware} preferredFramework="vue" defaultOpen />
          <UsageGuidePanel guide={BROWSER_GUIDES.opfs} preferredFramework="vue" />
          <UsageGuidePanel guide={BROWSER_GUIDES.crypto} preferredFramework="vue" />
        </div>
      ) : fw === 'wc' ? (
        <div className="sc-lab-stack">
          <WcBrowserMini />
          <UsageGuidePanel guide={BROWSER_GUIDES.hardware} preferredFramework="wc" defaultOpen />
          <UsageGuidePanel guide={BROWSER_GUIDES.opfs} preferredFramework="wc" />
          <UsageGuidePanel guide={BROWSER_GUIDES.crypto} preferredFramework="wc" />
        </div>
      ) : (
        <div className="sc-lab-stack">
          {group === 'all' && (
            <GuidedCard guideKey="capabilityMatrix" fw={fw}>
              <CapabilityMatrix />
            </GuidedCard>
          )}

          {(group === 'all' || group === 'device') && (
            <>
              <GuidedCard guideKey="browserAi" fw={fw} defaultOpen>
                <BrowserAiProbe />
              </GuidedCard>
              <GuidedCard guideKey="passkey" fw={fw}>
                <PasskeyGuard />
              </GuidedCard>
              <GuidedCard guideKey="hardware" fw={fw}>
                <HardwareBridge />
              </GuidedCard>
              <GuidedCard guideKey="opfs" fw={fw}>
                <OpfsDrive />
              </GuidedCard>
            </>
          )}

          {(group === 'all' || group === 'media') && (
            <>
              <GuidedCard guideKey="webgpu" fw={fw}>
                <WebGpuBench />
              </GuidedCard>
              <GuidedCard guideKey="transcoder" fw={fw}>
                <ImageTranscoder />
              </GuidedCard>
            </>
          )}

          {(group === 'all' || group === 'window') && (
            <div className="sc-lab-grid-2">
              <GuidedCard guideKey="eyedropper" fw={fw}>
                <EyeDropper
                  defaultColor="#8B5CF6"
                  applyLabel="实时重染整站主题"
                  onApplyColor={(c) => {
                    const derived = deriveTheme({
                      name: 'eyedropper-live',
                      scheme: prefs.scheme,
                      primary: c.hex,
                      neutral: '#64748B',
                    });
                    applyTheme(derived);
                    setCustomSeed(c.hex);
                  }}
                />
              </GuidedCard>
              <GuidedCard guideKey="pip" fw={fw}>
                <PipWindow title="专注计时器 · Document PiP">
                  <LiveFocusTimer />
                </PipWindow>
              </GuidedCard>
            </div>
          )}

          {(group === 'all' || group === 'media') && (
            <>
              <div className="sc-lab-grid-2">
                <GuidedCard guideKey="audio" fw={fw}>
                  <WebAudioVisualizer />
                </GuidedCard>
                <GuidedCard guideKey="barcode" fw={fw}>
                  <BarcodeScanner />
                </GuidedCard>
              </div>
              <div className="sc-lab-grid-2">
                <GuidedCard guideKey="voice" fw={fw}>
                  <VoiceInput defaultValue="点击上方按钮开启语音听写，或点击「朗读文本」体验原生语音合成。" />
                </GuidedCard>
                <GuidedCard guideKey="recorder" fw={fw}>
                  <ScreenRecorder />
                </GuidedCard>
              </div>
            </>
          )}

          {(group === 'all' || group === 'device') && (
            <>
              <GuidedCard guideKey="crypto" fw={fw}>
                <WebCryptoVault />
              </GuidedCard>
              <div className="sc-lab-grid-2">
                <GuidedCard guideKey="telemetry" fw={fw}>
                  <DeviceTelemetry />
                </GuidedCard>
                <GuidedCard guideKey="geo" fw={fw}>
                  <GeolocationRadar />
                </GuidedCard>
              </div>
              <GuidedCard guideKey="idle" fw={fw}>
                <IdlePresenceDetector thresholdSeconds={10} />
              </GuidedCard>
              <GuidedCard guideKey="filesystem" fw={fw}>
                <FileSystemExplorer />
              </GuidedCard>
            </>
          )}

          <GuidedCard guideKey="wakelock" fw={fw}>
            <section className="sc-lab-pillbar">
              <h3 className="ms-browser-title">轻量设备与跨标签页能力条</h3>
              <div className="sc-lab-pills">
                <WakeLockSwitch />
                <NativeShareButton
                  title="magic-scope · 自研多框架极光组件库"
                  text="体验 28 项现代浏览器能力与 14 大复杂业务场景引擎"
                />
                <TabSyncBadge channel="magic-scope-studio-sync" />
              </div>
            </section>
          </GuidedCard>
        </div>
      )}
    </article>
  );
}

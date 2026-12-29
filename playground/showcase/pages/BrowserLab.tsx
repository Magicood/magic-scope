import {
  BarcodeScanner,
  BrowserAiProbe,
  CapabilityMatrix,
  DeviceTelemetry,
  EyeDropper,
  FileSystemExplorer,
  GeolocationRadar,
  HapticPad,
  HardwareBridge,
  IdlePresenceDetector,
  ImageTranscoder,
  KeyboardAvoidBar,
  MobileCameraCapture,
  MotionSensorCard,
  NativeShareButton,
  OpfsDrive,
  OrientationLockBar,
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
import { type Component, createApp, defineComponent, h } from 'vue';
import { BROWSER_GUIDES, type BrowserGuideKey } from '../core/browserGuides';
import { setPrefs, useThemePrefs } from '../core/themeState';
import { CodeBlock } from '../ui/CodeBlock';
import { UsageGuidePanel } from '../ui/UsageGuidePanel';

type LabFw = 'react' | 'vue' | 'wc';
type BrowserGroup = 'all' | 'mobile' | 'window' | 'media' | 'device';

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
  BrowserAiProbe,
  EyeDropper,
  OpfsDrive,
  WebCryptoVault,
} from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';`,
  wc: `pnpm add @magic-scope/wc @magic-scope/browser @magic-scope/tokens

import { registerAll } from '@magic-scope/wc';
import '@magic-scope/wc/styles.css';

// 一键注册全部 26 个 <ms-*> 原生浏览器能力自定义元素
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

/** 轻量挂载单个 Vue 3 浏览器能力组件，使其完整共享分组筛选与逐项代码指南。 */
function VueWidget({
  comp,
  props,
  slotText,
}: {
  comp: Component;
  props?: Record<string, unknown>;
  slotText?: string;
}) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef(props);
  propsRef.current = props;
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const Panel = defineComponent({
      name: 'VueBrowserWidget',
      setup() {
        return () =>
          slotText
            ? h(comp, propsRef.current ?? {}, {
                default: () => h('p', { class: 'ms-browser-sub' }, slotText),
              })
            : h(comp, propsRef.current ?? {});
      },
    });
    const app = createApp(Panel);
    app.mount(el);
    return () => {
      app.unmount();
      el.innerHTML = '';
    };
  }, [comp, slotText]);
  return <div ref={hostRef} />;
}

/** 轻量挂载 Vue 3 轻量设备能力条。 */
function VuePillBar() {
  const hostRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const Panel = defineComponent({
      name: 'VueBrowserPillBar',
      setup() {
        return () =>
          h('section', { class: 'sc-lab-pillbar' }, [
            h('h3', { class: 'ms-browser-title' }, '轻量设备与跨标签页能力条（Vue 3）'),
            h('div', { class: 'sc-lab-pills' }, [
              h(MsVue.WakeLockSwitch),
              h(MsVue.NativeShareButton, { title: 'magic-scope · Vue 3 浏览器能力实验室' }),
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

/** 轻量挂载任意 `<ms-*>` 原生 Web Component。 */
function WcWidget({ html }: { html: string }) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    el.innerHTML = html;
    return () => {
      el.innerHTML = '';
    };
  }, [html]);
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

/** 浏览器前沿能力实验室：34 项现代 Web Platform API（含 6 项移动端核心能力）+ 26 个组件三框架全量对齐。 */
export function BrowserLab() {
  const prefs = useThemePrefs();
  const [fw, setFw] = useState<LabFw>('react');
  const [group, setGroup] = useState<BrowserGroup>('all');
  const [customSeed, setCustomSeed] = useState<string | null>(null);

  const applyColorSeed = (hex: string) => {
    const derived = deriveTheme({
      name: 'eyedropper-live',
      scheme: prefs.scheme,
      primary: hex,
      neutral: '#64748B',
    });
    applyTheme(derived);
    setCustomSeed(hex);
  };

  return (
    <article className="sc-view sc-lab">
      <header className="sc-studio-hero">
        <div className="sc-studio-hero__badge">
          <span className="sc-studio-hero__dot" aria-hidden="true" />
          @magic-scope/browser · 34 项现代 Web API（含手机浏览器专项）· 26 组件三框架全量对齐
        </div>
        <h1 className="sc-studio-hero__title">
          把浏览器前沿底层能力，
          <span className="sc-studio-hero__accent">装进开箱即用的 UI 组件</span>
        </h1>
        <p className="sc-studio-hero__desc">
          覆盖<strong>桌面端与手机端（iOS Safari / Android Chrome / 微信 WebView）</strong>
          两大生态：提供「开箱即用三框架 UI 组件（26 项全对齐）」与「零 UI 侵入纯 JS
          无头引擎」两层用法，每项均附有专属说明、平台范围标注、降级策略与四端复制代码。
        </p>
        <div className="sc-studio-bar">
          <fieldset className="sc-studio-modes" aria-label="实验室框架切换">
            {(
              [
                ['react', 'React 原生版 (26)'],
                ['vue', 'Vue 3 原生版 (26)'],
                ['wc', 'Web Components 原生版 (26)'],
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

          <fieldset className="sc-studio-modes" aria-label="按领域筛选能力">
            {(
              [
                ['all', '全部能力'],
                ['mobile', '📱 手机浏览器专享 (5)'],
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
            <strong>① 三框架 UI 直插（26×3 全对齐）</strong>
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

      <div className="sc-lab-stack">
        {group === 'all' && (
          <GuidedCard guideKey="capabilityMatrix" fw={fw}>
            {fw === 'react' ? (
              <CapabilityMatrix />
            ) : fw === 'vue' ? (
              <VueWidget
                comp={MsVue.CapabilityMatrix}
                props={{ title: 'Vue 3 浏览器能力探测矩阵（34 项 Web API）' }}
              />
            ) : (
              <WcWidget html='<ms-capability-matrix title="Web Components 原生能力探测矩阵（34 项 Web API）"></ms-capability-matrix>' />
            )}
          </GuidedCard>
        )}

        {(group === 'all' || group === 'mobile') && (
          <>
            <div className="sc-lab-grid-2">
              <GuidedCard guideKey="haptics" fw={fw}>
                {fw === 'react' ? (
                  <HapticPad />
                ) : fw === 'vue' ? (
                  <VueWidget comp={MsVue.HapticPad} />
                ) : (
                  <WcWidget html="<ms-haptic-pad></ms-haptic-pad>" />
                )}
              </GuidedCard>
              <GuidedCard guideKey="motionSensor" fw={fw}>
                {fw === 'react' ? (
                  <MotionSensorCard />
                ) : fw === 'vue' ? (
                  <VueWidget comp={MsVue.MotionSensorCard} />
                ) : (
                  <WcWidget html="<ms-motion-sensor-card></ms-motion-sensor-card>" />
                )}
              </GuidedCard>
            </div>
            <div className="sc-lab-grid-2">
              <GuidedCard guideKey="keyboardAvoid" fw={fw}>
                {fw === 'react' ? (
                  <KeyboardAvoidBar />
                ) : fw === 'vue' ? (
                  <VueWidget comp={MsVue.KeyboardAvoidBar} />
                ) : (
                  <WcWidget html="<ms-keyboard-avoid-bar></ms-keyboard-avoid-bar>" />
                )}
              </GuidedCard>
              <GuidedCard guideKey="mobileCamera" fw={fw}>
                {fw === 'react' ? (
                  <MobileCameraCapture />
                ) : fw === 'vue' ? (
                  <VueWidget comp={MsVue.MobileCameraCapture} />
                ) : (
                  <WcWidget html="<ms-mobile-camera></ms-mobile-camera>" />
                )}
              </GuidedCard>
            </div>
            <GuidedCard guideKey="orientationBadge" fw={fw}>
              {fw === 'react' ? (
                <OrientationLockBar />
              ) : fw === 'vue' ? (
                <VueWidget comp={MsVue.OrientationLockBar} />
              ) : (
                <WcWidget html="<ms-orientation-lock-bar></ms-orientation-lock-bar>" />
              )}
            </GuidedCard>
          </>
        )}

        {(group === 'all' || group === 'device') && (
          <>
            <GuidedCard guideKey="browserAi" fw={fw} defaultOpen>
              {fw === 'react' ? (
                <BrowserAiProbe />
              ) : fw === 'vue' ? (
                <VueWidget comp={MsVue.BrowserAiProbe} />
              ) : (
                <WcWidget html="<ms-browser-ai-probe></ms-browser-ai-probe>" />
              )}
            </GuidedCard>
            <GuidedCard guideKey="passkey" fw={fw}>
              {fw === 'react' ? (
                <PasskeyGuard />
              ) : fw === 'vue' ? (
                <VueWidget comp={MsVue.PasskeyGuard} />
              ) : (
                <WcWidget html="<ms-passkey-guard></ms-passkey-guard>" />
              )}
            </GuidedCard>
            <GuidedCard guideKey="hardware" fw={fw}>
              {fw === 'react' ? (
                <HardwareBridge />
              ) : fw === 'vue' ? (
                <VueWidget comp={MsVue.HardwareBridge} />
              ) : (
                <WcWidget html="<ms-hardware-bridge></ms-hardware-bridge>" />
              )}
            </GuidedCard>
            <GuidedCard guideKey="opfs" fw={fw}>
              {fw === 'react' ? (
                <OpfsDrive />
              ) : fw === 'vue' ? (
                <VueWidget comp={MsVue.OpfsDrive} />
              ) : (
                <WcWidget html="<ms-opfs-drive></ms-opfs-drive>" />
              )}
            </GuidedCard>
          </>
        )}

        {(group === 'all' || group === 'media') && (
          <>
            <GuidedCard guideKey="webgpu" fw={fw}>
              {fw === 'react' ? (
                <WebGpuBench />
              ) : fw === 'vue' ? (
                <VueWidget comp={MsVue.WebGpuBench} />
              ) : (
                <WcWidget html="<ms-webgpu-bench></ms-webgpu-bench>" />
              )}
            </GuidedCard>
            <GuidedCard guideKey="transcoder" fw={fw}>
              {fw === 'react' ? (
                <ImageTranscoder />
              ) : fw === 'vue' ? (
                <VueWidget comp={MsVue.ImageTranscoder} />
              ) : (
                <WcWidget html="<ms-image-transcoder></ms-image-transcoder>" />
              )}
            </GuidedCard>
          </>
        )}

        {(group === 'all' || group === 'window') && (
          <div className="sc-lab-grid-2">
            <GuidedCard guideKey="eyedropper" fw={fw}>
              {fw === 'react' ? (
                <EyeDropper
                  defaultColor="#8B5CF6"
                  applyLabel="实时重染整站主题"
                  onApplyColor={(c) => applyColorSeed(c.hex)}
                />
              ) : fw === 'vue' ? (
                <VueWidget
                  comp={MsVue.EyeDropper}
                  props={{
                    defaultColor: '#0EA5E9',
                    showApply: true,
                    applyLabel: '实时重染整站主题',
                    onApply: (c: { hex: string }) => applyColorSeed(c.hex),
                  }}
                />
              ) : (
                <WcWidget html='<ms-eye-dropper value="#10B981"></ms-eye-dropper>' />
              )}
            </GuidedCard>
            <GuidedCard guideKey="pip" fw={fw}>
              {fw === 'react' ? (
                <PipWindow title="专注计时器 · Document PiP">
                  <LiveFocusTimer />
                </PipWindow>
              ) : fw === 'vue' ? (
                <VueWidget
                  comp={MsVue.PipWindow}
                  props={{ title: 'Vue 3 独立画中画 · Document PiP' }}
                  slotText="使用 Vue 3 Teleport 将内容直接传送至系统级置顶画中画窗口，或自动回退页内浮动小窗。"
                />
              ) : (
                <WcWidget html='<ms-pip-window title="原生 Document PiP 画中画小窗"></ms-pip-window>' />
              )}
            </GuidedCard>
          </div>
        )}

        {(group === 'all' || group === 'media') && (
          <>
            <div className="sc-lab-grid-2">
              <GuidedCard guideKey="audio" fw={fw}>
                {fw === 'react' ? (
                  <WebAudioVisualizer />
                ) : fw === 'vue' ? (
                  <VueWidget comp={MsVue.WebAudioVisualizer} />
                ) : (
                  <WcWidget html="<ms-audio-visualizer></ms-audio-visualizer>" />
                )}
              </GuidedCard>
              <GuidedCard guideKey="barcode" fw={fw}>
                {fw === 'react' ? (
                  <BarcodeScanner />
                ) : fw === 'vue' ? (
                  <VueWidget comp={MsVue.BarcodeScanner} />
                ) : (
                  <WcWidget html="<ms-barcode-scanner></ms-barcode-scanner>" />
                )}
              </GuidedCard>
            </div>
            <div className="sc-lab-grid-2">
              <GuidedCard guideKey="voice" fw={fw}>
                {fw === 'react' ? (
                  <VoiceInput defaultValue="点击上方按钮开启语音听写，或点击「朗读文本」体验原生语音合成。" />
                ) : fw === 'vue' ? (
                  <VueWidget
                    comp={MsVue.VoiceInput}
                    props={{ modelValue: 'Vue 3 语音听写与原生语音合成工作台。' }}
                  />
                ) : (
                  <WcWidget html="<ms-voice-input></ms-voice-input>" />
                )}
              </GuidedCard>
              <GuidedCard guideKey="recorder" fw={fw}>
                {fw === 'react' ? (
                  <ScreenRecorder />
                ) : fw === 'vue' ? (
                  <VueWidget comp={MsVue.ScreenRecorder} />
                ) : (
                  <WcWidget html="<ms-screen-recorder></ms-screen-recorder>" />
                )}
              </GuidedCard>
            </div>
          </>
        )}

        {(group === 'all' || group === 'device') && (
          <>
            <GuidedCard guideKey="crypto" fw={fw}>
              {fw === 'react' ? (
                <WebCryptoVault />
              ) : fw === 'vue' ? (
                <VueWidget comp={MsVue.WebCryptoVault} />
              ) : (
                <WcWidget html="<ms-crypto-vault></ms-crypto-vault>" />
              )}
            </GuidedCard>
            <div className="sc-lab-grid-2">
              <GuidedCard guideKey="telemetry" fw={fw}>
                {fw === 'react' ? (
                  <DeviceTelemetry />
                ) : fw === 'vue' ? (
                  <VueWidget comp={MsVue.DeviceTelemetry} />
                ) : (
                  <WcWidget html="<ms-device-telemetry></ms-device-telemetry>" />
                )}
              </GuidedCard>
              <GuidedCard guideKey="geo" fw={fw}>
                {fw === 'react' ? (
                  <GeolocationRadar />
                ) : fw === 'vue' ? (
                  <VueWidget comp={MsVue.GeolocationRadar} />
                ) : (
                  <WcWidget html="<ms-geolocation-radar></ms-geolocation-radar>" />
                )}
              </GuidedCard>
            </div>
            <GuidedCard guideKey="idle" fw={fw}>
              {fw === 'react' ? (
                <IdlePresenceDetector thresholdSeconds={10} />
              ) : fw === 'vue' ? (
                <VueWidget comp={MsVue.IdlePresenceDetector} props={{ thresholdSeconds: 10 }} />
              ) : (
                <WcWidget html="<ms-idle-detector></ms-idle-detector>" />
              )}
            </GuidedCard>
            <GuidedCard guideKey="filesystem" fw={fw}>
              {fw === 'react' ? (
                <FileSystemExplorer />
              ) : fw === 'vue' ? (
                <VueWidget comp={MsVue.FileSystemExplorer} />
              ) : (
                <WcWidget html="<ms-filesystem-explorer></ms-filesystem-explorer>" />
              )}
            </GuidedCard>
          </>
        )}

        <GuidedCard guideKey="wakelock" fw={fw}>
          {fw === 'react' ? (
            <section className="sc-lab-pillbar">
              <h3 className="ms-browser-title">轻量设备与跨标签页能力条</h3>
              <div className="sc-lab-pills">
                <WakeLockSwitch />
                <NativeShareButton
                  title="magic-scope · 自研多框架极光组件库"
                  text="体验 34 项全端/手机浏览器能力与 22 大复杂业务场景引擎"
                />
                <TabSyncBadge channel="magic-scope-studio-sync" />
              </div>
            </section>
          ) : fw === 'vue' ? (
            <VuePillBar />
          ) : (
            <WcWidget
              html={`<section class="sc-lab-pillbar">
                <h3 class="ms-browser-title">轻量设备与跨标签页能力条（Web Components）</h3>
                <div class="sc-lab-pills">
                  <ms-wake-lock></ms-wake-lock>
                  <ms-share-button title="magic-scope Web Components"></ms-share-button>
                  <ms-tab-sync channel="ms-showcase-wc"></ms-tab-sync>
                </div>
              </section>`}
            />
          )}
        </GuidedCard>
      </div>
    </article>
  );
}

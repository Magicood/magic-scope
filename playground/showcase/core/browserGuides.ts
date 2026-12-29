import type { UsageGuideSpec } from '../ui/UsageGuidePanel';

export type BrowserGuideKey =
  | 'capabilityMatrix'
  | 'browserAi'
  | 'passkey'
  | 'hardware'
  | 'opfs'
  | 'webgpu'
  | 'transcoder'
  | 'eyedropper'
  | 'pip'
  | 'audio'
  | 'barcode'
  | 'voice'
  | 'recorder'
  | 'crypto'
  | 'telemetry'
  | 'geo'
  | 'idle'
  | 'filesystem'
  | 'wakelock'
  | 'share'
  | 'tabsync'
  | 'haptics'
  | 'motionSensor'
  | 'keyboardAvoid'
  | 'mobileCamera'
  | 'orientationBadge';

export const BROWSER_GUIDES: Record<BrowserGuideKey, UsageGuideSpec> = {
  capabilityMatrix: {
    id: 'capability-matrix',
    title: 'CapabilityMatrix · 浏览器 34 项能力探测矩阵（全端 / 移动 / 桌面）',
    summary:
      '自动识别当前宿主（iOS Safari / 微信 WebView / Android Chrome / 桌面端），一键探测 34 项前沿 Web API（含 6 项手机浏览器核心 API），区分全端、移动优先与仅桌面范围，并支持按范围实时筛选。',
    requirement: '任意浏览器 / SSR 安全',
    fallback: '无原生依赖，服务端渲染自动返回全 false 矩阵，不会抛出 ReferenceError。',
    apis: [
      { name: 'title', type: 'string', desc: '面板标题（可选）' },
      {
        name: 'probeBrowserCapabilities()',
        type: '() => BrowserCapabilityInfo[]',
        desc: '无头探测函数，返回 34 项带 platformScope 的能力元数据',
      },
      {
        name: 'detectBrowserEnvironment()',
        type: '() => BrowserEnvironmentInfo',
        desc: '识别 iOS / Android / 微信 WebView / PWA 独立态与触控能力',
      },
    ],
    sources: {
      react: `import { CapabilityMatrix } from '@magic-scope/react/browser';
import '@magic-scope/react/styles.css';

<CapabilityMatrix title="运行环境兼容性诊断" />`,
      vue: `<script setup lang="ts">
import { CapabilityMatrix } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';
</script>

<template>
  <CapabilityMatrix title="运行环境兼容性诊断" />
</template>`,
      wc: `<script type="module">
import { registerAll } from '@magic-scope/wc';
import '@magic-scope/wc/styles.css';
registerAll();
</script>

<ms-capability-matrix title="运行环境兼容性诊断"></ms-capability-matrix>`,
      headless: `import { probeBrowserCapabilities } from '@magic-scope/browser';

const caps = probeBrowserCapabilities();
const unsupported = caps.filter((c) => !c.supported);
console.table(unsupported.map((c) => ({ api: c.name, fallback: c.fallback })));`,
    },
  },

  browserAi: {
    id: 'browser-ai',
    title: 'BrowserAiProbe · 端侧内置 AI 探测与摘要',
    summary:
      '探测并调用现代浏览器内置的端侧小模型接口（LanguageModel / Summarizer / Translator / LanguageDetector），敏感文本完全留在本机推理、零 API 费用。',
    requirement: '端侧模型需 Chromium 启用 Built-in AI 特性',
    fallback:
      '未开启浏览器端侧权重时，自动降级为纯本地抽取式摘要算法（extractiveFallbackSummary）。',
    apis: [
      {
        name: 'probeBrowserAiCapabilities()',
        type: '() => BrowserAiCapability[]',
        desc: '返回 4 项端侧 AI API 支持态',
      },
      {
        name: 'summarizeWithBrowserAi(text)',
        type: '(text: string) => Promise<{ summary, engine }>',
        desc: '优先调浏览器 Summarizer，自动降级本地摘要',
      },
    ],
    sources: {
      react: `import { BrowserAiProbe } from '@magic-scope/react/browser';
import '@magic-scope/react/styles.css';

<BrowserAiProbe />`,
      vue: `<script setup lang="ts">
import { BrowserAiProbe } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';
</script>

<template>
  <BrowserAiProbe />
</template>`,
      wc: `<script type="module">
import { registerAll } from '@magic-scope/wc';
import '@magic-scope/wc/styles.css';
registerAll();
</script>

<ms-browser-ai-probe></ms-browser-ai-probe>`,
      headless: `import { probeBrowserAiCapabilities, summarizeWithBrowserAi } from '@magic-scope/browser';

const caps = probeBrowserAiCapabilities();
const { summary, engine } = await summarizeWithBrowserAi(documentText);
console.log({ caps, engine, summary });`,
    },
  },

  passkey: {
    id: 'passkey',
    title: 'PasskeyGuard · WebAuthn 生物认证与通行密钥',
    summary:
      '检测设备是否具备本机生物识别器（Touch ID / Face ID / Windows Hello）与无感自动填充能力，并签发符合 FIDO2 规范的 32 字节随机 Challenge 载荷。',
    requirement: 'HTTPS 或 localhost 安全上下文',
    fallback: '不支持平台认证器时仍可生成标准 FIDO2 Challenge JSON 用于后端注册/验签联调。',
    apis: [
      {
        name: 'probePasskeyReadiness()',
        type: '() => Promise<PasskeyReadiness>',
        desc: '异步检测平台生物识别与条件自动填充就绪态',
      },
      {
        name: 'createPasskeyChallengePayload(rp, user)',
        type: '(rpName, userName) => ChallengePayload',
        desc: '生成 32 字节随机挑战与 pubKeyCredParams 配置',
      },
    ],
    sources: {
      react: `import { PasskeyGuard } from '@magic-scope/react/browser';
import '@magic-scope/react/styles.css';

<PasskeyGuard />`,
      vue: `<script setup lang="ts">
import { PasskeyGuard } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';
</script>

<template>
  <PasskeyGuard />
</template>`,
      wc: `<script type="module">
import { registerAll } from '@magic-scope/wc';
import '@magic-scope/wc/styles.css';
registerAll();
</script>

<ms-passkey-guard></ms-passkey-guard>`,
      headless: `import { probePasskeyReadiness, createPasskeyChallengePayload } from '@magic-scope/browser';

const readiness = await probePasskeyReadiness();
const payload = createPasskeyChallengePayload('magic-scope', 'developer');`,
    },
  },

  hardware: {
    id: 'hardware-bridge',
    title: 'HardwareBridge · Bluetooth / USB / Serial / NFC 硬件直连',
    summary:
      '将 Web Bluetooth、WebUSB、Web Serial、Web NFC 四套浏览器外设协议统一封装为安全配对面板，适合 IoT 调试、扫码枪/串口传感器与工控终端。',
    requirement: 'HTTPS / localhost + 必须由用户点击触发配对',
    fallback: '非 Chromium 浏览器或权限受限时返回清晰中文原因，不抛未捕获异常。',
    apis: [
      {
        name: 'onDevicePaired',
        type: '(device: PairedHardwareDevice) => void',
        desc: '外设配对成功回调',
      },
      {
        name: 'requestBluetoothDevice / requestUsbDevice / requestSerialPort',
        type: '() => Promise<Result>',
        desc: '无头按需拉起对应系统外设选择器',
      },
      {
        name: 'listAuthorizedHardware()',
        type: '() => Promise<PairedHardwareDevice[]>',
        desc: '读取当前站点已授权的 USB/串口清单',
      },
    ],
    sources: {
      react: `import { HardwareBridge } from '@magic-scope/react/browser';
import '@magic-scope/react/styles.css';

<HardwareBridge onDevicePaired={(dev) => console.log('已连入:', dev.name)} />`,
      vue: `<script setup lang="ts">
import { HardwareBridge } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';
</script>

<template>
  <HardwareBridge />
</template>`,
      wc: `<script type="module">
import { registerAll } from '@magic-scope/wc';
registerAll();
</script>

<ms-hardware-bridge></ms-hardware-bridge>`,
      headless: `import { probeHardwareCapabilities, requestSerialPort } from '@magic-scope/browser';

console.log(probeHardwareCapabilities());
const res = await requestSerialPort(); // 需放在按钮 click 事件里调用
if (res.ok) console.log('串口已连接:', res.device);`,
    },
  },

  opfs: {
    id: 'opfs-drive',
    title: 'OpfsDrive · OPFS 浏览器私有高性能磁盘',
    summary:
      '基于 navigator.storage.getDirectory() 的源私有文件系统，提供 GB 级容量、全异步磁盘级读写，适合大型离线草稿、客户端数据库与本地资产缓存。',
    requirement: 'HTTPS 或 localhost 安全上下文',
    fallback:
      '无 OPFS 环境（如旧版浏览器或单测 jsdom）自动降级为内存沙盒磁盘，读写删接口完全一致。',
    apis: [
      {
        name: 'writeOpfsFile(name, content)',
        type: '(name: string, content: string) => Promise<OpfsFileItem>',
        desc: '异步写入私有磁盘文件',
      },
      {
        name: 'readOpfsFile(name)',
        type: '(name: string) => Promise<string | null>',
        desc: '读取指定文件内容',
      },
      {
        name: 'listOpfsFiles() / deleteOpfsFile(name)',
        type: 'Promise<...>',
        desc: '列出或删除源私有目录内文件',
      },
    ],
    sources: {
      react: `import { OpfsDrive } from '@magic-scope/react/browser';
import '@magic-scope/react/styles.css';

<OpfsDrive />`,
      vue: `<script setup lang="ts">
import { OpfsDrive } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';
</script>

<template>
  <OpfsDrive />
</template>`,
      wc: `<script type="module">
import { registerAll } from '@magic-scope/wc';
registerAll();
</script>

<ms-opfs-drive></ms-opfs-drive>`,
      headless: `import { writeOpfsFile, readOpfsFile, listOpfsFiles } from '@magic-scope/browser';

await writeOpfsFile('draft.json', JSON.stringify({ savedAt: Date.now() }));
const text = await readOpfsFile('draft.json');
const all = await listOpfsFiles();`,
    },
  },

  webgpu: {
    id: 'webgpu-bench',
    title: 'WebGpuBench · WebGPU 硬件探测与向量算力基准',
    summary:
      '探测本机 WebGPU 物理显卡适配器（架构、最大缓冲区与 2D 纹理上限），并提供可控规模 Float32 向量计算基准用于前端性能分级。',
    requirement: 'WebGPU 需 Chromium 113+ / Safari 18+ 安全上下文',
    fallback: '无物理 GPU 时平滑回退软件/Float32 向量基准测试，可用于决定是否开启重特效。',
    apis: [
      {
        name: 'probeWebGpuAdapter()',
        type: '() => Promise<WebGpuProbeResult>',
        desc: '获取物理 GPU 架构、厂商与纹理上限',
      },
      {
        name: 'runVectorBench(elements)',
        type: '(n?: number) => { elapsedMs, mflops, checksum }',
        desc: '执行 Float32 乘加算力基准测试',
      },
    ],
    sources: {
      react: `import { WebGpuBench } from '@magic-scope/react/browser';
import '@magic-scope/react/styles.css';

<WebGpuBench />`,
      vue: `<script setup lang="ts">
import { WebGpuBench } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';
</script>

<template>
  <WebGpuBench />
</template>`,
      wc: `<script type="module">
import { registerAll } from '@magic-scope/wc';
import '@magic-scope/wc/styles.css';
registerAll();
</script>

<ms-webgpu-bench></ms-webgpu-bench>`,
      headless: `import { probeWebGpuAdapter, runVectorBench } from '@magic-scope/browser';

const gpu = await probeWebGpuAdapter();
const bench = runVectorBench(500_000);
console.log(gpu.architecture, bench.mflops + ' MFLOPS');`,
    },
  },

  transcoder: {
    id: 'image-transcoder',
    title: 'ImageTranscoder · OffscreenCanvas 离屏图片压缩转码',
    summary:
      '在用户上传图片前，直接在浏览器客户端完成 WebP / JPEG / PNG 转码与最大宽度等比缩放，可节省 80%–99% 上传带宽与服务器压缩算力。',
    requirement: '现代浏览器（支持 OffscreenCanvas 或 HTMLCanvasElement）',
    fallback: '不支持 OffscreenCanvas 时自动回退到标准 HTMLCanvasElement.toBlob()，调用方零感知。',
    apis: [
      {
        name: 'onTranscoded',
        type: '(result: TranscodeResult) => void',
        desc: '转码完成回调（含压缩后 Blob 与节省百分比）',
      },
      {
        name: 'transcodeImageBlob(blob, opts)',
        type: '(Blob, TranscodeOptions) => Promise<TranscodeResult>',
        desc: '无头压缩转码任意 File/Blob，可直接配合分片上传使用',
      },
    ],
    sources: {
      react: `import { ImageTranscoder } from '@magic-scope/react/browser';
import '@magic-scope/react/styles.css';

<ImageTranscoder onTranscoded={(res) => console.log('节省:', res.savedPercent + '%', res.blob)} />`,
      vue: `<script setup lang="ts">
import { ImageTranscoder } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';
</script>

<template>
  <ImageTranscoder />
</template>`,
      wc: `<script type="module">
import { registerAll } from '@magic-scope/wc';
import '@magic-scope/wc/styles.css';
registerAll();
</script>

<ms-image-transcoder></ms-image-transcoder>`,
      headless: `import { transcodeImageBlob } from '@magic-scope/browser';

const res = await transcodeImageBlob(file, {
  format: 'image/webp',
  quality: 0.78,
  maxWidth: 960,
});
// 直接将 res.blob 上传到服务端`,
    },
  },

  eyedropper: {
    id: 'eyedropper',
    title: 'EyeDropper · 全屏吸色器与 OKLCH 实时换肤',
    summary:
      '调用系统级 EyeDropper API 从屏幕任意像素取色，内置纯手写 sRGB → OKLCH 色彩空间换算，可与 @magic-scope/tokens 的 deriveTheme() 联动一键重染整站主题。',
    requirement: '原生全屏吸色需 Chromium 95+ 且由用户点击触发',
    fallback:
      'Firefox / Safari 自动回退到原生 <input type="color"> 并完整保留 OKLCH 解析与换肤回调。',
    apis: [
      { name: 'defaultColor', type: 'string', desc: '初始 HEX 色值（如 #8B5CF6）' },
      {
        name: 'onApplyColor',
        type: '(color: ParsedColor) => void',
        desc: '点击应用按钮时回传 hex / rgb / hsl / oklch',
      },
      {
        name: 'parseHexColor(hex)',
        type: '(hex: string) => ParsedColor',
        desc: '纯自研 HEX → RGB / HSL / OKLCH 换算函数',
      },
    ],
    sources: {
      react: `import { EyeDropper } from '@magic-scope/react/browser';
import { applyTheme, deriveTheme } from '@magic-scope/tokens';

<EyeDropper
  defaultColor="#8B5CF6"
  onApplyColor={(c) => applyTheme(deriveTheme({ name: 'live', scheme: 'dark', primary: c.hex, neutral: '#64748B' }))}
/>`,
      vue: `<script setup lang="ts">
import { EyeDropper } from '@magic-scope/vue';
</script>

<template>
  <EyeDropper default-color="#0EA5E9" />
</template>`,
      wc: `<ms-eye-dropper value="#10B981"></ms-eye-dropper>`,
      headless: `import { pickScreenColor, parseHexColor } from '@magic-scope/browser';

const picked = await pickScreenColor();
if (picked) console.log(parseHexColor(picked.hex).oklchCss);`,
    },
  },

  pip: {
    id: 'pip-window',
    title: 'PipWindow · Document Picture-in-Picture 置顶画中画',
    summary:
      '把任意交互式 React/Vue 子树（计时器、视频会议控制栏、实时监控小卡）弹出到操作系统级置顶独立窗口，并自动同步当前站点的 CSS 与 OKLCH 主题变量。',
    requirement: 'Chromium 116+ 且需由按钮点击触发',
    fallback: '不支持原生 Document PiP 时自动切换为页内可置顶浮动小窗，子组件状态不丢失。',
    apis: [
      { name: 'title', type: 'string', desc: '画中画窗口标题' },
      { name: 'children', type: 'ReactNode / slot', desc: '在置顶窗口中实时渲染的任意交互内容' },
      {
        name: 'openPipSession(opts)',
        type: '(opts?) => Promise<PipSession>',
        desc: '无头打开独立 PiP 窗口并克隆样式表',
      },
    ],
    sources: {
      react: `import { PipWindow } from '@magic-scope/react/browser';

<PipWindow title="专注计时器">
  <YourInteractiveWidget />
</PipWindow>`,
      vue: `<script setup lang="ts">
import { PipWindow } from '@magic-scope/vue';
</script>

<template>
  <PipWindow title="Vue 置顶小窗">实时内容</PipWindow>
</template>`,
      wc: `<script type="module">
import { registerAll } from '@magic-scope/wc';
import '@magic-scope/wc/styles.css';
registerAll();
</script>

<ms-pip-window title="原生置顶画中画小窗"></ms-pip-window>`,
      headless: `import { openPipSession } from '@magic-scope/browser';

const pip = await openPipSession({ width: 380, height: 240 });
if (pip.mode === 'native' && pip.document) {
  pip.document.body.textContent = '原生置顶窗口';
}`,
    },
  },

  audio: {
    id: 'web-audio',
    title: 'WebAudioVisualizer · Web Audio 实时 FFT 频谱仪',
    summary:
      '封装 AudioContext + AnalyserNode，支持麦克风实时采集与内置极光和弦合成器试音，在 Canvas 上以 60fps 渲染频谱柱与时域波形。',
    requirement: '麦克风采集需 HTTPS / localhost + 用户授权',
    fallback: '无麦克风权限时可直接点击「内置合成音演示」体验真实 FFT 频谱分析。',
    apis: [
      {
        name: 'createAudioAnalyzer()',
        type: '() => AudioAnalyzerController',
        desc: '无头 FFT 频谱与时域波形采样器',
      },
    ],
    sources: {
      react: `import { WebAudioVisualizer } from '@magic-scope/react/browser';

<WebAudioVisualizer />`,
      vue: `<script setup lang="ts">
import { WebAudioVisualizer } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';
</script>

<template>
  <WebAudioVisualizer />
</template>`,
      wc: `<script type="module">
import { registerAll } from '@magic-scope/wc';
import '@magic-scope/wc/styles.css';
registerAll();
</script>

<ms-audio-visualizer></ms-audio-visualizer>`,
      headless: `import { isWebAudioSupported } from '@magic-scope/browser';

if (isWebAudioSupported()) {
  const ctx = new AudioContext();
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 256;
}`,
    },
  },

  barcode: {
    id: 'barcode',
    title: 'BarcodeScanner · 原生条码与二维码识别器',
    summary:
      '直接调用浏览器内置硬件加速的 BarcodeDetector API 识别摄像头流或本地图片中的 QR Code、EAN-13、Code-128 等条码，零 WASM 大包体积。',
    requirement: 'Chromium / macOS / Android 浏览器（摄像头需 HTTPS）',
    fallback: '不支持原生 BarcodeDetector 时保留清晰提示与手动录入兜底。',
    apis: [
      {
        name: 'isBarcodeDetectorSupported()',
        type: '() => boolean',
        desc: '探测是否具备硬件条码识别引擎',
      },
      {
        name: 'detectBarcodesFromSource(src)',
        type: '(ImageBitmapSource) => Promise<BarcodeHit[]>',
        desc: '从图片或视频帧识别条码列表',
      },
    ],
    sources: {
      react: `import { BarcodeScanner } from '@magic-scope/react/browser';

<BarcodeScanner />`,
      vue: `<script setup lang="ts">
import { BarcodeScanner } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';
</script>

<template>
  <BarcodeScanner />
</template>`,
      wc: `<script type="module">
import { registerAll } from '@magic-scope/wc';
import '@magic-scope/wc/styles.css';
registerAll();
</script>

<ms-barcode-scanner></ms-barcode-scanner>`,
      headless: `import { isBarcodeDetectorSupported, detectBarcodesFromSource } from '@magic-scope/browser';

if (isBarcodeDetectorSupported()) {
  const results = await detectBarcodesFromSource(imageBitmap);
}`,
    },
  },

  voice: {
    id: 'voice-input',
    title: 'VoiceInput · 实时语音听写与语音合成朗读',
    summary:
      '整合 Web Speech API 的语音识别（SpeechRecognition）与语音合成（speechSynthesis），开箱即用实现语音输入表单与播报反馈。',
    requirement: '麦克风识别需 HTTPS / localhost 与联网语音服务',
    fallback: '不支持语音识别时无缝退化为可编辑文本域，语音朗读独立可用。',
    apis: [
      { name: 'defaultValue', type: 'string', desc: '初始文本内容' },
      {
        name: 'createSpeechRecognizer(opts)',
        type: '(opts?) => SpeechController',
        desc: '无头语音识别流控制器',
      },
      {
        name: 'speakText(text, lang)',
        type: '(text: string, lang?: string) => boolean',
        desc: '一键朗读指定文本',
      },
    ],
    sources: {
      react: `import { VoiceInput } from '@magic-scope/react/browser';

<VoiceInput defaultValue="点击开始语音听写或朗读测试" />`,
      vue: `<script setup lang="ts">
import { ref } from 'vue';
import { VoiceInput } from '@magic-scope/vue';
const text = ref('Vue 3 语音输入');
</script>

<template>
  <VoiceInput v-model="text" />
</template>`,
      wc: `<script type="module">
import { registerAll } from '@magic-scope/wc';
import '@magic-scope/wc/styles.css';
registerAll();
</script>

<ms-voice-input></ms-voice-input>`,
      headless: `import { createSpeechRecognizer, speakText } from '@magic-scope/browser';

const rec = createSpeechRecognizer({ lang: 'zh-CN', onResult: (t) => console.log(t) });
rec.start();
speakText('语音播报测试', 'zh-CN');`,
    },
  },

  recorder: {
    id: 'screen-recorder',
    title: 'ScreenRecorder · 浏览器原生屏幕录制器',
    summary:
      '基于 getDisplayMedia() + MediaRecorder，无需任何插件即可在网页内录制窗口/标签页/整屏并导出 WebM 视频，适合 Bug 录屏反馈与在线演示。',
    requirement: '桌面浏览器 + HTTPS / localhost + 用户点击授权',
    fallback: '移动端或受限环境自动禁用录制并展示清晰原因，不崩溃。',
    apis: [
      {
        name: 'createScreenRecorder()',
        type: '() => ScreenRecorderController',
        desc: '无头录屏状态机（start / stop / 计时 / Blob 导出）',
      },
    ],
    sources: {
      react: `import { ScreenRecorder } from '@magic-scope/react/browser';

<ScreenRecorder />`,
      vue: `<script setup lang="ts">
import { ScreenRecorder } from '@magic-scope/vue';
</script>

<template>
  <ScreenRecorder />
</template>`,
      wc: `<script type="module">
import { registerAll } from '@magic-scope/wc';
import '@magic-scope/wc/styles.css';
registerAll();
</script>

<ms-screen-recorder></ms-screen-recorder>`,
      headless: `import { createScreenRecorder } from '@magic-scope/browser';

const recorder = createScreenRecorder();
await recorder.start();
// 结束后 const blob = await recorder.stop();`,
    },
  },

  crypto: {
    id: 'web-crypto',
    title: 'WebCryptoVault · AES-256-GCM 硬件端到端加密保险箱',
    summary:
      '基于 SubtleCrypto（PBKDF2 100,000 次密钥派生 + 随机盐 + 96-bit IV + AES-256-GCM 认证加密）与 SHA-256 摘要，全流程使用浏览器底层硬件指令加速。',
    requirement: 'HTTPS 或 localhost 安全上下文（crypto.subtle）',
    fallback: '非安全 HTTP 环境下明确提示需切至 HTTPS，绝不使用弱加密伪装安全。',
    apis: [
      {
        name: 'encryptAesGcm(plain, passphrase)',
        type: '(string, string) => Promise<string>',
        desc: '返回 salt.iv.cipher 三段 Base64 密文',
      },
      {
        name: 'decryptAesGcm(cipher, passphrase)',
        type: '(string, string) => Promise<string>',
        desc: '口令或密文篡改时 GCM 认证标签自动拒绝',
      },
      {
        name: 'digestText(text, alg)',
        type: '(string, "SHA-256" | "SHA-512") => Promise<string>',
        desc: '计算十六进制内容哈希摘要',
      },
    ],
    sources: {
      react: `import { WebCryptoVault } from '@magic-scope/react/browser';

<WebCryptoVault />`,
      vue: `<script setup lang="ts">
import { WebCryptoVault } from '@magic-scope/vue';
</script>

<template>
  <WebCryptoVault />
</template>`,
      wc: `<ms-crypto-vault></ms-crypto-vault>`,
      headless: `import { encryptAesGcm, decryptAesGcm, digestText } from '@magic-scope/browser';

const cipher = await encryptAesGcm('机密配置', 'my-strong-pass');
const plain = await decryptAesGcm(cipher, 'my-strong-pass');
const sha256 = await digestText(plain, 'SHA-256');`,
    },
  },

  telemetry: {
    id: 'device-telemetry',
    title: 'DeviceTelemetry · 设备硬件 / 电量 / 网络实时遥测',
    summary:
      '一次采集 CPU 逻辑核心数、设备内存、网络连接制式/RTT、电量百分比与浏览器存储配额，帮助应用动态降级画质、动效或提示弱网。',
    requirement: '所有现代浏览器（部分指标如电量仅 Chromium 开放）',
    fallback: '未开放字段（如 Safari 的 getBattery）自动显示「未开放」，其余指标照常采集。',
    apis: [
      {
        name: 'readDeviceTelemetry()',
        type: '() => Promise<DeviceTelemetrySnapshot>',
        desc: '读取网络、CPU、内存、电池与存储配额快照',
      },
    ],
    sources: {
      react: `import { DeviceTelemetry } from '@magic-scope/react/browser';

<DeviceTelemetry />`,
      vue: `<script setup lang="ts">
import { DeviceTelemetry } from '@magic-scope/vue';
</script>

<template>
  <DeviceTelemetry />
</template>`,
      wc: `<ms-device-telemetry></ms-device-telemetry>`,
      headless: `import { readDeviceTelemetry } from '@magic-scope/browser';

const snap = await readDeviceTelemetry();
if (snap.network.saveData || snap.cpuCores <= 4) {
  console.log('建议开启弱动效模式');
}`,
    },
  },

  geo: {
    id: 'geolocation',
    title: 'GeolocationRadar · 高精度地理定位与 Haversine 球面测距',
    summary:
      '封装 navigator.geolocation 实时定位，并内置纯自研 Haversine 地球大圆距离公式，精准计算任意两对经纬度之间的直线公里/米数。',
    requirement: '真实定位需 HTTPS / localhost + 用户授权位置权限',
    fallback: '拒绝定位或无 GPS 时内置多组城市参考坐标，随时可测试球面测距。',
    apis: [
      {
        name: 'haversineDistanceMeters(a, b)',
        type: '(Coord, Coord) => number',
        desc: '计算两点间球面距离（米）',
      },
      {
        name: 'formatDistance(meters)',
        type: '(m: number) => string',
        desc: '自动格式化为 m / km 友好读数',
      },
    ],
    sources: {
      react: `import { GeolocationRadar } from '@magic-scope/react/browser';

<GeolocationRadar />`,
      vue: `<script setup lang="ts">
import { GeolocationRadar } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';
</script>

<template>
  <GeolocationRadar />
</template>`,
      wc: `<script type="module">
import { registerAll } from '@magic-scope/wc';
import '@magic-scope/wc/styles.css';
registerAll();
</script>

<ms-geolocation-radar></ms-geolocation-radar>`,
      headless: `import { haversineDistanceMeters, formatDistance } from '@magic-scope/browser';

const meters = haversineDistanceMeters(
  { latitude: 31.2304, longitude: 121.4737 },
  { latitude: 31.2397, longitude: 121.4998 },
);
console.log(formatDistance(meters));`,
    },
  },

  idle: {
    id: 'idle-presence',
    title: 'IdlePresenceDetector · 用户活跃态与挂机自动锁屏守卫',
    summary:
      '结合系统级 IdleDetector 与页面指针/键盘活跃监测，在设定静默秒数后自动触发闲置回调，适用于金融/后台系统超时自动锁屏或暂停轮询省电。',
    requirement: '所有浏览器开箱可用',
    fallback: '无系统级 IdleDetector 时自动由指针、滚轮与键盘事件精准维护倒计时。',
    apis: [
      { name: 'thresholdSeconds', type: 'number', desc: '判定空闲的静默阈值秒数（默认 15s）' },
      {
        name: 'createIdleMonitor(opts)',
        type: '(opts) => IdleMonitorController',
        desc: '无头空闲倒计时与保活控制器',
      },
    ],
    sources: {
      react: `import { IdlePresenceDetector } from '@magic-scope/react/browser';

<IdlePresenceDetector thresholdSeconds={30} />`,
      vue: `<script setup lang="ts">
import { IdlePresenceDetector } from '@magic-scope/vue';
</script>

<template>
  <IdlePresenceDetector :threshold-seconds="30" />
</template>`,
      wc: `<script type="module">
import { registerAll } from '@magic-scope/wc';
import '@magic-scope/wc/styles.css';
registerAll();
</script>

<ms-idle-detector></ms-idle-detector>`,
      headless: `import { createIdleMonitor } from '@magic-scope/browser';

const idle = createIdleMonitor({
  thresholdMs: 60_000,
  onStatusChange: (s) => { if (s === 'idle') lockScreen(); },
});
idle.start();`,
    },
  },

  filesystem: {
    id: 'filesystem',
    title: 'FileSystemExplorer · 本地文件系统目录直连浏览器',
    summary:
      '基于 File System Access API（showDirectoryPicker / showSaveFilePicker）直接打开本机项目目录并浏览/编辑/原地保存文件，零服务端中转。',
    requirement: '桌面 Chromium + HTTPS / localhost + 用户点击选择目录',
    fallback: 'Safari / Firefox 自动降级为标准目录选择上传（webkitdirectory）与文件下载保存。',
    apis: [
      {
        name: 'isFileSystemAccessSupported()',
        type: '() => boolean',
        desc: '检测是否支持原地目录直连读写',
      },
      {
        name: 'entriesFromFileList(files)',
        type: '(FileList | File[]) => FsEntry[]',
        desc: '将降级文件列表规整为统一树形条目',
      },
    ],
    sources: {
      react: `import { FileSystemExplorer } from '@magic-scope/react/browser';

<FileSystemExplorer />`,
      vue: `<script setup lang="ts">
import { FileSystemExplorer } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';
</script>

<template>
  <FileSystemExplorer />
</template>`,
      wc: `<script type="module">
import { registerAll } from '@magic-scope/wc';
import '@magic-scope/wc/styles.css';
registerAll();
</script>

<ms-filesystem-explorer></ms-filesystem-explorer>`,
      headless: `import { isFileSystemAccessSupported, entriesFromFileList } from '@magic-scope/browser';

if (isFileSystemAccessSupported()) {
  // 调用 window.showDirectoryPicker() 直连本地目录
}`,
    },
  },

  wakelock: {
    id: 'wake-lock',
    title: 'WakeLockSwitch / NativeShareButton / TabSyncBadge · 轻量设备与跨标签页能力条',
    summary:
      '三个轻量级高实用组件：屏幕常亮锁（演示/大屏/长任务防息屏）、系统级原生分享（自动降级复制链接）、基于 BroadcastChannel 的跨标签页实时在线数与状态同步。',
    requirement: 'HTTPS / localhost（跨标签同步支持同源任意标签页）',
    fallback:
      'WakeLock 切后台自动释放恢复；Web Share 不可用时自动复制链接到剪贴板；无 BroadcastChannel 时安全单页运行。',
    apis: [
      {
        name: 'createWakeLock(onChange)',
        type: '(cb) => WakeLockController',
        desc: '申请/释放屏幕常亮锁',
      },
      {
        name: 'shareNative(payload)',
        type: '(SharePayload) => Promise<{ ok, method }>',
        desc: '调起系统分享或自动回退剪贴板',
      },
      {
        name: 'createTabSync(channel)',
        type: '(name: string) => TabSyncController',
        desc: '同源多标签页心跳发现与广播通道',
      },
    ],
    sources: {
      react: `import { WakeLockSwitch, NativeShareButton, TabSyncBadge } from '@magic-scope/react/browser';

<div style={{ display: 'flex', gap: '0.6rem' }}>
  <WakeLockSwitch />
  <NativeShareButton title="magic-scope" text="多框架极光组件库" />
  <TabSyncBadge channel="my-app-sync" />
</div>`,
      vue: `<script setup lang="ts">
import { WakeLockSwitch, NativeShareButton, TabSyncBadge } from '@magic-scope/vue';
</script>

<template>
  <WakeLockSwitch />
  <NativeShareButton title="magic-scope" />
  <TabSyncBadge channel="my-app-sync" />
</template>`,
      wc: `<ms-wake-lock></ms-wake-lock>
<ms-share-button title="magic-scope"></ms-share-button>
<ms-tab-sync channel="my-app-sync"></ms-tab-sync>`,
      headless: `import { createWakeLock, shareNative, createTabSync } from '@magic-scope/browser';

const wl = createWakeLock((active) => console.log('常亮:', active));
await wl.request();
await shareNative({ title: '分享标题', url: location.href });
const sync = createTabSync('my-app-sync');`,
    },
  },

  share: {
    id: 'native-share',
    title: 'NativeShareButton · 系统原生分享',
    summary: '调用 navigator.share() 拉起操作系统分享面板，桌面不支持时自动回退剪贴板复制。',
    apis: [
      {
        name: 'shareNative(data)',
        type: 'Promise<{ ok, method }>',
        desc: '自动识别原生或剪贴板回退',
      },
    ],
    sources: {
      react: `<NativeShareButton title="magic-scope" text="组件库分享" />`,
      vue: `<NativeShareButton title="magic-scope" />`,
      wc: `<ms-share-button title="magic-scope"></ms-share-button>`,
    },
  },

  tabsync: {
    id: 'tab-sync',
    title: 'TabSyncBadge · 跨标签页实时通信',
    summary: '基于 BroadcastChannel 实现同源标签页在线发现、主题同步与状态广播。',
    apis: [{ name: 'channel', type: 'string', desc: '广播频道名' }],
    sources: {
      react: `<TabSyncBadge channel="app-sync" />`,
      vue: `<TabSyncBadge channel="app-sync" />`,
      wc: `<ms-tab-sync channel="app-sync"></ms-tab-sync>`,
    },
  },

  haptics: {
    id: 'haptic-pad',
    title: 'HapticPad · 移动端触觉震动反馈（Android + iOS 18）',
    summary:
      '封装 Android 原生 navigator.vibrate() 与 iOS 18 Safari 原生 <input type="checkbox" switch> Taptic 触觉桥，为按钮、开关与滑动手势提供真机微震反馈。',
    requirement: '需由用户点击手势触发；Android Chrome / iOS 18+ Safari 原生有效',
    fallback: '桌面浏览器或旧版 WebView 自动触发视觉波纹脉冲反馈，绝不抛错。',
    apis: [
      {
        name: 'triggerHaptic(preset)',
        type: "(preset: 'light' | 'medium' | 'heavy' | 'success' | 'warning' | 'error' | number[]) => HapticOutcome",
        desc: '触发预设或自定义毫秒波形震动，返回实际命中通道',
      },
    ],
    sources: {
      react: `import { HapticPad } from '@magic-scope/react/browser';

<HapticPad />`,
      vue: `<script setup lang="ts">
import { HapticPad } from '@magic-scope/vue';
</script>

<template>
  <HapticPad />
</template>`,
      wc: `<ms-haptic-pad></ms-haptic-pad>`,
      headless: `import { triggerHaptic } from '@magic-scope/browser';

// 任意点击事件回调中调用：
triggerHaptic('success'); // [14, 40, 22] ms`,
    },
  },

  motionSensor: {
    id: 'motion-sensor',
    title: 'MotionSensorCard · 陀螺仪 3D 视差、水平仪与摇一摇',
    summary:
      '封装 DeviceOrientationEvent 与 DeviceMotionEvent，内置 iOS 13+ 显式 requestPermission() 授权流、归一化倾角映射与防抖摇一摇计数。',
    requirement: 'HTTPS 安全上下文；iOS 13+ 必须通过按钮点击触发授权',
    fallback: '无硬件陀螺仪的桌面端自动开放模拟倾角滑块与模拟摇一摇按钮。',
    apis: [
      {
        name: 'requestMotionPermission()',
        type: "() => Promise<'granted' | 'denied' | 'unsupported'>",
        desc: '处理 iOS 显式运动与方向传感器授权',
      },
      {
        name: 'watchMotionSensor(cb)',
        type: '(cb: (reading) => void) => () => void',
        desc: '订阅实时 alpha/beta/gamma、归一化 tiltX/tiltY 与摇一摇计数',
      },
    ],
    sources: {
      react: `import { MotionSensorCard } from '@magic-scope/react/browser';

<MotionSensorCard />`,
      vue: `<script setup lang="ts">
import { MotionSensorCard } from '@magic-scope/vue';
</script>

<template>
  <MotionSensorCard />
</template>`,
      wc: `<ms-motion-sensor-card></ms-motion-sensor-card>`,
      headless: `import { requestMotionPermission, watchMotionSensor } from '@magic-scope/browser';

if ((await requestMotionPermission()) === 'granted') {
  const stop = watchMotionSensor(({ tiltX, tiltY, shakeCount }) => {
    console.log({ tiltX, tiltY, shakeCount });
  });
}`,
    },
  },

  keyboardAvoid: {
    id: 'keyboard-avoid',
    title: 'KeyboardAvoidBar · VisualViewport 软键盘感知与避让',
    summary:
      '监听手机浏览器 window.visualViewport 的 resize 与 scroll 事件，精准测算软键盘弹出高度与双指缩放比，避免底部输入栏或提交按钮被键盘遮挡。',
    requirement: 'iOS Safari 13+ / Android Chrome / 微信 WebView 原生支持',
    fallback: '无 VisualViewport 时自动回退 window.innerHeight，并提供桌面模拟键盘高度滑块。',
    apis: [
      {
        name: 'watchVisualViewport(cb)',
        type: '(cb: (metrics: VisualViewportMetrics) => void) => () => void',
        desc: '订阅实时布局高、可视高、键盘抬起高度与缩放比',
      },
    ],
    sources: {
      react: `import { KeyboardAvoidBar } from '@magic-scope/react/browser';

<KeyboardAvoidBar />`,
      vue: `<script setup lang="ts">
import { KeyboardAvoidBar } from '@magic-scope/vue';
</script>

<template>
  <KeyboardAvoidBar />
</template>`,
      wc: `<ms-keyboard-avoid-bar></ms-keyboard-avoid-bar>`,
      headless: `import { watchVisualViewport } from '@magic-scope/browser';

const stop = watchVisualViewport(({ keyboardHeight, keyboardOpen }) => {
  document.documentElement.style.setProperty('--kb-h', \`\${keyboardHeight}px\`);
});`,
    },
  },

  mobileCamera: {
    id: 'mobile-camera',
    title: 'MobileCameraCapture · 移动相机（前后摄 / 闪光灯 / 直拍兜底）',
    summary:
      '基于 getUserMedia(facingMode) 与 playsInline 提供移动端实时取景、前后摄切换、后置手电筒开关（torch）与画布抓拍；无权限时一键唤起 input[capture="environment"] 系统相机。',
    requirement: 'HTTPS 安全上下文；微信/iOS WebView 受限时可直接走系统相机直拍',
    fallback: '无摄像头权限或禁用实时流时平滑回退系统原生拍照上传。',
    apis: [
      { name: 'onCapture', type: '(dataUrl: string) => void', desc: '拍照或系统相机导入后的回调' },
      {
        name: 'openMobileCamera(facing)',
        type: "(facing?: 'environment' | 'user') => Promise<CameraStreamResult | null>",
        desc: '打开指定镜头并返回闪光灯支持探测结果',
      },
    ],
    sources: {
      react: `import { MobileCameraCapture } from '@magic-scope/react/browser';

<MobileCameraCapture onCapture={(url) => console.log('Captured:', url)} />`,
      vue: `<script setup lang="ts">
import { MobileCameraCapture } from '@magic-scope/vue';
</script>

<template>
  <MobileCameraCapture @capture="(url) => console.log(url)" />
</template>`,
      wc: `<ms-mobile-camera></ms-mobile-camera>`,
      headless: `import { openMobileCamera, toggleCameraTorch, captureVideoSnapshot } from '@magic-scope/browser';

const cam = await openMobileCamera('environment');
if (cam?.torchSupported) await toggleCameraTorch(cam.stream, true);`,
    },
  },

  orientationBadge: {
    id: 'orientation-badge',
    title: 'OrientationLockBar · 屏幕方向锁 & PWA 主屏应用角标',
    summary:
      '实时感知手机横竖屏与旋转角度，支持在全屏或 PWA 独立窗口模式下锁定方向，并集成 Badging API（navigator.setAppBadge）控制手机桌面图标未读角标。',
    requirement: '方向锁定需全屏或已安装 PWA；App Badging 需已安装 PWA / 支持的移动端浏览器',
    fallback: '普通网页标签下自动基于视口宽高比监测横竖屏，并在页内同步预览角标数值。',
    apis: [
      {
        name: 'lockScreenOrientation(mode)',
        type: "(mode: 'portrait' | 'landscape') => Promise<{ ok, reason? }>",
        desc: '安全锁定屏幕方向并返回受限原因',
      },
      {
        name: 'setAppBadgeCount(count)',
        type: '(count: number) => Promise<boolean>',
        desc: '写入或清空（0）主屏应用图标未读数',
      },
    ],
    sources: {
      react: `import { OrientationLockBar } from '@magic-scope/react/browser';

<OrientationLockBar />`,
      vue: `<script setup lang="ts">
import { OrientationLockBar } from '@magic-scope/vue';
</script>

<template>
  <OrientationLockBar />
</template>`,
      wc: `<ms-orientation-lock-bar></ms-orientation-lock-bar>`,
      headless: `import { lockScreenOrientation, setAppBadgeCount } from '@magic-scope/browser';

await lockScreenOrientation('landscape');
await setAppBadgeCount(5);`,
    },
  },
};

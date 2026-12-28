# `@magic-scope/browser`

零第三方依赖、SSR 安全、全链路优雅降级的**现代浏览器前沿 Web Platform API 引擎**，共封装 **28 项前沿能力**，提供「纯 JS 无头调用」与「React / Vue 3 / Web Components 开箱即用组件」双层用法。

## 安装

```bash
# 仅使用无头 JS API（适用于任意前端框架或原生项目）
pnpm add @magic-scope/browser

# 搭配开箱即用 UI 组件（按需择一）
pnpm add @magic-scope/react @magic-scope/browser @magic-scope/tokens
pnpm add @magic-scope/vue   @magic-scope/browser @magic-scope/tokens
pnpm add @magic-scope/wc    @magic-scope/browser @magic-scope/tokens
```

## 两种使用方式

### 方式一：直接使用开箱即用 UI 组件

- **React**：`import { EyeDropper, OpfsDrive, WebCryptoVault, PipWindow } from '@magic-scope/react/browser'`
- **Vue 3**：`import { EyeDropper, OpfsDrive, WebCryptoVault, HardwareBridge } from '@magic-scope/vue'`
- **Web Components**：调用 `registerAll()` 后直接写 `<ms-eye-dropper>`、`<ms-opfs-drive>`、`<ms-crypto-vault>`、`<ms-hardware-bridge>`

### 方式二：直接调用无头 JS 引擎（零 UI 侵入）

```ts
import {
  encryptAesGcm,
  decryptAesGcm,
  probeBrowserCapabilities,
  writeOpfsFile,
  readOpfsFile,
  transcodeImageBlob,
  summarizeWithBrowserAi,
  probeWebGpuAdapter,
  probePasskeyReadiness,
} from '@magic-scope/browser';

// 1. 一次探测 28 项前沿能力支持度与降级方案
const matrix = probeBrowserCapabilities();

// 2. OPFS 浏览器私有磁盘异步读写（不支持时自动降级沙盒内存）
await writeOpfsFile('draft.json', JSON.stringify({ ok: true }));
const raw = await readOpfsFile('draft.json');

// 3. Web Crypto 硬件加速 AES-256-GCM 加解密
const cipher = await encryptAesGcm('敏感业务载荷', 'my-passphrase');
const plain = await decryptAesGcm(cipher, 'my-passphrase');

// 4. OffscreenCanvas 本地图片压缩转 WebP
const out = await transcodeImageBlob(file, { format: 'image/webp', quality: 0.8, maxWidth: 1200 });
```

## 运行前提与安全上下文说明

1. **HTTPS / `localhost` 安全上下文**：Web Crypto、WebAuthn/Passkeys、Web Bluetooth/USB/Serial、Clipboard、OPFS、Screen Capture 等原生能力要求在 `https://` 或 `http://localhost` 下运行。
2. **用户手势触发（User Gesture）**：`EyeDropper`、`Document PiP`、`Web Share`、`Bluetooth/USB/Serial` 选设备与录屏必须由按钮点击等用户交互事件触发，禁止页面加载时静默弹窗。
3. **SSR 与自动降级**：所有探测函数在 Node.js SSR 阶段安全返回 `false` 或空结果，绝不访问未定义的 `window`/`navigator`；浏览器不支持时所有组件均自动切换至内建降级体验。

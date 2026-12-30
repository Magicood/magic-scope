# 浏览器前沿与手机端能力（34 API / 26 组件）

`@magic-scope/browser` 封装了 **34 项现代 Web Platform API**，同时覆盖 **桌面端 Chromium** 与 **移动端浏览器（iOS Safari / Android Chrome / 微信内置 WebView）**，全部保持零依赖、SSR 安全与自动降级。上层提供 **26 个三框架（React / Vue 3 / Web Components）全对齐 UI 组件**。

> 在线实机体验：[打开浏览器前沿能力实验室](https://magicood.github.io/magic-scope/#/~browser)（点击「📱 手机浏览器专享 (5)」可直达移动端专项能力）

## 宿主环境识别与 34 项能力矩阵

调用 `detectBrowserEnvironment()` 与 `probeBrowserCapabilities()` 可一次性拿到当前运行环境（如 `iOS · 微信 WebView`、`Android · Chrome`、`桌面端 · Chrome`）以及 34 项能力的支持状态、平台适用范围（`all` / `mobile-first` / `desktop-only`）与降级说明：

```ts
import { detectBrowserEnvironment, probeBrowserCapabilities } from '@magic-scope/browser';

const env = detectBrowserEnvironment();
const mobileCaps = probeBrowserCapabilities().filter((c) => c.platformScope === 'mobile-first');
console.log(env.label, mobileCaps);
```

对应 UI 组件 `CapabilityMatrix`（`<ms-capability-matrix>`）内置宿主识别横幅与「全部 / 原生可用 / 移动优先 / 仅桌面」一键筛选。

---

## 手机浏览器专项组件（5 项）

| 组件（React / Vue） | Web Components 标签 | 底层 API 与移动端兼容策略 |
| --- | --- | --- |
| `HapticPad` | `<ms-haptic-pad>` | Android 走 `navigator.vibrate()`；iOS 18+ Safari 自动走原生 `<input type="checkbox" switch>` Taptic 触觉桥；桌面降级为视觉脉冲波纹 |
| `MotionSensorCard` | `<ms-motion-sensor-card>` | `DeviceOrientationEvent` / `DeviceMotionEvent`，内置 iOS 13+ 显式 `requestPermission()` 授权流，实时驱动 3D 倾角卡片、电子水平仪与摇一摇计数（桌面提供模拟滑块） |
| `KeyboardAvoidBar` | `<ms-keyboard-avoid-bar>` | 监听 `window.visualViewport` 的 `resize` / `scroll`，精准测算软键盘弹出高度与缩放比，将底部输入栏平滑抬升至键盘上沿防遮挡 |
| `MobileCameraCapture` | `<ms-mobile-camera>` | `getUserMedia(facingMode)` 前后摄切换、`playsInline` 防 iOS 强制全屏、`torch` 闪光灯探测与抓拍；无权限时一键回退 `input[capture="environment"]` 系统相机直拍 |
| `OrientationLockBar` | `<ms-orientation-lock-bar>` | `screen.orientation` 横竖屏角度感知与方向锁定，集成 PWA `navigator.setAppBadge()` 主屏图标未读角标控制 |

---

## 全端与桌面增强组件（21 项）

- **窗口与色彩**：`CapabilityMatrix`（34 项探测矩阵）、`EyeDropper`（全屏吸色 + HEX/RGB/HSL/OKLCH 互转，手机端平滑切原生拾色器）、`PipWindow`（`Document Picture-in-Picture` 置顶小窗，降级页内浮动窗口）。
- **音视频与算力**：
  - `ScreenRecorder`：桌面使用 `getDisplayMedia` 录屏；手机端自动切为 **摄像头 / 画布流录制**，并由 `negotiateVideoMimeType()` 自动协商 iOS Safari 的 `video/mp4` 与 Android/桌面的 `video/webm`。
  - `BarcodeScanner`：Android Chrome 优先走原生 `BarcodeDetector`；未开放该接口的 **iOS Safari / 微信 WebView** 自动切换为后置取景 + `capture="environment"` 拍照导入 + 手动条码录入，不再整块置灰。
  - `WebAudioVisualizer`（FFT 频谱与时域示波器）、`VoiceInput`（语音识别与朗读）、`ImageTranscoder`（`OffscreenCanvas` 离屏转码压缩）、`WebGpuBench`（`WebGPU` 适配器探测与 50 万 Float32 向量基准）。
- **端侧 AI、安全与硬件磁盘**：`BrowserAiProbe`（端侧内置 AI 探测与零 Key 本地抽取式摘要降级）、`PasskeyGuard`（`WebAuthn / Passkeys` 生物认证探测与 FIDO2 Challenge 签发）、`WebCryptoVault`（AES-256-GCM 加解密与 SHA-256）、`OpfsDrive`（OPFS 私有高性能磁盘 + 内存沙盒降级）、`HardwareBridge`（Web Bluetooth / WebUSB / Web Serial）、`FileSystemExplorer`（本地目录读写与标准文件回退）、`DeviceTelemetry`、`GeolocationRadar`、`IdlePresenceDetector`、`WakeLockSwitch`、`NativeShareButton`（手机端原生分享面板 / 桌面自动复制剪贴板）、`TabSyncBadge`（`BroadcastChannel` 跨标签页通信）。

## 移动端快速示例

```tsx
import {
  HapticPad,
  KeyboardAvoidBar,
  MobileCameraCapture,
  MotionSensorCard,
  OrientationLockBar,
} from '@magic-scope/react/browser';
import '@magic-scope/react/styles.css';

export function MobileCapabilitiesDemo() {
  return (
    <div style={{ display: 'grid', gap: '1rem' }}>
      <HapticPad />
      <MotionSensorCard />
      <KeyboardAvoidBar />
      <MobileCameraCapture />
      <OrientationLockBar />
    </div>
  );
}
```

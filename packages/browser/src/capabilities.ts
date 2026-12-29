/**
 * 浏览器前沿能力探测矩阵 —— 零侵入、SSR 安全、实时区分「原生支持」与「优雅降级」。
 */

import { isWebAudioSupported } from './audio';
import { isBarcodeDetectorSupported } from './barcode';
import { isBrowserBuiltInAiSupported } from './browserAi';
import { isWebCryptoSupported } from './crypto';
import { isBatterySupported } from './device';
import { isGeolocationSupported } from './geolocation';
import { isWebBluetoothSupported, isWebSerialSupported, isWebUsbSupported } from './hardware';
import { isIdleDetectorSupported } from './idle';
import {
  isAppBadgeSupported,
  isHapticsSupported,
  isMobileCameraSupported,
  isMotionSensorSupported,
  isScreenOrientationSupported,
  isVisualViewportSupported,
} from './mobile';
import { isOpfsSupported } from './opfs';
import { isWebAuthnSupported } from './passkey';
import { isOffscreenCanvasSupported } from './transcoder';
import { isWebGpuSupported } from './webgpu';

export type BrowserCapabilityId =
  | 'documentPip'
  | 'eyeDropper'
  | 'fileSystemAccess'
  | 'speechRecognition'
  | 'speechSynthesis'
  | 'screenCapture'
  | 'wakeLock'
  | 'webShare'
  | 'clipboard'
  | 'broadcastChannel'
  | 'webLocks'
  | 'viewTransitions'
  | 'anchorPositioning'
  | 'scrollDrivenAnimations'
  | 'barcodeDetector'
  | 'webAudio'
  | 'webCrypto'
  | 'idleDetector'
  | 'geolocation'
  | 'battery'
  | 'webBluetooth'
  | 'webUsb'
  | 'webSerial'
  | 'opfs'
  | 'offscreenCanvas'
  | 'browserAi'
  | 'webGpu'
  | 'webAuthn'
  | 'haptics'
  | 'deviceMotion'
  | 'visualViewport'
  | 'mobileCamera'
  | 'screenOrientation'
  | 'appBadging';

export type CapabilityPlatformScope = 'all' | 'mobile-first' | 'desktop-only';

export interface BrowserCapabilityInfo {
  readonly id: BrowserCapabilityId;
  readonly name: string;
  readonly api: string;
  readonly category: 'window' | 'media' | 'device' | 'css' | 'sync' | 'mobile';
  readonly platformScope: CapabilityPlatformScope;
  readonly supported: boolean;
  readonly fallback: string;
}

function cssSupports(condition: string): boolean {
  if (typeof CSS === 'undefined' || typeof CSS.supports !== 'function') return false;
  try {
    return CSS.supports(condition);
  } catch {
    return false;
  }
}

export function isDocumentPipSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'documentPictureInPicture' in window &&
    typeof (window as { documentPictureInPicture?: { requestWindow?: unknown } })
      .documentPictureInPicture?.requestWindow === 'function'
  );
}

export function isEyeDropperSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof (window as { EyeDropper?: unknown }).EyeDropper === 'function'
  );
}

export function isFileSystemAccessSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    (typeof (window as { showDirectoryPicker?: unknown }).showDirectoryPicker === 'function' ||
      typeof (window as { showOpenFilePicker?: unknown }).showOpenFilePicker === 'function')
  );
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as {
    SpeechRecognition?: unknown;
    webkitSpeechRecognition?: unknown;
  };
  return (
    typeof w.SpeechRecognition === 'function' || typeof w.webkitSpeechRecognition === 'function'
  );
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function isScreenCaptureSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.mediaDevices?.getDisplayMedia === 'function' &&
    typeof MediaRecorder !== 'undefined'
  );
}

export function isWakeLockSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    'wakeLock' in navigator &&
    typeof (navigator as { wakeLock?: { request?: unknown } }).wakeLock?.request === 'function'
  );
}

export function isWebShareSupported(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function';
}

export function isClipboardSupported(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.clipboard?.writeText === 'function';
}

export function isBroadcastChannelSupported(): boolean {
  return typeof BroadcastChannel !== 'undefined';
}

export function isWebLocksSupported(): boolean {
  return typeof navigator !== 'undefined' && 'locks' in navigator;
}

export function isViewTransitionsSupported(): boolean {
  return typeof document !== 'undefined' && typeof document.startViewTransition === 'function';
}

/** 一次探测当前浏览器的 34 项前沿 Web 能力（含 6 项手机浏览器核心 API），返回结构化能力矩阵。 */
export function probeBrowserCapabilities(): BrowserCapabilityInfo[] {
  return [
    {
      id: 'documentPip',
      name: 'Document 画中画',
      api: 'documentPictureInPicture.requestWindow()',
      category: 'window',
      platformScope: 'desktop-only',
      supported: isDocumentPipSupported(),
      fallback: '页内可拖拽置顶迷你浮窗',
    },
    {
      id: 'eyeDropper',
      name: '全屏吸色器',
      api: 'new EyeDropper().open()',
      category: 'device',
      platformScope: 'desktop-only',
      supported: isEyeDropperSupported(),
      fallback: '原生颜色拾取器 + OKLCH 解析',
    },
    {
      id: 'fileSystemAccess',
      name: '本地文件系统直连',
      api: 'showDirectoryPicker() / showSaveFilePicker()',
      category: 'device',
      platformScope: 'desktop-only',
      supported: isFileSystemAccessSupported(),
      fallback: '标准目录/文件上传选择与下载',
    },
    {
      id: 'speechRecognition',
      name: '实时语音识别',
      api: 'SpeechRecognition',
      category: 'media',
      platformScope: 'all',
      supported: isSpeechRecognitionSupported(),
      fallback: '文本输入回退与模拟听写演示',
    },
    {
      id: 'speechSynthesis',
      name: '语音合成朗读',
      api: 'window.speechSynthesis',
      category: 'media',
      platformScope: 'all',
      supported: isSpeechSynthesisSupported(),
      fallback: '视觉提示静默降级',
    },
    {
      id: 'screenCapture',
      name: '浏览器原生录屏',
      api: 'getDisplayMedia() + MediaRecorder',
      category: 'media',
      platformScope: 'desktop-only',
      supported: isScreenCaptureSupported(),
      fallback: '手机端自动切为相机/画布录制 + iOS MP4 协商',
    },
    {
      id: 'wakeLock',
      name: '屏幕常亮锁',
      api: 'navigator.wakeLock.request("screen")',
      category: 'device',
      platformScope: 'mobile-first',
      supported: isWakeLockSupported(),
      fallback: '状态标记保留、自动跳过系统锁',
    },
    {
      id: 'webShare',
      name: '系统原生分享',
      api: 'navigator.share()',
      category: 'device',
      platformScope: 'mobile-first',
      supported: isWebShareSupported(),
      fallback: '自动复制分享链接到剪贴板',
    },
    {
      id: 'clipboard',
      name: '异步剪贴板',
      api: 'navigator.clipboard',
      category: 'device',
      platformScope: 'all',
      supported: isClipboardSupported(),
      fallback: '选区复制回退',
    },
    {
      id: 'broadcastChannel',
      name: '跨标签页实时通信',
      api: 'new BroadcastChannel()',
      category: 'sync',
      platformScope: 'all',
      supported: isBroadcastChannelSupported(),
      fallback: '单标签页本地状态运行',
    },
    {
      id: 'webLocks',
      name: '跨标签页互斥锁',
      api: 'navigator.locks',
      category: 'sync',
      platformScope: 'all',
      supported: isWebLocksSupported(),
      fallback: '时间戳心跳主控降级',
    },
    {
      id: 'viewTransitions',
      name: '原生视图过渡',
      api: 'document.startViewTransition()',
      category: 'css',
      platformScope: 'all',
      supported: isViewTransitionsSupported(),
      fallback: '瞬时无闪烁状态切换',
    },
    {
      id: 'anchorPositioning',
      name: 'CSS 锚定定位',
      api: 'anchor-name / position-area',
      category: 'css',
      platformScope: 'all',
      supported: cssSupports('anchor-name: --a'),
      fallback: '居中 / 贴底固定浮层回退',
    },
    {
      id: 'scrollDrivenAnimations',
      name: 'CSS 滚动驱动动画',
      api: 'animation-timeline: view()',
      category: 'css',
      platformScope: 'all',
      supported: cssSupports('animation-timeline: view()'),
      fallback: 'IntersectionObserver 进场降级',
    },
    {
      id: 'barcodeDetector',
      name: '原生条码/二维码识别',
      api: 'new BarcodeDetector().detect()',
      category: 'media',
      platformScope: 'mobile-first',
      supported: isBarcodeDetectorSupported(),
      fallback: 'iOS 端保留后置相机取景、直拍选图与手动录入',
    },
    {
      id: 'webAudio',
      name: 'Web Audio 频谱分析',
      api: 'AudioContext + AnalyserNode',
      category: 'media',
      platformScope: 'all',
      supported: isWebAudioSupported(),
      fallback: '静默回退静态视觉指示',
    },
    {
      id: 'webCrypto',
      name: 'Web Crypto 硬件加解密',
      api: 'crypto.subtle (AES-GCM / SHA)',
      category: 'device',
      platformScope: 'all',
      supported: isWebCryptoSupported(),
      fallback: '仅在 HTTPS / localhost 安全上下文可用',
    },
    {
      id: 'idleDetector',
      name: '系统空闲与锁屏感知',
      api: 'new IdleDetector()',
      category: 'device',
      platformScope: 'desktop-only',
      supported: isIdleDetectorSupported(),
      fallback: '页面级指针与键盘活跃监测降级',
    },
    {
      id: 'geolocation',
      name: '高精度地理定位',
      api: 'navigator.geolocation.watchPosition()',
      category: 'device',
      platformScope: 'mobile-first',
      supported: isGeolocationSupported(),
      fallback: '支持示例坐标与手动经纬度测距',
    },
    {
      id: 'battery',
      name: '设备电量状态遥测',
      api: 'navigator.getBattery()',
      category: 'device',
      platformScope: 'all',
      supported: isBatterySupported(),
      fallback: '保留 CPU/内存/网络与存储配额监测',
    },
    {
      id: 'webBluetooth',
      name: 'Web Bluetooth 低功耗蓝牙',
      api: 'navigator.bluetooth.requestDevice()',
      category: 'device',
      platformScope: 'desktop-only',
      supported: isWebBluetoothSupported(),
      fallback: '展示兼容状态并跳过外设配对',
    },
    {
      id: 'webUsb',
      name: 'WebUSB 通用外设直连',
      api: 'navigator.usb.requestDevice()',
      category: 'device',
      platformScope: 'desktop-only',
      supported: isWebUsbSupported(),
      fallback: '保留硬件协议诊断视图',
    },
    {
      id: 'webSerial',
      name: 'Web Serial 串口通信',
      api: 'navigator.serial.requestPort()',
      category: 'device',
      platformScope: 'desktop-only',
      supported: isWebSerialSupported(),
      fallback: '仅支持 Chromium 安全上下文串口调试',
    },
    {
      id: 'opfs',
      name: 'OPFS 私有高性能磁盘',
      api: 'navigator.storage.getDirectory()',
      category: 'device',
      platformScope: 'all',
      supported: isOpfsSupported(),
      fallback: '自动降级为沙盒内存文件系统',
    },
    {
      id: 'offscreenCanvas',
      name: 'OffscreenCanvas 离屏转码',
      api: 'new OffscreenCanvas().convertToBlob()',
      category: 'media',
      platformScope: 'all',
      supported: isOffscreenCanvasSupported(),
      fallback: '平滑回退标准 HTMLCanvasElement 编码',
    },
    {
      id: 'browserAi',
      name: '端侧内置 AI 引擎',
      api: 'LanguageModel / Summarizer / Translator',
      category: 'device',
      platformScope: 'desktop-only',
      supported: isBrowserBuiltInAiSupported(),
      fallback: '零 Key 本地抽取式摘要算法平滑降级',
    },
    {
      id: 'webGpu',
      name: 'WebGPU 硬件并行计算',
      api: 'navigator.gpu.requestAdapter()',
      category: 'media',
      platformScope: 'all',
      supported: isWebGpuSupported(),
      fallback: '自动回退 Float32 向量与 Canvas 2D 基准',
    },
    {
      id: 'webAuthn',
      name: 'WebAuthn 通行密钥 (Passkey)',
      api: 'PublicKeyCredential / navigator.credentials',
      category: 'device',
      platformScope: 'mobile-first',
      supported: isWebAuthnSupported(),
      fallback: '支持生成 FIDO2 Challenge 载荷用于安全联调',
    },
    {
      id: 'haptics',
      name: 'Haptics 触觉震动反馈',
      api: 'navigator.vibrate() / iOS switch haptic',
      category: 'mobile',
      platformScope: 'mobile-first',
      supported: isHapticsSupported(),
      fallback: '桌面端自动启用视觉脉冲波纹反馈',
    },
    {
      id: 'deviceMotion',
      name: '陀螺仪与重力传感器',
      api: 'DeviceOrientationEvent / DeviceMotionEvent',
      category: 'mobile',
      platformScope: 'mobile-first',
      supported: isMotionSensorSupported(),
      fallback: '内建模拟倾角滑块与摇一摇沙箱体验',
    },
    {
      id: 'visualViewport',
      name: 'VisualViewport 软键盘感知',
      api: 'window.visualViewport (resize / scroll)',
      category: 'mobile',
      platformScope: 'mobile-first',
      supported: isVisualViewportSupported(),
      fallback: '回退 window.innerHeight + 模拟键盘调试滑块',
    },
    {
      id: 'mobileCamera',
      name: '移动相机前后摄与闪光灯',
      api: 'getUserMedia(facingMode) + torch',
      category: 'mobile',
      platformScope: 'mobile-first',
      supported: isMobileCameraSupported(),
      fallback: '自动回退 input[capture="environment"] 系统原生相机',
    },
    {
      id: 'screenOrientation',
      name: '屏幕方向感知与锁定',
      api: 'screen.orientation.lock()',
      category: 'mobile',
      platformScope: 'mobile-first',
      supported: isScreenOrientationSupported(),
      fallback: '基于视口宽高比实时判定横竖屏',
    },
    {
      id: 'appBadging',
      name: 'PWA 主屏应用角标',
      api: 'navigator.setAppBadge()',
      category: 'mobile',
      platformScope: 'mobile-first',
      supported: isAppBadgeSupported(),
      fallback: '页内同步预览角标数值，安装 PWA 后自动生效',
    },
  ];
}

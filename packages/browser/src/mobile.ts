/**
 * 移动端浏览器前沿 Web API 引擎 —— 宿主识别 / 触觉反馈 / 陀螺仪传感 / VisualViewport 软键盘 / 移动相机 / 屏幕方向与 PWA 角标。
 * 100% 纯自研、零外部依赖、SSR 安全，兼顾 iOS Safari、Android Chrome、微信 WebView 与桌面降级体验。
 */

export type BrowserPlatform = 'ios' | 'android' | 'desktop';
export type BrowserEngineName = 'safari' | 'chrome' | 'wechat' | 'edge' | 'firefox' | 'other';

export interface BrowserEnvironmentInfo {
  readonly platform: BrowserPlatform;
  readonly browser: BrowserEngineName;
  readonly isMobile: boolean;
  readonly isTouch: boolean;
  readonly isWebView: boolean;
  readonly isStandalonePwa: boolean;
  readonly secureContext: boolean;
  readonly label: string;
}

/** 识别当前运行的操作系统、浏览器/WebView 宿主与触控/PWA 状态。 */
export function detectBrowserEnvironment(uaOverride?: string): BrowserEnvironmentInfo {
  const nav = typeof navigator !== 'undefined' ? navigator : null;
  const win = typeof window !== 'undefined' ? window : null;
  const ua = uaOverride ?? nav?.userAgent ?? '';

  const isWeChat = /MicroMessenger/i.test(ua);
  const isAndroid = /Android/i.test(ua);
  const isIpadOs =
    !uaOverride &&
    typeof nav?.platform === 'string' &&
    nav.platform === 'MacIntel' &&
    (nav.maxTouchPoints ?? 0) > 1;
  const isIos = /iPhone|iPad|iPod/i.test(ua) || isIpadOs;
  const platform: BrowserPlatform = isIos ? 'ios' : isAndroid ? 'android' : 'desktop';

  let browser: BrowserEngineName = 'other';
  if (isWeChat) browser = 'wechat';
  else if (/Edg|EdgiOS|EdgA/i.test(ua)) browser = 'edge';
  else if (/Firefox|FxiOS/i.test(ua)) browser = 'firefox';
  else if (/Chrome|CriOS/i.test(ua)) browser = 'chrome';
  else if (/Safari/i.test(ua)) browser = 'safari';

  const isWebView =
    isWeChat ||
    /; wv\)/i.test(ua) ||
    (isIos && !/Safari/i.test(ua) && /AppleWebKit/i.test(ua)) ||
    /QQ\/|AlipayClient|DingTalk|Lark|Feishu/i.test(ua);

  const isMobile = platform !== 'desktop' || /Mobile|Tablet/i.test(ua);
  const isTouch =
    isMobile ||
    (typeof nav?.maxTouchPoints === 'number' && nav.maxTouchPoints > 0) ||
    Boolean(win && 'ontouchstart' in win);

  const isStandalonePwa = Boolean(
    (win?.matchMedia?.('(display-mode: standalone)').matches ?? false) ||
      (nav as unknown as { standalone?: boolean } | null)?.standalone,
  );
  const secureContext = Boolean(win?.isSecureContext);

  const platformName = platform === 'ios' ? 'iOS' : platform === 'android' ? 'Android' : '桌面端';
  const browserName =
    browser === 'wechat'
      ? '微信 WebView'
      : browser === 'safari'
        ? 'Safari'
        : browser === 'chrome'
          ? 'Chrome'
          : browser === 'edge'
            ? 'Edge'
            : browser === 'firefox'
              ? 'Firefox'
              : isWebView
                ? 'App WebView'
                : '浏览器';

  return {
    platform,
    browser,
    isMobile,
    isTouch,
    isWebView,
    isStandalonePwa,
    secureContext,
    label: `${platformName} · ${browserName}`,
  };
}

/* ============================================================================
 * 1. Haptics —— 触觉震动反馈（Android navigator.vibrate + iOS 18 switch 触觉桥接）
 * ============================================================================ */

export type HapticPatternPreset = 'light' | 'medium' | 'heavy' | 'success' | 'warning' | 'error';

const HAPTIC_PATTERNS: Record<HapticPatternPreset, number | number[]> = {
  light: 12,
  medium: 28,
  heavy: 55,
  success: [14, 40, 22],
  warning: [24, 50, 24],
  error: [38, 45, 38, 45, 60],
};

export interface HapticOutcome {
  readonly ok: boolean;
  readonly method: 'vibrate' | 'ios-switch' | 'visual-fallback';
  readonly pattern: number[];
}

export function isHapticsSupported(): boolean {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    return true;
  }
  const env = detectBrowserEnvironment();
  return env.platform === 'ios' && typeof document !== 'undefined';
}

function triggerIosSwitchHaptic(): boolean {
  if (typeof document === 'undefined' || !document.body) return false;
  try {
    const label = document.createElement('label');
    label.style.cssText =
      'position:fixed;inset-inline-start:-9999px;opacity:0;pointer-events:none;';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.setAttribute('switch', '');
    label.appendChild(input);
    document.body.appendChild(label);
    label.click();
    label.remove();
    return true;
  } catch {
    return false;
  }
}

/** 触发移动端触觉反馈（优先 navigator.vibrate，iOS 走 Safari switch 震动桥，桌面端平滑视觉降级）。 */
export function triggerHaptic(preset: HapticPatternPreset | number[] = 'light'): HapticOutcome {
  const raw = Array.isArray(preset) ? preset : HAPTIC_PATTERNS[preset];
  const pattern = Array.isArray(raw) ? raw : [raw];

  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      const ok = navigator.vibrate(raw);
      if (ok) return { ok: true, method: 'vibrate', pattern };
    } catch {
      // 安全降级
    }
  }

  const env = detectBrowserEnvironment();
  if (env.platform === 'ios' && triggerIosSwitchHaptic()) {
    return { ok: true, method: 'ios-switch', pattern };
  }

  return { ok: false, method: 'visual-fallback', pattern };
}

/* ============================================================================
 * 2. DeviceOrientation & Motion —— 陀螺仪倾角 / 水平仪 / 摇一摇（含 iOS 13+ 显式授权）
 * ============================================================================ */

export interface MotionSensorReading {
  readonly alpha: number;
  readonly beta: number;
  readonly gamma: number;
  /** 归一化水平倾角 [-1, 1]，可直接映射 3D 倾斜与水平仪气泡 */
  readonly tiltX: number;
  /** 归一化前后倾角 [-1, 1] */
  readonly tiltY: number;
  readonly shakeCount: number;
}

interface IosPermissionEventCtor {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

export function isMotionSensorSupported(): boolean {
  if (typeof window === 'undefined') return false;
  return 'DeviceOrientationEvent' in window || 'DeviceMotionEvent' in window;
}

export function needsMotionPermission(): boolean {
  if (typeof window === 'undefined') return false;
  const doe = (window as unknown as { DeviceOrientationEvent?: IosPermissionEventCtor })
    .DeviceOrientationEvent;
  const dme = (window as unknown as { DeviceMotionEvent?: IosPermissionEventCtor })
    .DeviceMotionEvent;
  return (
    typeof doe?.requestPermission === 'function' || typeof dme?.requestPermission === 'function'
  );
}

/** 请求 iOS 13+ 陀螺仪/运动传感器授权（必须在用户点击事件内调用）。 */
export async function requestMotionPermission(): Promise<'granted' | 'denied' | 'unsupported'> {
  if (!isMotionSensorSupported()) return 'unsupported';
  const doe = (window as unknown as { DeviceOrientationEvent?: IosPermissionEventCtor })
    .DeviceOrientationEvent;
  const dme = (window as unknown as { DeviceMotionEvent?: IosPermissionEventCtor })
    .DeviceMotionEvent;
  try {
    if (typeof doe?.requestPermission === 'function') {
      const res = await doe.requestPermission();
      if (res !== 'granted') return 'denied';
    }
    if (typeof dme?.requestPermission === 'function') {
      const res = await dme.requestPermission();
      if (res !== 'granted') return 'denied';
    }
    return 'granted';
  } catch {
    return 'denied';
  }
}

function clampUnit(n: number): number {
  return Math.max(-1, Math.min(1, Math.round(n * 100) / 100));
}

/** 订阅陀螺仪姿态与摇一摇事件，返回注销函数。 */
export function watchMotionSensor(
  onReading: (reading: MotionSensorReading) => void,
  options?: { shakeThreshold?: number | undefined },
): () => void {
  if (typeof window === 'undefined' || !isMotionSensorSupported()) return () => {};
  const threshold = options?.shakeThreshold ?? 18;
  let alpha = 0;
  let beta = 0;
  let gamma = 0;
  let shakeCount = 0;
  let lastShakeAt = 0;

  const emit = () => {
    onReading({
      alpha: Math.round(alpha),
      beta: Math.round(beta),
      gamma: Math.round(gamma),
      tiltX: clampUnit(gamma / 45),
      tiltY: clampUnit((beta - 35) / 45),
      shakeCount,
    });
  };

  const onOrient = (e: DeviceOrientationEvent) => {
    alpha = typeof e.alpha === 'number' ? e.alpha : alpha;
    beta = typeof e.beta === 'number' ? e.beta : beta;
    gamma = typeof e.gamma === 'number' ? e.gamma : gamma;
    emit();
  };

  const onMotion = (e: DeviceMotionEvent) => {
    const acc = e.accelerationIncludingGravity ?? e.acceleration;
    if (!acc) return;
    const x = acc.x ?? 0;
    const y = acc.y ?? 0;
    const z = acc.z ?? 0;
    const mag = Math.sqrt(x * x + y * y + z * z);
    const now = Date.now();
    if (mag > threshold && now - lastShakeAt > 700) {
      lastShakeAt = now;
      shakeCount += 1;
      emit();
    }
  };

  window.addEventListener('deviceorientation', onOrient);
  window.addEventListener('devicemotion', onMotion);
  return () => {
    window.removeEventListener('deviceorientation', onOrient);
    window.removeEventListener('devicemotion', onMotion);
  };
}

/* ============================================================================
 * 3. VisualViewport —— 移动端软键盘高度感知与底部栏防遮挡
 * ============================================================================ */

export interface VisualViewportMetrics {
  readonly supported: boolean;
  readonly layoutHeight: number;
  readonly viewportHeight: number;
  readonly viewportWidth: number;
  readonly keyboardHeight: number;
  readonly offsetTop: number;
  readonly scale: number;
  readonly keyboardOpen: boolean;
}

export function isVisualViewportSupported(): boolean {
  return typeof window !== 'undefined' && Boolean(window.visualViewport);
}

/** 读取当前 VisualViewport 布局高度、真实可视高度与软键盘抬起高度。 */
export function readViewportMetrics(): VisualViewportMetrics {
  if (typeof window === 'undefined') {
    return {
      supported: false,
      layoutHeight: 0,
      viewportHeight: 0,
      viewportWidth: 0,
      keyboardHeight: 0,
      offsetTop: 0,
      scale: 1,
      keyboardOpen: false,
    };
  }
  const layoutHeight = Math.round(window.innerHeight);
  const vv = window.visualViewport;
  if (!vv) {
    return {
      supported: false,
      layoutHeight,
      viewportHeight: layoutHeight,
      viewportWidth: Math.round(window.innerWidth),
      keyboardHeight: 0,
      offsetTop: 0,
      scale: 1,
      keyboardOpen: false,
    };
  }
  const viewportHeight = Math.round(vv.height);
  const offsetTop = Math.round(vv.offsetTop);
  const rawKeyboard = Math.max(0, Math.round(layoutHeight - vv.height - vv.offsetTop));
  const keyboardOpen = rawKeyboard > 90;
  return {
    supported: true,
    layoutHeight,
    viewportHeight,
    viewportWidth: Math.round(vv.width),
    keyboardHeight: keyboardOpen ? rawKeyboard : 0,
    offsetTop,
    scale: Math.round(vv.scale * 100) / 100,
    keyboardOpen,
  };
}

/** 实时监听软键盘弹起/收起与双指缩放视口变化。 */
export function watchVisualViewport(
  onChange: (metrics: VisualViewportMetrics) => void,
): () => void {
  if (typeof window === 'undefined') return () => {};
  const emit = () => onChange(readViewportMetrics());
  emit();
  const vv = window.visualViewport;
  if (vv) {
    vv.addEventListener('resize', emit);
    vv.addEventListener('scroll', emit);
  }
  window.addEventListener('resize', emit);
  return () => {
    if (vv) {
      vv.removeEventListener('resize', emit);
      vv.removeEventListener('scroll', emit);
    }
    window.removeEventListener('resize', emit);
  };
}

/* ============================================================================
 * 4. Mobile Camera & MIME Negotiation —— 前后摄切换 / 闪光灯 / iOS MP4 兼容协商
 * ============================================================================ */

export function isMobileCameraSupported(): boolean {
  return (
    typeof navigator !== 'undefined' && typeof navigator.mediaDevices?.getUserMedia === 'function'
  );
}

/** 按 iOS Safari (mp4) 与 Android/桌面 Chromium (webm) 自动协商最佳 MediaRecorder 封装格式。 */
export function negotiateVideoMimeType(): { mimeType: string; extension: 'mp4' | 'webm' } {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return { mimeType: 'video/webm', extension: 'webm' };
  }
  const env = detectBrowserEnvironment();
  const candidates: Array<{ mimeType: string; extension: 'mp4' | 'webm' }> =
    env.platform === 'ios' || env.browser === 'safari'
      ? [
          { mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', extension: 'mp4' },
          { mimeType: 'video/mp4', extension: 'mp4' },
          { mimeType: 'video/webm;codecs=vp9', extension: 'webm' },
          { mimeType: 'video/webm', extension: 'webm' },
        ]
      : [
          { mimeType: 'video/webm;codecs=vp9', extension: 'webm' },
          { mimeType: 'video/webm;codecs=vp8', extension: 'webm' },
          { mimeType: 'video/webm', extension: 'webm' },
          { mimeType: 'video/mp4', extension: 'mp4' },
        ];

  for (const item of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(item.mimeType)) return item;
    } catch {
      // ignore
    }
  }
  return { mimeType: '', extension: env.platform === 'ios' ? 'mp4' : 'webm' };
}

export interface CameraStreamResult {
  readonly stream: MediaStream;
  readonly torchSupported: boolean;
}

/** 打开手机前置或后置摄像头，并自动探测闪光灯（torch）能力。 */
export async function openMobileCamera(
  facingMode: 'environment' | 'user' = 'environment',
): Promise<CameraStreamResult | null> {
  if (!isMobileCameraSupported()) return null;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: facingMode } },
      audio: false,
    });
    const track = stream.getVideoTracks()[0];
    let torchSupported = false;
    if (track && typeof track.getCapabilities === 'function') {
      const caps = track.getCapabilities() as { torch?: boolean };
      torchSupported = Boolean(caps.torch);
    }
    return { stream, torchSupported };
  } catch {
    return null;
  }
}

/** 控制移动设备后置摄像头闪光灯开关。 */
export async function toggleCameraTorch(stream: MediaStream, enabled: boolean): Promise<boolean> {
  const track = stream.getVideoTracks()[0];
  if (!track || typeof track.applyConstraints !== 'function') return false;
  try {
    await track.applyConstraints({
      advanced: [{ torch: enabled } as MediaTrackConstraintSet],
    });
    return true;
  } catch {
    return false;
  }
}

/** 从正在预览的 `<video>` 元素截取一帧为 JPEG DataURL。 */
export function captureVideoSnapshot(video: HTMLVideoElement, quality = 0.88): string | null {
  if (typeof document === 'undefined' || video.videoWidth === 0 || video.videoHeight === 0) {
    return null;
  }
  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', quality);
}

/* ============================================================================
 * 5. Screen Orientation Lock & PWA App Badging —— 屏幕方向锁与主屏数字角标
 * ============================================================================ */

export interface ScreenOrientationState {
  readonly supported: boolean;
  readonly type: string;
  readonly angle: number;
  readonly isLandscape: boolean;
}

export function isScreenOrientationSupported(): boolean {
  return typeof screen !== 'undefined' && Boolean(screen.orientation);
}

export function readScreenOrientation(): ScreenOrientationState {
  if (typeof screen !== 'undefined' && screen.orientation) {
    const type = screen.orientation.type || 'portrait-primary';
    const angle = typeof screen.orientation.angle === 'number' ? screen.orientation.angle : 0;
    return {
      supported: true,
      type,
      angle,
      isLandscape: type.startsWith('landscape'),
    };
  }
  const isLandscape =
    typeof window !== 'undefined' ? window.innerWidth > window.innerHeight : false;
  return {
    supported: false,
    type: isLandscape ? 'landscape-primary' : 'portrait-primary',
    angle: isLandscape ? 90 : 0,
    isLandscape,
  };
}

export async function lockScreenOrientation(
  mode: 'portrait' | 'landscape',
): Promise<{ ok: boolean; reason?: string }> {
  if (!isScreenOrientationSupported()) {
    return { ok: false, reason: '当前浏览器未开放 Screen Orientation API' };
  }
  const api = screen.orientation as ScreenOrientation & {
    lock?: (orientation: string) => Promise<void>;
  };
  if (typeof api.lock !== 'function') {
    return { ok: false, reason: '当前浏览器禁止脚本锁定屏幕方向（iOS Safari 需添加到主屏 PWA）' };
  }
  try {
    await api.lock(mode);
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      reason:
        err instanceof Error
          ? `方向锁受浏览器策略限制：${err.message}`
          : '方向锁需要全屏或 PWA 独立窗口模式',
    };
  }
}

export function unlockScreenOrientation(): boolean {
  if (!isScreenOrientationSupported()) return false;
  try {
    screen.orientation.unlock();
    return true;
  } catch {
    return false;
  }
}

export function isAppBadgeSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof (navigator as unknown as { setAppBadge?: unknown }).setAppBadge === 'function'
  );
}

export async function setAppBadgeCount(count: number): Promise<boolean> {
  if (!isAppBadgeSupported()) return false;
  try {
    const nav = navigator as unknown as {
      setAppBadge: (n?: number) => Promise<void>;
      clearAppBadge?: () => Promise<void>;
    };
    if (count <= 0 && typeof nav.clearAppBadge === 'function') {
      await nav.clearAppBadge();
    } else {
      await nav.setAppBadge(Math.max(0, Math.round(count)));
    }
    return true;
  } catch {
    return false;
  }
}

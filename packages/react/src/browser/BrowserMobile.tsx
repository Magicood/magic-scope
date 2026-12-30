import {
  captureVideoSnapshot,
  detectBrowserEnvironment,
  type HapticPatternPreset,
  isAppBadgeSupported,
  isHapticsSupported,
  isMobileCameraSupported,
  isMotionSensorSupported,
  isScreenOrientationSupported,
  lockScreenOrientation,
  type MotionSensorReading,
  needsMotionPermission,
  openMobileCamera,
  readScreenOrientation,
  readViewportMetrics,
  requestMotionPermission,
  type ScreenOrientationState,
  setAppBadgeCount,
  toggleCameraTorch,
  triggerHaptic,
  unlockScreenOrientation,
  type VisualViewportMetrics,
  watchMotionSensor,
  watchVisualViewport,
} from '@magic-scope/browser';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Slider } from '../components/Slider';

/* ============================================================================
 * 1. HapticPad —— 移动端触觉震动引擎（Android vibrate + iOS 18 switch 触觉桥）
 * ============================================================================ */

const HAPTIC_PRESETS: Array<{ id: HapticPatternPreset; label: string; desc: string }> = [
  { id: 'light', label: '轻触 Light', desc: '12ms 勾选/开关' },
  { id: 'medium', label: '中震 Medium', desc: '28ms 按钮确认' },
  { id: 'heavy', label: '重击 Heavy', desc: '55ms 强交互反馈' },
  { id: 'success', label: '成功 Success', desc: '双短脉冲' },
  { id: 'warning', label: '警告 Warning', desc: '节律提醒' },
  { id: 'error', label: '错误 Error', desc: '三连震动' },
];

export interface HapticPadProps {
  className?: string;
}

export function HapticPad({ className }: HapticPadProps) {
  const env = useMemo(() => detectBrowserEnvironment(), []);
  const supported = useMemo(() => isHapticsSupported(), []);
  const [pulseId, setPulseId] = useState(0);
  const [lastLabel, setLastLabel] = useState('点击任意触觉档位体验真机震动或视觉脉冲反馈');
  const [lastMethod, setLastMethod] = useState<string>(supported ? '就绪' : '视觉脉冲降级');

  const fire = (preset: HapticPatternPreset, label: string) => {
    const res = triggerHaptic(preset);
    setPulseId((n) => n + 1);
    setLastMethod(
      res.method === 'vibrate'
        ? 'Android navigator.vibrate()'
        : res.method === 'ios-switch'
          ? 'iOS 18 Switch 触觉桥'
          : '桌面视觉脉冲降级',
    );
    setLastLabel(`已触发「${label}」· 波形 [${res.pattern.join(', ')}] ms`);
  };

  return (
    <section className={['ms-mobile-card', className].filter(Boolean).join(' ')}>
      <div className="ms-browser-head">
        <div>
          <h3 className="ms-browser-title">Haptics 触觉震动反馈引擎</h3>
          <p className="ms-browser-sub">
            Android 走 <code>navigator.vibrate()</code>，iOS 18+ Safari 自动启用原生{' '}
            <code>checkbox[switch]</code> Taptic 触觉桥（当前：{env.label}）
          </p>
        </div>
        <span className="ms-browser-pill" data-active={supported ? '' : undefined}>
          <span className="ms-browser-pill__dot" aria-hidden="true" />
          {lastMethod}
        </span>
      </div>

      <div className="ms-haptic-grid">
        {HAPTIC_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            className="ms-haptic-btn"
            onClick={() => fire(p.id, p.label)}
          >
            <strong>{p.label}</strong>
            <span>{p.desc}</span>
          </button>
        ))}
      </div>

      <div className="ms-haptic-stage" data-pulse={pulseId > 0 ? pulseId % 2 : undefined}>
        <span key={pulseId} className="ms-haptic-ring" aria-hidden="true" />
        <span className="ms-browser-sub">{lastLabel}</span>
      </div>
    </section>
  );
}

/* ============================================================================
 * 2. MotionSensorCard —— 陀螺仪 3D 视差卡片 + 电子水平仪 + 摇一摇（含 iOS 显式授权）
 * ============================================================================ */

export interface MotionSensorCardProps {
  className?: string;
}

export function MotionSensorCard({ className }: MotionSensorCardProps) {
  const supported = useMemo(() => isMotionSensorSupported(), []);
  const requiresPerm = useMemo(() => needsMotionPermission(), []);
  const [live, setLive] = useState(false);
  const [status, setStatus] = useState(
    requiresPerm
      ? 'iOS 需点击「开启陀螺仪授权」激活真实传感器，也可拖动下方模拟倾角测试'
      : '开启后晃动或倾斜手机实时驱动 3D 卡片与水平仪，桌面端可用滑块模拟',
  );
  const [reading, setReading] = useState<MotionSensorReading>({
    alpha: 0,
    beta: 35,
    gamma: 0,
    tiltX: 0,
    tiltY: 0,
    shakeCount: 0,
  });

  useEffect(() => {
    if (!live) return;
    return watchMotionSensor(setReading);
  }, [live]);

  const toggleSensor = async () => {
    if (live) {
      setLive(false);
      setStatus('已暂停传感器监听');
      return;
    }
    const perm = await requestMotionPermission();
    if (perm === 'granted') {
      setLive(true);
      setStatus('实时陀螺仪与加速度计已连接，请倾斜或轻摇手机');
    } else if (perm === 'denied') {
      setStatus('用户拒绝了运动与方向授权，仍可使用下方模拟滑块预览');
    } else {
      setStatus('当前环境无硬件陀螺仪，已保持交互式模拟模式');
    }
  };

  const rx = Math.round(-reading.tiltY * 14);
  const ry = Math.round(reading.tiltX * 16);

  return (
    <section className={['ms-mobile-card', className].filter(Boolean).join(' ')}>
      <div className="ms-browser-head">
        <div>
          <h3 className="ms-browser-title">陀螺仪 3D 视差 · 电子水平仪 & 摇一摇</h3>
          <p className="ms-browser-sub">{status}</p>
        </div>
        <div className="ms-eyedropper__actions">
          <button
            type="button"
            className={['ms-browser-btn', !live && 'ms-browser-btn--primary']
              .filter(Boolean)
              .join(' ')}
            disabled={!supported}
            onClick={() => void toggleSensor()}
          >
            {live ? '停止传感' : requiresPerm ? '开启 iOS 陀螺仪授权' : '开启实时陀螺仪'}
          </button>
          <button
            type="button"
            className="ms-browser-btn"
            onClick={() => {
              triggerHaptic('medium');
              setReading((r) => ({ ...r, shakeCount: r.shakeCount + 1 }));
            }}
          >
            模拟摇一摇 ({reading.shakeCount})
          </button>
        </div>
      </div>

      <div className="ms-motion-sensor__split">
        <div className="ms-level-box" role="img" aria-label="电子水平仪">
          <div className="ms-level-cross" aria-hidden="true" />
          <div
            className="ms-level-bubble"
            style={{
              transform: `translate(${reading.tiltX * 42}px, ${reading.tiltY * 42}px)`,
            }}
          />
          <span className="ms-level-readout">
            β {reading.beta}° · γ {reading.gamma}°
          </span>
        </div>

        <div
          className="ms-gyro-preview"
          style={{
            transform: `perspective(680px) rotateX(${rx}deg) rotateY(${ry}deg)`,
          }}
        >
          <span className="ms-gyro-preview__tag">GYRO 3D PARALLAX</span>
          <strong>
            X {rx}° / Y {ry}°
          </strong>
          <span>摇一摇计数：{reading.shakeCount} 次</span>
        </div>
      </div>

      <div className="ms-gyro-sliders">
        <div className="ms-gyro-slider">
          <span>左右倾角 γ（模拟）：{reading.gamma}°</span>
          <Slider
            size="sm"
            aria-label="左右倾角 γ"
            min={-45}
            max={45}
            value={reading.gamma}
            onValueChange={(g) => {
              setReading((r) => ({
                ...r,
                gamma: g,
                tiltX: Math.round((g / 45) * 100) / 100,
              }));
            }}
          />
        </div>
        <div className="ms-gyro-slider">
          <span>前后俯仰 β（模拟）：{reading.beta}°</span>
          <Slider
            size="sm"
            aria-label="前后俯仰 β"
            min={-10}
            max={80}
            value={reading.beta}
            onValueChange={(b) => {
              setReading((r) => ({
                ...r,
                beta: b,
                tiltY: Math.round(((b - 35) / 45) * 100) / 100,
              }));
            }}
          />
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
 * 3. KeyboardAvoidBar —— VisualViewport 软键盘高度感知与底部输入栏自动避让
 * ============================================================================ */

export interface KeyboardAvoidBarProps {
  className?: string;
}

export function KeyboardAvoidBar({ className }: KeyboardAvoidBarProps) {
  const [metrics, setMetrics] = useState<VisualViewportMetrics>(() => readViewportMetrics());
  const [simKb, setSimKb] = useState(0);
  const [draft, setDraft] = useState('');
  const nextIdRef = useRef(2);
  const [messages, setMessages] = useState<Array<{ id: number; text: string }>>([
    {
      id: 1,
      text: '聚焦下方输入框拉起手机软键盘，底部工具栏会紧贴键盘上沿绝不被遮挡。',
    },
  ]);

  useEffect(() => watchVisualViewport(setMetrics), []);

  const effectiveKb = Math.max(metrics.keyboardHeight, simKb);
  const previewShift = Math.min(120, Math.round(effectiveKb * 0.42));

  const sendDraft = () => {
    const text = draft.trim();
    if (!text) return;
    const id = nextIdRef.current;
    nextIdRef.current += 1;
    setMessages((prev) => [...prev.slice(-3), { id, text }]);
    setDraft('');
  };

  return (
    <section className={['ms-mobile-card', className].filter(Boolean).join(' ')}>
      <div className="ms-browser-head">
        <div>
          <h3 className="ms-browser-title">VisualViewport 软键盘感知与底部避让</h3>
          <p className="ms-browser-sub">
            监听 <code>window.visualViewport</code>{' '}
            实时计算软键盘高度与缩放比，解决手机浏览器/微信内页底部输入栏被键盘遮挡问题
          </p>
        </div>
        <span className="ms-browser-pill" data-active={effectiveKb > 0 ? '' : undefined}>
          <span className="ms-browser-pill__dot" aria-hidden="true" />
          {effectiveKb > 0 ? `键盘抬起 ${effectiveKb}px` : '键盘未弹出'}
        </span>
      </div>

      <div className="ms-fullstack-hub__metrics">
        <div className="ms-fullstack-hub__metric">
          <span className="ms-fullstack-hub__label">布局高度</span>
          <span className="ms-fullstack-hub__val">{metrics.layoutHeight}px</span>
        </div>
        <div className="ms-fullstack-hub__metric">
          <span className="ms-fullstack-hub__label">可视高度</span>
          <span className="ms-fullstack-hub__val">{metrics.viewportHeight}px</span>
        </div>
        <div className="ms-fullstack-hub__metric">
          <span className="ms-fullstack-hub__label">实测键盘高</span>
          <span className="ms-fullstack-hub__val">{metrics.keyboardHeight}px</span>
        </div>
        <div className="ms-fullstack-hub__metric">
          <span className="ms-fullstack-hub__label">双指缩放比</span>
          <span className="ms-fullstack-hub__val">{metrics.scale}×</span>
        </div>
      </div>

      <div className="ms-vv-phone">
        <div className="ms-vv-phone__feed">
          {messages.map((m) => (
            <div key={m.id} className="ms-vv-phone__bubble">
              {m.text}
            </div>
          ))}
        </div>
        <div className="ms-vv-phone__bar" style={{ transform: `translateY(-${previewShift}px)` }}>
          <input
            type="text"
            className="ms-vv-phone__input"
            placeholder="点此输入（手机端自动触发真键盘避让）…"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') sendDraft();
            }}
          />
          <button
            type="button"
            className="ms-browser-btn ms-browser-btn--primary"
            onClick={sendDraft}
          >
            发送
          </button>
        </div>
        {previewShift > 0 && (
          <div className="ms-vv-phone__kb" style={{ blockSize: `${previewShift}px` }}>
            模拟/实测软键盘占位区域 ({effectiveKb}px)
          </div>
        )}
      </div>

      <div className="ms-gyro-slider">
        <span>桌面端快速模拟键盘高度：{simKb}px</span>
        <Slider
          size="sm"
          aria-label="模拟键盘高度"
          min={0}
          max={320}
          step={10}
          value={simKb}
          onValueChange={setSimKb}
        />
      </div>
    </section>
  );
}

/* ============================================================================
 * 4. MobileCameraCapture —— 移动相机（前后摄切换 + 手电筒 + iOS 原生 capture 兜底）
 * ============================================================================ */

export interface MobileCameraCaptureProps {
  onCapture?: (dataUrl: string) => void;
  className?: string;
}

export function MobileCameraCapture({ onCapture, className }: MobileCameraCaptureProps) {
  const supported = useMemo(() => isMobileCameraSupported(), []);
  const [facing, setFacing] = useState<'environment' | 'user'>('environment');
  const [active, setActive] = useState(false);
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [status, setStatus] = useState(
    '支持后置/前置镜头切换、闪光灯控制与拍照导出；iOS / 微信无权限时可一键唤起系统相机直拍',
  );
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      for (const t of streamRef.current.getTracks()) t.stop();
      streamRef.current = null;
    }
    setActive(false);
    setTorchOn(false);
    setTorchSupported(false);
  }, []);

  useEffect(() => stopCamera, [stopCamera]);

  const startCamera = async (nextFacing: 'environment' | 'user' = facing) => {
    stopCamera();
    const res = await openMobileCamera(nextFacing);
    if (!res) {
      setStatus('未获得实时摄像头权限，可直接点击「系统相机直拍」拍照导入');
      return;
    }
    streamRef.current = res.stream;
    setTorchSupported(res.torchSupported);
    setFacing(nextFacing);
    setActive(true);
    setStatus(
      `${nextFacing === 'environment' ? '后置镜头' : '前置镜头'}预览中${res.torchSupported ? '（支持闪光灯）' : ''}`,
    );
    window.setTimeout(() => {
      if (videoRef.current) {
        videoRef.current.srcObject = res.stream;
        void videoRef.current.play();
      }
    }, 30);
  };

  const snap = () => {
    if (!videoRef.current) return;
    const url = captureVideoSnapshot(videoRef.current);
    if (url) {
      triggerHaptic('light');
      setPhotoUrl(url);
      onCapture?.(url);
      setStatus('已完成实时取景抓拍');
    }
  };

  const toggleTorch = async () => {
    if (!streamRef.current) return;
    const next = !torchOn;
    const ok = await toggleCameraTorch(streamRef.current, next);
    if (ok) setTorchOn(next);
  };

  const onNativeFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoUrl(reader.result);
        onCapture?.(reader.result);
        setStatus(`已通过系统相机/相册导入：${file.name}`);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <section className={['ms-mobile-card', className].filter(Boolean).join(' ')}>
      <div className="ms-browser-head">
        <div>
          <h3 className="ms-browser-title">移动相机工作台（前后摄 · 闪光灯 · 直拍兜底）</h3>
          <p className="ms-browser-sub">{status}</p>
        </div>
        <div className="ms-eyedropper__actions">
          {!active ? (
            <button
              type="button"
              className="ms-browser-btn ms-browser-btn--primary"
              disabled={!supported}
              onClick={() => void startCamera(facing)}
            >
              开启取景器
            </button>
          ) : (
            <>
              <button
                type="button"
                className="ms-browser-btn ms-browser-btn--primary"
                onClick={snap}
              >
                拍照
              </button>
              <button
                type="button"
                className="ms-browser-btn"
                onClick={() => void startCamera(facing === 'environment' ? 'user' : 'environment')}
              >
                切{facing === 'environment' ? '前置' : '后置'}
              </button>
              {torchSupported && (
                <button type="button" className="ms-browser-btn" onClick={() => void toggleTorch()}>
                  闪光灯：{torchOn ? '开' : '关'}
                </button>
              )}
              <button
                type="button"
                className="ms-browser-btn ms-browser-btn--danger"
                onClick={stopCamera}
              >
                关闭
              </button>
            </>
          )}
          <button type="button" className="ms-browser-btn" onClick={() => fileRef.current?.click()}>
            系统相机直拍
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            capture="environment"
            hidden
            onChange={(e) => onNativeFile(e.target.files?.[0])}
          />
        </div>
      </div>

      {active && (
        <video ref={videoRef} className="ms-mobile-camera__video" muted playsInline autoPlay />
      )}

      {photoUrl && (
        <div className="ms-mobile-camera__result">
          <img src={photoUrl} alt="移动相机拍摄预览" className="ms-mobile-camera__img" />
          <a
            className="ms-browser-btn"
            href={photoUrl}
            download={`magic-scope-photo-${Date.now()}.jpg`}
          >
            保存照片 JPG
          </a>
        </div>
      )}
    </section>
  );
}

/* ============================================================================
 * 5. OrientationLockBar —— 屏幕方向监测/锁定 + PWA 主屏角标 (App Badging)
 * ============================================================================ */

export interface OrientationLockBarProps {
  className?: string;
}

export function OrientationLockBar({ className }: OrientationLockBarProps) {
  const [orient, setOrient] = useState<ScreenOrientationState>(() => readScreenOrientation());
  const [badgeCount, setBadgeCount] = useState(0);
  const [notice, setNotice] = useState(
    '实时追踪手机横竖屏与旋转角度；PWA / 全屏模式下可脚本锁屏并写入主屏图标角标',
  );
  const orientSupported = useMemo(() => isScreenOrientationSupported(), []);
  const badgeSupported = useMemo(() => isAppBadgeSupported(), []);

  useEffect(() => {
    const sync = () => setOrient(readScreenOrientation());
    window.addEventListener('resize', sync);
    screen.orientation?.addEventListener?.('change', sync);
    return () => {
      window.removeEventListener('resize', sync);
      screen.orientation?.removeEventListener?.('change', sync);
    };
  }, []);

  const handleLock = async (mode: 'portrait' | 'landscape') => {
    const res = await lockScreenOrientation(mode);
    setNotice(
      res.ok
        ? `已锁定为${mode === 'portrait' ? '竖屏' : '横屏'}模式`
        : (res.reason ?? '方向锁不可用'),
    );
  };

  const updateBadge = async (next: number) => {
    const clamped = Math.max(0, next);
    setBadgeCount(clamped);
    const ok = await setAppBadgeCount(clamped);
    setNotice(
      ok
        ? clamped > 0
          ? `已同步系统主屏角标：${clamped}`
          : '已清除系统主屏角标'
        : `当前非已安装 PWA，页内已预览角标数值：${clamped}`,
    );
  };

  return (
    <section className={['ms-mobile-card', className].filter(Boolean).join(' ')}>
      <div className="ms-browser-head">
        <div>
          <h3 className="ms-browser-title">屏幕方向锁 & PWA 主屏应用角标</h3>
          <p className="ms-browser-sub">{notice}</p>
        </div>
        <div className="ms-eyedropper__actions">
          <span className="ms-browser-pill" data-active={orientSupported ? '' : undefined}>
            <span className="ms-browser-pill__dot" aria-hidden="true" />
            {orient.isLandscape ? '横屏' : '竖屏'} · {orient.angle}°
          </span>
          <span className="ms-browser-pill" data-active={badgeCount > 0 ? '' : undefined}>
            <span className="ms-browser-pill__dot" aria-hidden="true" />
            主屏角标：{badgeCount} {badgeSupported ? '(原生)' : '(预览)'}
          </span>
        </div>
      </div>

      <div className="ms-eyedropper__actions">
        <button
          type="button"
          className="ms-browser-btn"
          onClick={() => void handleLock('portrait')}
        >
          锁定竖屏
        </button>
        <button
          type="button"
          className="ms-browser-btn"
          onClick={() => void handleLock('landscape')}
        >
          锁定横屏
        </button>
        <button
          type="button"
          className="ms-browser-btn"
          onClick={() => {
            const ok = unlockScreenOrientation();
            setNotice(ok ? '已解除屏幕方向锁定' : '当前环境无需解锁');
          }}
        >
          解除锁定
        </button>
        <button
          type="button"
          className="ms-browser-btn ms-browser-btn--primary"
          onClick={() => void updateBadge(badgeCount + 1)}
        >
          角标 +1
        </button>
        <button type="button" className="ms-browser-btn" onClick={() => void updateBadge(0)}>
          清空角标
        </button>
      </div>
    </section>
  );
}

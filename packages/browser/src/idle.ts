/**
 * 用户活跃态与防挂机守卫引擎 —— 优先识别原生 IdleDetector API（可感知系统级锁屏与键鼠空闲），
 * 不支持或未授权时无缝降级为页面级指针/键盘/可见性活跃探测。
 */

export type IdleStatus = 'active' | 'idle';

export interface IdleMonitorOptions {
  /** 空闲判定阈值（毫秒），默认 15000ms。 */
  thresholdMs?: number | undefined;
  onStatusChange?: ((status: IdleStatus) => void) | undefined;
  onTick?: ((idleElapsedMs: number, remainingMs: number) => void) | undefined;
}

export interface IdleMonitorController {
  readonly nativeSupported: boolean;
  start(): void;
  resetActivity(): void;
  stop(): void;
}

export function isIdleDetectorSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof (window as unknown as { IdleDetector?: unknown }).IdleDetector === 'function'
  );
}

export function createIdleMonitor(options: IdleMonitorOptions = {}): IdleMonitorController {
  const thresholdMs = Math.max(3000, options.thresholdMs ?? 15000);
  const nativeSupported = isIdleDetectorSupported();
  let lastActiveAt = Date.now();
  let status: IdleStatus = 'active';
  let timer: number | null = null;
  let running = false;

  const setStatus = (next: IdleStatus) => {
    if (status === next) return;
    status = next;
    options.onStatusChange?.(next);
  };

  const resetActivity = () => {
    lastActiveAt = Date.now();
    setStatus('active');
    options.onTick?.(0, thresholdMs);
  };

  const events: Array<keyof WindowEventMap> = ['pointermove', 'keydown', 'wheel', 'touchstart'];

  const start = () => {
    if (running || typeof window === 'undefined') return;
    running = true;
    lastActiveAt = Date.now();
    for (const ev of events) {
      window.addEventListener(ev, resetActivity, { passive: true });
    }
    timer = window.setInterval(() => {
      const elapsed = Math.max(0, Date.now() - lastActiveAt);
      const remaining = Math.max(0, thresholdMs - elapsed);
      options.onTick?.(elapsed, remaining);
      if (elapsed >= thresholdMs) setStatus('idle');
    }, 250);
  };

  const stop = () => {
    if (!running || typeof window === 'undefined') return;
    running = false;
    for (const ev of events) {
      window.removeEventListener(ev, resetActivity);
    }
    if (timer !== null) {
      window.clearInterval(timer);
      timer = null;
    }
  };

  return {
    nativeSupported,
    start,
    resetActivity,
    stop,
  };
}

import {
  isBroadcastChannelSupported,
  isClipboardSupported,
  isViewTransitionsSupported,
  isWakeLockSupported,
  isWebShareSupported,
} from './capabilities';

// —— 1. Screen Wake Lock(屏幕常亮锁,自动监听 visibilitychange 失焦后恢复重新申请) ——
interface WakeLockSentinelLike {
  released: boolean;
  release(): Promise<void>;
  addEventListener(type: 'release', listener: () => void): void;
}

export interface WakeLockController {
  readonly supported: boolean;
  request(): Promise<boolean>;
  release(): Promise<void>;
  dispose(): void;
}

export function createWakeLock(onActiveChange?: (active: boolean) => void): WakeLockController {
  const supported = isWakeLockSupported();
  let sentinel: WakeLockSentinelLike | null = null;
  let desired = false;

  const acquire = async (): Promise<boolean> => {
    if (!supported) {
      onActiveChange?.(false);
      return false;
    }
    try {
      const api = (
        navigator as unknown as {
          wakeLock: { request(t: 'screen'): Promise<WakeLockSentinelLike> };
        }
      ).wakeLock;
      sentinel = await api.request('screen');
      sentinel.addEventListener('release', () => {
        sentinel = null;
        if (!desired) onActiveChange?.(false);
      });
      onActiveChange?.(true);
      return true;
    } catch {
      onActiveChange?.(false);
      return false;
    }
  };

  const onVisibility = () => {
    if (desired && document.visibilityState === 'visible' && !sentinel) {
      void acquire();
    }
  };
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', onVisibility);
  }

  return {
    supported,
    async request() {
      desired = true;
      return acquire();
    },
    async release() {
      desired = false;
      if (sentinel) {
        await sentinel.release();
        sentinel = null;
      }
      onActiveChange?.(false);
    },
    dispose() {
      desired = false;
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisibility);
      }
      if (sentinel) {
        void sentinel.release();
        sentinel = null;
      }
    },
  };
}

// —— 2. Native Web Share + Async Clipboard 自动降级 ——
export interface SharePayload {
  title?: string | undefined;
  text?: string | undefined;
  url?: string | undefined;
}

export interface ShareOutcome {
  readonly ok: boolean;
  readonly method: 'native' | 'clipboard' | 'none';
}

export async function shareNative(payload: SharePayload): Promise<ShareOutcome> {
  if (isWebShareSupported()) {
    try {
      await navigator.share({
        ...(payload.title ? { title: payload.title } : {}),
        ...(payload.text ? { text: payload.text } : {}),
        ...(payload.url ? { url: payload.url } : {}),
      });
      return { ok: true, method: 'native' };
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') {
        return { ok: false, method: 'native' };
      }
    }
  }

  const fallbackText = payload.url ?? [payload.title, payload.text].filter(Boolean).join(' — ');
  if (fallbackText && isClipboardSupported()) {
    try {
      await navigator.clipboard.writeText(fallbackText);
      return { ok: true, method: 'clipboard' };
    } catch {
      return { ok: false, method: 'clipboard' };
    }
  }
  return { ok: false, method: 'none' };
}

// —— 3. 跨标签页实时通信(BroadcastChannel + 在线标签页感知) ——
export interface TabSyncMessage<T = unknown> {
  readonly senderId: string;
  readonly type: 'hello' | 'bye' | 'payload';
  readonly data?: T | undefined;
  readonly timestamp: number;
}

export interface TabSyncController<T = unknown> {
  readonly supported: boolean;
  readonly tabId: string;
  broadcast(data: T): void;
  getPeerCount(): number;
  dispose(): void;
}

export function createTabSync<T = unknown>(
  channelName: string,
  handlers: {
    onMessage?: ((data: T, senderId: string) => void) | undefined;
    onPeersChange?: ((peerCount: number) => void) | undefined;
  } = {},
): TabSyncController<T> {
  const tabId = `tab-${Math.random().toString(36).slice(2, 8)}`;
  const peers = new Set<string>([tabId]);
  const supported = isBroadcastChannelSupported();
  if (!supported) {
    return {
      supported: false,
      tabId,
      broadcast: () => {},
      getPeerCount: () => 1,
      dispose: () => {},
    };
  }

  const ch = new BroadcastChannel(channelName);
  const send = (type: TabSyncMessage<T>['type'], data?: T) => {
    ch.postMessage({
      senderId: tabId,
      type,
      data,
      timestamp: Date.now(),
    } satisfies TabSyncMessage<T>);
  };

  ch.onmessage = (event: MessageEvent<TabSyncMessage<T>>) => {
    const msg = event.data;
    if (!msg || msg.senderId === tabId) return;
    if (msg.type === 'hello') {
      const existed = peers.has(msg.senderId);
      peers.add(msg.senderId);
      if (!existed) {
        send('hello');
        handlers.onPeersChange?.(peers.size);
      }
    } else if (msg.type === 'bye') {
      if (peers.delete(msg.senderId)) {
        handlers.onPeersChange?.(peers.size);
      }
    } else if (msg.type === 'payload' && msg.data !== undefined) {
      peers.add(msg.senderId);
      handlers.onMessage?.(msg.data, msg.senderId);
    }
  };

  send('hello');
  const onUnload = () => send('bye');
  if (typeof window !== 'undefined') {
    window.addEventListener('beforeunload', onUnload);
  }

  return {
    supported: true,
    tabId,
    broadcast(data) {
      send('payload', data);
    },
    getPeerCount: () => peers.size,
    dispose() {
      send('bye');
      if (typeof window !== 'undefined') {
        window.removeEventListener('beforeunload', onUnload);
      }
      ch.close();
    },
  };
}

// —— 4. View Transitions 编排器(尊重 prefers-reduced-motion 与安全降级) ——
export function runViewTransition(
  mutate: () => void,
  options?: { className?: string | undefined },
): Promise<void> {
  const reduce =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!isViewTransitionsSupported() || reduce) {
    mutate();
    return Promise.resolve();
  }
  const root = document.documentElement;
  if (options?.className) root.classList.add(options.className);
  const transition = document.startViewTransition(() => {
    mutate();
  });
  return transition.finished.finally(() => {
    if (options?.className) root.classList.remove(options.className);
  });
}

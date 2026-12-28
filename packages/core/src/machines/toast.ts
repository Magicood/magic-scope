/**
 * 框架无关 Toast 全局状态机 + 可暂停倒计时原语(CORE-MIGRATION §2.6 / §5)。
 * 支持泛型内容(纯文本 / Vue VNode / ReactNode / DOM),供 Vue / WC / Vanilla 直接复用。
 */
import { createStore, type Store } from '../store';

export type CoreToastVariant = 'default' | 'success' | 'warning' | 'danger' | 'info' | 'loading';
export type CoreToastPosition =
  | 'top-start'
  | 'top-center'
  | 'top-end'
  | 'bottom-start'
  | 'bottom-center'
  | 'bottom-end';
export type CoreToastDismissReason = 'manual' | 'auto' | 'action' | 'replace';

export interface CoreToastOptions<TContent = string> {
  id?: string | undefined;
  variant?: CoreToastVariant | undefined;
  duration?: number | undefined;
  description?: TContent | undefined;
  action?: { label: TContent; onClick: () => void } | undefined;
  onDismiss?: ((id: string, reason: CoreToastDismissReason) => void) | undefined;
  onAutoClose?: ((id: string) => void) | undefined;
}

export interface CoreToastRecord<TContent = string> {
  readonly id: string;
  readonly message: TContent;
  readonly variant: CoreToastVariant;
  readonly duration: number;
  readonly description?: TContent | undefined;
  readonly action?: { label: TContent; onClick: () => void } | undefined;
  readonly onDismiss?: ((id: string, reason: CoreToastDismissReason) => void) | undefined;
  readonly onAutoClose?: ((id: string) => void) | undefined;
  readonly rev: number;
  readonly dismissing?: boolean | undefined;
}

export interface CoreToastState<TContent = string> {
  readonly items: ReadonlyArray<CoreToastRecord<TContent>>;
  readonly announcement: { text: string; assertive: boolean; key: number } | null;
}

export interface ToastTimer {
  pause(): void;
  resume(): void;
  dispose(): void;
}

/** 可暂停/恢复的倒计时原语(悬停 + 聚焦引用计数安全)。 */
export function createToastTimer(duration: number, onExpire: () => void): ToastTimer {
  const persistent = !duration || duration === Number.POSITIVE_INFINITY;
  let remaining = duration;
  let startedAt = Date.now();
  let pauseCount = 0;
  let disposed = false;
  let handle: ReturnType<typeof setTimeout> | undefined;

  if (!persistent) {
    handle = setTimeout(() => {
      if (!disposed) onExpire();
    }, duration);
  }

  return {
    pause() {
      if (persistent || disposed) return;
      if (pauseCount++ > 0) return;
      if (handle !== undefined) clearTimeout(handle);
      handle = undefined;
      remaining = Math.max(0, remaining - (Date.now() - startedAt));
    },
    resume() {
      if (persistent || disposed) return;
      if (pauseCount === 0) return;
      if (--pauseCount > 0) return;
      startedAt = Date.now();
      handle = setTimeout(
        () => {
          if (!disposed) onExpire();
        },
        Math.max(0, remaining),
      );
    },
    dispose() {
      disposed = true;
      if (handle !== undefined) clearTimeout(handle);
      handle = undefined;
    },
  };
}

export interface ToastStoreApi<TContent = string> extends Store<CoreToastState<TContent>> {
  add(message: TContent, options?: CoreToastOptions<TContent>): string;
  dismiss(id: string, reason?: CoreToastDismissReason): void;
  clear(): void;
  setConfig(config: { max?: number | undefined; exitMs?: number | undefined }): void;
}

export function createToastStore<TContent = string>(): ToastStoreApi<TContent> {
  let maxToasts = 5;
  let exitMs = 200;
  let seq = 0;

  const store = createStore<CoreToastState<TContent>>({
    items: [],
    announcement: null,
  });

  const dismiss = (id: string, reason: CoreToastDismissReason = 'manual'): void => {
    const state = store.getState();
    const target = state.items.find((r) => r.id === id && !r.dismissing);
    if (!target) return;
    store.setState({
      ...state,
      items: state.items.map((r) => (r.id === id ? { ...r, dismissing: true } : r)),
    });
    if (reason === 'auto') target.onAutoClose?.(id);
    target.onDismiss?.(id, reason);
    setTimeout(() => {
      const cur = store.getState();
      store.setState({
        ...cur,
        items: cur.items.filter((r) => !(r.id === id && r.dismissing)),
      });
    }, exitMs);
  };

  const add = (message: TContent, options: CoreToastOptions<TContent> = {}): string => {
    const n = ++seq;
    const id = options.id ?? `ms-core-toast-${n}`;
    const variant = options.variant ?? 'default';
    const record: CoreToastRecord<TContent> = {
      id,
      message,
      variant,
      duration: options.duration ?? (variant === 'loading' ? 0 : 4000),
      description: options.description,
      action: options.action,
      onDismiss: options.onDismiss,
      onAutoClose: options.onAutoClose,
      rev: n,
    };

    const cur = store.getState();
    const exists = cur.items.some((r) => r.id === id);
    const items = exists
      ? cur.items.map((r) => (r.id === id ? record : r))
      : [...cur.items, record];

    const parts: string[] = [];
    if (typeof message === 'string') parts.push(message);
    if (typeof options.description === 'string') parts.push(options.description);
    const announcement =
      parts.length > 0
        ? {
            text: parts.join('。'),
            assertive: variant === 'danger' || variant === 'warning',
            key: n,
          }
        : cur.announcement;

    store.setState({ items, announcement });

    const live = items.filter((r) => !r.dismissing);
    const oldest = live[0];
    if (live.length > maxToasts && oldest) {
      dismiss(oldest.id, 'auto');
    }
    return id;
  };

  return {
    getState: store.getState,
    subscribe: store.subscribe,
    add,
    dismiss,
    clear() {
      store.setState({ items: [], announcement: null });
    },
    setConfig(config) {
      if (config.max !== undefined && config.max > 0) maxToasts = config.max;
      if (config.exitMs !== undefined && config.exitMs >= 0) exitMs = config.exitMs;
    },
  };
}

/** 全局默认跨框架 Toast store(Vue / Web Components / Vanilla 共用)。 */
export const coreToastStore = createToastStore<string>();

export const coreToast = Object.assign(
  (message: string, options?: CoreToastOptions<string>) => coreToastStore.add(message, options),
  {
    success: (message: string, options?: Omit<CoreToastOptions<string>, 'variant'>) =>
      coreToastStore.add(message, { ...options, variant: 'success' }),
    error: (message: string, options?: Omit<CoreToastOptions<string>, 'variant'>) =>
      coreToastStore.add(message, { ...options, variant: 'danger' }),
    warning: (message: string, options?: Omit<CoreToastOptions<string>, 'variant'>) =>
      coreToastStore.add(message, { ...options, variant: 'warning' }),
    info: (message: string, options?: Omit<CoreToastOptions<string>, 'variant'>) =>
      coreToastStore.add(message, { ...options, variant: 'info' }),
    loading: (message: string, options?: Omit<CoreToastOptions<string>, 'variant'>) =>
      coreToastStore.add(message, {
        ...options,
        variant: 'loading',
        duration: options?.duration ?? 0,
      }),
    dismiss: (id: string) => coreToastStore.dismiss(id, 'manual'),
    clear: () => coreToastStore.clear(),
  },
);

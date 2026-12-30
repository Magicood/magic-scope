/**
 * i18n React 绑定 —— 极薄一层(Context + Provider + hook),由 `@magic-scope/core` 驱动。
 * 使用作用域安全的 `globalI18n.pushScope` 取代裸模块单例,解决多 Provider 卸载串台(P1),
 * 并通过 `useSyncExternalStore` 订阅全局语言切换实现零刷全站多语种与 RTL 联动。
 */

import {
  applyDocumentLocale,
  arSALocale,
  deDELocale,
  detectBrowserLocale,
  enUSLocale,
  esESLocale,
  frFRLocale,
  getLocale,
  globalI18n,
  jaJPLocale,
  koKRLocale,
  type LocalePack,
  listLocalePacks,
  listLocales,
  type MessageKey,
  type MessageVars,
  type PartialMessages,
  registerLocale,
  resolveMessage,
  setActiveLocale,
  type TextDirection,
  zhCNLocale,
  zhTWLocale,
} from '@magic-scope/core';
import type { ReactNode } from 'react';
import { createContext, useContext, useEffect, useMemo, useSyncExternalStore } from 'react';

export * from './messages';
export {
  applyDocumentLocale,
  arSALocale,
  deDELocale,
  detectBrowserLocale,
  enUSLocale,
  esESLocale,
  frFRLocale,
  getLocale,
  jaJPLocale,
  koKRLocale,
  type LocalePack,
  listLocalePacks,
  listLocales,
  registerLocale,
  setActiveLocale,
  type TextDirection,
  zhCNLocale,
  zhTWLocale,
};

const MessagesContext = createContext<{
  messages: PartialMessages;
  locale?: string | undefined;
}>({ messages: {} });

export interface MessagesProviderProps {
  /** 覆盖部分文案;未覆盖的回退父级 / 默认表。 */
  messages?: PartialMessages | undefined;
  /** 可选语言包标识(如 'zh-CN' / 'zh-TW' / 'en-US' / 'ja-JP' / 'ko-KR' / 'es-ES' / 'fr-FR' / 'de-DE' / 'ar-SA')。 */
  locale?: string | undefined;
  children?: ReactNode;
}

/** 注入/覆盖文案。可嵌套(子 Provider 合并父级),作用域安全同步给命令式 API。 */
export function MessagesProvider({ messages, locale, children }: MessagesProviderProps) {
  const parent = useContext(MessagesContext);
  const merged = useMemo<PartialMessages>(
    () => (messages ? { ...parent.messages, ...messages } : parent.messages),
    [parent.messages, messages],
  );
  const resolvedLocale = locale ?? parent.locale;
  const value = useMemo(
    () => ({ messages: merged, locale: resolvedLocale }),
    [merged, resolvedLocale],
  );
  useEffect(
    () => globalI18n.pushScope({ locale: resolvedLocale, messages: merged }),
    [resolvedLocale, merged],
  );
  return <MessagesContext.Provider value={value}>{children}</MessagesContext.Provider>;
}

/** 文案取值器类型:`t(key, vars?, fallback?)`。 */
export type TranslateFn = (key: MessageKey, vars?: MessageVars, fallback?: string) => string;

/** 获取当前生效的 locale 与书写方向 dir（优先就近 Provider，否则响应式跟随全局 locale）。 */
export function useLocale(): { locale: string; dir: TextDirection } {
  const { locale: ctxLocale } = useContext(MessagesContext);
  const globalState = useSyncExternalStore(
    globalI18n.subscribe,
    globalI18n.getState,
    globalI18n.getState,
  );
  return useMemo(() => {
    if (ctxLocale) {
      const pack = getLocale(ctxLocale);
      return { locale: pack?.locale ?? ctxLocale, dir: pack?.dir ?? 'ltr' };
    }
    return { locale: globalState.locale, dir: globalState.dir };
  }, [ctxLocale, globalState.locale, globalState.dir]);
}

/** 取当前生效的 `t(key, vars?, fallback?)`(随 Provider 或全局语言切换自动更新)。 */
export function useMessages(): TranslateFn {
  const { messages, locale: ctxLocale } = useContext(MessagesContext);
  const globalState = useSyncExternalStore(
    globalI18n.subscribe,
    globalI18n.getState,
    globalI18n.getState,
  );
  const activeLocale = ctxLocale ?? globalState.locale;
  const mergedMessages = useMemo<PartialMessages>(
    () => (ctxLocale ? messages : { ...globalState.messages, ...messages }),
    [ctxLocale, globalState.messages, messages],
  );
  return useMemo<TranslateFn>(
    () => (key, vars, fallback) =>
      resolveMessage(mergedMessages, key, vars, fallback, activeLocale),
    [mergedMessages, activeLocale],
  );
}

/**
 * i18n React 绑定 —— 极薄一层(Context + Provider + hook),由 `@magic-scope/core` 驱动。
 * 使用作用域安全的 `globalI18n.pushScope` 取代裸模块单例,解决多 Provider 卸载串台(P1)。
 */

import {
  globalI18n,
  type MessageKey,
  type MessageVars,
  type PartialMessages,
  resolveMessage,
} from '@magic-scope/core';
import type { ReactNode } from 'react';
import { createContext, useContext, useEffect, useMemo } from 'react';

export * from './messages';

const MessagesContext = createContext<{
  messages: PartialMessages;
  locale?: string | undefined;
}>({ messages: {} });

export interface MessagesProviderProps {
  /** 覆盖部分文案;未覆盖的回退父级 / 默认表。 */
  messages?: PartialMessages | undefined;
  /** 可选语言包标识(如 'zh-CN' / 'en-US')。 */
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

/** 取当前生效的 `t(key, vars?, fallback?)`(随 Provider 变化,引用稳定)。 */
export function useMessages(): TranslateFn {
  const { messages, locale } = useContext(MessagesContext);
  return useMemo<TranslateFn>(
    () => (key, vars, fallback) => resolveMessage(messages, key, vars, fallback, locale),
    [messages, locale],
  );
}

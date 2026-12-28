/**
 * i18n 文案字典 —— 转发框架无关真源 `@magic-scope/core`。
 * 保持 `@magic-scope/react` 既有导出签名 100% 向后兼容。
 */

export type {
  I18nState,
  I18nStore,
  LocalePack,
  Message,
  MessageFormatter,
  MessageKey,
  MessageVars,
  PartialMessages,
  TextDirection,
} from '@magic-scope/core';
export {
  createI18nStore,
  defaultMessages,
  enUSLocale,
  enUSMessages,
  formatMessage,
  getActiveMessages,
  getLocale,
  globalI18n,
  listLocales,
  registerLocale,
  resetActiveMessages,
  resolveMessage,
  setActiveLocale,
  setActiveMessages,
  setDevMode,
  setMessageFormatter,
  translate,
  zhCNLocale,
} from '@magic-scope/core';

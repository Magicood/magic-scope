/**
 * 框架无关 i18n 引擎(解决 CORE-MIGRATION §3 的 P1-P4 加固项):
 * - P1:作用域安全的 owner 栈(多 Provider 嵌套/卸载不误伤兄弟子树);
 * - P2:显式 setDevMode() 注入(不依赖 Node `process`);
 * - P3:内置语言包注册表(zh-CN / en-US 开箱即用,支持按需注册任意 locale + dir/RTL);
 * - P4:可插拔 formatter 接口(默认 `{var}` 插值,可替换 ICU / Intl.PluralRules)。
 */
import { createStore, type Store } from '../store';
import { enUSLocale } from './locales-en';
import {
  arSALocale,
  deDELocale,
  esESLocale,
  frFRLocale,
  jaJPLocale,
  koKRLocale,
  zhTWLocale,
} from './locales-global';
import {
  defaultMessages,
  type LocalePack,
  type Message,
  type MessageKey,
  type MessageVars,
  type PartialMessages,
  type TextDirection,
  zhCNLocale,
} from './messages';

export * from './locales-en';
export * from './locales-global';
export * from './messages';

export type MessageFormatter = (template: Message, vars?: MessageVars) => string;

const TEMPLATE = /\{(\w+)\}/g;

/** 默认 `{var}` 插值格式化器(纯函数)。 */
export const formatMessage: MessageFormatter = (template, vars) =>
  vars === undefined
    ? template
    : template.replace(TEMPLATE, (match, name: string) =>
        name in vars ? String(vars[name]) : match,
      );

let devMode: boolean | undefined;
let customFormatter: MessageFormatter = formatMessage;

/** P2:构建期/运行期显式注入 dev 模式(无须读裸 process.env)。 */
export function setDevMode(enabled: boolean): void {
  devMode = enabled;
}

/** P4:替换全局消息格式化器(如接入 ICU / PluralRules)。 */
export function setMessageFormatter(formatter: MessageFormatter): void {
  customFormatter = formatter;
}

function isDev(): boolean {
  if (devMode !== undefined) return devMode;
  const env = (globalThis as { process?: { env?: { NODE_ENV?: string } } }).process?.env;
  return env ? env.NODE_ENV !== 'production' : false;
}

// —— P3:语言包注册表(默认内置 9 大常用全球语言:简中/繁中/英/日/韩/西/法/德/阿拉伯 RTL,兼容 BCP-47 别名与下划线) ——
const localeRegistry = new Map<string, LocalePack>([
  ['zh-cn', zhCNLocale],
  ['zh-hans', zhCNLocale],
  ['zh-sg', zhCNLocale],
  ['zh', zhCNLocale],
  ['zh-tw', zhTWLocale],
  ['zh-hant', zhTWLocale],
  ['zh-hk', zhTWLocale],
  ['zh-mo', zhTWLocale],
  ['en-us', enUSLocale],
  ['en-gb', enUSLocale],
  ['en', enUSLocale],
  ['ja-jp', jaJPLocale],
  ['ja', jaJPLocale],
  ['ko-kr', koKRLocale],
  ['ko', koKRLocale],
  ['es-es', esESLocale],
  ['es-mx', esESLocale],
  ['es-419', esESLocale],
  ['es', esESLocale],
  ['fr-fr', frFRLocale],
  ['fr-ca', frFRLocale],
  ['fr', frFRLocale],
  ['de-de', deDELocale],
  ['de-at', deDELocale],
  ['de-ch', deDELocale],
  ['de', deDELocale],
  ['ar-sa', arSALocale],
  ['ar-ae', arSALocale],
  ['ar-eg', arSALocale],
  ['ar', arSALocale],
]);

/** 规整 BCP-47 语言标签（兼容下划线 en_US、大小写 zh-hant-tw 等）。 */
export function normalizeLocaleTag(locale: string): string {
  return locale.trim().replace(/_/g, '-').toLowerCase();
}

export function registerLocale(pack: LocalePack): void {
  const norm = normalizeLocaleTag(pack.locale);
  localeRegistry.set(norm, pack);
  const base = norm.split('-')[0];
  if (base && !localeRegistry.has(base)) {
    localeRegistry.set(base, pack);
  }
}

export function getLocale(locale: string): LocalePack | undefined {
  const norm = normalizeLocaleTag(locale);
  if (!norm) return undefined;
  const exact = localeRegistry.get(norm);
  if (exact) return exact;
  const parts = norm.split('-');
  if (parts.length >= 2) {
    const two = `${parts[0]}-${parts[1]}`;
    const byScript = localeRegistry.get(two);
    if (byScript) return byScript;
  }
  return localeRegistry.get(parts[0] ?? '');
}

export function listLocales(): string[] {
  return [...new Set([...localeRegistry.values()].map((p) => p.locale))];
}

/** 列出所有已注册语言包的完整元数据（去重，用于构建语言选择器）。 */
export function listLocalePacks(): LocalePack[] {
  const seen = new Set<string>();
  const out: LocalePack[] = [];
  for (const pack of localeRegistry.values()) {
    if (!seen.has(pack.locale)) {
      seen.add(pack.locale);
      out.push(pack);
    }
  }
  return out;
}

/** SSR 安全探测浏览器首选语言并匹配最接近的已注册语言包。 */
export function detectBrowserLocale(fallback = 'zh-CN'): string {
  if (typeof navigator === 'undefined') return fallback;
  const candidates = [
    ...(Array.isArray(navigator.languages) ? navigator.languages : []),
    navigator.language,
  ].filter((x): x is string => Boolean(x));
  for (const tag of candidates) {
    const hit = getLocale(tag);
    if (hit) return hit.locale;
  }
  return fallback;
}

/** 同步落地全局活跃语言、HTML `lang` 与书写方向 `dir`（支持阿拉伯语 RTL 自动镜像）。 */
export function applyDocumentLocale(locale: string): LocalePack {
  const pack = getLocale(locale) ?? zhCNLocale;
  globalI18n.setLocale(pack.locale);
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.lang = pack.locale;
    document.documentElement.dir = pack.dir;
  }
  return pack;
}

/**
 * 解析一条文案:覆盖表 → 指定语言包 → 默认 zh-CN → 显式 fallback。
 * 纯函数(dev warn 除外)。
 */
export const resolveMessage = (
  messages: PartialMessages,
  key: MessageKey,
  vars?: MessageVars,
  fallback?: string,
  locale?: string,
): string => {
  const pack = locale ? getLocale(locale) : undefined;
  const template = messages[key] ?? pack?.messages[key] ?? defaultMessages[key] ?? fallback;
  if (template === undefined) {
    if (isDev()) console.warn(`[magic-scope i18n] 缺少文案 key: ${key}`);
    return fallback ?? key;
  }
  return customFormatter(template, vars);
};

// —— P1:作用域安全 i18n store(owner 栈,多 Provider 卸载不误伤兄弟) ——
export interface I18nState {
  readonly locale: string;
  readonly dir: TextDirection;
  readonly messages: PartialMessages;
}

export interface I18nStore extends Store<I18nState> {
  setLocale(locale: string): void;
  setOverrides(overrides: PartialMessages): void;
  pushScope(scope: {
    locale?: string | undefined;
    messages?: PartialMessages | undefined;
  }): () => void;
  t(key: MessageKey, vars?: MessageVars, fallback?: string): string;
}

interface ScopeEntry {
  readonly id: number;
  readonly locale?: string | undefined;
  readonly messages?: PartialMessages | undefined;
}

export function createI18nStore(initial?: {
  locale?: string | undefined;
  overrides?: PartialMessages | undefined;
}): I18nStore {
  let baseLocale = initial?.locale ?? 'zh-CN';
  let baseOverrides: PartialMessages = initial?.overrides ?? {};
  let scopeSeq = 0;
  const scopes: ScopeEntry[] = [];

  const computeState = (): I18nState => {
    let locale = baseLocale;
    let merged: PartialMessages = { ...baseOverrides };
    for (const s of scopes) {
      if (s.locale) locale = s.locale;
      if (s.messages) merged = { ...merged, ...s.messages };
    }
    const pack = getLocale(locale) ?? zhCNLocale;
    return {
      locale: pack.locale,
      dir: pack.dir,
      messages: { ...pack.messages, ...merged },
    };
  };

  const store = createStore<I18nState>(computeState());
  const sync = () => store.setState(computeState());

  return {
    getState: store.getState,
    subscribe: store.subscribe,
    setLocale(locale) {
      baseLocale = locale;
      sync();
    },
    setOverrides(overrides) {
      baseOverrides = overrides;
      sync();
    },
    pushScope(scope) {
      const id = ++scopeSeq;
      scopes.push({ id, locale: scope.locale, messages: scope.messages });
      sync();
      return () => {
        const idx = scopes.findIndex((s) => s.id === id);
        if (idx >= 0) scopes.splice(idx, 1);
        sync();
      };
    },
    t(key, vars, fallback) {
      const { messages, locale } = store.getState();
      return resolveMessage(messages, key, vars, fallback, locale);
    },
  };
}

/** 全局默认 i18n store(供命令式 API 与无显式实例场景共享)。 */
export const globalI18n = createI18nStore();

/** 向后兼容导出:读/写当前生效字典(由框架 Provider/Service 调用)。 */
export const getActiveMessages = (): PartialMessages => globalI18n.getState().messages;
export const setActiveMessages = (messages: PartialMessages): void => {
  globalI18n.setOverrides(messages);
};
export const resetActiveMessages = (): void => {
  globalI18n.setOverrides({});
};
export const setActiveLocale = (locale: string): void => {
  globalI18n.setLocale(locale);
};

/** 命令式 API 取文案的便捷封装(全框架共用)。 */
export const translate = (key: MessageKey, vars?: MessageVars, fallback?: string): string =>
  globalI18n.t(key, vars, fallback);

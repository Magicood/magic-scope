import {
  applyDocumentLocale,
  detectBrowserLocale,
  getLocale,
  globalI18n,
  type I18nState,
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
} from '@magic-scope/core';
import {
  type ComputedRef,
  computed,
  defineComponent,
  type InjectionKey,
  inject,
  onScopeDispose,
  type PropType,
  provide,
  shallowRef,
  watchEffect,
} from 'vue';

export {
  applyDocumentLocale,
  detectBrowserLocale,
  getLocale,
  type LocalePack,
  listLocalePacks,
  listLocales,
  registerLocale,
  setActiveLocale,
  type TextDirection,
};

export type TranslateFn = (key: MessageKey, vars?: MessageVars, fallback?: string) => string;

interface MessagesContextValue {
  messages: ComputedRef<PartialMessages>;
  locale: ComputedRef<string | undefined>;
}

const MESSAGES_KEY: InjectionKey<MessagesContextValue> = Symbol('ms-messages');

/** 全局响应式 i18n 状态快照，使 Vue 3 组件在全局切换语言时即时重绘。 */
const globalI18nRef = shallowRef<I18nState>(globalI18n.getState());
globalI18n.subscribe(() => {
  globalI18nRef.value = globalI18n.getState();
});

/** 在 setup 内注入语言包与文案覆盖，并同步给命令式作用域栈。 */
export function provideMessages(
  messages: ComputedRef<PartialMessages | undefined>,
  locale?: ComputedRef<string | undefined>,
): void {
  const parent = inject(MESSAGES_KEY, null);
  const merged = computed<PartialMessages>(() => ({
    ...(parent ? parent.messages.value : {}),
    ...(messages.value ?? {}),
  }));
  const resolvedLocale = computed(() => locale?.value ?? parent?.locale.value);

  provide(MESSAGES_KEY, { messages: merged, locale: resolvedLocale });

  let popScope: (() => void) | undefined;
  watchEffect(() => {
    popScope?.();
    popScope = globalI18n.pushScope({
      locale: resolvedLocale.value,
      messages: merged.value,
    });
  });
  onScopeDispose(() => popScope?.());
}

/** 响应式读取当前生效 locale 与书写方向 dir（支持 RTL）。 */
export function useLocale(): ComputedRef<{ locale: string; dir: TextDirection }> {
  const ctx = inject(MESSAGES_KEY, null);
  return computed(() => {
    const loc = ctx?.locale.value;
    if (loc) {
      const pack = getLocale(loc);
      return { locale: pack?.locale ?? loc, dir: pack?.dir ?? 'ltr' };
    }
    const g = globalI18nRef.value;
    return { locale: g.locale, dir: g.dir };
  });
}

/** 获取当前响应式 `t(key, vars?, fallback?)` 取词器。 */
export function useMessages(): TranslateFn {
  const ctx = inject(MESSAGES_KEY, null);
  return (key, vars, fallback) => {
    const g = globalI18nRef.value;
    const loc = ctx?.locale.value ?? g.locale;
    const msgs = ctx?.locale.value
      ? ctx.messages.value
      : { ...g.messages, ...(ctx?.messages.value ?? {}) };
    return resolveMessage(msgs, key, vars, fallback, loc);
  };
}

/** Vue 3 文案提供者组件，支持嵌套合并。 */
export const MessagesProvider = defineComponent({
  name: 'MsMessagesProvider',
  props: {
    messages: { type: Object as PropType<PartialMessages>, default: undefined },
    locale: { type: String, default: undefined },
  },
  setup(props, { slots }) {
    provideMessages(
      computed(() => props.messages),
      computed(() => props.locale),
    );
    return () => slots.default?.();
  },
});

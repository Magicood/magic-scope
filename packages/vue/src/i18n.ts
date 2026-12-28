import {
  globalI18n,
  type MessageKey,
  type MessageVars,
  type PartialMessages,
  resolveMessage,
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
  watchEffect,
} from 'vue';

export type TranslateFn = (key: MessageKey, vars?: MessageVars, fallback?: string) => string;

interface MessagesContextValue {
  messages: ComputedRef<PartialMessages>;
  locale: ComputedRef<string | undefined>;
}

const MESSAGES_KEY: InjectionKey<MessagesContextValue> = Symbol('ms-messages');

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

/** 获取当前响应式 `t(key, vars?, fallback?)` 取词器。 */
export function useMessages(): TranslateFn {
  const ctx = inject(MESSAGES_KEY, null);
  return (key, vars, fallback) =>
    resolveMessage(
      ctx ? ctx.messages.value : globalI18n.getState().messages,
      key,
      vars,
      fallback,
      ctx?.locale.value ?? globalI18n.getState().locale,
    );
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

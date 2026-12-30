import {
  type ConfigDensity,
  type ConfigFx,
  type ConfigMotion,
  type ConfigSize,
  type ConfigTone,
  getLocale,
  type PartialMessages,
  resolveDataAttrs,
} from '@magic-scope/core';
import {
  type ComputedRef,
  computed,
  defineComponent,
  h,
  type InjectionKey,
  inject,
  type PropType,
  provide,
} from 'vue';
import { provideMessages } from '../i18n';

export interface ConfigContextValue {
  density?: ConfigDensity | undefined;
  size?: ConfigSize | undefined;
  tone?: ConfigTone | undefined;
  componentDefaults?: Record<string, Record<string, unknown>> | undefined;
  componentClassNames?: Record<string, string> | undefined;
}

const CONFIG_KEY: InjectionKey<ComputedRef<ConfigContextValue>> = Symbol('ms-config');

export function useConfig(): ComputedRef<ConfigContextValue> {
  return inject(
    CONFIG_KEY,
    computed(() => ({})),
  );
}

/** 读取组件级全局默认 props 与全局类名，供自定义或二次封装 Vue 组件直接消费。 */
export function useComponentConfig(componentName: string): ComputedRef<{
  defaults: Record<string, unknown>;
  className: string | undefined;
}> {
  const cfg = useConfig();
  return computed(() => ({
    defaults: cfg.value.componentDefaults?.[componentName] ?? {},
    className: cfg.value.componentClassNames?.[componentName],
  }));
}

/** ConfigProvider —— CSS-first 全局设计开关（density / motion / fx / tone / locale / messages / tokens / componentDefaults）。 */
export const ConfigProvider = defineComponent({
  name: 'MsConfigProvider',
  props: {
    density: { type: String as PropType<ConfigDensity>, default: undefined },
    motion: { type: String as PropType<ConfigMotion>, default: undefined },
    fx: { type: String as PropType<ConfigFx>, default: undefined },
    tone: { type: String as PropType<ConfigTone>, default: undefined },
    size: { type: String as PropType<ConfigSize>, default: undefined },
    locale: { type: String, default: undefined },
    messages: { type: Object as PropType<PartialMessages>, default: undefined },
    tokens: { type: Object as PropType<Record<string, string>>, default: undefined },
    componentDefaults: {
      type: Object as PropType<Record<string, Record<string, unknown>>>,
      default: undefined,
    },
    componentClassNames: { type: Object as PropType<Record<string, string>>, default: undefined },
    as: { type: String, default: 'div' },
  },
  setup(props, { slots }) {
    const parent = inject(CONFIG_KEY, null);
    const merged = computed<ConfigContextValue>(() => ({
      density: props.density ?? parent?.value.density,
      size: props.size ?? parent?.value.size,
      tone: props.tone ?? parent?.value.tone,
      componentDefaults: {
        ...(parent?.value.componentDefaults ?? {}),
        ...(props.componentDefaults ?? {}),
      },
      componentClassNames: {
        ...(parent?.value.componentClassNames ?? {}),
        ...(props.componentClassNames ?? {}),
      },
    }));
    provide(CONFIG_KEY, merged);

    if (props.messages || props.locale) {
      provideMessages(
        computed(() => props.messages),
        computed(() => props.locale),
      );
    }

    return () => {
      const attrs = resolveDataAttrs({
        density: props.density,
        motion: props.motion,
        fx: props.fx,
        tone: props.tone,
      });
      const pack = props.locale ? getLocale(props.locale) : undefined;
      return h(
        props.as,
        {
          class: 'ms-config-provider',
          lang: props.locale,
          dir: pack?.dir,
          style: props.tokens,
          ...attrs,
        },
        slots.default?.(),
      );
    };
  },
});

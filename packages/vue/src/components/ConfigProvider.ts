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
}

const CONFIG_KEY: InjectionKey<ComputedRef<ConfigContextValue>> = Symbol('ms-config');

export function useConfig(): ComputedRef<ConfigContextValue> {
  return inject(
    CONFIG_KEY,
    computed(() => ({})),
  );
}

/** ConfigProvider —— CSS-first 全局设计开关（density / motion / fx / tone / locale / messages）。 */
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
    as: { type: String, default: 'div' },
  },
  setup(props, { slots }) {
    const parent = inject(CONFIG_KEY, null);
    const merged = computed<ConfigContextValue>(() => ({
      density: props.density ?? parent?.value.density,
      size: props.size ?? parent?.value.size,
      tone: props.tone ?? parent?.value.tone,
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
          ...attrs,
        },
        slots.default?.(),
      );
    };
  },
});

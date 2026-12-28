import {
  buildRevealVars,
  MASK_REVEAL_VARIANTS,
  observeReveal,
  type RevealTrigger,
  type RevealVariant,
  splitRevealText,
  TEXT_REVEAL_VARIANTS,
} from '@magic-scope/core';
import {
  type Directive,
  defineComponent,
  h,
  onBeforeUnmount,
  onMounted,
  type PropType,
  ref,
} from 'vue';

export interface RevealDirectiveOptions {
  variant?: RevealVariant | undefined;
  trigger?: RevealTrigger | undefined;
  distance?: number | string | undefined;
  duration?: number | string | undefined;
  delay?: number | string | undefined;
  ease?: string | undefined;
  stagger?: number | string | undefined;
  once?: boolean | undefined;
  amount?: number | undefined;
  margin?: string | undefined;
}

const cleanupMap = new WeakMap<Element, () => void>();

/**
 * Vue 3 `v-reveal` 指令：`v-reveal="'up'"` 或 `v-reveal="{ variant: 'blur', delay: 80 }"`。
 * 复用 `@magic-scope/core` 观察器与 `@magic-scope/styles` 的 `reveal.css`。
 */
export const vReveal: Directive<HTMLElement, RevealVariant | RevealDirectiveOptions | undefined> = {
  mounted(el, binding) {
    const raw = binding.value;
    const opts: RevealDirectiveOptions =
      typeof raw === 'string' ? { variant: raw } : (raw ?? { variant: 'up' });
    const variant = opts.variant ?? 'up';
    el.setAttribute('data-ms-reveal', variant);
    const vars = buildRevealVars(opts);
    for (const [k, v] of Object.entries(vars)) {
      el.style.setProperty(k, v);
    }
    const dispose = observeReveal(el, opts, (inView) => {
      if (inView) el.setAttribute('data-ms-inview', '');
      else el.removeAttribute('data-ms-inview');
    });
    cleanupMap.set(el, dispose);
  },
  unmounted(el) {
    cleanupMap.get(el)?.();
    cleanupMap.delete(el);
  },
};

/** Reveal —— 进场 / 滚动特效包裹组件（29 种变体 × 3 种触发，与 React 版完全对齐）。 */
export const Reveal = defineComponent({
  name: 'MsReveal',
  props: {
    variant: { type: String as PropType<RevealVariant>, default: 'up' },
    trigger: { type: String as PropType<RevealTrigger>, default: 'view' },
    as: { type: String, default: 'div' },
    distance: { type: [Number, String], default: undefined },
    duration: { type: [Number, String], default: undefined },
    delay: { type: [Number, String], default: undefined },
    ease: { type: String, default: undefined },
    stagger: { type: [Number, String], default: undefined },
    once: { type: Boolean, default: true },
    amount: { type: Number, default: 0.2 },
    margin: { type: String, default: '0px' },
    text: { type: String, default: undefined },
  },
  emits: ['reveal'],
  setup(props, { slots, emit }) {
    const elRef = ref<HTMLElement | null>(null);
    const inView = ref(false);
    let stop: (() => void) | undefined;

    onMounted(() => {
      if (!elRef.value) return;
      stop = observeReveal(
        elRef.value,
        {
          trigger: props.trigger,
          once: props.once,
          amount: props.amount,
          margin: props.margin,
        },
        (visible) => {
          inView.value = visible;
          if (visible) emit('reveal');
        },
      );
    });
    onBeforeUnmount(() => stop?.());

    return () => {
      const active = props.trigger === 'scrub' ? false : inView.value;
      const vars = buildRevealVars({
        distance: props.distance,
        duration: props.duration,
        delay: props.delay,
        ease: props.ease,
        stagger: props.stagger,
      });
      const baseProps: Record<string, unknown> = {
        ref: elRef,
        style: vars,
        'data-ms-reveal': props.variant,
        ...(active ? { 'data-ms-inview': '' } : {}),
      };

      if (MASK_REVEAL_VARIANTS.has(props.variant)) {
        return h(props.as, baseProps, [
          h('span', { 'data-ms-reveal-inner': '' }, slots.default?.()),
        ]);
      }

      if (TEXT_REVEAL_VARIANTS.has(props.variant) && props.text) {
        const units = splitRevealText(props.text, props.variant);
        return h(
          props.as,
          { ...baseProps, 'aria-label': props.text },
          units.map((u, i) =>
            h(
              'span',
              {
                key: i,
                'data-ms-reveal-line': '',
                'aria-hidden': 'true',
                style: { '--i': i },
                ...(active ? { 'data-ms-inview': '' } : {}),
              },
              [h('span', { 'data-ms-reveal-inner': '' }, u === ' ' ? '\u00a0' : u)],
            ),
          ),
        );
      }

      return h(props.as, baseProps, slots.default?.());
    };
  },
});

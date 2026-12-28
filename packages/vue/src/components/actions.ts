import { cx } from '@magic-scope/core';
import { defineComponent, h, onBeforeUnmount, type PropType, ref } from 'vue';
import { useMessages } from '../i18n';

export type ButtonVariant = 'solid' | 'soft' | 'outline' | 'ghost' | 'link';
export type ButtonTone = 'primary' | 'accent' | 'success' | 'warning' | 'danger' | 'info';
export type ButtonSize = 'sm' | 'md' | 'lg';
export type ButtonShape = 'default' | 'pill' | 'square';
export type ButtonGlow = 'auto' | 'off' | 'hover' | 'always';

/** Button —— 主操作按钮（Vue 3 版本，与 React 版共用同一套样式与 tone resolver）。 */
export const Button = defineComponent({
  name: 'MsButton',
  props: {
    variant: { type: String as PropType<ButtonVariant>, default: 'solid' },
    tone: { type: String as PropType<ButtonTone>, default: 'primary' },
    size: { type: String as PropType<ButtonSize>, default: 'md' },
    shape: { type: String as PropType<ButtonShape>, default: 'default' },
    loading: { type: Boolean, default: false },
    iconOnly: { type: Boolean, default: false },
    fullWidth: { type: Boolean, default: false },
    glow: { type: String as PropType<ButtonGlow>, default: 'auto' },
    ripple: { type: Boolean, default: true },
    shine: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    type: { type: String as PropType<'button' | 'submit' | 'reset'>, default: 'button' },
  },
  setup(props, { slots, attrs }) {
    return () => {
      const classes = cx(
        'ms-button',
        `ms-button--${props.variant}`,
        `ms-button--${props.size}`,
        `ms-tone-${props.tone}`,
        props.shape !== 'default' && `ms-button--${props.shape}`,
        props.iconOnly && 'ms-button--icon-only',
        props.fullWidth && 'ms-button--full',
        props.loading && 'ms-button--loading',
        props.glow !== 'auto' && `ms-button--glow-${props.glow}`,
        props.ripple && props.variant !== 'link' && 'ms-button--ripple',
        props.shine && 'ms-button--shine',
      );
      return h(
        'button',
        {
          ...attrs,
          type: props.type,
          disabled: props.disabled || props.loading,
          'aria-busy': props.loading || undefined,
          class: [classes, attrs.class],
          onPointerdown: (e: PointerEvent) => {
            if (!props.ripple || props.variant === 'link' || props.disabled || props.loading)
              return;
            const el = e.currentTarget as HTMLElement | null;
            if (!el) return;
            const rect = el.getBoundingClientRect();
            el.style.setProperty('--ms-rx', `${(e.clientX - rect.left).toFixed(0)}px`);
            el.style.setProperty('--ms-ry', `${(e.clientY - rect.top).toFixed(0)}px`);
            delete el.dataset.msRippling;
            void el.offsetWidth;
            el.dataset.msRippling = '';
          },
        },
        [
          props.loading ? h('span', { class: 'ms-button__spinner', 'aria-hidden': 'true' }) : null,
          h('span', { class: 'ms-button__content' }, [
            slots.leftIcon
              ? h('span', { class: 'ms-button__icon', 'aria-hidden': 'true' }, slots.leftIcon())
              : null,
            slots.default ? h('span', { class: 'ms-button__label' }, slots.default()) : null,
            slots.rightIcon
              ? h('span', { class: 'ms-button__icon', 'aria-hidden': 'true' }, slots.rightIcon())
              : null,
          ]),
        ],
      );
    };
  },
});

/** ButtonGroup —— 按钮组，支持吸附合并边界与圆角。 */
export const ButtonGroup = defineComponent({
  name: 'MsButtonGroup',
  props: {
    orientation: { type: String as PropType<'horizontal' | 'vertical'>, default: 'horizontal' },
    attached: { type: Boolean, default: true },
  },
  setup(props, { slots, attrs }) {
    return () =>
      h(
        'div',
        {
          ...attrs,
          role: 'group',
          class: [
            cx(
              'ms-button-group',
              `ms-button-group--${props.orientation}`,
              props.attached && 'ms-button-group--attached',
            ),
            attrs.class,
          ],
        },
        slots.default?.(),
      );
  },
});

/** CopyButton —— 一键复制按钮，内置剪贴板回退与成功态回弹。 */
export const CopyButton = defineComponent({
  name: 'MsCopyButton',
  props: {
    value: { type: String, required: true },
    tone: { type: String as PropType<ButtonTone>, default: 'primary' },
    variant: { type: String as PropType<ButtonVariant>, default: 'outline' },
    size: { type: String as PropType<ButtonSize>, default: 'sm' },
    timeout: { type: Number, default: 1800 },
    disabled: { type: Boolean, default: false },
  },
  emits: ['copy'],
  setup(props, { slots, emit, attrs }) {
    const t = useMessages();
    const copied = ref(false);
    let timer: ReturnType<typeof setTimeout> | undefined;

    onBeforeUnmount(() => {
      if (timer) clearTimeout(timer);
    });

    const handleCopy = async () => {
      if (props.disabled) return;
      try {
        if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(props.value);
        }
        copied.value = true;
        emit('copy', props.value);
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => {
          copied.value = false;
        }, props.timeout);
      } catch {
        // 剪贴板权限受限时静默降级
      }
    };

    return () =>
      h(
        Button,
        {
          ...attrs,
          variant: props.variant,
          tone: copied.value ? 'success' : props.tone,
          size: props.size,
          disabled: props.disabled,
          class: ['ms-copy-button', attrs.class],
          'aria-label': copied.value ? t('typography.copied') : t('typography.copy'),
          onClick: handleCopy,
        },
        {
          default: () =>
            h('span', { class: 'ms-copy-button__content' }, [
              copied.value
                ? (slots.copied?.() ?? `✓ ${t('typography.copied')}`)
                : (slots.default?.() ?? t('typography.copy')),
            ]),
        },
      );
  },
});

/** Toggle —— 双态按压切换按钮（支持 `v-model` / `aria-pressed`）。 */
export const Toggle = defineComponent({
  name: 'MsToggle',
  props: {
    modelValue: { type: Boolean, default: undefined },
    defaultPressed: { type: Boolean, default: false },
    variant: { type: String as PropType<'soft' | 'outline' | 'ghost' | 'solid'>, default: 'soft' },
    tone: { type: String as PropType<ButtonTone>, default: 'primary' },
    size: { type: String as PropType<ButtonSize>, default: 'md' },
    shape: { type: String as PropType<ButtonShape>, default: 'default' },
    iconOnly: { type: Boolean, default: false },
    glow: { type: [Boolean, String] as PropType<boolean | ButtonGlow>, default: 'auto' },
    disabled: { type: Boolean, default: false },
  },
  emits: ['update:modelValue', 'change'],
  setup(props, { slots, emit, attrs }) {
    const internal = ref(props.defaultPressed);
    const isPressed = () => (props.modelValue !== undefined ? props.modelValue : internal.value);

    const onClick = () => {
      if (props.disabled) return;
      const next = !isPressed();
      if (props.modelValue === undefined) internal.value = next;
      emit('update:modelValue', next);
      emit('change', next);
    };

    return () => {
      const pressed = isPressed();
      return h(
        'button',
        {
          ...attrs,
          type: 'button',
          disabled: props.disabled,
          'aria-pressed': pressed,
          class: [
            cx(
              'ms-toggle',
              `ms-toggle--${props.variant}`,
              `ms-toggle--${props.size}`,
              `ms-tone-${props.tone}`,
              props.shape !== 'default' && `ms-toggle--${props.shape}`,
              props.iconOnly && 'ms-toggle--icon-only',
              props.glow === true && 'ms-toggle--glow',
              typeof props.glow === 'string' &&
                props.glow !== 'auto' &&
                `ms-toggle--glow-${props.glow}`,
              pressed && 'ms-toggle--pressed',
            ),
            attrs.class,
          ],
          onClick,
        },
        [
          h('span', { class: 'ms-toggle__content' }, [
            h('span', { class: 'ms-toggle__label' }, slots.default?.()),
          ]),
        ],
      );
    };
  },
});

export type LinkTone = 'primary' | 'accent' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';

/** Link —— 语义超链接（支持外链标识、下划线策略、tone 着色与禁用态）。 */
export const Link = defineComponent({
  name: 'MsLink',
  props: {
    href: { type: String, default: undefined },
    tone: { type: String as PropType<LinkTone>, default: 'primary' },
    size: { type: String as PropType<'xs' | 'sm' | 'base' | 'lg' | 'xl'>, default: 'base' },
    underline: { type: String as PropType<'auto' | 'hover' | 'always' | 'none'>, default: 'hover' },
    external: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
  },
  setup(props, { slots, attrs }) {
    const t = useMessages();
    return () =>
      h(
        'a',
        {
          ...attrs,
          href: props.disabled ? undefined : props.href,
          target: props.external ? '_blank' : attrs.target,
          rel: props.external ? 'noopener noreferrer' : attrs.rel,
          'aria-disabled': props.disabled ? 'true' : undefined,
          class: [
            cx(
              'ms-link',
              `ms-link--size-${props.size}`,
              `ms-link--underline-${props.underline}`,
              props.tone !== 'neutral' && 'ms-link--toned',
              `ms-tone-${props.tone}`,
              props.external && 'ms-link--external',
              props.disabled && 'ms-link--disabled',
            ),
            attrs.class,
          ],
        },
        [
          h('span', { class: 'ms-link__label' }, slots.default?.()),
          props.external
            ? h('span', { class: 'ms-link__external', 'aria-hidden': 'true' }, '↗')
            : null,
          props.external ? h('span', { class: 'ms-link__sr-only' }, t('link.newWindow')) : null,
        ],
      );
  },
});

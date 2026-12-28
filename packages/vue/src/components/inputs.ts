import {
  clamp,
  clampNumber,
  createSelectMachine,
  cx,
  formatNumber,
  nextId,
  parseNumber,
  type SelectOptionConfig,
  stepNumber,
  togglePopoverSafe,
} from '@magic-scope/core';
import {
  type ComputedRef,
  computed,
  defineComponent,
  h,
  type InjectionKey,
  inject,
  onBeforeUnmount,
  onMounted,
  type PropType,
  provide,
  ref,
  watch,
} from 'vue';
import { useCoreStore } from '../composables/useCoreStore';
import { useMessages } from '../i18n';

export type InputTone = 'primary' | 'accent' | 'success' | 'warning' | 'danger' | 'info';
export type ControlSize = 'sm' | 'md' | 'lg';

/** Input —— 文本输入框（支持 `v-model`、清除钮、密码显隐、字数统计、前/后缀与外部拼接段）。 */
export const Input = defineComponent({
  name: 'MsInput',
  props: {
    modelValue: { type: String, default: undefined },
    defaultValue: { type: String, default: '' },
    type: { type: String, default: 'text' },
    placeholder: { type: String, default: undefined },
    size: { type: String as PropType<ControlSize>, default: 'md' },
    tone: { type: String as PropType<InputTone>, default: 'primary' },
    invalid: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    readonly: { type: Boolean, default: false },
    clearable: { type: Boolean, default: false },
    passwordToggle: { type: Boolean, default: false },
    maxLength: { type: Number, default: undefined },
    showCount: { type: Boolean, default: false },
    addonBefore: { type: String, default: undefined },
    addonAfter: { type: String, default: undefined },
  },
  emits: ['update:modelValue', 'input', 'clear'],
  setup(props, { slots, emit, attrs }) {
    const t = useMessages();
    const internal = ref(props.defaultValue);
    const revealed = ref(false);
    const current = () => (props.modelValue !== undefined ? props.modelValue : internal.value);

    const setValue = (val: string) => {
      if (props.modelValue === undefined) internal.value = val;
      emit('update:modelValue', val);
      emit('input', val);
    };

    return () => {
      const val = current();
      const inputType =
        props.passwordToggle && props.type === 'password'
          ? revealed.value
            ? 'text'
            : 'password'
          : props.type;
      const box = h(
        'div',
        {
          class: [
            cx(
              'ms-input',
              `ms-input--${props.size}`,
              `ms-tone-${props.invalid ? 'danger' : props.tone}`,
              props.invalid && 'ms-input--invalid',
              props.disabled && 'ms-input--disabled',
            ),
            !props.addonBefore && !props.addonAfter && attrs.class,
          ],
        },
        [
          slots.prefix ? h('span', { class: 'ms-input__prefix' }, slots.prefix()) : null,
          h('input', {
            ...attrs,
            class: 'ms-input__field',
            type: inputType,
            value: val,
            placeholder: props.placeholder,
            disabled: props.disabled,
            readonly: props.readonly,
            maxlength: props.maxLength,
            'aria-invalid': props.invalid || undefined,
            onInput: (e: Event) => setValue((e.target as HTMLInputElement).value),
          }),
          props.clearable && val.length > 0 && !props.disabled && !props.readonly
            ? h(
                'button',
                {
                  type: 'button',
                  class: 'ms-input__action',
                  'aria-label': t('input.clear'),
                  onClick: () => {
                    setValue('');
                    emit('clear');
                  },
                },
                '×',
              )
            : null,
          props.passwordToggle && props.type === 'password'
            ? h(
                'button',
                {
                  type: 'button',
                  class: 'ms-input__action',
                  'aria-label': revealed.value
                    ? t('input.password.hide')
                    : t('input.password.show'),
                  onClick: () => {
                    revealed.value = !revealed.value;
                  },
                },
                revealed.value ? '◉' : '◎',
              )
            : null,
          props.showCount
            ? h(
                'span',
                { class: 'ms-input__count' },
                props.maxLength !== undefined
                  ? `${val.length}/${props.maxLength}`
                  : String(val.length),
              )
            : null,
          slots.suffix ? h('span', { class: 'ms-input__suffix' }, slots.suffix()) : null,
        ],
      );

      if (props.addonBefore || props.addonAfter || slots.addonBefore || slots.addonAfter) {
        return h(
          'div',
          {
            class: [
              cx('ms-input-group', props.disabled && 'ms-input-group--disabled'),
              attrs.class,
            ],
          },
          [
            props.addonBefore || slots.addonBefore
              ? h('span', { class: 'ms-input__addon' }, slots.addonBefore?.() ?? props.addonBefore)
              : null,
            box,
            props.addonAfter || slots.addonAfter
              ? h('span', { class: 'ms-input__addon' }, slots.addonAfter?.() ?? props.addonAfter)
              : null,
          ],
        );
      }
      return box;
    };
  },
});

/** Textarea —— 多行文本域（支持 `v-model`、字数统计与错误态）。 */
export const Textarea = defineComponent({
  name: 'MsTextarea',
  props: {
    modelValue: { type: String, default: undefined },
    defaultValue: { type: String, default: '' },
    rows: { type: Number, default: 3 },
    placeholder: { type: String, default: undefined },
    tone: { type: String as PropType<InputTone>, default: 'primary' },
    invalid: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    maxLength: { type: Number, default: undefined },
    showCount: { type: Boolean, default: false },
  },
  emits: ['update:modelValue', 'input'],
  setup(props, { slots, emit, attrs }) {
    const internal = ref(props.defaultValue);
    const current = () => (props.modelValue !== undefined ? props.modelValue : internal.value);
    return () => {
      const val = current();
      return h(
        'div',
        {
          class: [
            cx('ms-textarea-wrap', `ms-tone-${props.invalid ? 'danger' : props.tone}`),
            attrs.class,
          ],
        },
        [
          h('textarea', {
            ...attrs,
            class: cx('ms-textarea', props.invalid && 'ms-textarea--invalid'),
            rows: props.rows,
            value: val,
            placeholder: props.placeholder,
            disabled: props.disabled,
            maxlength: props.maxLength,
            'aria-invalid': props.invalid || undefined,
            onInput: (e: Event) => {
              const next = (e.target as HTMLTextAreaElement).value;
              if (props.modelValue === undefined) internal.value = next;
              emit('update:modelValue', next);
              emit('input', next);
            },
          }),
          props.showCount || slots.footer
            ? h('div', { class: 'ms-textarea__footer' }, [
                h('div', { class: 'ms-textarea__footer-start' }, slots.footer?.()),
                props.showCount
                  ? h(
                      'span',
                      { class: 'ms-input__count' },
                      props.maxLength !== undefined
                        ? `${val.length}/${props.maxLength}`
                        : String(val.length),
                    )
                  : null,
              ])
            : null,
        ],
      );
    };
  },
});

/** Switch —— 开关控件（支持 `v-model`、loading 旋转态与轨道内图标）。 */
export const Switch = defineComponent({
  name: 'MsSwitch',
  props: {
    modelValue: { type: Boolean, default: undefined },
    defaultChecked: { type: Boolean, default: false },
    size: { type: String as PropType<ControlSize>, default: 'md' },
    tone: { type: String as PropType<InputTone>, default: 'primary' },
    loading: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    label: { type: String, default: undefined },
  },
  emits: ['update:modelValue', 'change'],
  setup(props, { slots, emit, attrs }) {
    const internal = ref(props.defaultChecked);
    const isChecked = () => (props.modelValue !== undefined ? props.modelValue : internal.value);
    return () => {
      const checked = isChecked();
      return h(
        'label',
        {
          ...attrs,
          class: [
            cx(
              'ms-switch',
              `ms-switch--${props.size}`,
              `ms-tone-${props.tone}`,
              props.loading && 'ms-switch--loading',
            ),
            attrs.class,
          ],
        },
        [
          h('input', {
            type: 'checkbox',
            role: 'switch',
            class: 'ms-switch__input',
            checked,
            disabled: props.disabled || props.loading,
            'aria-checked': checked,
            onChange: (e: Event) => {
              const next = (e.target as HTMLInputElement).checked;
              if (props.modelValue === undefined) internal.value = next;
              emit('update:modelValue', next);
              emit('change', next);
            },
          }),
          h('span', { class: 'ms-switch__track' }, [
            slots.onIcon
              ? h(
                  'span',
                  { class: 'ms-switch__icon ms-switch__icon--on', 'aria-hidden': 'true' },
                  slots.onIcon(),
                )
              : null,
            slots.offIcon
              ? h(
                  'span',
                  { class: 'ms-switch__icon ms-switch__icon--off', 'aria-hidden': 'true' },
                  slots.offIcon(),
                )
              : null,
            h('span', { class: 'ms-switch__thumb' }, [
              props.loading
                ? h('span', { class: 'ms-switch__spinner', 'aria-hidden': 'true' })
                : null,
            ]),
          ]),
          props.label || slots.default
            ? h('span', { class: 'ms-switch__label' }, slots.default?.() ?? props.label)
            : null,
        ],
      );
    };
  },
});

// —— Checkbox & CheckboxGroup ——
interface CheckboxGroupCtx {
  value: ComputedRef<string[]>;
  disabled: ComputedRef<boolean>;
  tone: ComputedRef<InputTone>;
  size: ComputedRef<ControlSize>;
  toggle: (val: string) => void;
}
const CHECKBOX_GROUP_KEY: InjectionKey<CheckboxGroupCtx> = Symbol('ms-checkbox-group');

export const CheckboxGroup = defineComponent({
  name: 'MsCheckboxGroup',
  props: {
    modelValue: { type: Array as PropType<string[]>, default: () => [] },
    orientation: { type: String as PropType<'vertical' | 'horizontal'>, default: 'vertical' },
    tone: { type: String as PropType<InputTone>, default: 'primary' },
    size: { type: String as PropType<ControlSize>, default: 'md' },
    disabled: { type: Boolean, default: false },
  },
  emits: ['update:modelValue', 'change'],
  setup(props, { slots, emit, attrs }) {
    provide(CHECKBOX_GROUP_KEY, {
      value: computed(() => props.modelValue),
      disabled: computed(() => props.disabled),
      tone: computed(() => props.tone),
      size: computed(() => props.size),
      toggle: (val: string) => {
        const next = props.modelValue.includes(val)
          ? props.modelValue.filter((v) => v !== val)
          : [...props.modelValue, val];
        emit('update:modelValue', next);
        emit('change', next);
      },
    });
    return () =>
      h(
        'div',
        {
          ...attrs,
          role: 'group',
          class: [cx('ms-checkbox-group', `ms-checkbox-group--${props.orientation}`), attrs.class],
        },
        slots.default?.(),
      );
  },
});

export const Checkbox = defineComponent({
  name: 'MsCheckbox',
  props: {
    modelValue: { type: Boolean, default: undefined },
    defaultChecked: { type: Boolean, default: false },
    value: { type: String, default: undefined },
    indeterminate: { type: Boolean, default: false },
    size: { type: String as PropType<ControlSize>, default: undefined },
    tone: { type: String as PropType<InputTone>, default: undefined },
    disabled: { type: Boolean, default: false },
    label: { type: String, default: undefined },
    description: { type: String, default: undefined },
  },
  emits: ['update:modelValue', 'change'],
  setup(props, { slots, emit, attrs }) {
    const group = inject(CHECKBOX_GROUP_KEY, null);
    const internal = ref(props.defaultChecked);
    const inputRef = ref<HTMLInputElement | null>(null);

    const syncIndeterminate = () => {
      if (inputRef.value) inputRef.value.indeterminate = props.indeterminate;
    };
    onMounted(syncIndeterminate);
    watch(() => props.indeterminate, syncIndeterminate);

    return () => {
      const checked =
        group && props.value !== undefined
          ? group.value.value.includes(props.value)
          : props.modelValue !== undefined
            ? props.modelValue
            : internal.value;
      const disabled = props.disabled || Boolean(group?.disabled.value);
      const tone = props.tone ?? group?.tone.value ?? 'primary';
      const size = props.size ?? group?.size.value ?? 'md';

      return h(
        'label',
        {
          ...attrs,
          class: [cx('ms-checkbox', `ms-checkbox--${size}`, `ms-tone-${tone}`), attrs.class],
        },
        [
          h('input', {
            ref: inputRef,
            type: 'checkbox',
            class: 'ms-checkbox__input',
            checked,
            disabled,
            'aria-checked': props.indeterminate ? 'mixed' : checked,
            onChange: (e: Event) => {
              if (group && props.value !== undefined) {
                group.toggle(props.value);
                return;
              }
              const next = (e.target as HTMLInputElement).checked;
              if (props.modelValue === undefined) internal.value = next;
              emit('update:modelValue', next);
              emit('change', next);
            },
          }),
          h('span', { class: 'ms-checkbox__box', 'aria-hidden': 'true' }),
          props.label || props.description || slots.default
            ? h('span', { class: 'ms-checkbox__content' }, [
                h('span', { class: 'ms-checkbox__label' }, slots.default?.() ?? props.label),
                props.description
                  ? h('span', { class: 'ms-checkbox__description' }, props.description)
                  : null,
              ])
            : null,
        ],
      );
    };
  },
});

// —— Radio & RadioGroup ——
interface RadioGroupCtx {
  name: string;
  value: ComputedRef<string | undefined>;
  disabled: ComputedRef<boolean>;
  tone: ComputedRef<InputTone>;
  size: ComputedRef<ControlSize>;
  variant: ComputedRef<'default' | 'card'>;
  select: (val: string) => void;
}
const RADIO_GROUP_KEY: InjectionKey<RadioGroupCtx> = Symbol('ms-radio-group');

export const RadioGroup = defineComponent({
  name: 'MsRadioGroup',
  props: {
    modelValue: { type: String, default: undefined },
    defaultValue: { type: String, default: undefined },
    name: { type: String, default: undefined },
    orientation: { type: String as PropType<'vertical' | 'horizontal'>, default: 'vertical' },
    variant: { type: String as PropType<'default' | 'card'>, default: 'default' },
    tone: { type: String as PropType<InputTone>, default: 'primary' },
    size: { type: String as PropType<ControlSize>, default: 'md' },
    disabled: { type: Boolean, default: false },
  },
  emits: ['update:modelValue', 'change'],
  setup(props, { slots, emit, attrs }) {
    const internal = ref(props.defaultValue);
    const groupName = props.name ?? nextId('ms-radio');
    provide(RADIO_GROUP_KEY, {
      name: groupName,
      value: computed(() => (props.modelValue !== undefined ? props.modelValue : internal.value)),
      disabled: computed(() => props.disabled),
      tone: computed(() => props.tone),
      size: computed(() => props.size),
      variant: computed(() => props.variant),
      select: (val: string) => {
        if (props.modelValue === undefined) internal.value = val;
        emit('update:modelValue', val);
        emit('change', val);
      },
    });
    return () =>
      h(
        'div',
        {
          ...attrs,
          role: 'radiogroup',
          class: [
            cx(
              'ms-radio-group',
              `ms-radio-group--${props.orientation}`,
              props.variant === 'card' && 'ms-radio-group--card',
            ),
            attrs.class,
          ],
        },
        slots.default?.(),
      );
  },
});

export const Radio = defineComponent({
  name: 'MsRadio',
  props: {
    value: { type: String, required: true },
    label: { type: String, default: undefined },
    disabled: { type: Boolean, default: false },
  },
  setup(props, { slots, attrs }) {
    const group = inject(RADIO_GROUP_KEY, null);
    return () => {
      const checked = group?.value.value === props.value;
      const disabled = props.disabled || Boolean(group?.disabled.value);
      const tone = group?.tone.value ?? 'primary';
      const size = group?.size.value ?? 'md';
      const isCard = group?.variant.value === 'card';
      return h(
        'label',
        {
          ...attrs,
          class: [
            cx('ms-radio', `ms-radio--${size}`, `ms-tone-${tone}`, isCard && 'ms-radio--card'),
            attrs.class,
          ],
        },
        [
          h('input', {
            type: 'radio',
            class: 'ms-radio__input',
            name: group?.name,
            value: props.value,
            checked,
            disabled,
            onChange: () => group?.select(props.value),
          }),
          h('span', { class: 'ms-radio__control', 'aria-hidden': 'true' }),
          h('span', { class: 'ms-radio__label' }, slots.default?.() ?? props.label ?? props.value),
        ],
      );
    };
  },
});

/** Slider —— 滑动条（支持刻度、跟随气泡与 `v-model`）。 */
export const Slider = defineComponent({
  name: 'MsSlider',
  props: {
    modelValue: { type: Number, default: undefined },
    defaultValue: { type: Number, default: 50 },
    min: { type: Number, default: 0 },
    max: { type: Number, default: 100 },
    step: { type: Number, default: 1 },
    size: { type: String as PropType<ControlSize>, default: 'md' },
    tone: { type: String as PropType<InputTone>, default: 'primary' },
    showValue: { type: Boolean, default: false },
    showTooltip: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
  },
  emits: ['update:modelValue', 'change'],
  setup(props, { emit, attrs }) {
    const internal = ref(props.defaultValue);
    const active = ref(false);
    const current = () =>
      clamp(
        props.modelValue !== undefined ? props.modelValue : internal.value,
        props.min,
        props.max,
      );
    return () => {
      const val = current();
      const pct = props.max > props.min ? ((val - props.min) / (props.max - props.min)) * 100 : 0;
      return h(
        'div',
        {
          ...attrs,
          class: [
            cx('ms-slider', `ms-slider--${props.size}`, `ms-tone-${props.tone}`),
            attrs.class,
          ],
          style: { '--ms-slider-pct': `${pct}%` },
        },
        [
          h('div', { class: 'ms-slider__track-wrap' }, [
            h('input', {
              type: 'range',
              class: 'ms-slider__input',
              min: props.min,
              max: props.max,
              step: props.step,
              value: val,
              disabled: props.disabled,
              onPointerdown: () => {
                active.value = true;
              },
              onPointerup: () => {
                active.value = false;
              },
              onBlur: () => {
                active.value = false;
              },
              onInput: (e: Event) => {
                const next = Number((e.target as HTMLInputElement).value);
                if (props.modelValue === undefined) internal.value = next;
                emit('update:modelValue', next);
                emit('change', next);
              },
            }),
            props.showTooltip
              ? h(
                  'span',
                  { class: 'ms-slider__tooltip', 'data-visible': active.value ? '' : undefined },
                  String(val),
                )
              : null,
          ]),
          props.showValue ? h('output', { class: 'ms-slider__value' }, String(val)) : null,
        ],
      );
    };
  },
});

/** NumberInput —— 数字步进输入（由 `@magic-scope/core` stepNumber/clampNumber 驱动，零浮点尾差）。 */
export const NumberInput = defineComponent({
  name: 'MsNumberInput',
  props: {
    modelValue: { type: Number, default: undefined },
    defaultValue: { type: Number, default: 0 },
    min: { type: Number, default: undefined },
    max: { type: Number, default: undefined },
    step: { type: Number, default: 1 },
    precision: { type: Number, default: undefined },
    size: { type: String as PropType<ControlSize>, default: 'md' },
    tone: { type: String as PropType<InputTone>, default: 'primary' },
    invalid: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
  },
  emits: ['update:modelValue', 'change'],
  setup(props, { emit, attrs }) {
    const t = useMessages();
    const internal = ref<number | undefined>(props.defaultValue);
    const current = () => (props.modelValue !== undefined ? props.modelValue : internal.value);
    const draft = ref(formatNumber(current(), props.precision));

    watch(
      () => props.modelValue,
      (v) => {
        if (v !== undefined) draft.value = formatNumber(v, props.precision);
      },
    );

    const commit = (next: number) => {
      const clamped = clampNumber(next, {
        min: props.min,
        max: props.max,
        precision: props.precision,
      });
      if (props.modelValue === undefined) internal.value = clamped;
      draft.value = formatNumber(clamped, props.precision);
      emit('update:modelValue', clamped);
      emit('change', clamped);
    };

    const stepBy = (dir: 1 | -1) => {
      if (props.disabled) return;
      commit(
        stepNumber(current(), dir, {
          step: props.step,
          min: props.min,
          max: props.max,
          precision: props.precision,
        }),
      );
    };

    return () =>
      h(
        'div',
        {
          ...attrs,
          class: [
            cx(
              'ms-number-input',
              `ms-number-input--${props.size}`,
              `ms-tone-${props.invalid ? 'danger' : props.tone}`,
              props.invalid && 'ms-number-input--invalid',
              props.disabled && 'ms-number-input--disabled',
            ),
            attrs.class,
          ],
        },
        [
          h(
            'button',
            {
              type: 'button',
              class: 'ms-number-input__step ms-number-input__step--dec',
              disabled:
                props.disabled || (props.min !== undefined && (current() ?? 0) <= props.min),
              'aria-label': t('numberInput.decrement'),
              onClick: () => stepBy(-1),
            },
            '−',
          ),
          h('input', {
            type: 'text',
            inputmode: 'decimal',
            role: 'spinbutton',
            class: 'ms-number-input__field',
            value: draft.value,
            disabled: props.disabled,
            'aria-valuenow': current(),
            'aria-valuemin': props.min,
            'aria-valuemax': props.max,
            onInput: (e: Event) => {
              const raw = (e.target as HTMLInputElement).value;
              draft.value = raw;
              const parsed = parseNumber(raw);
              if (parsed !== undefined) {
                if (props.modelValue === undefined) internal.value = parsed;
                emit('update:modelValue', parsed);
              }
            },
            onBlur: () => {
              const parsed = parseNumber(draft.value);
              if (parsed !== undefined) commit(parsed);
              else draft.value = formatNumber(current(), props.precision);
            },
            onKeydown: (e: KeyboardEvent) => {
              if (e.key === 'ArrowUp') {
                e.preventDefault();
                stepBy(1);
              } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                stepBy(-1);
              }
            },
          }),
          h(
            'button',
            {
              type: 'button',
              class: 'ms-number-input__step ms-number-input__step--inc',
              disabled:
                props.disabled || (props.max !== undefined && (current() ?? 0) >= props.max),
              'aria-label': t('numberInput.increment'),
              onClick: () => stepBy(1),
            },
            '+',
          ),
        ],
      );
  },
});

/** Select —— 无头状态机驱动下拉选择器（由 `@magic-scope/core` createSelectMachine 驱动）。 */
export const Select = defineComponent({
  name: 'MsSelect',
  props: {
    modelValue: { type: String, default: undefined },
    defaultValue: { type: String, default: undefined },
    options: { type: Array as PropType<SelectOptionConfig[]>, required: true },
    placeholder: { type: String, default: undefined },
    size: { type: String as PropType<ControlSize>, default: 'md' },
    tone: { type: String as PropType<InputTone>, default: 'primary' },
    clearable: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
  },
  emits: ['update:modelValue', 'change'],
  setup(props, { emit, attrs }) {
    const t = useMessages();
    const idBase = nextId('ms-select');
    const anchorName = `--${idBase}`;
    const triggerRef = ref<HTMLButtonElement | null>(null);
    const listRef = ref<HTMLDivElement | null>(null);

    const machine = createSelectMachine({
      options: props.options,
      value: props.modelValue,
      defaultValue: props.defaultValue,
      idBase,
      onChange: (val) => {
        emit('update:modelValue', val);
        emit('change', val);
      },
    });
    const state = useCoreStore(machine);

    watch(
      () => [props.options, props.modelValue] as const,
      ([options, value]) => machine.updateConfig({ options, value }),
    );

    watch(
      () => state.value.open,
      (open) => {
        togglePopoverSafe(listRef.value, open);
        if (open) requestAnimationFrame(() => listRef.value?.focus());
      },
    );

    const onDocClick = (e: MouseEvent) => {
      if (!state.value.open) return;
      const target = e.target as Node;
      if (triggerRef.value?.contains(target) || listRef.value?.contains(target)) return;
      machine.setOpen(false);
    };
    onMounted(() => document.addEventListener('pointerdown', onDocClick));
    onBeforeUnmount(() => document.removeEventListener('pointerdown', onDocClick));

    return () => {
      const s = state.value;
      const triggerProps = machine.getTriggerProps();
      const listProps = machine.getListboxProps();
      return h(
        'div',
        {
          ...attrs,
          class: [cx(`ms-tone-${props.tone}`), attrs.class],
          style: { position: 'relative' },
        },
        [
          h(
            'button',
            {
              ref: triggerRef,
              type: 'button',
              ...triggerProps,
              disabled: props.disabled,
              'data-placeholder': !s.selectedOption ? '' : undefined,
              class: cx('ms-select', `ms-select--${props.size}`, s.open && 'ms-select--open'),
              style: { anchorName },
              onClick: () => !props.disabled && machine.toggle(),
              onKeydown: (e: KeyboardEvent) => {
                const intent = machine.onTriggerKeyDown(e.key);
                if (intent.handled) e.preventDefault();
              },
            },
            [
              h(
                'span',
                { class: 'ms-select__value' },
                s.selectedOption?.label ?? props.placeholder ?? t('select.placeholder'),
              ),
              props.clearable && s.selectedOption && !props.disabled
                ? h(
                    'span',
                    {
                      role: 'button',
                      tabindex: -1,
                      class: 'ms-select__clear',
                      'aria-label': t('input.clear'),
                      onClick: (e: MouseEvent) => {
                        e.stopPropagation();
                        machine.clear();
                      },
                    },
                    '×',
                  )
                : null,
              h('span', { class: 'ms-select__arrow', 'aria-hidden': 'true' }, '▾'),
            ],
          ),
          h(
            'div',
            {
              ref: listRef,
              ...listProps,
              popover: 'manual',
              class: cx(
                'ms-select__list',
                `ms-select__list--${props.size}`,
                `ms-tone-${props.tone}`,
              ),
              style: { positionAnchor: anchorName },
              onKeydown: (e: KeyboardEvent) => {
                const intent = machine.onListKeyDown(e.key);
                if (intent.handled) e.preventDefault();
                if (intent.focusTrigger) triggerRef.value?.focus();
              },
            },
            props.options.length === 0
              ? [h('div', { class: 'ms-select__status' }, t('select.empty'))]
              : props.options.map((opt, idx) => {
                  const op = machine.getOptionProps(opt, idx);
                  return h(
                    'div',
                    {
                      key: opt.value,
                      ...op,
                      class: cx(
                        'ms-select__option',
                        op['aria-selected'] && 'ms-select__option--selected',
                        opt.disabled && 'ms-select__option--disabled',
                      ),
                      onMouseenter: () => !opt.disabled && machine.setActiveIndex(idx),
                      onClick: () => {
                        if (!opt.disabled) {
                          machine.select(opt.value);
                          triggerRef.value?.focus();
                        }
                      },
                    },
                    [
                      h('span', { class: 'ms-select__check', 'aria-hidden': 'true' }, '✓'),
                      h('span', { class: 'ms-select__option-body' }, [
                        h('span', { class: 'ms-select__label' }, opt.label),
                        opt.description
                          ? h('span', { class: 'ms-select__description' }, opt.description)
                          : null,
                      ]),
                    ],
                  );
                }),
          ),
        ],
      );
    };
  },
});

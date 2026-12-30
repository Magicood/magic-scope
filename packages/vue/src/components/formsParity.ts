import { cx } from '@magic-scope/core';
import { computed, defineComponent, h, type PropType, ref } from 'vue';

export const Form = defineComponent({
  name: 'MsForm',
  props: {
    layout: { type: String as PropType<'vertical' | 'horizontal' | 'inline'>, default: 'vertical' },
  },
  emits: ['submit'],
  setup(props, { emit, slots }) {
    return () =>
      h(
        'form',
        {
          class: cx(
            'ms-form',
            props.layout === 'horizontal' && 'ms-form--horizontal',
            props.layout === 'inline' && 'ms-form--inline',
          ),
          onSubmit: (e: Event) => {
            e.preventDefault();
            emit('submit', e);
          },
        },
        slots.default?.(),
      );
  },
});

export const FormItem = defineComponent({
  name: 'MsFormItem',
  props: {
    label: { type: String, default: undefined },
    error: { type: String, default: undefined },
    help: { type: String, default: undefined },
  },
  setup(props, { slots }) {
    return () =>
      h('div', { class: cx('ms-form__item', props.error && 'ms-form__item--invalid') }, [
        props.label ? h('label', { class: 'ms-form__label' }, props.label) : null,
        h('div', { class: 'ms-form__control' }, [
          slots.default?.(),
          props.error
            ? h('div', { class: 'ms-form__error', role: 'alert' }, props.error)
            : props.help
              ? h('div', { class: 'ms-form__help' }, props.help)
              : null,
        ]),
      ]);
  },
});

export const DatePicker = defineComponent({
  name: 'MsDatePicker',
  props: {
    modelValue: { type: String, default: '2026-12-28' },
    placeholder: { type: String, default: '选择日期' },
  },
  emits: ['update:modelValue', 'change'],
  setup(props, { emit }) {
    const val = ref(props.modelValue);
    const open = ref(false);
    const parse = (s: string) => {
      const [y, m] = s.split('-').map(Number);
      return { year: y || 2026, month: m || 12 };
    };
    const cursor = ref(parse(val.value));
    const pick = (day: number) => {
      const { year, month } = cursor.value;
      const next = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      val.value = next;
      open.value = false;
      emit('update:modelValue', next);
      emit('change', next);
    };
    const shiftMonth = (delta: number) => {
      let { year, month } = cursor.value;
      month += delta;
      if (month < 1) {
        month = 12;
        year -= 1;
      } else if (month > 12) {
        month = 1;
        year += 1;
      }
      cursor.value = { year, month };
    };
    return () => {
      const { year, month } = cursor.value;
      const days = new Date(year, month, 0).getDate();
      return h('div', { class: 'ms-datepicker', style: { position: 'relative' } }, [
        h(
          'button',
          {
            type: 'button',
            class: 'ms-datepicker__trigger ms-select ms-select--md',
            'aria-expanded': open.value,
            'aria-label': props.placeholder,
            onClick: () => {
              open.value = !open.value;
            },
          },
          [
            h('span', { class: 'ms-select__value' }, val.value || props.placeholder),
            h('span', { class: 'ms-select__arrow', 'aria-hidden': 'true' }, '▾'),
          ],
        ),
        open.value
          ? h(
              'div',
              {
                class: 'ms-calendar',
                style: {
                  marginBlockStart: '0.4rem',
                  padding: '0.6rem',
                  border: '1px solid var(--ms-color-border)',
                  borderRadius: 'var(--ms-radius-lg)',
                  background: 'var(--ms-color-surface)',
                  maxInlineSize: '18rem',
                },
              },
              [
                h(
                  'div',
                  {
                    style: {
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBlockEnd: '0.4rem',
                    },
                  },
                  [
                    h(
                      'button',
                      { type: 'button', class: 'ms-ent-btn', onClick: () => shiftMonth(-1) },
                      '‹',
                    ),
                    h('strong', null, `${year}-${String(month).padStart(2, '0')}`),
                    h(
                      'button',
                      { type: 'button', class: 'ms-ent-btn', onClick: () => shiftMonth(1) },
                      '›',
                    ),
                  ],
                ),
                h(
                  'div',
                  { style: { display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '2px' } },
                  Array.from({ length: days }, (_, i) => {
                    const d = i + 1;
                    const iso = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                    return h(
                      'button',
                      {
                        key: d,
                        type: 'button',
                        class: 'ms-ent-btn',
                        'data-active': val.value === iso ? '' : undefined,
                        style: { padding: '0.2rem 0', justifyContent: 'center' },
                        onClick: () => pick(d),
                      },
                      String(d),
                    );
                  }),
                ),
              ],
            )
          : null,
      ]);
    };
  },
});

export const TimePicker = defineComponent({
  name: 'MsTimePicker',
  props: {
    modelValue: { type: String, default: '09:30' },
  },
  emits: ['update:modelValue', 'change'],
  setup(props, { emit }) {
    const val = ref(props.modelValue);
    const open = ref(false);
    const pick = (hh: string, mm: string) => {
      const next = `${hh}:${mm}`;
      val.value = next;
      emit('update:modelValue', next);
      emit('change', next);
    };
    return () => {
      const [curH = '09', curM = '30'] = val.value.split(':');
      return h('div', { class: 'ms-time-picker ms-time-picker--md' }, [
        h(
          'button',
          {
            type: 'button',
            class: 'ms-select ms-select--md',
            'aria-expanded': open.value,
            'aria-label': '选择时间',
            onClick: () => {
              open.value = !open.value;
            },
          },
          [
            h('span', { class: 'ms-select__value' }, val.value),
            h('span', { class: 'ms-select__arrow', 'aria-hidden': 'true' }, '▾'),
          ],
        ),
        open.value
          ? h(
              'div',
              {
                style: {
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '0.4rem',
                  marginBlockStart: '0.4rem',
                  padding: '0.5rem',
                  border: '1px solid var(--ms-color-border)',
                  borderRadius: 'var(--ms-radius-lg)',
                  background: 'var(--ms-color-surface)',
                  maxInlineSize: '14rem',
                },
              },
              [
                h(
                  'div',
                  {
                    style: { display: 'grid', gap: '2px', maxBlockSize: '9rem', overflowY: 'auto' },
                  },
                  ['08', '09', '10', '12', '14', '16', '18', '20'].map((hh) =>
                    h(
                      'button',
                      {
                        key: hh,
                        type: 'button',
                        class: 'ms-ent-btn',
                        'data-active': curH === hh ? '' : undefined,
                        onClick: () => pick(hh, curM),
                      },
                      `${hh} 时`,
                    ),
                  ),
                ),
                h(
                  'div',
                  {
                    style: { display: 'grid', gap: '2px', maxBlockSize: '9rem', overflowY: 'auto' },
                  },
                  ['00', '15', '30', '45'].map((mm) =>
                    h(
                      'button',
                      {
                        key: mm,
                        type: 'button',
                        class: 'ms-ent-btn',
                        'data-active': curM === mm ? '' : undefined,
                        onClick: () => {
                          pick(curH, mm);
                          open.value = false;
                        },
                      },
                      `${mm} 分`,
                    ),
                  ),
                ),
              ],
            )
          : null,
      ]);
    };
  },
});

export const PinInput = defineComponent({
  name: 'MsPinInput',
  props: {
    length: { type: Number, default: 6 },
    modelValue: { type: String, default: '' },
  },
  emits: ['update:modelValue', 'complete'],
  setup(props, { emit }) {
    const digits = ref<string[]>(
      Array.from({ length: props.length }, (_, i) => props.modelValue[i] ?? ''),
    );
    return () =>
      h(
        'div',
        { class: 'ms-pin-input' },
        digits.value.map((ch, idx) =>
          h('input', {
            key: idx,
            type: 'text',
            inputmode: 'numeric',
            maxlength: 1,
            class: 'ms-pin-input__cell',
            value: ch,
            'aria-label': `第 ${idx + 1} 位验证码`,
            onInput: (e: Event) => {
              const v = (e.target as HTMLInputElement).value.slice(-1);
              digits.value[idx] = v;
              const joined = digits.value.join('');
              emit('update:modelValue', joined);
              if (joined.length === props.length && !digits.value.includes('')) {
                emit('complete', joined);
              }
            },
          }),
        ),
      );
  },
});

export const ColorPicker = defineComponent({
  name: 'MsColorPicker',
  props: {
    modelValue: { type: String, default: '#8B5CF6' },
    presets: {
      type: Array as PropType<ReadonlyArray<string>>,
      default: () => ['#8B5CF6', '#0EA5E9', '#10B981', '#F59E0B', '#F43F5E'],
    },
  },
  emits: ['update:modelValue', 'change'],
  setup(props, { emit }) {
    const color = ref(props.modelValue);
    const pick = (hex: string) => {
      color.value = hex;
      emit('update:modelValue', hex);
      emit('change', hex);
    };
    return () =>
      h(
        'div',
        {
          class: 'ms-color-picker__panel',
          style: { display: 'grid', gap: '0.6rem', maxInlineSize: '18rem' },
        },
        [
          h('div', { style: { display: 'flex', alignItems: 'center', gap: '0.6rem' } }, [
            h('span', {
              class: 'ms-color-picker__trigger',
              style: {
                display: 'inline-block',
                inlineSize: '1.75rem',
                blockSize: '1.75rem',
                borderRadius: 'var(--ms-radius-md)',
                background: color.value,
                border: '1px solid var(--ms-color-border)',
              },
              'aria-hidden': 'true',
            }),
            h('input', {
              type: 'text',
              class: 'ms-ent-input',
              style: { inlineSize: '6.5rem', fontFamily: 'var(--ms-font-mono)' },
              'aria-label': 'HEX 色值',
              value: color.value.toUpperCase(),
              onInput: (e: Event) => {
                const raw = (e.target as HTMLInputElement).value.trim();
                if (/^#[0-9a-fA-F]{6}$/.test(raw)) pick(raw);
              },
            }),
          ]),
          h(
            'div',
            { style: { display: 'flex', gap: '0.4rem', flexWrap: 'wrap' } },
            props.presets.map((hex) =>
              h('button', {
                key: hex,
                type: 'button',
                class: 'ms-color-picker__preset',
                style: { background: hex },
                'aria-label': `选择颜色 ${hex}`,
                onClick: () => pick(hex),
              }),
            ),
          ),
        ],
      );
  },
});

export const Upload = defineComponent({
  name: 'MsUpload',
  props: {
    accept: { type: String, default: undefined },
    multiple: { type: Boolean, default: true },
  },
  emits: ['change'],
  setup(props, { emit }) {
    const files = ref<Array<{ name: string; size: number }>>([]);
    return () =>
      h('div', { class: 'ms-upload' }, [
        h('label', { class: 'ms-upload__trigger' }, [
          h('input', {
            type: 'file',
            class: 'ms-upload__input',
            accept: props.accept,
            multiple: props.multiple,
            hidden: true,
            onChange: (e: Event) => {
              const list = Array.from((e.target as HTMLInputElement).files ?? []);
              files.value = list.map((f) => ({ name: f.name, size: f.size }));
              emit('change', list);
            },
          }),
          h('span', { class: 'ms-upload__trigger-text' }, '点击或拖拽文件到此区域上传'),
          h('span', { class: 'ms-upload__hint' }, '支持多选文件与实时状态回显'),
        ]),
        files.value.length > 0
          ? h(
              'ul',
              { class: 'ms-upload__list' },
              files.value.map((f) =>
                h('li', { key: f.name, class: 'ms-upload__item ms-upload__item--done' }, [
                  h('span', null, `${f.name} (${(f.size / 1024).toFixed(1)} KB)`),
                ]),
              ),
            )
          : null,
      ]);
  },
});

export interface VueCascaderOption {
  value: string;
  label: string;
  children?: ReadonlyArray<VueCascaderOption>;
}

export const Cascader = defineComponent({
  name: 'MsCascader',
  props: {
    options: {
      type: Array as PropType<ReadonlyArray<VueCascaderOption>>,
      default: () => [
        {
          value: 'cn',
          label: '中国',
          children: [
            { value: 'sh', label: '上海' },
            { value: 'bj', label: '北京' },
          ],
        },
        {
          value: 'eu',
          label: '欧洲',
          children: [{ value: 'fra', label: '法兰克福' }],
        },
      ],
    },
  },
  emits: ['change'],
  setup(props, { emit }) {
    const open = ref(false);
    const path = ref<string[]>(['cn', 'sh']);
    const activeParent = ref<VueCascaderOption | undefined>(props.options[0]);
    const labelText = computed(() => {
      const p = props.options.find((o) => o.value === path.value[0]);
      const c = p?.children?.find((o) => o.value === path.value[1]);
      return [p?.label, c?.label].filter(Boolean).join(' / ') || '请选择级联路径';
    });
    return () =>
      h('div', { style: { display: 'grid', gap: '0.4rem', maxInlineSize: '20rem' } }, [
        h(
          'button',
          {
            type: 'button',
            class: cx('ms-cascader', open.value && 'ms-cascader--open'),
            onClick: () => {
              open.value = !open.value;
            },
          },
          [
            h('span', { class: 'ms-cascader__value' }, labelText.value),
            h('span', { class: 'ms-cascader__arrow' }, '▾'),
          ],
        ),
        open.value
          ? h('div', { class: 'ms-cascader-menu' }, [
              h(
                'div',
                { class: 'ms-cascader__column' },
                props.options.map((opt) =>
                  h(
                    'button',
                    {
                      key: opt.value,
                      type: 'button',
                      class: 'ms-cascader__option',
                      onClick: () => {
                        activeParent.value = opt;
                      },
                    },
                    [h('span', { class: 'ms-cascader__option-label' }, opt.label)],
                  ),
                ),
              ),
              h(
                'div',
                { class: 'ms-cascader__column' },
                (activeParent.value?.children ?? []).map((child) =>
                  h(
                    'button',
                    {
                      key: child.value,
                      type: 'button',
                      class: 'ms-cascader__option',
                      onClick: () => {
                        path.value = [activeParent.value?.value ?? '', child.value];
                        open.value = false;
                        emit('change', path.value);
                      },
                    },
                    [h('span', { class: 'ms-cascader__option-label' }, child.label)],
                  ),
                ),
              ),
            ])
          : null,
      ]);
  },
});

export const Transfer = defineComponent({
  name: 'MsTransfer',
  props: {
    items: {
      type: Array as PropType<ReadonlyArray<{ key: string; label: string }>>,
      default: () => [
        { key: 'tokens', label: '@magic-scope/tokens' },
        { key: 'core', label: '@magic-scope/core' },
        { key: 'browser', label: '@magic-scope/browser' },
        { key: 'mcp', label: '@magic-scope/mcp' },
      ],
    },
    initialTargetKeys: {
      type: Array as PropType<ReadonlyArray<string>>,
      default: () => ['tokens'],
    },
  },
  emits: ['change'],
  setup(props, { emit }) {
    const targetKeys = ref<string[]>([...props.initialTargetKeys]);
    const left = computed(() => props.items.filter((i) => !targetKeys.value.includes(i.key)));
    const right = computed(() => props.items.filter((i) => targetKeys.value.includes(i.key)));
    const toggle = (key: string) => {
      targetKeys.value = targetKeys.value.includes(key)
        ? targetKeys.value.filter((k) => k !== key)
        : [...targetKeys.value, key];
      emit('change', targetKeys.value);
    };
    return () =>
      h('div', { class: 'ms-transfer' }, [
        h('div', { class: 'ms-transfer__panel' }, [
          h('div', { class: 'ms-transfer__header' }, [
            h('span', { class: 'ms-transfer__title' }, `可选 (${left.value.length})`),
          ]),
          h(
            'div',
            { class: 'ms-transfer__list' },
            left.value.map((i) =>
              h(
                'button',
                {
                  key: i.key,
                  type: 'button',
                  class: 'ms-transfer__item',
                  onClick: () => toggle(i.key),
                },
                `${i.label} →`,
              ),
            ),
          ),
        ]),
        h('div', { class: 'ms-transfer__panel' }, [
          h('div', { class: 'ms-transfer__header' }, [
            h('span', { class: 'ms-transfer__title' }, `已选 (${right.value.length})`),
          ]),
          h(
            'div',
            { class: 'ms-transfer__list' },
            right.value.map((i) =>
              h(
                'button',
                {
                  key: i.key,
                  type: 'button',
                  class: 'ms-transfer__item ms-transfer__item--checked',
                  onClick: () => toggle(i.key),
                },
                `← ${i.label}`,
              ),
            ),
          ),
        ]),
      ]);
  },
});

export const Mentions = defineComponent({
  name: 'MsMentions',
  props: {
    modelValue: { type: String, default: '请 @林澈 协助确认极光主题色板' },
    options: {
      type: Array as PropType<ReadonlyArray<string>>,
      default: () => ['林澈', '周屿', '苏衡'],
    },
  },
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    const val = ref(props.modelValue);
    return () =>
      h('div', { class: 'ms-mentions' }, [
        h('textarea', {
          class: 'ms-mentions__textarea ms-mentions__textarea--md',
          value: val.value,
          onInput: (e: Event) => {
            val.value = (e.target as HTMLTextAreaElement).value;
            emit('update:modelValue', val.value);
          },
        }),
        h(
          'div',
          {
            style: { display: 'flex', gap: '0.4rem', marginBlockStart: '0.4rem', flexWrap: 'wrap' },
          },
          props.options.map((name) =>
            h(
              'button',
              {
                key: name,
                type: 'button',
                class: 'ms-button ms-button--soft ms-button--sm ms-tone-primary',
                onClick: () => {
                  val.value = `${val.value} @${name}`;
                  emit('update:modelValue', val.value);
                },
              },
              `@${name}`,
            ),
          ),
        ),
      ]);
  },
});

export const AutoComplete = defineComponent({
  name: 'MsAutoComplete',
  props: {
    options: {
      type: Array as PropType<ReadonlyArray<string>>,
      default: () => [
        '@magic-scope/react',
        '@magic-scope/vue',
        '@magic-scope/wc',
        '@magic-scope/mcp',
      ],
    },
    modelValue: { type: String, default: '' },
  },
  emits: ['update:modelValue', 'select'],
  setup(props, { emit }) {
    const val = ref(props.modelValue);
    const matches = computed(() =>
      props.options.filter((o) => o.toLowerCase().includes(val.value.toLowerCase())),
    );
    return () =>
      h('div', { class: 'ms-autocomplete ms-autocomplete--md' }, [
        h('div', { class: 'ms-autocomplete__control' }, [
          h('input', {
            type: 'text',
            class: 'ms-autocomplete__input',
            value: val.value,
            placeholder: '输入包名检索联想…',
            onInput: (e: Event) => {
              val.value = (e.target as HTMLInputElement).value;
              emit('update:modelValue', val.value);
            },
          }),
        ]),
        val.value && matches.value.length > 0
          ? h(
              'div',
              { class: 'ms-autocomplete__list' },
              matches.value.map((opt) =>
                h(
                  'button',
                  {
                    key: opt,
                    type: 'button',
                    class: 'ms-menu__item',
                    onClick: () => {
                      val.value = opt;
                      emit('update:modelValue', opt);
                      emit('select', opt);
                    },
                  },
                  opt,
                ),
              ),
            )
          : null,
      ]);
  },
});

export const TagInput = defineComponent({
  name: 'MsTagInput',
  props: {
    modelValue: {
      type: Array as PropType<ReadonlyArray<string>>,
      default: () => ['React', 'Vue 3', 'Web Components'],
    },
  },
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    const tags = ref<string[]>([...props.modelValue]);
    const draft = ref('');
    const commit = () => {
      const next = draft.value.trim();
      if (!next || tags.value.includes(next)) return;
      tags.value = [...tags.value, next];
      draft.value = '';
      emit('update:modelValue', tags.value);
    };
    return () =>
      h('div', { class: 'ms-tag-input ms-tag-input--md' }, [
        h('div', { class: 'ms-tag-input__list' }, [
          ...tags.value.map((tag) =>
            h('span', { key: tag, class: 'ms-tag-input__tag' }, [
              h('span', { class: 'ms-tag-input__tag-label' }, tag),
              h(
                'button',
                {
                  type: 'button',
                  class: 'ms-tag-input__remove',
                  'aria-label': `移除 ${tag}`,
                  onClick: () => {
                    tags.value = tags.value.filter((t) => t !== tag);
                    emit('update:modelValue', tags.value);
                  },
                },
                '×',
              ),
            ]),
          ),
          h('input', {
            type: 'text',
            class: 'ms-tag-input__input',
            value: draft.value,
            placeholder: '输入标签按回车…',
            onInput: (e: Event) => {
              draft.value = (e.target as HTMLInputElement).value;
            },
            onKeydown: (e: KeyboardEvent) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                commit();
              }
            },
          }),
        ]),
      ]);
  },
});

export const Editable = defineComponent({
  name: 'MsEditable',
  props: {
    modelValue: { type: String, default: '点击直接行内编辑标题' },
  },
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    const editing = ref(false);
    const val = ref(props.modelValue);
    return () =>
      h('div', { class: 'ms-editable ms-editable--md' }, [
        editing.value
          ? h('input', {
              type: 'text',
              class: 'ms-editable__input',
              value: val.value,
              onInput: (e: Event) => {
                val.value = (e.target as HTMLInputElement).value;
                emit('update:modelValue', val.value);
              },
              onBlur: () => {
                editing.value = false;
              },
              onKeydown: (e: KeyboardEvent) => {
                if (e.key === 'Enter' || e.key === 'Escape') editing.value = false;
              },
            })
          : h(
              'button',
              {
                type: 'button',
                class: 'ms-editable__preview',
                onClick: () => {
                  editing.value = true;
                },
              },
              val.value,
            ),
      ]);
  },
});

export const Calendar = defineComponent({
  name: 'MsCalendar',
  props: {
    selectedDay: { type: Number, default: 28 },
  },
  emits: ['select'],
  setup(props, { emit }) {
    const sel = ref(props.selectedDay);
    const weekdays = ['一', '二', '三', '四', '五', '六', '日'];
    const days = Array.from({ length: 31 }, (_, i) => i + 1);
    return () =>
      h('div', { class: 'ms-calendar ms-cal ms-cal--compact' }, [
        h('div', { class: 'ms-cal__header' }, [
          h('strong', { class: 'ms-cal__title' }, '2026 年 12 月'),
        ]),
        h('div', { class: 'ms-cal__grid' }, [
          ...weekdays.map((w) => h('div', { key: w, class: 'ms-cal__weekday' }, w)),
          ...days.map((d) =>
            h('div', { key: d, class: 'ms-cal__cell-wrap' }, [
              h(
                'button',
                {
                  type: 'button',
                  class: cx('ms-cal__cell', sel.value === d && 'ms-cal__cell--selected'),
                  onClick: () => {
                    sel.value = d;
                    emit('select', d);
                  },
                },
                [h('span', { class: 'ms-cal__cell-day' }, String(d))],
              ),
            ]),
          ),
        ]),
      ]);
  },
});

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
  translate,
} from '@magic-scope/core';
import { defineElement, hEl, MsElement } from '../base';

/** `<ms-input>` —— 文本输入框（支持 value / clearable / password-toggle / show-count / max-length / size / tone / invalid / disabled）。 */
export class MsInputElement extends MsElement {
  static observedAttributes = [
    'value',
    'type',
    'placeholder',
    'size',
    'tone',
    'invalid',
    'disabled',
    'readonly',
    'clearable',
    'password-toggle',
    'max-length',
    'show-count',
  ];
  private _value = '';
  private _revealed = false;

  get value(): string {
    return this._value;
  }
  set value(next: string) {
    this._value = next;
    this.setAttribute('value', next);
  }

  override connectedCallback(): void {
    this._value = this.str('value', '');
    super.connectedCallback();
  }

  override attributeChangedCallback(
    name?: string,
    _old?: string | null,
    next?: string | null,
  ): void {
    if (name === 'value' && next !== null && next !== undefined && next !== this._value) {
      this._value = next;
    }
    super.attributeChangedCallback();
  }

  protected override render(): void {
    const type = this.str('type', 'text');
    const size = this.str('size', 'md');
    const tone = this.str('tone', 'primary');
    const invalid = this.bool('invalid');
    const disabled = this.bool('disabled');
    const readonly = this.bool('readonly');
    const clearable = this.bool('clearable');
    const passwordToggle = this.bool('password-toggle');
    const showCount = this.bool('show-count');
    const hasMax = this.hasAttribute('max-length');
    const maxLength = hasMax ? this.num('max-length', 0) : undefined;
    const inputType =
      passwordToggle && type === 'password' ? (this._revealed ? 'text' : 'password') : type;

    const inputEl = hEl('input', {
      className: 'ms-input__field',
      type: inputType,
      placeholder: this.getAttribute('placeholder') ?? undefined,
      disabled,
      readonly,
      maxlength: maxLength,
      'aria-invalid': invalid ? 'true' : undefined,
      onInput: (e: Event) => {
        const next = (e.target as HTMLInputElement).value;
        this._value = next;
        this.emit('ms-input', { value: next });
        this.emit('ms-change', { value: next });
        if (countEl) {
          countEl.textContent =
            maxLength !== undefined ? `${next.length}/${maxLength}` : String(next.length);
        }
        if (clearBtn) {
          clearBtn.style.display = next.length > 0 ? '' : 'none';
        }
      },
    });
    inputEl.value = this._value;

    const clearBtn =
      clearable && !disabled && !readonly
        ? hEl(
            'button',
            {
              type: 'button',
              className: 'ms-input__action',
              'aria-label': translate('input.clear'),
              style: this._value.length > 0 ? undefined : { display: 'none' },
              onClick: () => {
                this._value = '';
                inputEl.value = '';
                this.emit('ms-input', { value: '' });
                this.emit('ms-clear');
                if (countEl) countEl.textContent = maxLength !== undefined ? `0/${maxLength}` : '0';
                if (clearBtn) clearBtn.style.display = 'none';
                inputEl.focus();
              },
            },
            '×',
          )
        : null;

    const pwBtn =
      passwordToggle && type === 'password'
        ? hEl(
            'button',
            {
              type: 'button',
              className: 'ms-input__action',
              'aria-label': this._revealed
                ? translate('input.password.hide')
                : translate('input.password.show'),
              onClick: () => {
                this._revealed = !this._revealed;
                this.render();
              },
            },
            this._revealed ? '◉' : '◎',
          )
        : null;

    const countEl = showCount
      ? hEl(
          'span',
          { className: 'ms-input__count' },
          maxLength !== undefined
            ? `${this._value.length}/${maxLength}`
            : String(this._value.length),
        )
      : null;

    this.setContent(
      hEl(
        'div',
        {
          className: cx(
            'ms-input',
            `ms-input--${size}`,
            `ms-tone-${invalid ? 'danger' : tone}`,
            invalid && 'ms-input--invalid',
            disabled && 'ms-input--disabled',
          ),
        },
        inputEl,
        clearBtn,
        pwBtn,
        countEl,
      ),
    );
  }
}

/** `<ms-textarea>` —— 多行文本域。 */
export class MsTextareaElement extends MsElement {
  static observedAttributes = [
    'value',
    'rows',
    'placeholder',
    'tone',
    'invalid',
    'disabled',
    'max-length',
    'show-count',
  ];
  private _value = '';

  override connectedCallback(): void {
    this._value = this.str('value', '');
    super.connectedCallback();
  }

  protected override render(): void {
    const tone = this.str('tone', 'primary');
    const invalid = this.bool('invalid');
    const disabled = this.bool('disabled');
    const showCount = this.bool('show-count');
    const hasMax = this.hasAttribute('max-length');
    const maxLength = hasMax ? this.num('max-length', 0) : undefined;

    const countEl = showCount
      ? hEl(
          'span',
          { className: 'ms-input__count' },
          maxLength !== undefined
            ? `${this._value.length}/${maxLength}`
            : String(this._value.length),
        )
      : null;

    const ta = hEl('textarea', {
      className: cx('ms-textarea', invalid && 'ms-textarea--invalid'),
      rows: this.num('rows', 3),
      placeholder: this.getAttribute('placeholder') ?? undefined,
      disabled,
      maxlength: maxLength,
      'aria-invalid': invalid ? 'true' : undefined,
      onInput: (e: Event) => {
        this._value = (e.target as HTMLTextAreaElement).value;
        this.emit('ms-input', { value: this._value });
        if (countEl) {
          countEl.textContent =
            maxLength !== undefined
              ? `${this._value.length}/${maxLength}`
              : String(this._value.length);
        }
      },
    });
    ta.value = this._value;

    this.setContent(
      hEl(
        'div',
        { className: cx('ms-textarea-wrap', `ms-tone-${invalid ? 'danger' : tone}`) },
        ta,
        countEl
          ? hEl(
              'div',
              { className: 'ms-textarea__footer' },
              hEl('div', { className: 'ms-textarea__footer-start' }),
              countEl,
            )
          : null,
      ),
    );
  }
}

/** `<ms-switch>` —— 开关控件（派发 `ms-change`）。 */
export class MsSwitchElement extends MsElement {
  static observedAttributes = ['checked', 'size', 'tone', 'loading', 'disabled', 'label'];

  protected override render(): void {
    const checked = this.bool('checked');
    const size = this.str('size', 'md');
    const tone = this.str('tone', 'primary');
    const loading = this.bool('loading');
    const disabled = this.bool('disabled') || loading;
    const label = this.getAttribute('label') ?? this.slotText();

    const input = hEl('input', {
      type: 'checkbox',
      role: 'switch',
      className: 'ms-switch__input',
      checked,
      disabled,
      'aria-checked': String(checked),
      onChange: (e: Event) => {
        const next = (e.target as HTMLInputElement).checked;
        if (next) this.setAttribute('checked', '');
        else this.removeAttribute('checked');
        this.emit('ms-change', { checked: next });
      },
    });

    this.setContent(
      hEl(
        'label',
        {
          className: cx(
            'ms-switch',
            `ms-switch--${size}`,
            `ms-tone-${tone}`,
            loading && 'ms-switch--loading',
          ),
        },
        input,
        hEl(
          'span',
          { className: 'ms-switch__track' },
          hEl(
            'span',
            { className: 'ms-switch__thumb' },
            loading
              ? hEl('span', { className: 'ms-switch__spinner', 'aria-hidden': 'true' })
              : null,
          ),
        ),
        label ? hEl('span', { className: 'ms-switch__label' }, label) : null,
      ),
    );
  }
}

/** `<ms-checkbox>` —— 复选框（支持 indeterminate、label、description）。 */
export class MsCheckboxElement extends MsElement {
  static observedAttributes = [
    'checked',
    'indeterminate',
    'size',
    'tone',
    'disabled',
    'label',
    'description',
  ];

  protected override render(): void {
    const checked = this.bool('checked');
    const indeterminate = this.bool('indeterminate');
    const size = this.str('size', 'md');
    const tone = this.str('tone', 'primary');
    const disabled = this.bool('disabled');
    const label = this.getAttribute('label') ?? this.slotText();
    const description = this.getAttribute('description');

    const input = hEl('input', {
      type: 'checkbox',
      className: 'ms-checkbox__input',
      checked,
      disabled,
      onChange: (e: Event) => {
        const next = (e.target as HTMLInputElement).checked;
        if (next) this.setAttribute('checked', '');
        else this.removeAttribute('checked');
        this.removeAttribute('indeterminate');
        this.emit('ms-change', { checked: next });
      },
    });
    input.indeterminate = indeterminate;

    this.setContent(
      hEl(
        'label',
        { className: cx('ms-checkbox', `ms-checkbox--${size}`, `ms-tone-${tone}`) },
        input,
        hEl('span', { className: 'ms-checkbox__box', 'aria-hidden': 'true' }),
        label || description
          ? hEl(
              'span',
              { className: 'ms-checkbox__content' },
              label ? hEl('span', { className: 'ms-checkbox__label' }, label) : null,
              description
                ? hEl('span', { className: 'ms-checkbox__description' }, description)
                : null,
            )
          : null,
      ),
    );
  }
}

export interface WcRadioOption {
  value: string;
  label: string;
  disabled?: boolean | undefined;
}

/** `<ms-radio-group>` —— 单选组（通过 JSON `options` 属性渲染标准或卡片式单选，派发 `ms-change`）。 */
export class MsRadioGroupElement extends MsElement {
  static observedAttributes = [
    'value',
    'options',
    'orientation',
    'variant',
    'tone',
    'size',
    'disabled',
    'name',
  ];
  private _name = nextId('ms-wc-radio');

  protected override render(): void {
    const value = this.getAttribute('value') ?? '';
    const options = this.json<WcRadioOption[]>('options', []);
    const orientation = this.str('orientation', 'vertical');
    const variant = this.str('variant', 'default');
    const tone = this.str('tone', 'primary');
    const size = this.str('size', 'md');
    const groupDisabled = this.bool('disabled');
    const name = this.getAttribute('name') ?? this._name;

    this.setContent(
      hEl(
        'div',
        {
          role: 'radiogroup',
          className: cx(
            'ms-radio-group',
            `ms-radio-group--${orientation}`,
            variant === 'card' && 'ms-radio-group--card',
          ),
        },
        options.map((opt) => {
          const disabled = groupDisabled || Boolean(opt.disabled);
          return hEl(
            'label',
            {
              className: cx(
                'ms-radio',
                `ms-radio--${size}`,
                `ms-tone-${tone}`,
                variant === 'card' && 'ms-radio--card',
              ),
            },
            hEl('input', {
              type: 'radio',
              className: 'ms-radio__input',
              name,
              value: opt.value,
              checked: value === opt.value,
              disabled,
              onChange: () => {
                this.setAttribute('value', opt.value);
                this.emit('ms-change', { value: opt.value });
              },
            }),
            hEl('span', { className: 'ms-radio__control', 'aria-hidden': 'true' }),
            hEl('span', { className: 'ms-radio__label' }, opt.label),
          );
        }),
      ),
    );
  }
}

/** `<ms-slider>` —— 滑动条。 */
export class MsSliderElement extends MsElement {
  static observedAttributes = [
    'value',
    'min',
    'max',
    'step',
    'size',
    'tone',
    'show-value',
    'disabled',
  ];

  protected override render(): void {
    const min = this.num('min', 0);
    const max = this.num('max', 100);
    const step = this.num('step', 1);
    const val = clamp(this.num('value', 50), min, max);
    const size = this.str('size', 'md');
    const tone = this.str('tone', 'primary');
    const showValue = this.bool('show-value');
    const disabled = this.bool('disabled');
    const pct = max > min ? ((val - min) / (max - min)) * 100 : 0;

    const outputEl = showValue
      ? hEl('output', { className: 'ms-slider__value' }, String(val))
      : null;
    const root = hEl(
      'div',
      {
        className: cx('ms-slider', `ms-slider--${size}`, `ms-tone-${tone}`),
        style: { '--ms-slider-pct': `${pct}%` },
      },
      hEl(
        'div',
        { className: 'ms-slider__track-wrap' },
        hEl('input', {
          type: 'range',
          className: 'ms-slider__input',
          min: String(min),
          max: String(max),
          step: String(step),
          value: String(val),
          disabled,
          onInput: (e: Event) => {
            const next = Number((e.target as HTMLInputElement).value);
            const nextPct = max > min ? ((next - min) / (max - min)) * 100 : 0;
            root.style.setProperty('--ms-slider-pct', `${nextPct}%`);
            if (outputEl) outputEl.textContent = String(next);
            this.emit('ms-input', { value: next });
            this.emit('ms-change', { value: next });
          },
        }),
      ),
      outputEl,
    );
    this.setContent(root);
  }
}

/** `<ms-number-input>` —— 数字步进输入（由 `@magic-scope/core` stepNumber/clampNumber 驱动）。 */
export class MsNumberInputElement extends MsElement {
  static observedAttributes = [
    'value',
    'min',
    'max',
    'step',
    'precision',
    'size',
    'tone',
    'invalid',
    'disabled',
  ];

  protected override render(): void {
    const hasMin = this.hasAttribute('min');
    const hasMax = this.hasAttribute('max');
    const hasPrec = this.hasAttribute('precision');
    const min = hasMin ? this.num('min', 0) : undefined;
    const max = hasMax ? this.num('max', 100) : undefined;
    const step = this.num('step', 1);
    const precision = hasPrec ? this.num('precision', 0) : undefined;
    const val = this.num('value', 0);
    const size = this.str('size', 'md');
    const tone = this.str('tone', 'primary');
    const invalid = this.bool('invalid');
    const disabled = this.bool('disabled');

    const commit = (next: number) => {
      const clamped = clampNumber(next, { min, max, precision });
      this.setAttribute('value', String(clamped));
      this.emit('ms-change', { value: clamped });
    };

    const field = hEl('input', {
      type: 'text',
      inputmode: 'decimal',
      role: 'spinbutton',
      className: 'ms-number-input__field',
      disabled,
      'aria-valuenow': String(val),
      'aria-valuemin': min !== undefined ? String(min) : undefined,
      'aria-valuemax': max !== undefined ? String(max) : undefined,
      onBlur: () => {
        const parsed = parseNumber(field.value);
        if (parsed !== undefined) commit(parsed);
        else field.value = formatNumber(val, precision);
      },
      onKeydown: (e: Event) => {
        const ke = e as KeyboardEvent;
        if (ke.key === 'ArrowUp') {
          ke.preventDefault();
          commit(stepNumber(val, 1, { step, min, max, precision }));
        } else if (ke.key === 'ArrowDown') {
          ke.preventDefault();
          commit(stepNumber(val, -1, { step, min, max, precision }));
        }
      },
    });
    field.value = formatNumber(val, precision);

    this.setContent(
      hEl(
        'div',
        {
          className: cx(
            'ms-number-input',
            `ms-number-input--${size}`,
            `ms-tone-${invalid ? 'danger' : tone}`,
            invalid && 'ms-number-input--invalid',
            disabled && 'ms-number-input--disabled',
          ),
        },
        hEl(
          'button',
          {
            type: 'button',
            className: 'ms-number-input__step ms-number-input__step--dec',
            disabled: disabled || (min !== undefined && val <= min),
            'aria-label': translate('numberInput.decrement'),
            onClick: () => commit(stepNumber(val, -1, { step, min, max, precision })),
          },
          '−',
        ),
        field,
        hEl(
          'button',
          {
            type: 'button',
            className: 'ms-number-input__step ms-number-input__step--inc',
            disabled: disabled || (max !== undefined && val >= max),
            'aria-label': translate('numberInput.increment'),
            onClick: () => commit(stepNumber(val, 1, { step, min, max, precision })),
          },
          '+',
        ),
      ),
    );
  }
}

/** `<ms-select>` —— 下拉选择器（由 `@magic-scope/core` createSelectMachine 驱动）。 */
export class MsSelectElement extends MsElement {
  static observedAttributes = [
    'value',
    'options',
    'placeholder',
    'size',
    'tone',
    'clearable',
    'disabled',
  ];
  private _idBase = nextId('ms-wc-select');
  private _machine = createSelectMachine({
    options: [],
    idBase: this._idBase,
    onChange: (val) => {
      this.setAttribute('value', val);
      this.emit('ms-change', { value: val });
    },
  });
  private _unsub: (() => void) | undefined;
  private _rendering = false;

  override connectedCallback(): void {
    this._unsub?.();
    this._unsub = this._machine.subscribe(() => {
      if (this.isConnected && !this._rendering) this.render();
    });
    super.connectedCallback();
  }

  override disconnectedCallback(): void {
    this._unsub?.();
    this._unsub = undefined;
    super.disconnectedCallback();
  }

  protected override render(): void {
    if (this._rendering) return;
    this._rendering = true;
    try {
      this._renderInner();
    } finally {
      this._rendering = false;
    }
  }

  private _renderInner(): void {
    const options = this.json<SelectOptionConfig[]>('options', []);
    const attrVal = this.getAttribute('value') ?? undefined;
    this._machine.updateConfig({ options, value: attrVal });

    const s = this._machine.getState();
    const size = this.str('size', 'md');
    const tone = this.str('tone', 'primary');
    const disabled = this.bool('disabled');
    const clearable = this.bool('clearable');
    const placeholder = this.getAttribute('placeholder') ?? translate('select.placeholder');
    const anchorName = `--${this._idBase}`;

    const tp = this._machine.getTriggerProps();
    const lp = this._machine.getListboxProps();

    const trigger = hEl(
      'button',
      {
        type: 'button',
        ...tp,
        'aria-expanded': String(tp['aria-expanded']),
        disabled,
        'data-placeholder': !s.selectedOption ? '' : undefined,
        className: cx('ms-select', `ms-select--${size}`, s.open && 'ms-select--open'),
        style: { anchorName },
        onClick: () => !disabled && this._machine.toggle(),
        onKeydown: (e: Event) => {
          const ke = e as KeyboardEvent;
          if (this._machine.onTriggerKeyDown(ke.key).handled) ke.preventDefault();
        },
      },
      hEl('span', { className: 'ms-select__value' }, s.selectedOption?.label ?? placeholder),
      clearable && s.selectedOption && !disabled
        ? hEl(
            'span',
            {
              role: 'button',
              tabindex: '-1',
              className: 'ms-select__clear',
              'aria-label': translate('input.clear'),
              onClick: (e: Event) => {
                e.stopPropagation();
                this._machine.clear();
              },
            },
            '×',
          )
        : null,
      hEl('span', { className: 'ms-select__arrow', 'aria-hidden': 'true' }, '▾'),
    );

    const list = hEl(
      'div',
      {
        ...lp,
        popover: 'manual',
        className: cx('ms-select__list', `ms-select__list--${size}`, `ms-tone-${tone}`),
        style: { positionAnchor: anchorName },
        onKeydown: (e: Event) => {
          const ke = e as KeyboardEvent;
          const intent = this._machine.onListKeyDown(ke.key);
          if (intent.handled) ke.preventDefault();
          if (intent.focusTrigger) trigger.focus();
        },
      },
      options.length === 0
        ? hEl('div', { className: 'ms-select__status' }, translate('select.empty'))
        : options.map((opt, idx) => {
            const op = this._machine.getOptionProps(opt, idx);
            return hEl(
              'div',
              {
                ...op,
                'aria-selected': String(op['aria-selected']),
                className: cx(
                  'ms-select__option',
                  op['aria-selected'] && 'ms-select__option--selected',
                  opt.disabled && 'ms-select__option--disabled',
                ),
                onMouseenter: () => !opt.disabled && this._machine.setActiveIndex(idx),
                onClick: () => {
                  if (!opt.disabled) {
                    this._machine.select(opt.value);
                    trigger.focus();
                  }
                },
              },
              hEl('span', { className: 'ms-select__check', 'aria-hidden': 'true' }, '✓'),
              hEl(
                'span',
                { className: 'ms-select__option-body' },
                hEl('span', { className: 'ms-select__label' }, opt.label),
                opt.description
                  ? hEl('span', { className: 'ms-select__description' }, opt.description)
                  : null,
              ),
            );
          }),
    );

    const onDocDown = (e: Event) => {
      if (!this._machine.getState().open) return;
      const target = e.target as Node;
      if (trigger.contains(target) || list.contains(target)) return;
      this._machine.setOpen(false);
    };
    document.addEventListener('pointerdown', onDocDown);
    this.onCleanup(() => document.removeEventListener('pointerdown', onDocDown));

    this.setContent(
      hEl('div', { className: `ms-tone-${tone}`, style: { position: 'relative' } }, trigger, list),
    );
    togglePopoverSafe(list, s.open);
    if (s.open) requestAnimationFrame(() => list.focus());
  }
}

export function registerInputElements(): void {
  defineElement('ms-input', MsInputElement);
  defineElement('ms-textarea', MsTextareaElement);
  defineElement('ms-switch', MsSwitchElement);
  defineElement('ms-checkbox', MsCheckboxElement);
  defineElement('ms-radio-group', MsRadioGroupElement);
  defineElement('ms-slider', MsSliderElement);
  defineElement('ms-number-input', MsNumberInputElement);
  defineElement('ms-select', MsSelectElement);
}

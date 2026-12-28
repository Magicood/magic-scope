import { defineElement, hEl, MsElement } from '../base';

export class MsFormElement extends MsElement {
  private _msg = '';
  protected render(): void {
    const input = hEl('input', {
      type: 'text',
      class: 'ms-input__native',
      placeholder: '输入项目名称…',
    }) as HTMLInputElement;
    const form = hEl('form', { class: 'ms-form', style: 'max-inline-size:22rem' }, [
      hEl('div', { class: 'ms-form__item' }, [
        hEl('label', { class: 'ms-form__label' }, '项目代号 *'),
        hEl('div', { class: 'ms-form__control' }, [
          hEl('div', { class: 'ms-input ms-input--md' }, [input]),
          this._msg
            ? hEl('div', { class: 'ms-form__help' }, this._msg)
            : hEl('div', { class: 'ms-form__help' }, '原生表单校验'),
        ]),
      ]),
      hEl(
        'button',
        { type: 'submit', class: 'ms-button ms-button--solid ms-button--sm ms-tone-primary' },
        '提交表单',
      ),
    ]);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      this._msg = input.value.trim() ? `✓ 已提交：${input.value}` : '请输入项目代号';
      this.emit('ms-submit', { value: input.value });
      this.render();
    });
    this.replaceChildren(form);
  }
}

export class MsDatePickerElement extends MsElement {
  static observedAttributes = ['value'];
  protected render(): void {
    const val = this.str('value', '2026-12-28');
    const ipt = hEl('input', {
      type: 'date',
      class: 'ms-datepicker__trigger',
      value: val,
    }) as HTMLInputElement;
    ipt.addEventListener('change', () => {
      this.setAttribute('value', ipt.value);
      this.emit('ms-change', { value: ipt.value });
    });
    this.replaceChildren(hEl('div', { class: 'ms-datepicker' }, [ipt]));
  }
}

export class MsTimePickerElement extends MsElement {
  static observedAttributes = ['value'];
  protected render(): void {
    const val = this.str('value', '09:30');
    const ipt = hEl('input', {
      type: 'time',
      class: 'ms-time-picker__input',
      value: val,
    }) as HTMLInputElement;
    ipt.addEventListener('change', () => {
      this.setAttribute('value', ipt.value);
      this.emit('ms-change', { value: ipt.value });
    });
    this.replaceChildren(hEl('div', { class: 'ms-time-picker ms-time-picker--md' }, [ipt]));
  }
}

export class MsPinInputElement extends MsElement {
  static observedAttributes = ['length'];
  protected render(): void {
    const len = this.num('length', 6);
    const cells = Array.from({ length: len }, (_, idx) =>
      hEl('input', {
        type: 'text',
        maxlength: '1',
        inputmode: 'numeric',
        class: 'ms-pin-input__cell',
        'aria-label': `验证码第 ${idx + 1} 位`,
      }),
    );
    this.replaceChildren(hEl('div', { class: 'ms-pin-input' }, cells));
  }
}

export class MsColorPickerElement extends MsElement {
  static observedAttributes = ['value'];
  protected render(): void {
    const val = this.str('value', '#8B5CF6');
    const ipt = hEl('input', {
      type: 'color',
      class: 'ms-color-picker__trigger',
      value: val,
    }) as HTMLInputElement;
    ipt.addEventListener('input', () => {
      this.setAttribute('value', ipt.value);
      this.emit('ms-change', { value: ipt.value });
    });
    this.replaceChildren(
      hEl('div', { style: 'display:flex;align-items:center;gap:0.65rem' }, [
        ipt,
        hEl('code', null, val.toUpperCase()),
      ]),
    );
  }
}

export class MsUploadElement extends MsElement {
  private _files: string[] = [];
  protected render(): void {
    const ipt = hEl('input', { type: 'file', multiple: true, hidden: true }) as HTMLInputElement;
    ipt.addEventListener('change', () => {
      this._files = Array.from(ipt.files ?? []).map((f) => f.name);
      this.emit('ms-change', { files: this._files });
      this.render();
    });
    const list = this._files.length
      ? hEl(
          'ul',
          { class: 'ms-upload__list' },
          this._files.map((n) => hEl('li', { class: 'ms-upload__item ms-upload__item--done' }, n)),
        )
      : hEl('span', { class: 'ms-upload__hint' }, '尚未选择文件');
    this.replaceChildren(
      hEl('div', { class: 'ms-upload' }, [
        hEl('label', { class: 'ms-upload__trigger' }, [
          ipt,
          hEl('span', { class: 'ms-upload__trigger-text' }, '选择文件上传'),
        ]),
        list,
      ]),
    );
  }
}

export class MsCascaderElement extends MsElement {
  private _open = false;
  private _selected = '中国 / 上海';
  protected render(): void {
    const trigger = hEl('button', { type: 'button', class: 'ms-cascader' }, [
      hEl('span', { class: 'ms-cascader__value' }, this._selected),
      hEl('span', { class: 'ms-cascader__arrow' }, '▾'),
    ]);
    trigger.addEventListener('click', () => {
      this._open = !this._open;
      this.render();
    });
    const kids: HTMLElement[] = [trigger];
    if (this._open) {
      const opts = ['中国 / 上海', '中国 / 北京', '欧洲 / 法兰克福'];
      kids.push(
        hEl('div', { class: 'ms-cascader-menu' }, [
          hEl(
            'div',
            { class: 'ms-cascader__column' },
            opts.map((o) => {
              const b = hEl('button', { type: 'button', class: 'ms-cascader__option' }, o);
              b.addEventListener('click', () => {
                this._selected = o;
                this._open = false;
                this.emit('ms-change', { value: o });
                this.render();
              });
              return b;
            }),
          ),
        ]),
      );
    }
    this.replaceChildren(
      hEl('div', { style: 'display:grid;gap:0.4rem;max-inline-size:18rem' }, kids),
    );
  }
}

export class MsTransferElement extends MsElement {
  private _left = ['core', 'browser', 'mcp'];
  private _right = ['tokens'];
  protected render(): void {
    const mkCol = (title: string, items: string[], toRight: boolean) =>
      hEl('div', { class: 'ms-transfer__panel' }, [
        hEl('div', { class: 'ms-transfer__header' }, [
          hEl('span', { class: 'ms-transfer__title' }, `${title} (${items.length})`),
        ]),
        hEl(
          'div',
          { class: 'ms-transfer__list' },
          items.map((it) => {
            const btn = hEl(
              'button',
              { type: 'button', class: 'ms-transfer__item' },
              toRight ? `${it} →` : `← ${it}`,
            );
            btn.addEventListener('click', () => {
              if (toRight) {
                this._left = this._left.filter((x) => x !== it);
                this._right = [...this._right, it];
              } else {
                this._right = this._right.filter((x) => x !== it);
                this._left = [...this._left, it];
              }
              this.emit('ms-change', { targetKeys: this._right });
              this.render();
            });
            return btn;
          }),
        ),
      ]);
    this.replaceChildren(
      hEl('div', { class: 'ms-transfer' }, [
        mkCol('可选', this._left, true),
        mkCol('已选', this._right, false),
      ]),
    );
  }
}

export class MsMentionsElement extends MsElement {
  protected render(): void {
    this.replaceChildren(
      hEl('div', { class: 'ms-mentions' }, [
        hEl(
          'textarea',
          { class: 'ms-mentions__textarea ms-mentions__textarea--md' },
          '请 @林澈 协助走查 Web Components 版本',
        ),
      ]),
    );
  }
}

export class MsAutoCompleteElement extends MsElement {
  private _val = '';
  protected render(): void {
    const opts = ['@magic-scope/react', '@magic-scope/vue', '@magic-scope/wc', '@magic-scope/mcp'];
    const ipt = hEl('input', {
      type: 'text',
      class: 'ms-autocomplete__input',
      value: this._val,
      placeholder: '输入 @magic-scope…',
    }) as HTMLInputElement;
    ipt.addEventListener('input', () => {
      this._val = ipt.value;
      this.render();
    });
    const matched = this._val
      ? opts.filter((o) => o.toLowerCase().includes(this._val.toLowerCase()))
      : [];
    const kids: HTMLElement[] = [hEl('div', { class: 'ms-autocomplete__control' }, [ipt])];
    if (matched.length) {
      kids.push(
        hEl(
          'div',
          { class: 'ms-autocomplete__list' },
          matched.map((m) => {
            const b = hEl('button', { type: 'button', class: 'ms-menu__item' }, m);
            b.addEventListener('click', () => {
              this._val = m;
              this.emit('ms-select', { value: m });
              this.render();
            });
            return b;
          }),
        ),
      );
    }
    this.replaceChildren(hEl('div', { class: 'ms-autocomplete ms-autocomplete--md' }, kids));
  }
}

export class MsTagInputElement extends MsElement {
  private _tags = ['React', 'Vue 3', 'WC'];
  protected render(): void {
    const ipt = hEl('input', {
      type: 'text',
      class: 'ms-tag-input__input',
      placeholder: '回车添加标签…',
    }) as HTMLInputElement;
    ipt.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && ipt.value.trim()) {
        e.preventDefault();
        this._tags = [...this._tags, ipt.value.trim()];
        this.emit('ms-change', { tags: this._tags });
        this.render();
      }
    });
    this.replaceChildren(
      hEl('div', { class: 'ms-tag-input ms-tag-input--md' }, [
        hEl('div', { class: 'ms-tag-input__list' }, [
          ...this._tags.map((tag) => {
            const rm = hEl('button', { type: 'button', class: 'ms-tag-input__remove' }, '×');
            rm.addEventListener('click', () => {
              this._tags = this._tags.filter((t) => t !== tag);
              this.render();
            });
            return hEl('span', { class: 'ms-tag-input__tag' }, [
              hEl('span', { class: 'ms-tag-input__tag-label' }, tag),
              rm,
            ]);
          }),
          ipt,
        ]),
      ]),
    );
  }
}

export class MsEditableElement extends MsElement {
  private _editing = false;
  private _val = '点击进入行内编辑';
  protected render(): void {
    if (this._editing) {
      const ipt = hEl('input', {
        type: 'text',
        class: 'ms-editable__input',
        value: this._val,
      }) as HTMLInputElement;
      ipt.addEventListener('blur', () => {
        this._val = ipt.value;
        this._editing = false;
        this.emit('ms-change', { value: this._val });
        this.render();
      });
      this.replaceChildren(hEl('div', { class: 'ms-editable ms-editable--md' }, [ipt]));
      return;
    }
    const btn = hEl('button', { type: 'button', class: 'ms-editable__preview' }, this._val);
    btn.addEventListener('click', () => {
      this._editing = true;
      this.render();
    });
    this.replaceChildren(hEl('div', { class: 'ms-editable ms-editable--md' }, [btn]));
  }
}

export class MsCalendarElement extends MsElement {
  private _day = 28;
  protected render(): void {
    const grid = hEl('div', { class: 'ms-cal__grid' }, [
      ...['一', '二', '三', '四', '五', '六', '日'].map((w) =>
        hEl('div', { class: 'ms-cal__weekday' }, w),
      ),
      ...Array.from({ length: 31 }, (_, i) => {
        const d = i + 1;
        const btn = hEl(
          'button',
          {
            type: 'button',
            class: `ms-cal__cell ${this._day === d ? 'ms-cal__cell--selected' : ''}`,
          },
          [hEl('span', { class: 'ms-cal__cell-day' }, String(d))],
        );
        btn.addEventListener('click', () => {
          this._day = d;
          this.emit('ms-select', { day: d });
          this.render();
        });
        return hEl('div', { class: 'ms-cal__cell-wrap' }, [btn]);
      }),
    ]);
    this.replaceChildren(
      hEl('div', { class: 'ms-calendar ms-cal ms-cal--compact' }, [
        hEl('div', { class: 'ms-cal__header' }, [
          hEl('strong', { class: 'ms-cal__title' }, '2026 年 12 月'),
        ]),
        grid,
      ]),
    );
  }
}

export function registerParityFormElements(): void {
  defineElement('ms-form', MsFormElement);
  defineElement('ms-date-picker', MsDatePickerElement);
  defineElement('ms-time-picker', MsTimePickerElement);
  defineElement('ms-pin-input', MsPinInputElement);
  defineElement('ms-color-picker', MsColorPickerElement);
  defineElement('ms-upload', MsUploadElement);
  defineElement('ms-cascader', MsCascaderElement);
  defineElement('ms-transfer', MsTransferElement);
  defineElement('ms-mentions', MsMentionsElement);
  defineElement('ms-auto-complete', MsAutoCompleteElement);
  defineElement('ms-tag-input', MsTagInputElement);
  defineElement('ms-editable', MsEditableElement);
  defineElement('ms-calendar', MsCalendarElement);
}

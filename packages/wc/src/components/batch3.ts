import { listOpfsFiles, probeHardwareCapabilities, writeOpfsFile } from '@magic-scope/browser';
import {
  type CalendarEventItem,
  createFormDesignerStore,
  DEFAULT_DESIGNER_FIELDS,
  exportFormJsonSchema,
  type FormFieldKind,
  formatMinutesLabel,
  layoutDayEvents,
} from '@magic-scope/core';
import { defineElement, hEl, MsElement } from '../base';

export class MsHardwareBridgeElement extends MsElement {
  protected render(): void {
    const caps = probeHardwareCapabilities();
    const grid = hEl(
      'div',
      { class: 'ms-hw-bridge__grid' },
      caps.map((cap) =>
        hEl('div', { class: 'ms-hw-bridge__card' }, [
          hEl('div', { class: 'ms-hw-bridge__name' }, cap.label),
          hEl('div', { class: 'ms-hw-bridge__api' }, cap.api),
          hEl('span', { class: 'ms-browser-sub' }, cap.supported ? '原生支持 ✓' : '当前未开放'),
        ]),
      ),
    );
    this.replaceChildren(
      hEl('section', { class: 'ms-hw-bridge' }, [
        hEl('h3', { class: 'ms-browser-title' }, 'Web Components 硬件外设协议矩阵'),
        grid,
      ]),
    );
  }
}

export class MsOpfsDriveElement extends MsElement {
  private _msg = '点击写入示例文件验证 OPFS 私有磁盘';

  protected render(): void {
    const btn = hEl(
      'button',
      { type: 'button', class: 'ms-browser-btn ms-browser-btn--primary' },
      '写入 OPFS 示例文件',
    );
    btn.addEventListener('click', () => {
      void writeOpfsFile('wc-aurora.txt', `saved at ${new Date().toISOString()}`)
        .then(() => listOpfsFiles())
        .then((files) => {
          this._msg = `当前私有磁盘共 ${files.length} 份文件（含 wc-aurora.txt）`;
          if (this.isConnected) this.render();
        });
    });
    this.replaceChildren(
      hEl('section', { class: 'ms-opfs' }, [
        hEl('div', { class: 'ms-browser-head' }, [
          hEl('h3', { class: 'ms-browser-title' }, 'Web Components OPFS 私有磁盘'),
          btn,
        ]),
        hEl('p', { class: 'ms-browser-sub' }, this._msg),
      ]),
    );
  }
}

export class MsCalendarSchedulerElement extends MsElement {
  private _events: CalendarEventItem[] = [
    {
      id: 'w1',
      title: 'WC 架构对齐评审',
      dayIndex: 0,
      startMinute: 540,
      durationMinutes: 90,
      tone: 'primary',
    },
    {
      id: 'w2',
      title: '并发泳道布局走查',
      dayIndex: 0,
      startMinute: 570,
      durationMinutes: 60,
      tone: 'accent',
    },
    {
      id: 'w3',
      title: 'MCP 集成回归验证',
      dayIndex: 1,
      startMinute: 660,
      durationMinutes: 90,
      tone: 'success',
    },
    {
      id: 'w4',
      title: '极光动效压测',
      dayIndex: 3,
      startMinute: 840,
      durationMinutes: 90,
      tone: 'warning',
    },
  ];

  protected render(): void {
    const days = ['周一', '周二', '周三', '周四', '周五'];
    const hours = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17];

    const addBtn = hEl(
      'button',
      { type: 'button', class: 'ms-scheduler__btn ms-scheduler__btn--primary' },
      '+ 新增排程',
    );
    addBtn.addEventListener('click', () => {
      this._events = [
        ...this._events,
        {
          id: `w-${Date.now()}`,
          title: `新增排程 #${this._events.length + 1}`,
          dayIndex: this._events.length % 5,
          startMinute: 600,
          durationMinutes: 60,
          tone: 'warning',
        },
      ];
      this.render();
    });

    const gridKids: HTMLElement[] = [
      hEl('div', { class: 'ms-scheduler__head-cell' }, '时段'),
      ...days.map((d) => hEl('div', { class: 'ms-scheduler__head-cell' }, d)),
      hEl(
        'div',
        { class: 'ms-scheduler__gutter' },
        hours.map((hr) =>
          hEl('div', { class: 'ms-scheduler__hour-label' }, `${String(hr).padStart(2, '0')}:00`),
        ),
      ),
    ];

    days.forEach((_, dayIdx) => {
      const positioned = layoutDayEvents(
        this._events.filter((e) => e.dayIndex === dayIdx),
        8,
        18,
      );
      const colKids: HTMLElement[] = hours.map((hr) => {
        const slot = hEl('button', { type: 'button', class: 'ms-scheduler__slot-btn' });
        slot.addEventListener('click', () => {
          this._events = [
            ...this._events,
            {
              id: `w-${Date.now()}`,
              title: `快捷日程 ${hr}:00`,
              dayIndex: dayIdx,
              startMinute: hr * 60,
              durationMinutes: 60,
              tone: 'primary',
            },
          ];
          this.render();
        });
        return slot;
      });
      for (const pos of positioned) {
        colKids.push(
          hEl(
            'article',
            {
              class: 'ms-scheduler__event',
              'data-tone': pos.event.tone ?? 'primary',
              style: `inset-block-start:${pos.topPct}%;block-size:${pos.heightPct}%;inset-inline-start:calc(${(pos.lane * 100) / pos.laneCount}% + 2px);inline-size:calc(${100 / pos.laneCount}% - 4px)`,
            },
            [
              hEl('div', { class: 'ms-scheduler__event-title' }, pos.event.title),
              hEl(
                'div',
                { class: 'ms-scheduler__event-time' },
                `${formatMinutesLabel(pos.event.startMinute)}–${formatMinutesLabel(pos.event.startMinute + pos.event.durationMinutes)}`,
              ),
            ],
          ),
        );
      }
      gridKids.push(hEl('div', { class: 'ms-scheduler__day-col' }, colKids));
    });

    this.replaceChildren(
      hEl('section', { class: 'ms-scheduler' }, [
        hEl('div', { class: 'ms-scheduler__bar' }, [
          hEl(
            'h3',
            { class: 'ms-browser-title' },
            `Web Components 日程调度器（${this._events.length} 项）`,
          ),
          addBtn,
        ]),
        hEl('div', { class: 'ms-scheduler__scroll' }, [
          hEl('div', { class: 'ms-scheduler__grid' }, gridKids),
        ]),
      ]),
    );
  }
}

export class MsFormDesignerElement extends MsElement {
  private _store = createFormDesignerStore(DEFAULT_DESIGNER_FIELDS, 'Web Components 表单设计器');
  private _mode: 'design' | 'schema' = 'design';

  protected render(): void {
    const state = this._store.getState();
    const selected = state.fields.find((f) => f.id === state.selectedId) ?? null;

    const designTab = hEl(
      'button',
      {
        type: 'button',
        class: 'ms-form-designer__btn',
        'data-active': this._mode === 'design' ? '' : null,
      },
      '可视化编排',
    );
    designTab.addEventListener('click', () => {
      this._mode = 'design';
      this.render();
    });
    const schemaTab = hEl(
      'button',
      {
        type: 'button',
        class: 'ms-form-designer__btn',
        'data-active': this._mode === 'schema' ? '' : null,
      },
      'JSON Schema',
    );
    schemaTab.addEventListener('click', () => {
      this._mode = 'schema';
      this.render();
    });

    const paletteKinds: readonly { kind: FormFieldKind; label: string }[] = [
      { kind: 'text', label: '单行文本' },
      { kind: 'number', label: '数值输入' },
      { kind: 'select', label: '下拉选择' },
      { kind: 'checkbox', label: '勾选开关' },
      { kind: 'textarea', label: '多行文本' },
      { kind: 'date', label: '日期选择' },
    ];

    const body =
      this._mode === 'schema'
        ? hEl(
            'pre',
            { class: 'ms-form-designer__schema' },
            JSON.stringify(exportFormJsonSchema(state.title, state.fields), null, 2),
          )
        : hEl('div', { class: 'ms-form-designer__workspace' }, [
            hEl('div', { class: 'ms-form-designer__panel' }, [
              hEl('h4', { class: 'ms-form-designer__panel-title' }, '字段组件箱'),
              ...paletteKinds.map((p) => {
                const btn = hEl(
                  'button',
                  { type: 'button', class: 'ms-form-designer__palette-btn' },
                  [hEl('span', {}, p.label), hEl('span', {}, '＋')],
                );
                btn.addEventListener('click', () => {
                  this._store.addField(p.kind);
                  this.render();
                });
                return btn;
              }),
            ]),
            hEl('div', { class: 'ms-form-designer__panel' }, [
              hEl('h4', { class: 'ms-form-designer__panel-title' }, '表单画布'),
              ...state.fields.map((f) => {
                const selBtn = hEl(
                  'button',
                  { type: 'button', class: 'ms-form-designer__select-btn' },
                  `${f.label}${f.required ? ' *' : ''}`,
                );
                selBtn.addEventListener('click', () => {
                  this._store.selectField(f.id);
                  this.render();
                });
                const rmBtn = hEl(
                  'button',
                  { type: 'button', class: 'ms-form-designer__btn' },
                  '删除',
                );
                rmBtn.addEventListener('click', () => {
                  this._store.removeField(f.id);
                  this.render();
                });
                const ctrl =
                  f.kind === 'select'
                    ? hEl(
                        'select',
                        { class: 'ms-form-designer__select' },
                        (f.options ?? ['选项一']).map((o) => hEl('option', {}, o)),
                      )
                    : f.kind === 'textarea'
                      ? hEl('textarea', {
                          class: 'ms-form-designer__textarea',
                          placeholder: f.placeholder ?? '',
                        })
                      : f.kind === 'checkbox'
                        ? hEl('label', { class: 'ms-form-designer__check-row' }, [
                            hEl('input', { type: 'checkbox', class: 'ms-form-designer__checkbox' }),
                            f.label,
                          ])
                        : hEl('input', {
                            type:
                              f.kind === 'number' ? 'number' : f.kind === 'date' ? 'date' : 'text',
                            class: 'ms-form-designer__input',
                            placeholder: f.placeholder ?? '',
                          });
                return hEl(
                  'div',
                  {
                    class: 'ms-form-designer__field',
                    'data-selected': state.selectedId === f.id ? '' : null,
                  },
                  [hEl('div', { class: 'ms-form-designer__field-top' }, [selBtn, rmBtn]), ctrl],
                );
              }),
            ]),
            hEl('div', { class: 'ms-form-designer__panel' }, [
              hEl('h4', { class: 'ms-form-designer__panel-title' }, '属性检查器'),
              ...(selected
                ? (() => {
                    const labelInp = hEl('input', {
                      type: 'text',
                      class: 'ms-form-designer__input',
                      value: selected.label,
                    }) as HTMLInputElement;
                    labelInp.addEventListener('change', () => {
                      this._store.updateField(selected.id, { label: labelInp.value });
                      this.render();
                    });
                    const reqBox = hEl('input', {
                      type: 'checkbox',
                      class: 'ms-form-designer__checkbox',
                      checked: Boolean(selected.required),
                    }) as HTMLInputElement;
                    reqBox.addEventListener('change', () => {
                      this._store.updateField(selected.id, { required: reqBox.checked });
                      this.render();
                    });
                    return [
                      labelInp,
                      hEl('label', { class: 'ms-form-designer__check-row' }, [
                        reqBox,
                        '设为必填项',
                      ]),
                    ];
                  })()
                : [hEl('p', { class: 'ms-browser-sub' }, '点击画布字段编辑属性')]),
              hEl(
                'pre',
                { class: 'ms-form-designer__schema', style: 'max-block-size:11rem;overflow:auto' },
                JSON.stringify(exportFormJsonSchema(state.title, state.fields), null, 2),
              ),
            ]),
          ]);

    this.replaceChildren(
      hEl('section', { class: 'ms-form-designer' }, [
        hEl('div', { class: 'ms-form-designer__head' }, [
          hEl('h3', { class: 'ms-browser-title' }, `${state.title}（${state.fields.length} 字段）`),
          hEl('div', { class: 'ms-form-designer__tabs' }, [designTab, schemaTab]),
        ]),
        body,
      ]),
    );
  }
}

export function registerBatch3Elements(): void {
  defineElement('ms-hardware-bridge', MsHardwareBridgeElement);
  defineElement('ms-opfs-drive', MsOpfsDriveElement);
  defineElement('ms-calendar-scheduler', MsCalendarSchedulerElement);
  defineElement('ms-form-designer', MsFormDesignerElement);
}

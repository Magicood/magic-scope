import { listOpfsFiles, probeHardwareCapabilities, writeOpfsFile } from '@magic-scope/browser';
import {
  createFormDesignerStore,
  DEFAULT_DESIGNER_FIELDS,
  exportFormJsonSchema,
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
  protected render(): void {
    const events = [
      {
        id: 'w1',
        title: 'WC 架构对齐',
        dayIndex: 0,
        startMinute: 540,
        durationMinutes: 90,
        tone: 'primary' as const,
      },
      {
        id: 'w2',
        title: '并发任务示例',
        dayIndex: 0,
        startMinute: 570,
        durationMinutes: 60,
        tone: 'accent' as const,
      },
    ];
    const positioned = layoutDayEvents(events, 8, 18);
    this.replaceChildren(
      hEl('section', { class: 'ms-scheduler' }, [
        hEl('div', { class: 'ms-scheduler__bar' }, [
          hEl('h3', { class: 'ms-browser-title' }, 'Web Components 日程调度器'),
          hEl(
            'span',
            { class: 'ms-browser-sub' },
            `周一并发自动分 ${positioned[0]?.laneCount ?? 1} 列`,
          ),
        ]),
        hEl(
          'div',
          { class: 'ms-hw-bridge__devices' },
          positioned.map((p) =>
            hEl('div', { class: 'ms-hw-bridge__device' }, [
              hEl('strong', null, p.event.title),
              hEl(
                'span',
                { class: 'ms-browser-sub' },
                `${formatMinutesLabel(p.event.startMinute)} · 泳道 ${p.lane + 1}/${p.laneCount}`,
              ),
            ]),
          ),
        ),
      ]),
    );
  }
}

export class MsFormDesignerElement extends MsElement {
  private _store = createFormDesignerStore(DEFAULT_DESIGNER_FIELDS, 'Web Components 表单设计器');

  protected render(): void {
    const state = this._store.getState();
    const addBtn = hEl(
      'button',
      { type: 'button', class: 'ms-form-designer__btn ms-form-designer__btn--primary' },
      '+ 新增字段',
    );
    addBtn.addEventListener('click', () => {
      this._store.addField('text');
      this.render();
    });
    this.replaceChildren(
      hEl('section', { class: 'ms-form-designer' }, [
        hEl('div', { class: 'ms-form-designer__head' }, [
          hEl('h3', { class: 'ms-browser-title' }, `${state.title}（${state.fields.length} 字段）`),
          addBtn,
        ]),
        hEl(
          'pre',
          { class: 'ms-form-designer__schema' },
          JSON.stringify(exportFormJsonSchema(state.title, state.fields), null, 2),
        ),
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

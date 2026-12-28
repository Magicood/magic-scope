import { cx } from '@magic-scope/core';
import { defineElement, hEl, MsElement } from '../base';

export interface WcStepItem {
  title: string;
  description?: string;
}

export class MsStepsElement extends MsElement {
  static observedAttributes = ['items', 'current', 'direction', 'label-placement', 'tone'];
  protected render(): void {
    const items = this.json<WcStepItem[]>('items', []);
    const current = this.num('current', 0);
    const direction = this.str('direction', 'horizontal');
    const labelPlacement = this.str('label-placement', 'horizontal');
    const tone = this.str('tone', 'primary');

    const ol = hEl('ol', { class: 'ms-steps__list' });
    items.forEach((it, idx) => {
      const st = idx < current ? 'finish' : idx === current ? 'process' : 'wait';
      const stepTone = st === 'wait' ? 'neutral' : tone;
      const isLast = idx === items.length - 1;
      const rail = hEl('div', { class: `ms-steps__rail ms-tone-${stepTone}` }, [
        hEl('span', { class: 'ms-steps__icon' }, [
          hEl('span', { class: 'ms-steps__icon-inner' }, st === 'finish' ? '✓' : String(idx + 1)),
        ]),
      ]);
      if (!isLast) {
        rail.appendChild(
          hEl('span', { class: cx('ms-steps__tail', st === 'finish' && 'ms-steps__tail--finish') }),
        );
      }
      const content = hEl('div', { class: 'ms-steps__content' }, [
        hEl('div', { class: 'ms-steps__title' }, it.title),
      ]);
      if (it.description) {
        content.appendChild(hEl('div', { class: 'ms-steps__description' }, it.description));
      }
      ol.appendChild(
        hEl('li', { class: `ms-steps__item ms-steps__item--${st}`, 'data-status': st }, [
          rail,
          content,
        ]),
      );
    });

    this.replaceChildren(
      hEl(
        'div',
        {
          class: cx(
            'ms-steps',
            `ms-steps--${direction}`,
            direction === 'horizontal' &&
              labelPlacement === 'vertical' &&
              'ms-steps--label-vertical',
            `ms-tone-${tone}`,
          ),
        },
        [ol],
      ),
    );
  }
}

export class MsDescriptionsElement extends MsElement {
  static observedAttributes = ['title', 'items', 'columns', 'bordered', 'layout', 'tone'];
  protected render(): void {
    const title = this.str('title', '');
    const items = this.json<Array<{ label: string; value: string }>>('items', []);
    const columns = this.num('columns', 2);
    const bordered = this.bool('bordered');
    const layout = this.str('layout', 'horizontal');
    const tone = this.str('tone', 'primary');

    const row = hEl('div', { class: 'ms-descriptions__row' });
    for (const it of items) {
      row.appendChild(
        hEl('div', { class: 'ms-descriptions__cell' }, [
          hEl('div', { class: 'ms-descriptions__label' }, [
            hEl('span', { class: 'ms-descriptions__label-text' }, it.label),
          ]),
          hEl('div', { class: 'ms-descriptions__content' }, it.value),
        ]),
      );
    }

    const children: HTMLElement[] = [];
    if (title) {
      children.push(
        hEl('div', { class: 'ms-descriptions__header' }, [
          hEl('div', { class: 'ms-descriptions__title' }, title),
        ]),
      );
    }
    children.push(hEl('div', { class: 'ms-descriptions__body' }, [row]));

    this.replaceChildren(
      hEl(
        'div',
        {
          class: cx(
            'ms-descriptions',
            `ms-descriptions--${layout}`,
            bordered && 'ms-descriptions--bordered',
            `ms-tone-${tone}`,
          ),
          style: `--ms-desc-cols-base:${columns}`,
        },
        children,
      ),
    );
  }
}

export class MsTimelineElement extends MsElement {
  static observedAttributes = ['items'];
  protected render(): void {
    const items = this.json<Array<{ title: string; time?: string; body?: string; tone?: string }>>(
      'items',
      [],
    );
    const ol = hEl('ol', { class: 'ms-timeline' });
    for (const it of items) {
      const header = hEl('div', { class: 'ms-timeline__header' }, [
        hEl('span', { class: 'ms-timeline__title' }, it.title),
      ]);
      if (it.time) header.appendChild(hEl('span', { class: 'ms-timeline__time' }, it.time));
      const content = hEl('div', { class: 'ms-timeline__content' }, [header]);
      if (it.body) content.appendChild(hEl('div', { class: 'ms-timeline__body' }, it.body));
      ol.appendChild(
        hEl(
          'li',
          {
            class: cx(
              'ms-timeline__item',
              it.tone && `ms-tone-${it.tone}`,
              it.tone && 'ms-timeline__item--toned',
            ),
          },
          [
            hEl('div', { class: 'ms-timeline__node' }, [
              hEl('span', { class: 'ms-timeline__dot' }),
              hEl('span', { class: 'ms-timeline__line' }),
            ]),
            content,
          ],
        ),
      );
    }
    this.replaceChildren(ol);
  }
}

export class MsResultElement extends MsElement {
  static observedAttributes = ['status', 'title', 'subtitle'];
  protected render(): void {
    const status = this.str('status', 'success');
    const tone = status === 'error' ? 'danger' : status;
    const title = this.str('title', '操作完成');
    const subtitle = this.str('subtitle', '');
    const children: HTMLElement[] = [
      hEl('div', { class: 'ms-result__icon' }, status === 'success' ? '✓' : '!'),
      hEl('h3', { class: 'ms-result__title' }, title),
    ];
    if (subtitle) children.push(hEl('p', { class: 'ms-result__subtitle' }, subtitle));
    this.replaceChildren(hEl('section', { class: cx('ms-result', `ms-tone-${tone}`) }, children));
  }
}

export class MsRateElement extends MsElement {
  static observedAttributes = ['value', 'count', 'tone'];
  private _val = 4;

  override connectedCallback(): void {
    this._val = this.num('value', 4);
    super.connectedCallback();
  }

  protected render(): void {
    const count = this.num('count', 5);
    const tone = this.str('tone', 'warning');
    const wrap = hEl('div', { class: cx('ms-rate', `ms-tone-${tone}`), role: 'radiogroup' });
    for (let i = 1; i <= count; i += 1) {
      const btn = hEl(
        'button',
        {
          type: 'button',
          class: cx('ms-rate__star', i <= this._val && 'ms-rate__star--active'),
          'aria-label': `${i} 星`,
        },
        '★',
      );
      btn.addEventListener('click', () => {
        this._val = i;
        this.emit('ms-change', { value: i });
        this.render();
      });
      wrap.appendChild(btn);
    }
    this.replaceChildren(wrap);
  }
}

export function registerExtendedElements(): void {
  defineElement('ms-steps', MsStepsElement);
  defineElement('ms-descriptions', MsDescriptionsElement);
  defineElement('ms-timeline', MsTimelineElement);
  defineElement('ms-result', MsResultElement);
  defineElement('ms-rate', MsRateElement);
}

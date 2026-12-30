import {
  buildRevealVars,
  type ConfigDensity,
  type ConfigFx,
  type ConfigMotion,
  type ConfigTone,
  getLocale,
  globalI18n,
  observeReveal,
  type RevealTrigger,
  type RevealVariant,
  resolveDataAttrs,
} from '@magic-scope/core';
import { defineElement, hEl, MsElement } from '../base';

/** `<ms-config-provider>` —— CSS-first 全局配置容器（density / motion / fx / tone / locale / tokens）。 */
export class MsConfigProviderElement extends MsElement {
  static observedAttributes = ['density', 'motion', 'fx', 'tone', 'locale', 'tokens'];

  protected override render(): void {
    const density = (this.getAttribute('density') ?? undefined) as ConfigDensity | undefined;
    const motion = (this.getAttribute('motion') ?? undefined) as ConfigMotion | undefined;
    const fx = (this.getAttribute('fx') ?? undefined) as ConfigFx | undefined;
    const tone = (this.getAttribute('tone') ?? undefined) as ConfigTone | undefined;
    const locale = this.getAttribute('locale') ?? undefined;
    const tokens = this.json<Record<string, string> | undefined>('tokens', undefined);

    const pack = locale ? getLocale(locale) : undefined;
    const attrs = resolveDataAttrs({ density, motion, fx, tone });
    this.runCleanups();
    if (locale) {
      const pop = globalI18n.pushScope({ locale });
      this.onCleanup(pop);
    }
    this.replaceChildren(
      hEl(
        'div',
        {
          className: 'ms-config-provider',
          lang: locale,
          dir: pack?.dir,
          style: tokens,
          ...attrs,
        },
        this.slotContent(),
      ),
    );
  }
}

/** `<ms-reveal>` —— 进场 / 滚动动效容器（复用 `@magic-scope/core` observeReveal + `reveal.css`）。 */
export class MsRevealElement extends MsElement {
  static observedAttributes = ['variant', 'trigger', 'distance', 'duration', 'delay', 'once'];

  protected override render(): void {
    const variant = this.str('variant', 'up') as RevealVariant;
    const trigger = this.str('trigger', 'view') as RevealTrigger;
    const once = this.getAttribute('once') !== 'false';
    const vars = buildRevealVars({
      distance: this.getAttribute('distance') ?? undefined,
      duration: this.getAttribute('duration') ?? undefined,
      delay: this.getAttribute('delay') ?? undefined,
    });

    const box = hEl('div', { 'data-ms-reveal': variant, style: vars }, this.slotContent());
    this.setContent(box);

    const stop = observeReveal(box, { trigger, once }, (inView) => {
      if (inView) {
        box.setAttribute('data-ms-inview', '');
        this.emit('ms-reveal');
      } else {
        box.removeAttribute('data-ms-inview');
      }
    });
    this.onCleanup(stop);
  }
}

export function registerProviderElements(): void {
  defineElement('ms-config-provider', MsConfigProviderElement);
  defineElement('ms-reveal', MsRevealElement);
}

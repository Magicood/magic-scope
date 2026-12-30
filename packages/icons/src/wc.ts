import {
  getIcon,
  type IconFlip,
  type IconTone,
  type IconVariant,
  renderIconDefinitionToSvg,
} from './index';

/**
 * `<ms-icon>` —— 零依赖原生 Web Component 图标元素。
 * 支持属性：name / size / variant (outline|duotone|solid) / stroke-width / absolute-stroke-width /
 * tone / color / duotone-opacity / rotate / flip / spin / label。
 */
export class MsIconElement extends HTMLElement {
  static observedAttributes = [
    'name',
    'size',
    'variant',
    'stroke-width',
    'absolute-stroke-width',
    'tone',
    'color',
    'duotone-opacity',
    'rotate',
    'flip',
    'spin',
    'label',
  ];

  connectedCallback(): void {
    this.style.display = 'inline-flex';
    this.style.alignItems = 'center';
    this.style.justifyContent = 'center';
    this.style.verticalAlign = 'middle';
    this.render();
  }

  attributeChangedCallback(): void {
    if (this.isConnected) this.render();
  }

  private render(): void {
    const name = this.getAttribute('name') ?? '';
    const def = getIcon(name);
    if (!def) {
      this.innerHTML = '';
      return;
    }

    const sizeAttr = this.getAttribute('size');
    const size = sizeAttr ? (Number.isNaN(Number(sizeAttr)) ? sizeAttr : Number(sizeAttr)) : 20;
    const swAttr = this.getAttribute('stroke-width');
    const strokeWidth = swAttr ? Number(swAttr) : 1.75;
    const rotAttr = this.getAttribute('rotate');
    const rotate = rotAttr ? Number(rotAttr) : undefined;
    const dupAttr = this.getAttribute('duotone-opacity');
    const duotoneOpacity = dupAttr ? Number(dupAttr) : 0.16;

    this.innerHTML = renderIconDefinitionToSvg(def, {
      size,
      variant: (this.getAttribute('variant') as IconVariant | null) ?? 'outline',
      strokeWidth: Number.isFinite(strokeWidth) ? strokeWidth : 1.75,
      absoluteStrokeWidth: this.hasAttribute('absolute-stroke-width'),
      tone: (this.getAttribute('tone') as IconTone | null) ?? 'inherit',
      color: this.getAttribute('color') ?? undefined,
      duotoneOpacity: Number.isFinite(duotoneOpacity) ? duotoneOpacity : 0.16,
      rotate: rotate !== undefined && Number.isFinite(rotate) ? rotate : undefined,
      flip: (this.getAttribute('flip') as IconFlip | null) ?? undefined,
      spin: this.hasAttribute('spin'),
      label: this.getAttribute('label') ?? undefined,
    });
  }
}

/** 幂等注册 `<ms-icon>` 自定义元素。 */
export function registerIconElement(): void {
  if (typeof customElements !== 'undefined' && !customElements.get('ms-icon')) {
    customElements.define('ms-icon', MsIconElement);
  }
}

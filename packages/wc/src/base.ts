/**
 * Web Components 基座 —— 零依赖、XSS 安全、SSR 友好、Light DOM 共享 @magic-scope/styles。
 */
import { globalI18n } from '@magic-scope/core';

const BaseHTMLElement: typeof HTMLElement =
  typeof HTMLElement !== 'undefined' ? HTMLElement : (class {} as unknown as typeof HTMLElement);

export type ChildSpec = Node | string | number | false | null | undefined | ChildSpec[];

/** 轻量 XSS 安全 DOM 构造器(文本一律走 createTextNode，绝不用 innerHTML)。 */
export function hEl<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props?: Record<string, unknown> | null,
  ...children: ChildSpec[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (props) {
    for (const [k, v] of Object.entries(props)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === 'className' || k === 'class') {
        node.setAttribute('class', String(v));
      } else if (k === 'style' && typeof v === 'object') {
        for (const [sk, sv] of Object.entries(v as Record<string, string>)) {
          if (sk.startsWith('--')) node.style.setProperty(sk, sv);
          else (node.style as unknown as Record<string, string>)[sk] = sv;
        }
      } else if (k.startsWith('on') && typeof v === 'function') {
        node.addEventListener(k.slice(2).toLowerCase(), v as EventListener);
      } else if (v === true) {
        node.setAttribute(k, '');
      } else {
        node.setAttribute(k, String(v));
      }
    }
  }
  const append = (c: ChildSpec): void => {
    if (c === undefined || c === null || c === false) return;
    if (Array.isArray(c)) {
      for (const item of c) append(item);
    } else if (c instanceof Node) {
      node.appendChild(c);
    } else {
      node.appendChild(document.createTextNode(String(c)));
    }
  };
  for (const child of children) append(child);
  return node;
}

/** 创建 SVG 元素。 */
export function hSvg(
  tag: string,
  props?: Record<string, unknown> | null,
  ...children: Element[]
): SVGElement {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  if (props) {
    for (const [k, v] of Object.entries(props)) {
      if (v === undefined || v === null || v === false) continue;
      node.setAttribute(k === 'className' ? 'class' : k, String(v));
    }
  }
  for (const child of children) node.appendChild(child);
  return node;
}

/**
 * MsElement —— 所有 `<ms-*>` 自定义元素的抽象基类。
 * 首次挂载时保存宿主初始子节点作为“插槽源”，属性变更重绘时自动复用，不丢失外部文案或子元素。
 */
export abstract class MsElement extends BaseHTMLElement {
  protected _slotNodes: Node[] = [];
  protected _captured = false;
  protected _cleanups: Array<() => void> = [];
  private _unsubI18n: (() => void) | null = null;
  private _lastLocale = '';

  connectedCallback(): void {
    if (!this._captured) {
      this._captured = true;
      this._slotNodes = Array.from(this.childNodes);
    }
    this._lastLocale = globalI18n.getState().locale;
    if (!this._unsubI18n && this.tagName !== 'MS-CONFIG-PROVIDER') {
      this._unsubI18n = globalI18n.subscribe(() => {
        const nextLocale = globalI18n.getState().locale;
        if (nextLocale !== this._lastLocale && this.isConnected && this._captured) {
          this._lastLocale = nextLocale;
          this.render();
        }
      });
    }
    this.render();
  }

  disconnectedCallback(): void {
    this._unsubI18n?.();
    this._unsubI18n = null;
    this.runCleanups();
  }

  attributeChangedCallback(): void {
    // 必须等首次 connectedCallback 完成初始插槽捕获后再响应属性变更；
    // 否则在 Chromium innerHTML 解析中 attributeChangedCallback 会早于 connectedCallback 执行并清空原始文本。
    if (this.isConnected && this._captured) {
      this.render();
    }
  }

  protected onCleanup(fn: () => void): void {
    this._cleanups.push(fn);
  }

  protected runCleanups(): void {
    while (this._cleanups.length > 0) {
      this._cleanups.pop()?.();
    }
  }

  /** 把捕获的外部子节点克隆或移入目标容器(保留事件/文案)。 */
  protected slotContent(): Node[] {
    return this._slotNodes.map((n) => n.cloneNode(true));
  }

  /** 读取捕获插槽的纯文本(常用于按钮 / 徽标 / 标签标签名)。 */
  protected slotText(): string {
    return this._slotNodes
      .map((n) => n.textContent ?? '')
      .join('')
      .trim();
  }

  protected str(name: string, fallback = ''): string {
    return this.getAttribute(name) ?? fallback;
  }

  protected bool(name: string): boolean {
    const val = this.getAttribute(name);
    return val !== null && val !== 'false';
  }

  protected num(name: string, fallback: number): number {
    const raw = this.getAttribute(name);
    if (raw === null) return fallback;
    const n = Number(raw);
    return Number.isFinite(n) ? n : fallback;
  }

  protected json<T>(name: string, fallback: T): T {
    const raw = this.getAttribute(name);
    if (!raw) return fallback;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  }

  protected emit<T = unknown>(name: string, detail?: T): void {
    this.dispatchEvent(
      new CustomEvent(name, {
        detail,
        bubbles: true,
        composed: true,
      }),
    );
  }

  protected setContent(...nodes: Array<Node | null | undefined>): void {
    this.runCleanups();
    this.replaceChildren(...nodes.filter((n): n is Node => n != null));
  }

  protected abstract render(): void;
}

/** 幂等注册 Custom Element(SSR / HMR 安全)。 */
export function defineElement(tag: string, ctor: CustomElementConstructor): void {
  if (typeof customElements !== 'undefined' && !customElements.get(tag)) {
    customElements.define(tag, ctor);
  }
}

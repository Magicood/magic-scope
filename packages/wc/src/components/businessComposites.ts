import { defineElement, MsElement } from '../base';

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export class MsProductZoomGalleryElement extends MsElement {
  static observedAttributes = ['title', 'price', 'zoom-scale', 'skus'];
  protected override render(): void {
    const title = this.str('title', 'Aurora Watch Pro · 钛金属智能腕表');
    const price = this.num('price', 2699);
    const scale = this.num('zoom-scale', 2.4);
    const skus = this.json<string[]>('skus', ['极光紫钛', '曜石黑陶', '樱绯玫瑰']);
    this.innerHTML = `<section class="ms-biz-card"><div class="ms-biz-head"><h3 class="ms-biz-title">${escapeHtml(title)}</h3><strong style="color:var(--ms-color-primary)">¥${price.toLocaleString()}</strong></div><div class="ms-pzoom__chips">${skus.map((s, i) => `<button type="button" class="ms-pzoom__chip" ${i === 0 ? 'data-active="true"' : ''}>${escapeHtml(s)}</button>`).join('')}</div><p class="ms-biz-muted">放大倍率：${scale}× · 规格数：${skus.length}</p></section>`;
  }
}

export class MsShoppingCartElement extends MsElement {
  static observedAttributes = ['item-name', 'unit-price', 'free-shipping-threshold'];
  private _qty = 1;
  protected override render(): void {
    const name = this.str('item-name', 'Aurora Watch Pro 钛金属表');
    const price = this.num('unit-price', 2699);
    const threshold = this.num('free-shipping-threshold', 3000);
    const total = this._qty * price;
    const pct = Math.min(100, Math.round((total / Math.max(1, threshold)) * 100));
    this.innerHTML = `<section class="ms-biz-card"><div class="ms-biz-head"><h3 class="ms-biz-title">${escapeHtml(name)}</h3><strong style="color:var(--ms-color-primary)">¥${total.toLocaleString()}</strong></div><div class="ms-cart__progress"><span style="inline-size:${pct}%"></span></div><p class="ms-biz-muted">数量 ${this._qty} · 包邮门槛 ¥${threshold.toLocaleString()}</p></section>`;
  }
}

export class MsCheckoutCashierElement extends MsElement {
  static observedAttributes = ['title', 'amount', 'order-no', 'default-channel'];
  protected override render(): void {
    const title = this.str('title', '多渠道统一收银台');
    const amount = this.num('amount', 3097);
    const orderNo = this.str('order-no', 'ORD-20261231-8842');
    const channel = this.str('default-channel', '支付宝支付');
    this.innerHTML = `<section class="ms-biz-card"><div class="ms-biz-head"><div><h3 class="ms-biz-title">${escapeHtml(title)}</h3><p class="ms-biz-muted">订单号：${escapeHtml(orderNo)}</p></div><strong style="color:var(--ms-color-primary)">¥${amount.toLocaleString()}</strong></div><p class="ms-biz-muted">默认支付渠道：${escapeHtml(channel)}</p></section>`;
  }
}

export class MsPricingTableElement extends MsElement {
  static observedAttributes = ['title', 'default-yearly', 'currency'];
  protected override render(): void {
    const title = this.str('title', 'SaaS 订阅方案对比');
    const yearly = this.getAttribute('default-yearly') !== 'false';
    const cur = this.str('currency', '¥');
    this.innerHTML = `<section class="ms-biz-card"><div class="ms-biz-head"><h3 class="ms-biz-title">${escapeHtml(title)}</h3><span class="ms-biz-muted">${yearly ? '按年计费（省 20%）' : '按月计费'}</span></div><p class="ms-biz-muted">开源版 ${escapeHtml(cur)}0/月 · 专业版 ${escapeHtml(cur)}${yearly ? 239 : 299}/月 · 企业版 ${escapeHtml(cur)}${yearly ? 799 : 999}/月</p></section>`;
  }
}

export class MsAuthCardElement extends MsElement {
  static observedAttributes = ['default-mode', 'default-account'];
  protected override render(): void {
    const mode = this.str('default-mode', 'login');
    const acc = this.str('default-account', 'dev@magic-scope.dev');
    this.innerHTML = `<section class="ms-biz-card ms-auth"><h3 class="ms-biz-title">一体化认证卡片</h3><p class="ms-biz-muted">模式：${escapeHtml(mode)} · 默认账号：${escapeHtml(acc)}</p></section>`;
  }
}

export class MsCommentReviewsElement extends MsElement {
  static observedAttributes = ['score', 'initial-likes'];
  protected override render(): void {
    const score = this.str('score', '4.9');
    const likes = this.num('initial-likes', 28);
    this.innerHTML = `<section class="ms-biz-card"><h3 class="ms-biz-title">商品评价与楼中楼 · ${escapeHtml(score)} ★</h3><p class="ms-biz-muted">默认点赞数：${likes} · 支持 5 星筛选与嵌套回复</p></section>`;
  }
}

export class MsAddressPickerElement extends MsElement {
  static observedAttributes = ['title', 'default-region'];
  protected override render(): void {
    const title = this.str('title', '收货地址簿与省市区三级联动');
    const region = this.str('default-region', '广东省 深圳市 南山区');
    this.innerHTML = `<section class="ms-biz-card"><h3 class="ms-biz-title">${escapeHtml(title)}</h3><p class="ms-biz-muted">当前默认区域：${escapeHtml(region)}</p></section>`;
  }
}

export class MsMediaLightboxElement extends MsElement {
  static observedAttributes = ['title', 'default-scale'];
  protected override render(): void {
    const title = this.str('title', '媒体灯箱画廊');
    const scale = this.num('default-scale', 100);
    this.innerHTML = `<section class="ms-biz-card"><h3 class="ms-biz-title">${escapeHtml(title)}</h3><p class="ms-biz-muted">初始缩放比例：${scale}% · 支持 90° 旋转与键盘导览</p></section>`;
  }
}

export class MsBeforeAfterSliderElement extends MsElement {
  static observedAttributes = ['title', 'before-label', 'after-label', 'initial-percent'];
  protected override render(): void {
    const title = this.str('title', '前后对比卷帘');
    const before = this.str('before-label', '优化前');
    const after = this.str('after-label', '优化后');
    const pct = this.num('initial-percent', 52);
    this.innerHTML = `<section class="ms-biz-card"><div class="ms-biz-head"><h3 class="ms-biz-title">${escapeHtml(title)}</h3><span class="ms-biz-muted">${escapeHtml(before)} vs ${escapeHtml(after)} · ${pct}%</span></div><div class="ms-cart__progress"><span style="inline-size:${pct}%"></span></div></section>`;
  }
}

export class MsKpiMetricGridElement extends MsElement {
  static observedAttributes = ['items'];
  protected override render(): void {
    const items = this.json<Array<{ label: string; value: string; delta: string }>>('items', [
      { label: '实时 GMV', value: '¥428,960', delta: '+18.4%' },
      { label: '支付转化率', value: '4.82%', delta: '+0.64%' },
    ]);
    this.innerHTML = `<section class="ms-kpi-grid">${items.map((it) => `<div class="ms-kpi-card"><span class="ms-biz-muted">${escapeHtml(it.label)}</span><div class="ms-kpi-card__val">${escapeHtml(it.value)}</div><span style="color:var(--ms-color-success);font-size:0.78rem">${escapeHtml(it.delta)}</span></div>`).join('')}</section>`;
  }
}

export function registerBusinessCompositeElements(): void {
  defineElement('ms-product-zoom-gallery', MsProductZoomGalleryElement);
  defineElement('ms-shopping-cart', MsShoppingCartElement);
  defineElement('ms-checkout-cashier', MsCheckoutCashierElement);
  defineElement('ms-pricing-table', MsPricingTableElement);
  defineElement('ms-auth-card', MsAuthCardElement);
  defineElement('ms-comment-reviews', MsCommentReviewsElement);
  defineElement('ms-address-picker', MsAddressPickerElement);
  defineElement('ms-media-lightbox', MsMediaLightboxElement);
  defineElement('ms-before-after-slider', MsBeforeAfterSliderElement);
  defineElement('ms-kpi-metric-grid', MsKpiMetricGridElement);
}

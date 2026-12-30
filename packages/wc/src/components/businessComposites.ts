import { defineElement, MsElement } from '../base';

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function renderBiz(title: string, body: string): string {
  return `<section class="ms-biz-card"><h3 class="ms-biz-title">${escapeHtml(title)}</h3><p class="ms-biz-muted">${escapeHtml(body)}</p></section>`;
}

export class MsProductZoomGalleryElement extends MsElement {
  protected override render(): void {
    this.innerHTML = renderBiz(
      '商品高清放大镜画廊 (<ms-product-zoom-gallery>)',
      '支持多图缩略切换、2.4× 局部放大镜与 SKU 规格联动。',
    );
  }
}

export class MsShoppingCartElement extends MsElement {
  protected override render(): void {
    this.innerHTML = renderBiz(
      '购物车清单 (<ms-shopping-cart>)',
      '支持全选/单选、步进改量、包邮进度条与优惠券核销。',
    );
  }
}

export class MsCheckoutCashierElement extends MsElement {
  protected override render(): void {
    this.innerHTML = renderBiz(
      '多渠道收银台 (<ms-checkout-cashier>)',
      '支持支付宝、微信支付、银联云闪付与免息分期结算。',
    );
  }
}

export class MsPricingTableElement extends MsElement {
  protected override render(): void {
    this.innerHTML = renderBiz(
      'SaaS 定价对比表 (<ms-pricing-table>)',
      '支持月付/年付切换、推荐档高亮与方案选择回调。',
    );
  }
}

export class MsAuthCardElement extends MsElement {
  protected override render(): void {
    this.innerHTML = renderBiz(
      '一体化认证卡片 (<ms-auth-card>)',
      '支持密码登录、短信 OTP 倒计时与注册密码强度条。',
    );
  }
}

export class MsCommentReviewsElement extends MsElement {
  protected override render(): void {
    this.innerHTML = renderBiz(
      '商品评价与楼中楼 (<ms-comment-reviews>)',
      '支持 5 星分布进度条、筛选好评、点赞与嵌套回复。',
    );
  }
}

export class MsAddressPickerElement extends MsElement {
  protected override render(): void {
    this.innerHTML = renderBiz(
      '收货地址簿 (<ms-address-picker>)',
      '支持省市区三级联动选择与默认地址管理。',
    );
  }
}

export class MsMediaLightboxElement extends MsElement {
  protected override render(): void {
    this.innerHTML = renderBiz(
      '媒体灯箱画廊 (<ms-media-lightbox>)',
      '支持缩放、90° 旋转、左右切换与键盘导览。',
    );
  }
}

export class MsBeforeAfterSliderElement extends MsElement {
  protected override render(): void {
    this.innerHTML = renderBiz(
      '前后对比卷帘 (<ms-before-after-slider>)',
      '支持拖拽与方向键调节前后视图分割比例。',
    );
  }
}

export class MsKpiMetricGridElement extends MsElement {
  protected override render(): void {
    this.innerHTML = renderBiz(
      '驾驶舱指标卡组 (<ms-kpi-metric-grid>)',
      '集成关键 KPI 数字、环比涨跌与内嵌微趋势图。',
    );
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

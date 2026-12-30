import { defineComponent, h, ref } from 'vue';
import { Sparkline } from './charts';

export const ProductZoomGallery = defineComponent({
  name: 'MsProductZoomGallery',
  setup() {
    const skus = ['极光紫钛', '曜石黑陶', '樱绯玫瑰'];
    const activeSku = ref(skus[0]);
    const zoom = ref(false);
    return () =>
      h('section', { class: 'ms-biz-card' }, [
        h('div', { class: 'ms-biz-head' }, [
          h('h3', { class: 'ms-biz-title' }, 'Aurora Watch Pro · 商品放大镜 (Vue 3)'),
          h('strong', { style: { color: 'var(--ms-color-primary)' } }, '¥2,699'),
        ]),
        h('div', { class: 'ms-pzoom__chips' }, [
          ...skus.map((s) =>
            h(
              'button',
              {
                key: s,
                type: 'button',
                class: 'ms-pzoom__chip',
                'data-active': activeSku.value === s ? 'true' : undefined,
                onClick: () => (activeSku.value = s),
              },
              s,
            ),
          ),
          h(
            'button',
            { type: 'button', class: 'ms-pzoom__chip', onClick: () => (zoom.value = !zoom.value) },
            zoom.value ? '关闭 2.4× 放大' : '开启 2.4× 放大',
          ),
        ]),
        h(
          'p',
          { class: 'ms-biz-muted' },
          `当前规格：${activeSku.value} · 放大状态：${zoom.value ? '开启' : '关闭'}`,
        ),
      ]);
  },
});

export const ShoppingCart = defineComponent({
  name: 'MsShoppingCart',
  setup() {
    const qty = ref(1);
    const total = () => qty.value * 2699;
    return () =>
      h('section', { class: 'ms-biz-card' }, [
        h('div', { class: 'ms-biz-head' }, [
          h('h3', { class: 'ms-biz-title' }, '购物车结算清单 (Vue 3)'),
          h(
            'strong',
            { style: { color: 'var(--ms-color-primary)' } },
            `¥${total().toLocaleString()}`,
          ),
        ]),
        h('div', { class: 'ms-cart__stepper' }, [
          h(
            'button',
            { type: 'button', onClick: () => (qty.value = Math.max(1, qty.value - 1)) },
            '-',
          ),
          h('span', null, String(qty.value)),
          h('button', { type: 'button', onClick: () => (qty.value += 1) }, '+'),
        ]),
      ]);
  },
});

export const CheckoutCashier = defineComponent({
  name: 'MsCheckoutCashier',
  setup() {
    const channel = ref('支付宝支付');
    return () =>
      h('section', { class: 'ms-biz-card' }, [
        h('h3', { class: 'ms-biz-title' }, '多渠道收银台 (Vue 3)'),
        h(
          'div',
          { class: 'ms-pzoom__chips' },
          ['支付宝支付', '微信支付', '银联云闪付', '免息分期付'].map((ch) =>
            h(
              'button',
              {
                key: ch,
                type: 'button',
                class: 'ms-pzoom__chip',
                'data-active': channel.value === ch ? 'true' : undefined,
                onClick: () => (channel.value = ch),
              },
              ch,
            ),
          ),
        ),
        h('p', { class: 'ms-biz-muted' }, `已选支付渠道：${channel.value}`),
      ]);
  },
});

export const PricingTable = defineComponent({
  name: 'MsPricingTable',
  setup() {
    const yearly = ref(true);
    return () =>
      h('section', { class: 'ms-biz-card' }, [
        h('div', { class: 'ms-biz-head' }, [
          h('h3', { class: 'ms-biz-title' }, 'SaaS 定价对比表 (Vue 3)'),
          h(
            'button',
            {
              type: 'button',
              class: 'ms-pzoom__chip',
              onClick: () => (yearly.value = !yearly.value),
            },
            yearly.value ? '年付（省 20%）' : '月付',
          ),
        ]),
        h(
          'p',
          { class: 'ms-biz-muted' },
          `专业版：¥${yearly.value ? 239 : 299}/月 · 企业版：¥${yearly.value ? 799 : 999}/月`,
        ),
      ]);
  },
});

export const AuthCard = defineComponent({
  name: 'MsAuthCard',
  setup() {
    const mode = ref<'login' | 'otp'>('login');
    return () =>
      h('section', { class: 'ms-biz-card ms-auth' }, [
        h('h3', { class: 'ms-biz-title' }, '认证登录卡片 (Vue 3)'),
        h('div', { class: 'ms-pzoom__chips' }, [
          h(
            'button',
            {
              type: 'button',
              class: 'ms-pzoom__chip',
              'data-active': mode.value === 'login' ? 'true' : undefined,
              onClick: () => (mode.value = 'login'),
            },
            '密码登录',
          ),
          h(
            'button',
            {
              type: 'button',
              class: 'ms-pzoom__chip',
              'data-active': mode.value === 'otp' ? 'true' : undefined,
              onClick: () => (mode.value = 'otp'),
            },
            '验证码登录',
          ),
        ]),
      ]);
  },
});

export const CommentReviews = defineComponent({
  name: 'MsCommentReviews',
  setup() {
    const likes = ref(28);
    return () =>
      h('section', { class: 'ms-biz-card' }, [
        h('h3', { class: 'ms-biz-title' }, '商品评价与楼中楼 (Vue 3 · 4.9 ★)'),
        h(
          'button',
          { type: 'button', class: 'ms-pzoom__chip', onClick: () => (likes.value += 1) },
          `👍 有用 (${likes.value})`,
        ),
      ]);
  },
});

export const AddressPicker = defineComponent({
  name: 'MsAddressPicker',
  setup() {
    const addr = ref('广东省 深圳市 南山区 科兴科学园 B 栋');
    return () =>
      h('section', { class: 'ms-biz-card' }, [
        h('h3', { class: 'ms-biz-title' }, '收货地址簿与三级联动 (Vue 3)'),
        h('p', { class: 'ms-biz-muted' }, `当前默认：${addr.value}`),
      ]);
  },
});

export const MediaLightbox = defineComponent({
  name: 'MsMediaLightbox',
  setup() {
    const zoom = ref(100);
    return () =>
      h('section', { class: 'ms-biz-card' }, [
        h('h3', { class: 'ms-biz-title' }, '媒体灯箱画廊 (Vue 3)'),
        h(
          'button',
          {
            type: 'button',
            class: 'ms-pzoom__chip',
            onClick: () => (zoom.value = zoom.value >= 200 ? 100 : zoom.value + 25),
          },
          `缩放比例：${zoom.value}%`,
        ),
      ]);
  },
});

export const BeforeAfterSlider = defineComponent({
  name: 'MsBeforeAfterSlider',
  setup() {
    const pct = ref(50);
    return () =>
      h('section', { class: 'ms-biz-card' }, [
        h('div', { class: 'ms-biz-head' }, [
          h('h3', { class: 'ms-biz-title' }, `前后对比卷帘 (Vue 3 · ${pct.value}%)`),
          h('div', { class: 'ms-pzoom__chips' }, [
            h(
              'button',
              {
                type: 'button',
                class: 'ms-pzoom__chip',
                onClick: () => (pct.value = Math.max(10, pct.value - 15)),
              },
              '← 15%',
            ),
            h(
              'button',
              {
                type: 'button',
                class: 'ms-pzoom__chip',
                onClick: () => (pct.value = Math.min(90, pct.value + 15)),
              },
              '+15% →',
            ),
          ]),
        ]),
        h('div', { class: 'ms-cart__progress' }, [
          h('span', { style: { inlineSize: `${pct.value}%` } }),
        ]),
      ]);
  },
});

export const KpiMetricGrid = defineComponent({
  name: 'MsKpiMetricGrid',
  setup() {
    return () =>
      h('section', { class: 'ms-kpi-grid' }, [
        h('div', { class: 'ms-kpi-card' }, [
          h('span', { class: 'ms-biz-muted' }, '今日 GMV (Vue 3)'),
          h('div', { class: 'ms-kpi-card__val' }, '¥428,960'),
          h(Sparkline, { data: [32, 36, 42, 48, 61], width: 96, height: 28 }),
        ]),
      ]);
  },
});

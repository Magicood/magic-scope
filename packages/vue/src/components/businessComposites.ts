import { defineComponent, h, type PropType, ref } from 'vue';
import { Sparkline } from './charts';

export const ProductZoomGallery = defineComponent({
  name: 'MsProductZoomGallery',
  props: {
    title: { type: String, default: 'Aurora Watch Pro · 钛金属智能腕表' },
    price: { type: Number, default: 2699 },
    skus: {
      type: Array as PropType<string[]>,
      default: () => ['极光紫钛', '曜石黑陶', '樱绯玫瑰'],
    },
    zoomScale: { type: Number, default: 2.4 },
  },
  emits: ['addToCart'],
  setup(props, { emit }) {
    const activeSku = ref(props.skus[0] ?? '默认规格');
    const zoom = ref(false);
    return () =>
      h('section', { class: 'ms-biz-card' }, [
        h('div', { class: 'ms-biz-head' }, [
          h('h3', { class: 'ms-biz-title' }, props.title),
          h(
            'strong',
            { style: { color: 'var(--ms-color-primary)' } },
            `¥${props.price.toLocaleString()}`,
          ),
        ]),
        h('div', { class: 'ms-pzoom__chips' }, [
          ...props.skus.map((s) =>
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
            zoom.value ? `关闭 ${props.zoomScale}× 放大` : `开启 ${props.zoomScale}× 放大`,
          ),
          h(
            'button',
            {
              type: 'button',
              class: 'ms-pzoom__chip',
              onClick: () => emit('addToCart', { sku: activeSku.value, price: props.price }),
            },
            '加入购物车',
          ),
        ]),
        h(
          'p',
          { class: 'ms-biz-muted' },
          `当前规格：${activeSku.value} · 放大倍率：${props.zoomScale}×（${zoom.value ? '已开启' : '未开启'}）`,
        ),
      ]);
  },
});

export const ShoppingCart = defineComponent({
  name: 'MsShoppingCart',
  props: {
    unitPrice: { type: Number, default: 2699 },
    itemName: { type: String, default: 'Aurora Watch Pro 钛金属表' },
    freeShippingThreshold: { type: Number, default: 3000 },
  },
  emits: ['checkout'],
  setup(props, { emit }) {
    const qty = ref(1);
    const total = () => qty.value * props.unitPrice;
    return () => {
      const sum = total();
      const ratio = Math.min(
        100,
        Math.round((sum / Math.max(1, props.freeShippingThreshold)) * 100),
      );
      return h('section', { class: 'ms-biz-card' }, [
        h('div', { class: 'ms-biz-head' }, [
          h('h3', { class: 'ms-biz-title' }, `${props.itemName} · 购物车`),
          h('strong', { style: { color: 'var(--ms-color-primary)' } }, `¥${sum.toLocaleString()}`),
        ]),
        h('div', { class: 'ms-cart__progress' }, [
          h('span', { style: { inlineSize: `${ratio}%` } }),
        ]),
        h(
          'p',
          { class: 'ms-biz-muted' },
          sum >= props.freeShippingThreshold
            ? '已达满额包邮门槛'
            : `再凑 ¥${props.freeShippingThreshold - sum} 享包邮`,
        ),
        h('div', { class: 'ms-biz-head' }, [
          h('div', { class: 'ms-cart__stepper' }, [
            h(
              'button',
              { type: 'button', onClick: () => (qty.value = Math.max(1, qty.value - 1)) },
              '-',
            ),
            h('span', null, String(qty.value)),
            h('button', { type: 'button', onClick: () => (qty.value += 1) }, '+'),
          ]),
          h(
            'button',
            {
              type: 'button',
              class: 'ms-pzoom__chip',
              onClick: () => emit('checkout', { qty: qty.value, total: sum }),
            },
            '去结算',
          ),
        ]),
      ]);
    };
  },
});

export const CheckoutCashier = defineComponent({
  name: 'MsCheckoutCashier',
  props: {
    title: { type: String, default: '多渠道统一收银台' },
    amount: { type: Number, default: 3097 },
    orderNo: { type: String, default: 'ORD-20261231-8842' },
    defaultChannel: { type: String, default: '支付宝支付' },
  },
  emits: ['pay'],
  setup(props, { emit }) {
    const channel = ref(props.defaultChannel);
    return () =>
      h('section', { class: 'ms-biz-card' }, [
        h('div', { class: 'ms-biz-head' }, [
          h('div', null, [
            h('h3', { class: 'ms-biz-title' }, props.title),
            h('p', { class: 'ms-biz-muted' }, `订单号：${props.orderNo}`),
          ]),
          h(
            'strong',
            { style: { color: 'var(--ms-color-primary)' } },
            `¥${props.amount.toLocaleString()}`,
          ),
        ]),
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
        h('div', { class: 'ms-biz-head' }, [
          h('p', { class: 'ms-biz-muted' }, `已选支付渠道：${channel.value}`),
          h(
            'button',
            {
              type: 'button',
              class: 'ms-pzoom__chip',
              onClick: () =>
                emit('pay', {
                  channel: channel.value,
                  amount: props.amount,
                  orderNo: props.orderNo,
                }),
            },
            `确认支付 ¥${props.amount.toLocaleString()}`,
          ),
        ]),
      ]);
  },
});

export const PricingTable = defineComponent({
  name: 'MsPricingTable',
  props: {
    title: { type: String, default: 'SaaS 订阅方案对比' },
    defaultYearly: { type: Boolean, default: true },
    currency: { type: String, default: '¥' },
  },
  emits: ['selectTier'],
  setup(props, { emit }) {
    const yearly = ref(props.defaultYearly);
    return () =>
      h('section', { class: 'ms-biz-card' }, [
        h('div', { class: 'ms-biz-head' }, [
          h('h3', { class: 'ms-biz-title' }, props.title),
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
        h('div', { class: 'ms-pzoom__chips' }, [
          ...[
            { id: 'free', name: '开源版', price: 0 },
            { id: 'pro', name: '专业版', price: yearly.value ? 239 : 299 },
            { id: 'ent', name: '企业版', price: yearly.value ? 799 : 999 },
          ].map((t) =>
            h(
              'button',
              {
                key: t.id,
                type: 'button',
                class: 'ms-pzoom__chip',
                onClick: () =>
                  emit('selectTier', { id: t.id, billing: yearly.value ? 'yearly' : 'monthly' }),
              },
              `${t.name} ${props.currency}${t.price}/月`,
            ),
          ),
        ]),
      ]);
  },
});

export const AuthCard = defineComponent({
  name: 'MsAuthCard',
  props: {
    defaultMode: { type: String as PropType<'login' | 'otp' | 'register'>, default: 'login' },
    defaultAccount: { type: String, default: 'dev@magic-scope.dev' },
  },
  emits: ['submitAuth'],
  setup(props, { emit }) {
    const mode = ref<'login' | 'otp' | 'register'>(props.defaultMode);
    return () =>
      h('section', { class: 'ms-biz-card ms-auth' }, [
        h('h3', { class: 'ms-biz-title' }, '一体化认证卡片'),
        h('div', { class: 'ms-pzoom__chips' }, [
          (['login', 'otp', 'register'] as const).map((m) =>
            h(
              'button',
              {
                key: m,
                type: 'button',
                class: 'ms-pzoom__chip',
                'data-active': mode.value === m ? 'true' : undefined,
                onClick: () => (mode.value = m),
              },
              m === 'login' ? '密码登录' : m === 'otp' ? '验证码登录' : '快速注册',
            ),
          ),
        ]),
        h('p', { class: 'ms-biz-muted' }, `默认账号：${props.defaultAccount}`),
        h(
          'button',
          {
            type: 'button',
            class: 'ms-pzoom__chip',
            onClick: () => emit('submitAuth', { mode: mode.value, account: props.defaultAccount }),
          },
          '提交认证',
        ),
      ]);
  },
});

export const CommentReviews = defineComponent({
  name: 'MsCommentReviews',
  props: {
    score: { type: Number, default: 4.9 },
    initialLikes: { type: Number, default: 28 },
  },
  emits: ['like'],
  setup(props, { emit }) {
    const likes = ref(props.initialLikes);
    return () =>
      h('section', { class: 'ms-biz-card' }, [
        h('h3', { class: 'ms-biz-title' }, `商品评价与楼中楼 · ${props.score} ★`),
        h(
          'button',
          {
            type: 'button',
            class: 'ms-pzoom__chip',
            onClick: () => {
              likes.value += 1;
              emit('like', likes.value);
            },
          },
          `👍 有用 (${likes.value})`,
        ),
      ]);
  },
});

export const AddressPicker = defineComponent({
  name: 'MsAddressPicker',
  props: {
    title: { type: String, default: '收货地址簿与省市区三级联动' },
    addresses: {
      type: Array as PropType<string[]>,
      default: () => ['广东省 深圳市 南山区 科兴科学园 B 栋', '浙江省 杭州市 西湖区 文三路 902'],
    },
  },
  emits: ['selectAddress'],
  setup(props, { emit }) {
    const selected = ref(props.addresses[0] ?? '');
    return () =>
      h('section', { class: 'ms-biz-card' }, [
        h('h3', { class: 'ms-biz-title' }, props.title),
        h(
          'div',
          { class: 'ms-pzoom__chips' },
          props.addresses.map((addr) =>
            h(
              'button',
              {
                key: addr,
                type: 'button',
                class: 'ms-pzoom__chip',
                'data-active': selected.value === addr ? 'true' : undefined,
                onClick: () => {
                  selected.value = addr;
                  emit('selectAddress', addr);
                },
              },
              addr,
            ),
          ),
        ),
      ]);
  },
});

export const MediaLightbox = defineComponent({
  name: 'MsMediaLightbox',
  props: {
    title: { type: String, default: '媒体灯箱画廊' },
    defaultScale: { type: Number, default: 100 },
  },
  setup(props) {
    const zoom = ref(props.defaultScale);
    return () =>
      h('section', { class: 'ms-biz-card' }, [
        h('h3', { class: 'ms-biz-title' }, props.title),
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
  props: {
    title: { type: String, default: '前后对比卷帘' },
    beforeLabel: { type: String, default: '优化前' },
    afterLabel: { type: String, default: '优化后' },
    initialPercent: { type: Number, default: 52 },
  },
  emits: ['percentChange'],
  setup(props, { emit }) {
    const pct = ref(props.initialPercent);
    const setPct = (next: number) => {
      pct.value = Math.max(10, Math.min(90, next));
      emit('percentChange', pct.value);
    };
    return () =>
      h('section', { class: 'ms-biz-card' }, [
        h('div', { class: 'ms-biz-head' }, [
          h(
            'h3',
            { class: 'ms-biz-title' },
            `${props.title}（${props.beforeLabel} vs ${props.afterLabel} · ${pct.value}%）`,
          ),
          h('div', { class: 'ms-pzoom__chips' }, [
            h(
              'button',
              { type: 'button', class: 'ms-pzoom__chip', onClick: () => setPct(pct.value - 15) },
              '← 15%',
            ),
            h(
              'button',
              { type: 'button', class: 'ms-pzoom__chip', onClick: () => setPct(pct.value + 15) },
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
  props: {
    trendVariant: { type: String as PropType<'area' | 'line' | 'bar'>, default: 'area' },
    items: {
      type: Array as PropType<
        Array<{ label: string; value: string; delta: string; trend: number[] }>
      >,
      default: () => [
        { label: '实时 GMV', value: '¥428,960', delta: '+18.4%', trend: [32, 36, 42, 48, 56, 61] },
        { label: '支付转化率', value: '4.82%', delta: '+0.64%', trend: [3.8, 4.1, 4.4, 4.6, 4.82] },
      ],
    },
  },
  setup(props) {
    return () =>
      h(
        'section',
        { class: 'ms-kpi-grid' },
        props.items.map((it) =>
          h('div', { key: it.label, class: 'ms-kpi-card' }, [
            h('span', { class: 'ms-biz-muted' }, it.label),
            h('div', { class: 'ms-kpi-card__val' }, it.value),
            h('div', { class: 'ms-kpi-card__foot' }, [
              h(
                'span',
                { style: { color: 'var(--ms-color-success)', fontSize: '0.78rem' } },
                it.delta,
              ),
              h(Sparkline, { data: it.trend, width: 88, height: 24, variant: props.trendVariant }),
            ]),
          ]),
        ),
      );
  },
});

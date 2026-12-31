import {
  AddressPicker,
  AuthCard,
  BeforeAfterSlider,
  CheckoutCashier,
  CommentReviews,
  Input,
  KpiMetricGrid,
  MediaLightbox,
  NumberInput,
  PricingTable,
  ProductZoomGallery,
  Select,
  ShoppingCart,
  Slider,
  Switch,
} from '@magic-scope/react';
import * as MsVue from '@magic-scope/vue';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createApp, h } from 'vue';
import {
  COMPOSITE_PROPS_SPEC,
  type CompId,
  type CompositeCodeOptions,
  getCompositeCodeSources,
} from '../core/labSnippets';
import { useShowcaseTranslator } from '../core/localeCatalog';
import { useThemePrefs } from '../core/themeState';
import { CodeBlock } from '../ui/CodeBlock';

const COMP_ITEMS: ReadonlyArray<{
  id: CompId;
  label: string;
  domain: string;
  compName: string;
  wcTag: string;
}> = [
  {
    id: 'product-zoom',
    label: '商品放大镜画廊',
    domain: '电商详情',
    compName: 'ProductZoomGallery',
    wcTag: 'ms-product-zoom-gallery',
  },
  {
    id: 'shopping-cart',
    label: '购物车结算清单',
    domain: '电商交易',
    compName: 'ShoppingCart',
    wcTag: 'ms-shopping-cart',
  },
  {
    id: 'checkout-cashier',
    label: '多渠道收银台',
    domain: '金融支付',
    compName: 'CheckoutCashier',
    wcTag: 'ms-checkout-cashier',
  },
  {
    id: 'pricing-table',
    label: 'SaaS 定价对比表',
    domain: 'SaaS 商业化',
    compName: 'PricingTable',
    wcTag: 'ms-pricing-table',
  },
  {
    id: 'auth-card',
    label: '登录注册 OTP 卡',
    domain: '账户认证',
    compName: 'AuthCard',
    wcTag: 'ms-auth-card',
  },
  {
    id: 'comment-reviews',
    label: '商品评价与楼中楼',
    domain: '社区互动',
    compName: 'CommentReviews',
    wcTag: 'ms-comment-reviews',
  },
  {
    id: 'address-picker',
    label: '收货地址三级联动',
    domain: '电商履约',
    compName: 'AddressPicker',
    wcTag: 'ms-address-picker',
  },
  {
    id: 'media-lightbox',
    label: '媒体灯箱画廊',
    domain: '图像媒体',
    compName: 'MediaLightbox',
    wcTag: 'ms-media-lightbox',
  },
  {
    id: 'before-after',
    label: '前后对比卷帘',
    domain: '视觉对比',
    compName: 'BeforeAfterSlider',
    wcTag: 'ms-before-after-slider',
  },
  {
    id: 'kpi-grid',
    label: 'KPI 经营指标卡组',
    domain: '数据看板',
    compName: 'KpiMetricGrid',
    wcTag: 'ms-kpi-metric-grid',
  },
];

function VueCompositeStage({ id, opts }: { id: CompId; opts: CompositeCodeOptions }) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const serialized = JSON.stringify(opts);
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const o = JSON.parse(serialized) as CompositeCodeOptions;
    const map: Record<CompId, unknown> = {
      'product-zoom': MsVue.ProductZoomGallery,
      'shopping-cart': MsVue.ShoppingCart,
      'checkout-cashier': MsVue.CheckoutCashier,
      'pricing-table': MsVue.PricingTable,
      'auth-card': MsVue.AuthCard,
      'comment-reviews': MsVue.CommentReviews,
      'address-picker': MsVue.AddressPicker,
      'media-lightbox': MsVue.MediaLightbox,
      'before-after': MsVue.BeforeAfterSlider,
      'kpi-grid': MsVue.KpiMetricGrid,
    };
    const propsMap: Record<CompId, Record<string, unknown>> = {
      'product-zoom': { price: o.productPrice, zoomScale: o.zoomScale },
      'shopping-cart': { freeShippingThreshold: o.freeShipThreshold },
      'checkout-cashier': { amount: o.cashierAmount },
      'pricing-table': { defaultYearly: o.defaultYearly, currency: o.currency },
      'auth-card': { defaultMode: o.authMode },
      'comment-reviews': { score: 4.9, initialLikes: 28 },
      'address-picker': { title: o.addressTitle },
      'media-lightbox': { defaultScale: Math.round(o.lightboxScale * 100) },
      'before-after': {
        beforeLabel: o.beforeLabel,
        afterLabel: o.afterLabel,
        initialPercent: o.initialPercent,
      },
      'kpi-grid': { trendVariant: o.kpiVariant },
    };
    const comp = map[id] as Parameters<typeof h>[0];
    const app = createApp({ render: () => h(comp, propsMap[id]) });
    app.mount(el);
    return () => {
      app.unmount();
      el.innerHTML = '';
    };
  }, [id, serialized]);
  return <div ref={hostRef} style={{ inlineSize: '100%' }} />;
}

function WcCompositeStage({
  tag,
  id,
  opts,
}: {
  tag: string;
  id: CompId;
  opts: CompositeCodeOptions;
}) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const serialized = JSON.stringify(opts);
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const o = JSON.parse(serialized) as CompositeCodeOptions;
    const node = document.createElement(tag);
    if (id === 'product-zoom') {
      node.setAttribute('price', String(o.productPrice));
      node.setAttribute('zoom-scale', String(o.zoomScale));
    } else if (id === 'shopping-cart') {
      node.setAttribute('free-shipping-threshold', String(o.freeShipThreshold));
    } else if (id === 'checkout-cashier') {
      node.setAttribute('amount', String(o.cashierAmount));
    } else if (id === 'pricing-table') {
      node.setAttribute('default-yearly', String(o.defaultYearly));
      node.setAttribute('currency', o.currency);
    } else if (id === 'auth-card') {
      node.setAttribute('default-mode', o.authMode);
    } else if (id === 'address-picker') {
      node.setAttribute('title', o.addressTitle);
    } else if (id === 'media-lightbox') {
      node.setAttribute('default-scale', String(Math.round(o.lightboxScale * 100)));
    } else if (id === 'before-after') {
      node.setAttribute('before-label', o.beforeLabel);
      node.setAttribute('after-label', o.afterLabel);
      node.setAttribute('initial-percent', String(o.initialPercent));
    }
    el.replaceChildren(node);
    return () => {
      el.innerHTML = '';
    };
  }, [tag, id, serialized]);
  return <div ref={hostRef} style={{ inlineSize: '100%' }} />;
}

/** 常用业务复合组件实验室（全 10 项支持三框架实时参数配置 + 完整可运行代码 + API 速查表）。 */
export function CompositesLab() {
  const prefs = useThemePrefs();
  const tr = useShowcaseTranslator(prefs.locale);
  const [fw, setFw] = useState<'react' | 'vue' | 'wc'>('react');
  const [active, setActive] = useState<CompId>('product-zoom');

  const [zoomScale, setZoomScale] = useState(2.4);
  const [productPrice, setProductPrice] = useState(2699);
  const [freeShipThreshold, setFreeShipThreshold] = useState(3000);
  const [couponCode, setCouponCode] = useState('AURORA20');
  const [cashierAmount, setCashierAmount] = useState(3097);
  const [defaultYearly, setDefaultYearly] = useState(true);
  const [currency, setCurrency] = useState('¥');
  const [authMode, setAuthMode] = useState<'login' | 'otp' | 'register'>('login');
  const [allowPostReview, setAllowPostReview] = useState(true);
  const [addressTitle, setAddressTitle] = useState('收货地址簿与省市区三级联动');
  const [lightboxScale, setLightboxScale] = useState(1);
  const [beforeLabel, setBeforeLabel] = useState('优化前 · 原始视图');
  const [afterLabel, setAfterLabel] = useState('优化后 · 极光材质');
  const [initialPercent, setInitialPercent] = useState(52);
  const [kpiVariant, setKpiVariant] = useState<'area' | 'line' | 'bar'>('area');

  const opts: CompositeCodeOptions = useMemo(
    () => ({
      zoomScale,
      productPrice,
      freeShipThreshold,
      couponCode,
      cashierAmount,
      defaultYearly,
      currency,
      authMode,
      allowPostReview,
      addressTitle,
      lightboxScale,
      beforeLabel,
      afterLabel,
      initialPercent,
      kpiVariant,
    }),
    [
      zoomScale,
      productPrice,
      freeShipThreshold,
      couponCode,
      cashierAmount,
      defaultYearly,
      currency,
      authMode,
      allowPostReview,
      addressTitle,
      lightboxScale,
      beforeLabel,
      afterLabel,
      initialPercent,
      kpiVariant,
    ],
  );

  const meta = useMemo(() => COMP_ITEMS.find((i) => i.id === active) ?? COMP_ITEMS[0], [active]);
  const codeSources = useMemo(() => getCompositeCodeSources(active, opts), [active, opts]);
  const propRows = COMPOSITE_PROPS_SPEC[active];

  return (
    <article className="sc-view sc-lab">
      <header className="sc-studio-hero">
        <div className="sc-studio-hero__badge">
          {tr('🧩 常用业务复合组件（Composite Widgets） · 电商 / SaaS / 支付 / 媒体开箱即用')}
        </div>
        <h1 className="sc-studio-hero__title">
          {tr('覆盖高频真实业务模块，')}
          <span className="sc-studio-hero__accent">{tr('告别重复拼装常规页面')}</span>
        </h1>
        <p className="sc-studio-hero__desc">
          {tr(
            '清晰界定三层架构：本栏收纳开箱即用的高频业务复合组件（支持 React / Vue 3 / Web Components 实时参数配置与一键复制带参代码）；数据表格与 10 大纯自研图表归入「表格与图表」；重度算法工作台归入「企业复杂场景引擎」。',
          )}
        </p>

        <div className="sc-studio-hero__actions">
          {(
            [
              ['react', 'React 完整实验室 (10)'],
              ['vue', 'Vue 3 原生版'],
              ['wc', 'Web Components 原生版'],
            ] as const
          ).map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              className="sc-mode-btn"
              data-active={fw === k ? '' : undefined}
              onClick={() => setFw(k)}
            >
              {tr(lbl)}
            </button>
          ))}
        </div>

        <div className="sc-icons-cats" role="tablist" aria-label={tr('业务复合组件切换')}>
          {COMP_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active === item.id}
              className="sc-mode-btn"
              data-active={active === item.id ? '' : undefined}
              onClick={() => setActive(item.id)}
            >
              {tr(item.label)}
            </button>
          ))}
        </div>
      </header>

      {/* 全 10 项业务复合组件实时参数配置面板 */}
      <section className="ms-biz-card sc-param-bar" aria-label={tr('实时参数配置')}>
        <div className="sc-param-bar__title">⚙ {meta.compName} 实时参数配置</div>
        <div className="sc-param-bar__controls">
          {active === 'product-zoom' && (
            <>
              <div className="sc-param-inline">
                <span>zoomScale</span>
                <Select
                  size="sm"
                  aria-label="放大倍率"
                  value={String(zoomScale)}
                  options={[
                    { value: '1.8', label: tr('1.8× 轻度') },
                    { value: '2.4', label: tr('2.4× 标准') },
                    { value: '3.2', label: tr('3.2× 超清') },
                  ]}
                  onChange={(v) => setZoomScale(Number(v))}
                />
              </div>
              <div className="sc-param-inline">
                <span>price (¥)</span>
                <NumberInput
                  size="sm"
                  aria-label="售价"
                  value={productPrice}
                  min={99}
                  max={99999}
                  step={100}
                  onValueChange={(n) => n !== null && setProductPrice(n)}
                />
              </div>
            </>
          )}
          {active === 'shopping-cart' && (
            <>
              <div className="sc-param-inline">
                <span>freeShippingThreshold</span>
                <NumberInput
                  size="sm"
                  aria-label="包邮门槛"
                  value={freeShipThreshold}
                  min={100}
                  max={10000}
                  step={100}
                  onValueChange={(n) => n !== null && setFreeShipThreshold(n)}
                />
              </div>
              <div className="sc-param-inline">
                <span>couponCode</span>
                <Input
                  size="sm"
                  aria-label="有效优惠码"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                />
              </div>
            </>
          )}
          {active === 'checkout-cashier' && (
            <div className="sc-param-inline">
              <span>amount (¥)</span>
              <NumberInput
                size="sm"
                aria-label="订单金额"
                value={cashierAmount}
                min={10}
                max={99999}
                step={100}
                onValueChange={(n) => n !== null && setCashierAmount(n)}
              />
            </div>
          )}
          {active === 'pricing-table' && (
            <>
              <Switch
                size="sm"
                checked={defaultYearly}
                onChange={(e) => setDefaultYearly(e.target.checked)}
              >
                defaultYearly 默认年付
              </Switch>
              <div className="sc-param-inline">
                <span>currency</span>
                <Select
                  size="sm"
                  aria-label="货币符号"
                  value={currency}
                  options={[
                    { value: '¥', label: tr('¥ 人民币') },
                    { value: '$', label: tr('$ 美元') },
                    { value: '€', label: tr('€ 欧元') },
                  ]}
                  onChange={(v) => setCurrency(String(v))}
                />
              </div>
            </>
          )}
          {active === 'auth-card' && (
            <div className="sc-param-inline">
              <span>defaultMode</span>
              <Select
                size="sm"
                aria-label="默认登录模式"
                value={authMode}
                options={[
                  { value: 'login', label: tr('login 密码登录') },
                  { value: 'otp', label: tr('otp 短信验证码') },
                  { value: 'register', label: tr('register 快速注册') },
                ]}
                onChange={(v) => setAuthMode(v as 'login' | 'otp' | 'register')}
              />
            </div>
          )}
          {active === 'comment-reviews' && (
            <Switch
              size="sm"
              checked={allowPostReview}
              onChange={(e) => setAllowPostReview(e.target.checked)}
            >
              allowPost 允许访客发布新评价
            </Switch>
          )}
          {active === 'address-picker' && (
            <div className="sc-param-inline" style={{ minInlineSize: '15rem' }}>
              <span>title</span>
              <Input
                size="sm"
                aria-label="地址簿标题"
                value={addressTitle}
                onChange={(e) => setAddressTitle(e.target.value)}
              />
            </div>
          )}
          {active === 'media-lightbox' && (
            <div className="sc-param-inline">
              <span>defaultScale</span>
              <Select
                size="sm"
                aria-label="初始缩放倍率"
                value={String(lightboxScale)}
                options={[
                  { value: '1', label: tr('100% 原始') },
                  { value: '1.25', label: tr('125% 轻放大') },
                  { value: '1.5', label: tr('150% 特写') },
                ]}
                onChange={(v) => setLightboxScale(Number(v))}
              />
            </div>
          )}
          {active === 'before-after' && (
            <>
              <div className="sc-param-inline" style={{ minInlineSize: '11rem' }}>
                <span>initialPercent: {initialPercent}%</span>
                <Slider
                  size="sm"
                  min={15}
                  max={85}
                  value={initialPercent}
                  onValueChange={setInitialPercent}
                  aria-label="初始分割比例"
                />
              </div>
              <div className="sc-param-inline">
                <span>beforeLabel</span>
                <Input
                  size="sm"
                  aria-label="左侧文案"
                  value={beforeLabel}
                  onChange={(e) => setBeforeLabel(e.target.value)}
                />
              </div>
              <div className="sc-param-inline">
                <span>afterLabel</span>
                <Input
                  size="sm"
                  aria-label="右侧文案"
                  value={afterLabel}
                  onChange={(e) => setAfterLabel(e.target.value)}
                />
              </div>
            </>
          )}
          {active === 'kpi-grid' && (
            <div className="sc-param-inline">
              <span>trendVariant</span>
              <Select
                size="sm"
                aria-label="微图形态"
                value={kpiVariant}
                options={[
                  { value: 'area', label: tr('area 面积微图') },
                  { value: 'line', label: tr('line 折线微图') },
                  { value: 'bar', label: tr('bar 柱状微图') },
                ]}
                onChange={(v) => setKpiVariant(v as 'area' | 'line' | 'bar')}
              />
            </div>
          )}
        </div>
      </section>

      {fw === 'react' ? (
        <section>
          {active === 'product-zoom' ? (
            <ProductZoomGallery price={productPrice} zoomScale={zoomScale} />
          ) : null}
          {active === 'shopping-cart' ? (
            <ShoppingCart freeShippingThreshold={freeShipThreshold} couponCode={couponCode} />
          ) : null}
          {active === 'checkout-cashier' ? <CheckoutCashier amount={cashierAmount} /> : null}
          {active === 'pricing-table' ? (
            <PricingTable
              key={`${defaultYearly}-${currency}`}
              defaultYearly={defaultYearly}
              currency={currency}
            />
          ) : null}
          {active === 'auth-card' ? <AuthCard key={authMode} defaultMode={authMode} /> : null}
          {active === 'comment-reviews' ? <CommentReviews allowPost={allowPostReview} /> : null}
          {active === 'address-picker' ? <AddressPicker title={tr(addressTitle)} /> : null}
          {active === 'media-lightbox' ? (
            <MediaLightbox key={lightboxScale} defaultScale={lightboxScale} />
          ) : null}
          {active === 'before-after' ? (
            <BeforeAfterSlider
              key={initialPercent}
              beforeLabel={tr(beforeLabel)}
              afterLabel={tr(afterLabel)}
              initialPercent={initialPercent}
            />
          ) : null}
          {active === 'kpi-grid' ? <KpiMetricGrid trendVariant={kpiVariant} /> : null}
        </section>
      ) : fw === 'vue' ? (
        <VueCompositeStage id={active} opts={opts} />
      ) : (
        <WcCompositeStage tag={meta.wcTag} id={active} opts={opts} />
      )}

      <div className="sc-icon-inspector__code">
        <CodeBlock sources={codeSources} preferredFramework={fw} defaultOpen />
      </div>

      <section className="ms-biz-card sc-api-spec" aria-label={tr('配置项说明')}>
        <div className="ms-biz-head">
          <h3 className="ms-biz-title">
            {meta.compName} · {tr('核心配置项（Props / Events / Attributes）')}
          </h3>
          <span className="ms-biz-muted">{meta.domain} · 开箱即用并支持按业务字段定制</span>
        </div>
        <div className="sc-api-table-wrap">
          <table className="sc-api-table">
            <thead>
              <tr>
                <th>属性名</th>
                <th>类型</th>
                <th>默认值</th>
                <th>配置说明</th>
              </tr>
            </thead>
            <tbody>
              {propRows.map((row) => (
                <tr key={row.prop}>
                  <td>
                    <code>{row.prop}</code>
                  </td>
                  <td>
                    <code>{row.type}</code>
                  </td>
                  <td>
                    <code>{tr(row.defaultVal)}</code>
                  </td>
                  <td>{tr(row.desc)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </article>
  );
}

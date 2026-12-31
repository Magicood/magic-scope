import {
  AddressPicker,
  AuthCard,
  BeforeAfterSlider,
  CheckoutCashier,
  CommentReviews,
  KpiMetricGrid,
  MediaLightbox,
  PricingTable,
  ProductZoomGallery,
  ShoppingCart,
} from '@magic-scope/react';
import * as MsVue from '@magic-scope/vue';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createApp, h } from 'vue';
import { COMPOSITE_PROPS_SPEC, type CompId, getCompositeCodeSources } from '../core/labSnippets';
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

function VueCompositeStage({ id }: { id: CompId }) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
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
    const comp = map[id] as Parameters<typeof h>[0];
    const app = createApp({ render: () => h(comp) });
    app.mount(el);
    return () => {
      app.unmount();
      el.innerHTML = '';
    };
  }, [id]);
  return <div ref={hostRef} style={{ inlineSize: '100%' }} />;
}

function WcCompositeStage({ tag }: { tag: string }) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    el.replaceChildren(document.createElement(tag));
    return () => {
      el.innerHTML = '';
    };
  }, [tag]);
  return <div ref={hostRef} style={{ inlineSize: '100%' }} />;
}

/** 常用业务复合组件实验室（与重度企业场景引擎、表格图表清晰分层）。 */
export function CompositesLab() {
  const prefs = useThemePrefs();
  const tr = useShowcaseTranslator(prefs.locale);
  const [fw, setFw] = useState<'react' | 'vue' | 'wc'>('react');
  const [active, setActive] = useState<CompId>('product-zoom');

  const meta = useMemo(() => COMP_ITEMS.find((i) => i.id === active) ?? COMP_ITEMS[0], [active]);
  const codeSources = useMemo(() => getCompositeCodeSources(active), [active]);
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
            '清晰界定三层架构：本栏收纳开箱即用的高频业务复合组件（商品放大镜、购物车、收银台、定价表、认证卡、楼中楼评论、地址簿、灯箱画廊、前后对比卷帘、KPI 指标卡）；数据表格与 10 大纯自研图表归入「表格与图表」独立大类；带重度底层算法的工作台归入「企业复杂场景引擎」。',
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

      {fw === 'react' ? (
        <section>
          {active === 'product-zoom' ? <ProductZoomGallery /> : null}
          {active === 'shopping-cart' ? <ShoppingCart /> : null}
          {active === 'checkout-cashier' ? <CheckoutCashier /> : null}
          {active === 'pricing-table' ? <PricingTable /> : null}
          {active === 'auth-card' ? <AuthCard /> : null}
          {active === 'comment-reviews' ? <CommentReviews /> : null}
          {active === 'address-picker' ? <AddressPicker /> : null}
          {active === 'media-lightbox' ? <MediaLightbox /> : null}
          {active === 'before-after' ? <BeforeAfterSlider /> : null}
          {active === 'kpi-grid' ? <KpiMetricGrid /> : null}
        </section>
      ) : fw === 'vue' ? (
        <VueCompositeStage id={active} />
      ) : (
        <WcCompositeStage tag={meta.wcTag} />
      )}

      <div className="sc-icon-inspector__code">
        <CodeBlock sources={codeSources} preferredFramework={fw} defaultOpen />
      </div>

      <section className="ms-biz-card sc-api-spec" aria-label={tr('配置项说明')}>
        <div className="ms-biz-head">
          <h3 className="ms-biz-title">
            {meta.compName} · {tr('核心配置项（Props / Events）')}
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
                    <code>{row.defaultVal}</code>
                  </td>
                  <td>{row.desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </article>
  );
}

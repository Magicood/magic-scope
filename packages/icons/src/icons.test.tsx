// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { render } from '@testing-library/react';
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import {
  BUILTIN_ICONS,
  createIconSprite,
  getIcon,
  ICON_CATEGORIES,
  ICONS_FINANCE,
  listIcons,
  registerIcons,
  renderIconSvg,
  resolveIconPlan,
  searchIcons,
  toIconComponentName,
  unregisterCustomIcon,
} from './index';
import {
  CurrencyCnyIcon,
  IconProvider,
  MsIcon,
  PayAlipayIcon,
  PayWechatIcon,
  SearchIcon,
  SparklesIcon,
  WalletIcon,
} from './react';
import {
  MsIcon as VueMsIcon,
  PayWechatIcon as VuePayWechatIcon,
  SparklesIcon as VueSparklesIcon,
  WalletIcon as VueWalletIcon,
} from './vue';
import { registerIconElement } from './wc';

describe('@magic-scope/icons 纯自研多框架图标库', () => {
  it('内置 152 枚原创图标覆盖全 11 大类（含 24 枚金融与支付专题），名称唯一且几何原语合法', () => {
    expect(ICON_CATEGORIES.length).toBe(11);
    expect(ICONS_FINANCE.length).toBe(24);
    expect(BUILTIN_ICONS.length).toBe(152);

    const seen = new Set<string>();
    const catSet = new Set(ICON_CATEGORIES.map((c) => c.id));
    for (const def of BUILTIN_ICONS) {
      expect(def.name).toMatch(/^[a-z0-9-]+$/);
      expect(seen.has(def.name)).toBe(false);
      seen.add(def.name);
      expect(catSet.has(def.category)).toBe(true);
      expect(def.label.length).toBeGreaterThan(0);
      expect(def.keywords.length).toBeGreaterThan(0);
      expect(def.nodes.length).toBeGreaterThan(0);
    }

    const financeNames = ICONS_FINANCE.map((i) => i.name);
    expect(financeNames).toEqual(
      expect.arrayContaining([
        'wallet',
        'bank',
        'vault',
        'coins',
        'banknote',
        'currency-cny',
        'currency-usd',
        'currency-eur',
        'candlestick-chart',
        'pay-alipay',
        'pay-wechat',
        'pay-unionpay',
        'pay-card-chip',
        'pay-qr',
        'pay-nfc',
        'pay-pos',
        'pay-transfer',
        'pay-refund',
        'pay-installment',
        'pay-escrow',
        'pay-invoice',
      ]),
    );
    expect(toIconComponentName('pay-alipay')).toBe('PayAlipayIcon');
    expect(toIconComponentName('shield-check')).toBe('ShieldCheckIcon');
  });

  it('支持空心 outline / 双色 duotone / 真·实心 solid（SVG mask 内部镂空 + 纯线条自动加粗）与 Sprite 编译', () => {
    expect(searchIcons('支付宝', 'finance').map((i) => i.name)).toContain('pay-alipay');
    expect(searchIcons('微信支付').map((i) => i.name)).toContain('pay-wechat');
    expect(searchIcons('极光').some((i) => i.name === 'sparkles')).toBe(true);
    expect(searchIcons('workflow', 'enterprise').map((i) => i.name)).toContain('workflow');

    const outlineSvg = renderIconSvg('pay-alipay', { size: 24, variant: 'outline' });
    const duotoneSvg = renderIconSvg('pay-alipay', {
      size: 24,
      variant: 'duotone',
      tone: 'primary',
    });
    const solidSvg = renderIconSvg('pay-alipay', {
      size: 24,
      variant: 'solid',
      label: '支付宝支付',
    });

    expect(outlineSvg).toContain('viewBox="0 0 24 24"');
    expect(outlineSvg).not.toContain('fill="currentColor"');
    expect(outlineSvg).not.toContain('<mask');

    expect(duotoneSvg).toContain('fill-opacity="0.18"');
    expect(duotoneSvg).toContain('--ms-color-primary');

    expect(solidSvg).toContain('fill="currentColor"');
    expect(solidSvg).toContain('<defs><mask id="');
    expect(solidSvg).toContain('<g mask="url(#');
    expect(solidSvg).toContain('role="img"');
    expect(solidSvg).toContain('<title>支付宝支付</title>');

    // 纯线条开放图标在 solid 模式下自动加粗以对齐视觉重量
    const arrowDef = getIcon('arrow-right');
    if (!arrowDef) throw new Error('arrow-right icon missing');
    const arrowOutline = resolveIconPlan(arrowDef, 'outline', 1.75);
    const arrowSolid = resolveIconPlan(arrowDef, 'solid', 1.75);
    expect(arrowSolid.effectiveStrokeWidth).toBeGreaterThan(arrowOutline.effectiveStrokeWidth);

    const spriteSolid = createIconSprite(['pay-alipay', 'wallet'], 'ms-icon-', 'solid');
    expect(spriteSolid).toContain('<symbol id="ms-icon-pay-alipay"');
    expect(spriteSolid).toContain('<symbol id="ms-icon-wallet"');
    expect(spriteSolid).toMatch(/<mask id="ms-sp-pay-alipay-\d+"/);
    expect(spriteSolid).toMatch(/mask="url\(#ms-sp-wallet-\d+\)"/);
  });

  it('支持业务白标自定义图标 registerIcons / unregisterCustomIcon（含 cutout 镂空）', () => {
    registerIcons([
      {
        name: 'brand-acme',
        label: 'ACME 品牌标',
        category: 'finance',
        keywords: ['acme', 'brand'],
        nodes: [
          { tag: 'circle', attrs: { cx: 12, cy: 12, r: 8 }, fillable: true },
          { tag: 'line', attrs: { x1: 8, y1: 12, x2: 16, y2: 12 }, cutout: true },
        ],
      },
    ]);
    expect(getIcon('brand-acme')?.label).toBe('ACME 品牌标');
    expect(listIcons().length).toBe(153);
    expect(renderIconSvg('brand-acme', { variant: 'duotone' })).toContain('fill-opacity="0.18"');
    expect(renderIconSvg('brand-acme', { variant: 'solid' })).toContain('<mask id="');
    expect(unregisterCustomIcon('brand-acme')).toBe(true);
    expect(unregisterCustomIcon('sparkles')).toBe(false);
  });

  it('React 适配器支持 <MsIcon>、金融支付具名组件、IconProvider 全局默认与实心 <mask> 镂空', () => {
    const { container } = render(
      <IconProvider size={24} variant="solid" strokeWidth={2}>
        <PayAlipayIcon tone="info" label="支付宝" />
        <PayWechatIcon tone="success" />
        <WalletIcon variant="outline" />
        <CurrencyCnyIcon variant="duotone" />
        <SearchIcon />
        <SparklesIcon variant="solid" spin />
        <MsIcon name="shield-check" tone="success" label="安全认证" />
      </IconProvider>,
    );
    const svgs = container.querySelectorAll('svg');
    expect(svgs.length).toBe(7);
    expect(svgs[0]).toHaveAttribute('role', 'img');
    expect(svgs[0]).toHaveAttribute('width', '24');
    expect(svgs[0]?.querySelector('mask')).not.toBeNull();
    expect(svgs[0]?.querySelector('g[mask]')).not.toBeNull();
    expect(svgs[1]?.querySelector('mask')).not.toBeNull();
    expect(svgs[2]?.querySelector('mask')).toBeNull();
    expect(svgs[3]?.innerHTML).toContain('fill-opacity="0.18"');
    expect(svgs[4]).toHaveAttribute('aria-hidden', 'true');
    expect(svgs[5]).toHaveClass('ms-icon--solid', 'ms-icon--spin');
    expect(svgs[6]?.querySelector('mask')).not.toBeNull();
  });

  it('Vue 3 适配器支持 <MsIcon>、金融支付具名组件与实心 <mask> 镂空渲染', () => {
    const wrapper = mount(VueMsIcon, {
      props: { name: 'pay-alipay', size: 22, variant: 'solid', tone: 'primary', label: '支付宝' },
    });
    const svg = wrapper.find('svg');
    expect(svg.exists()).toBe(true);
    expect(svg.attributes('role')).toBe('img');
    expect(svg.attributes('width')).toBe('22');
    expect(svg.find('mask').exists()).toBe(true);
    expect(svg.find('g[mask]').exists()).toBe(true);

    const namedWechat = mount(VuePayWechatIcon, { attrs: { variant: 'solid' } });
    expect(namedWechat.find('mask').exists()).toBe(true);

    const namedWallet = mount(VueWalletIcon, { attrs: { variant: 'outline' } });
    expect(namedWallet.find('mask').exists()).toBe(false);

    const namedSparkles = mount(VueSparklesIcon);
    expect(namedSparkles.find('svg').exists()).toBe(true);
  });

  it('Web Components 适配器 <ms-icon> 支持动态属性响应与实心 <mask> 镂空渲染', () => {
    registerIconElement();
    const el = document.createElement('ms-icon');
    el.setAttribute('name', 'currency-cny');
    el.setAttribute('size', '28');
    el.setAttribute('variant', 'solid');
    el.setAttribute('tone', 'warning');
    document.body.appendChild(el);

    expect(el.querySelector('svg')).not.toBeNull();
    expect(el.querySelector('svg')?.getAttribute('width')).toBe('28');
    expect(el.querySelector('mask')).not.toBeNull();
    expect(el.innerHTML).toContain('fill="currentColor"');

    el.setAttribute('variant', 'duotone');
    expect(el.querySelector('mask')).toBeNull();
    expect(el.innerHTML).toContain('fill-opacity="0.18"');

    el.setAttribute('name', 'pay-unionpay');
    el.setAttribute('label', '银联云闪付');
    expect(el.querySelector('title')?.textContent).toBe('银联云闪付');
    el.remove();
  });
});

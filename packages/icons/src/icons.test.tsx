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
  listIcons,
  registerIcons,
  renderIconSvg,
  searchIcons,
  toIconComponentName,
  unregisterCustomIcon,
} from './index';
import { IconProvider, MsIcon, SearchIcon, SparklesIcon } from './react';
import { MsIcon as VueMsIcon, SparklesIcon as VueSparklesIcon } from './vue';
import { registerIconElement } from './wc';

describe('@magic-scope/icons 纯自研多框架图标库', () => {
  it('内置 128 枚原创图标覆盖全 10 大类，名称唯一且几何原语完整合法', () => {
    expect(BUILTIN_ICONS.length).toBe(128);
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
    expect(toIconComponentName('shield-check')).toBe('ShieldCheckIcon');
  });

  it('支持中英文检索、分类过滤、三风格 SVG 字符串输出与 SVG Sprite 编译', () => {
    expect(searchIcons('极光').some((i) => i.name === 'sparkles')).toBe(true);
    expect(searchIcons('workflow', 'enterprise').map((i) => i.name)).toContain('workflow');

    const outlineSvg = renderIconSvg('sparkles', { size: 24, variant: 'outline' });
    const duotoneSvg = renderIconSvg('sparkles', { size: 24, variant: 'duotone', tone: 'primary' });
    const solidSvg = renderIconSvg('sparkles', { size: 24, variant: 'solid', label: 'AI 星芒' });

    expect(outlineSvg).toContain('viewBox="0 0 24 24"');
    expect(duotoneSvg).toContain('fill-opacity="0.16"');
    expect(duotoneSvg).toContain('--ms-color-primary');
    expect(solidSvg).toContain('role="img"');
    expect(solidSvg).toContain('<title>AI 星芒</title>');

    const sprite = createIconSprite(['search', 'sparkles']);
    expect(sprite).toContain('<symbol id="ms-icon-search"');
    expect(sprite).toContain('<symbol id="ms-icon-sparkles"');
  });

  it('支持业务白标自定义图标 registerIcons / unregisterCustomIcon', () => {
    registerIcons([
      {
        name: 'brand-acme',
        label: 'ACME 品牌标',
        category: 'enterprise',
        keywords: ['acme', 'brand'],
        nodes: [{ tag: 'circle', attrs: { cx: 12, cy: 12, r: 8 }, fillable: true }],
      },
    ]);
    expect(getIcon('brand-acme')?.label).toBe('ACME 品牌标');
    expect(listIcons().length).toBe(129);
    expect(renderIconSvg('brand-acme', { variant: 'duotone' })).toContain('fill-opacity="0.16"');
    expect(unregisterCustomIcon('brand-acme')).toBe(true);
    expect(unregisterCustomIcon('sparkles')).toBe(false);
  });

  it('React 适配器支持 <MsIcon>、具名组件、IconProvider 全局默认与三风格无障碍', () => {
    const { container } = render(
      <IconProvider size={24} variant="duotone" strokeWidth={2}>
        <MsIcon name="shield-check" tone="success" label="安全认证" />
        <SearchIcon />
        <SparklesIcon variant="solid" spin />
      </IconProvider>,
    );
    const svgs = container.querySelectorAll('svg');
    expect(svgs.length).toBe(3);
    expect(svgs[0]).toHaveAttribute('role', 'img');
    expect(svgs[0]).toHaveAttribute('width', '24');
    expect(svgs[0]).toHaveAttribute('stroke-width', '2');
    expect(svgs[1]).toHaveAttribute('aria-hidden', 'true');
    expect(svgs[2]).toHaveClass('ms-icon--solid', 'ms-icon--spin');
  });

  it('Vue 3 适配器支持 <MsIcon> 与具名图标组件渲染', () => {
    const wrapper = mount(VueMsIcon, {
      props: { name: 'workflow', size: 22, variant: 'duotone', tone: 'primary', label: '审批流' },
    });
    const svg = wrapper.find('svg');
    expect(svg.exists()).toBe(true);
    expect(svg.attributes('role')).toBe('img');
    expect(svg.attributes('width')).toBe('22');

    const named = mount(VueSparklesIcon);
    expect(named.find('svg').exists()).toBe(true);
  });

  it('Web Components 适配器 <ms-icon> 支持动态属性响应与三风格渲染', () => {
    registerIconElement();
    const el = document.createElement('ms-icon');
    el.setAttribute('name', 'sparkles');
    el.setAttribute('size', '28');
    el.setAttribute('variant', 'duotone');
    el.setAttribute('tone', 'accent');
    document.body.appendChild(el);

    expect(el.querySelector('svg')).not.toBeNull();
    expect(el.querySelector('svg')?.getAttribute('width')).toBe('28');
    expect(el.innerHTML).toContain('fill-opacity="0.16"');

    el.setAttribute('name', 'shield-check');
    el.setAttribute('label', '合规');
    expect(el.querySelector('title')?.textContent).toBe('合规');
    el.remove();
  });
});

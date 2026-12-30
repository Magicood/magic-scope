// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { applyDocumentLocale, registerAll, toast } from './index';

beforeAll(() => {
  registerAll();
});

afterEach(() => {
  document.body.innerHTML = '';
  toast.clear();
});

function mountHtml(html: string): HTMLElement {
  const host = document.createElement('div');
  host.innerHTML = html;
  document.body.appendChild(host);
  return host;
}

function mustQuery<T extends Element = HTMLElement>(root: ParentNode, selector: string): T {
  const el = root.querySelector<T>(selector);
  if (!el) throw new Error(`Expected element matching "${selector}"`);
  return el;
}

describe('@magic-scope/wc Actions', () => {
  it('<ms-button> 渲染属性、loading 态并支持动态更新', () => {
    const host = mountHtml('<ms-button variant="solid" tone="accent" size="lg">提交</ms-button>');
    const el = mustQuery(host, 'ms-button');
    const btn = mustQuery<HTMLButtonElement>(el, 'button');
    expect(btn.className).toContain('ms-button--solid');
    expect(btn.className).toContain('ms-tone-accent');
    expect(btn.textContent).toContain('提交');

    el.setAttribute('loading', '');
    const btn2 = mustQuery<HTMLButtonElement>(el, 'button');
    expect(btn2.disabled).toBe(true);
    expect(btn2.getAttribute('aria-busy')).toBe('true');
  });

  it('回归:attributeChangedCallback 早于 connectedCallback 触发时不丢初始文本且不嵌套按钮', () => {
    const el = document.createElement('ms-button') as HTMLElement & {
      attributeChangedCallback?: () => void;
    };
    el.textContent = '保留原文';
    // 模拟 Chromium innerHTML 反应队列:元素已入树但尚未执行 connectedCallback 时先触发属性回调
    const shadowHost = document.createElement('div');
    document.body.appendChild(shadowHost);
    el.setAttribute('variant', 'solid');
    el.attributeChangedCallback?.();
    shadowHost.appendChild(el);
    expect(el.querySelectorAll('button').length).toBe(1);
    expect(el.textContent).toContain('保留原文');
  });

  it('<ms-toggle> / <ms-copy-button> / <ms-link> / <ms-button-group>', () => {
    const host = mountHtml(`
      <ms-button-group>
        <ms-button>A</ms-button>
      </ms-button-group>
      <ms-toggle>切换</ms-toggle>
      <ms-copy-button value="magic"></ms-copy-button>
      <ms-link href="https://example.com" external>文档</ms-link>
    `);
    expect(host.querySelector('[role="group"]')?.className).toContain('ms-button-group--attached');

    const toggle = mustQuery(host, 'ms-toggle');
    let detail: unknown;
    toggle.addEventListener('ms-change', (e) => {
      detail = (e as CustomEvent).detail;
    });
    mustQuery<HTMLButtonElement>(toggle, 'button').click();
    expect(detail).toEqual({ pressed: true });
    expect(toggle.hasAttribute('pressed')).toBe(true);

    const a = mustQuery<HTMLAnchorElement>(host, 'ms-link a');
    expect(a.getAttribute('target')).toBe('_blank');
  });
});

describe('@magic-scope/wc Inputs', () => {
  it('<ms-input> / <ms-textarea> / <ms-switch> / <ms-checkbox> / <ms-radio-group>', () => {
    const host = mountHtml(`
      <ms-input value="abc" clearable show-count max-length="10"></ms-input>
      <ms-textarea value="hello" show-count></ms-textarea>
      <ms-switch label="深色模式"></ms-switch>
      <ms-checkbox label="同意条款" description="请仔细阅读"></ms-checkbox>
      <ms-radio-group variant="card" options='[{"value":"a","label":"方案 A"},{"value":"b","label":"方案 B"}]'></ms-radio-group>
    `);

    const inputEl = mustQuery(host, 'ms-input');
    expect(inputEl.querySelector('.ms-input__count')?.textContent).toBe('3/10');
    mustQuery<HTMLButtonElement>(inputEl, '.ms-input__action').click();
    expect(mustQuery<HTMLInputElement>(inputEl, 'input').value).toBe('');

    const sw = mustQuery(host, 'ms-switch');
    let swDetail: unknown;
    sw.addEventListener('ms-change', (e) => {
      swDetail = (e as CustomEvent).detail;
    });
    mustQuery<HTMLInputElement>(sw, 'input').click();
    expect(swDetail).toEqual({ checked: true });

    const cb = mustQuery(host, 'ms-checkbox');
    mustQuery<HTMLInputElement>(cb, 'input').click();
    expect(cb.hasAttribute('checked')).toBe(true);

    const rg = mustQuery(host, 'ms-radio-group');
    expect(rg.querySelectorAll('input[type="radio"]').length).toBe(2);
  });

  it('<ms-slider> / <ms-number-input> / <ms-select>', () => {
    const host = mountHtml(`
      <ms-slider value="60" show-value></ms-slider>
      <ms-number-input value="0.1" step="0.2"></ms-number-input>
      <ms-select options='[{"value":"react","label":"React"},{"value":"wc","label":"Web Components"}]'></ms-select>
    `);
    expect(host.querySelector('ms-slider output')?.textContent).toBe('60');

    const ni = mustQuery(host, 'ms-number-input');
    let numVal: unknown;
    ni.addEventListener('ms-change', (e) => {
      numVal = (e as CustomEvent).detail;
    });
    mustQuery<HTMLButtonElement>(ni, '.ms-number-input__step--inc').click();
    expect(numVal).toEqual({ value: 0.3 });

    const sel = mustQuery(host, 'ms-select');
    mustQuery<HTMLButtonElement>(sel, 'button.ms-select').click();
    const opts = sel.querySelectorAll<HTMLElement>('.ms-select__option');
    expect(opts.length).toBe(2);
    opts[1]?.click();
    expect(sel.getAttribute('value')).toBe('wc');
    expect(sel.querySelector('.ms-select__value')?.textContent).toBe('Web Components');
  });
});

describe('@magic-scope/wc Display & Feedback', () => {
  it('<ms-card> / <ms-badge> / <ms-tag> / <ms-avatar> / <ms-kbd> / <ms-empty> / <ms-statistic> / <ms-divider>', () => {
    const host = mountHtml(`
      <ms-card title="节点状态" subtitle="实时监控">正文内容</ms-card>
      <ms-badge count="128" max="99"></ms-badge>
      <ms-tag closable>原生标准</ms-tag>
      <ms-avatar name="Lyra Vex" status="online"></ms-avatar>
      <ms-kbd keys="⌘,K"></ms-kbd>
      <ms-empty></ms-empty>
      <ms-statistic title="吞吐" value="99.9" suffix="%" trend="up" delta="+2.4%"></ms-statistic>
      <ms-divider label="分割线"></ms-divider>
    `);
    expect(host.querySelector('.ms-card__title')?.textContent).toBe('节点状态');
    expect(host.querySelector('ms-badge')?.textContent).toBe('99+');
    expect(host.querySelector('ms-avatar')?.textContent).toBe('LV');
    expect(host.querySelectorAll('.ms-kbd__key').length).toBe(2);
    expect(host.querySelector('ms-empty')?.textContent).toContain('暂无数据');
    expect(host.querySelector('ms-statistic')?.textContent).toContain('99.9%');
    expect(host.querySelector('ms-divider')?.textContent).toContain('分割线');

    let closed = false;
    mustQuery(host, 'ms-tag').addEventListener('ms-close', () => {
      closed = true;
    });
    mustQuery<HTMLButtonElement>(host, '.ms-tag__close').click();
    expect(closed).toBe(true);
  });

  it('<ms-alert> / <ms-progress> / <ms-spinner> / <ms-skeleton> / <ms-dialog> / <ms-drawer> / <ms-toaster>', () => {
    const host = mountHtml(`
      <ms-alert tone="success" title="完成" closable>构建通过</ms-alert>
      <ms-progress value="75" show-label></ms-progress>
      <ms-progress value="75" variant="circular" show-label></ms-progress>
      <ms-spinner label="加载中"></ms-spinner>
      <ms-skeleton lines="3"></ms-skeleton>
      <ms-dialog open title="标题">模态正文</ms-dialog>
      <ms-drawer open title="抽屉">抽屉正文</ms-drawer>
      <ms-toaster></ms-toaster>
    `);
    expect(host.querySelector('ms-alert .ms-alert__title')?.textContent).toBe('完成');
    expect(host.querySelector('ms-progress')?.textContent).toContain('75%');
    expect(host.querySelector('ms-progress[variant="circular"] svg')).toBeTruthy();
    expect(host.querySelectorAll('ms-skeleton .ms-skeleton__line').length).toBe(3);
    expect(mustQuery<HTMLDialogElement>(host, 'ms-dialog dialog').open).toBe(true);
    expect(mustQuery<HTMLDialogElement>(host, 'ms-drawer dialog').open).toBe(true);

    toast.success('Web Component 通知');
    expect(host.querySelector('ms-toaster')?.textContent).toContain('Web Component 通知');
  });
});

describe('@magic-scope/wc Navigation, Overlays & Providers', () => {
  it('<ms-tabs> / <ms-accordion> / <ms-breadcrumb> / <ms-pagination> / <ms-segmented> / <ms-tooltip> / <ms-popover> / <ms-config-provider> / <ms-reveal>', () => {
    const host = mountHtml(`
      <ms-tabs variant="pill" items='[{"value":"a","label":"A","content":"内容 A"},{"value":"b","label":"B","content":"内容 B"}]'></ms-tabs>
      <ms-accordion items='[{"value":"1","title":"标题一","content":"正文一"}]'></ms-accordion>
      <ms-breadcrumb max-items="2" items='[{"label":"首页","href":"#"},{"label":"A"},{"label":"B"},{"label":"详情"}]'></ms-breadcrumb>
      <ms-pagination total="10" page="1"></ms-pagination>
      <ms-segmented options='[{"value":"d","label":"日"},{"value":"w","label":"周"}]'></ms-segmented>
      <ms-tooltip content="快捷提示"><ms-button>悬停</ms-button></ms-tooltip>
      <ms-popover trigger-label="打开浮层">浮层内容</ms-popover>
      <ms-config-provider density="compact" motion="reduced" fx="full"><ms-button>配置内按钮</ms-button></ms-config-provider>
      <ms-reveal variant="blur" trigger="mount">动效块</ms-reveal>
    `);

    const tabs = mustQuery(host, 'ms-tabs');
    expect(tabs.querySelector('.ms-tabs__panel')?.textContent).toBe('内容 A');
    tabs.querySelectorAll<HTMLButtonElement>('[role="tab"]')[1]?.click();
    expect(tabs.querySelector('.ms-tabs__panel')?.textContent).toBe('内容 B');

    const acc = mustQuery(host, 'ms-accordion');
    mustQuery<HTMLButtonElement>(acc, '.ms-accordion__trigger').click();
    expect(acc.querySelector('.ms-accordion__item')?.className).toContain(
      'ms-accordion__item--open',
    );

    const bc = mustQuery(host, 'ms-breadcrumb');
    mustQuery<HTMLButtonElement>(bc, '.ms-breadcrumb__ellipsis').click();
    expect(bc.querySelectorAll('.ms-breadcrumb__item').length).toBe(4);

    const pg = mustQuery(host, 'ms-pagination');
    mustQuery<HTMLButtonElement>(pg, '[aria-label="下一页"]').click();
    expect(pg.getAttribute('page')).toBe('2');

    const seg = mustQuery(host, 'ms-segmented');
    seg.querySelectorAll<HTMLButtonElement>('[role="radio"]')[1]?.click();
    expect(seg.getAttribute('value')).toBe('w');

    expect(host.querySelector('ms-tooltip [role="tooltip"]')?.textContent).toBe('快捷提示');

    const pop = mustQuery(host, 'ms-popover');
    mustQuery<HTMLButtonElement>(pop, 'button').click();
    expect(pop.hasAttribute('open')).toBe(true);

    const cfg = mustQuery(host, 'ms-config-provider .ms-config-provider');
    expect(cfg.getAttribute('data-ms-density')).toBe('compact');
    expect(cfg.getAttribute('data-ms-motion')).toBe('subtle');

    expect(host.querySelector('ms-reveal [data-ms-reveal]')?.getAttribute('data-ms-reveal')).toBe(
      'blur',
    );

    const rtlHost = mountHtml(
      '<ms-config-provider locale="ar-SA"><ms-empty></ms-empty></ms-config-provider>',
    );
    const rtlCfg = mustQuery(rtlHost, 'ms-config-provider .ms-config-provider');
    expect(rtlCfg.getAttribute('lang')).toBe('ar-SA');
    expect(rtlCfg.getAttribute('dir')).toBe('rtl');
    expect(rtlHost.querySelector('ms-empty')?.textContent).toContain('لا توجد بيانات');
    rtlHost.remove();

    const liveHost = mountHtml('<ms-empty></ms-empty>');
    applyDocumentLocale('ja-JP');
    expect(document.documentElement.lang).toBe('ja-JP');
    expect(document.documentElement.dir).toBe('ltr');
    expect(liveHost.querySelector('ms-empty')?.textContent).toContain('データがありません');
    applyDocumentLocale('zh-CN');
  });

  it('<ms-capability-matrix> / <ms-eye-dropper> / <ms-wake-lock> / <ms-share-button> / <ms-tab-sync> / <ms-diff-viewer> / <ms-kanban-board> / <ms-data-grid> / <ms-steps> / <ms-descriptions>', () => {
    const host = mountHtml(`
      <ms-capability-matrix></ms-capability-matrix>
      <ms-eye-dropper value="#8B5CF6"></ms-eye-dropper>
      <ms-wake-lock></ms-wake-lock>
      <ms-share-button title="magic-scope"></ms-share-button>
      <ms-tab-sync></ms-tab-sync>
      <ms-diff-viewer old-text="a\nb" new-text="a\nc" filename="demo.ts"></ms-diff-viewer>
      <ms-kanban-board columns='[{"id":"a","title":"待办","cards":[{"id":"1","title":"原生任务"}]},{"id":"b","title":"完成","cards":[]}]'></ms-kanban-board>
      <ms-data-grid columns='[{"key":"id","title":"ID"}]' rows='[{"id":"ROW-1"}]'></ms-data-grid>
      <ms-steps current="1" items='[{"title":"注册","description":"信息"},{"title":"完成"}]'></ms-steps>
      <ms-descriptions bordered items='[{"label":"引擎","value":"Web Components"}]'></ms-descriptions>
    `);
    expect(host.querySelector('ms-capability-matrix')?.textContent).toContain('原生支持');
    expect(host.querySelector('ms-eye-dropper')?.textContent).toContain('oklch(');
    expect(host.querySelector('ms-wake-lock')?.textContent).toContain('屏幕常亮');
    expect(host.querySelector('ms-share-button')?.textContent).toContain('系统级分享');
    expect(host.querySelector('ms-tab-sync')?.textContent).toContain('跨标签页');
    expect(host.querySelector('ms-diff-viewer')?.textContent).toContain('+1');
    expect(host.querySelector('ms-kanban-board')?.textContent).toContain('原生任务');
    expect(host.querySelector('ms-data-grid')?.textContent).toContain('ROW-1');
    expect(host.querySelector('ms-steps')?.textContent).toContain('注册');
    expect(host.querySelector('ms-descriptions')?.textContent).toContain('Web Components');
  });

  it('Batch 2 <ms-device-telemetry> / <ms-crypto-vault> / <ms-json-inspector> / <ms-query-builder>', () => {
    const host = mountHtml(`
      <ms-device-telemetry></ms-device-telemetry>
      <ms-crypto-vault></ms-crypto-vault>
      <ms-json-inspector data='{"scope":"magic-scope"}'></ms-json-inspector>
      <ms-query-builder fields='[{"key":"region","label":"区域","type":"string"}]' group='{"kind":"group","id":"r","combinator":"AND","children":[{"kind":"rule","id":"c1","field":"region","operator":"equals","value":"上海"}]}'></ms-query-builder>
    `);
    expect(host.querySelector('ms-device-telemetry')?.textContent).toContain('设备遥测');
    expect(host.querySelector('ms-crypto-vault')?.textContent).toContain('加密保险箱');
    expect(host.querySelector('ms-json-inspector')?.textContent).toContain('magic-scope');
    expect(host.querySelector('ms-query-builder')?.textContent).toContain("region = '上海'");
  });

  it('Batch 3 <ms-hardware-bridge> / <ms-opfs-drive> / <ms-calendar-scheduler> / <ms-form-designer>', () => {
    const host = mountHtml(`
      <ms-hardware-bridge></ms-hardware-bridge>
      <ms-opfs-drive></ms-opfs-drive>
      <ms-calendar-scheduler></ms-calendar-scheduler>
      <ms-form-designer></ms-form-designer>
    `);
    expect(host.querySelector('ms-hardware-bridge')?.textContent).toContain('硬件外设协议矩阵');
    expect(host.querySelector('ms-opfs-drive')?.textContent).toContain('OPFS 私有磁盘');
    expect(host.querySelector('ms-calendar-scheduler')?.textContent).toContain('泳道');
    expect(host.querySelector('ms-form-designer')?.textContent).toContain(
      'json-schema.org/draft/2020-12',
    );
  });

  it('94/94 全量原生 Web Components 标签均已注册并正常渲染', () => {
    const tags = [
      'ms-text',
      'ms-heading',
      'ms-paragraph',
      'ms-code',
      'ms-blockquote',
      'ms-mark',
      'ms-label',
      'ms-list',
      'ms-prose',
      'ms-stack',
      'ms-flex',
      'ms-grid',
      'ms-container',
      'ms-center',
      'ms-aspect-ratio',
      'ms-scroll-area',
      'ms-splitter',
      'ms-visually-hidden',
      'ms-watermark',
      'ms-marquee',
      'ms-toolbar',
      'ms-form',
      'ms-date-picker',
      'ms-time-picker',
      'ms-pin-input',
      'ms-color-picker',
      'ms-upload',
      'ms-cascader',
      'ms-transfer',
      'ms-mentions',
      'ms-auto-complete',
      'ms-tag-input',
      'ms-editable',
      'ms-calendar',
      'ms-table',
      'ms-tree',
      'ms-carousel',
      'ms-image',
      'ms-spin',
      'ms-tour',
      'ms-collapsible',
      'ms-affix',
      'ms-anchor',
      'ms-back-top',
      'ms-float-button',
      'ms-command',
      'ms-menu',
      'ms-dropdown',
      'ms-menubar',
      'ms-navigation-menu',
      'ms-alert-dialog',
      'ms-context-menu',
      'ms-hover-card',
      'ms-popconfirm',
      'ms-enterprise-form',
      'ms-enterprise-table',
      'ms-approval-workflow',
      'ms-permission-matrix',
      'ms-import-wizard',
      'ms-audit-trail',
      'ms-line-chart',
      'ms-bar-chart',
      'ms-pie-chart',
      'ms-radar-chart',
      'ms-scatter-chart',
      'ms-funnel-chart',
      'ms-gauge-chart',
      'ms-heatmap-chart',
      'ms-candlestick-chart',
      'ms-sparkline',
      'ms-product-zoom-gallery',
      'ms-shopping-cart',
      'ms-checkout-cashier',
      'ms-pricing-table',
      'ms-auth-card',
      'ms-comment-reviews',
      'ms-address-picker',
      'ms-media-lightbox',
      'ms-before-after-slider',
      'ms-kpi-metric-grid',
    ];
    const html = tags.map((t) => `<${t}></${t}>`).join('');
    const host = mountHtml(html);
    for (const tag of tags) {
      expect(customElements.get(tag)).toBeDefined();
      expect(host.querySelector(tag)?.children.length).toBeGreaterThan(0);
    }
  });
});

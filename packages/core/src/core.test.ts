import { describe, expect, it, vi } from 'vitest';
import {
  applyDocumentLocale,
  buildRange,
  buildRenderEntries,
  clamp,
  clampNumber,
  clampPage,
  createAccordionMachine,
  createDisclosure,
  createI18nStore,
  createRovingFocus,
  createSelectMachine,
  createStore,
  createTabsMachine,
  createToastStore,
  createToastTimer,
  detectBrowserLocale,
  enUSLocale,
  getInitials,
  getLocale,
  listLocalePacks,
  listLocales,
  normalizeLocaleTag,
  parseNumber,
  registerLocale,
  resolveControlled,
  resolveDataAttrs,
  resolvePlacement,
  stepNumber,
} from './index';

describe('createStore', () => {
  it('getState / setState(值与函数式)/ subscribe / 取消订阅', () => {
    const s = createStore({ n: 0 });
    let calls = 0;
    const unsub = s.subscribe(() => {
      calls += 1;
    });
    s.setState({ n: 1 });
    expect(s.getState().n).toBe(1);
    expect(calls).toBe(1);
    s.setState((p) => ({ n: p.n + 1 }));
    expect(s.getState().n).toBe(2);
    expect(calls).toBe(2);
    unsub();
    s.setState({ n: 9 });
    expect(calls).toBe(2);
  });

  it('同一引用不触发通知', () => {
    const same = { n: 0 };
    const s = createStore(same);
    let calls = 0;
    s.subscribe(() => {
      calls += 1;
    });
    s.setState(same);
    expect(calls).toBe(0);
  });
});

describe('resolveControlled', () => {
  it('controlled 优先并标记 isControlled', () => {
    expect(resolveControlled('a', 'b')).toEqual({ value: 'a', isControlled: true });
    expect(resolveControlled(undefined, 'b')).toEqual({ value: 'b', isControlled: false });
  });

  it('falsy 但非 undefined 仍算受控', () => {
    expect(resolveControlled(false, true).isControlled).toBe(true);
    expect(resolveControlled(0, 9).value).toBe(0);
  });
});

describe('createDisclosure', () => {
  it('非受控:setOpen / toggle 改内部并回调', () => {
    const seen: boolean[] = [];
    const d = createDisclosure({ defaultOpen: false, onOpenChange: (o) => seen.push(o) });
    expect(d.getState().open).toBe(false);
    d.setOpen(true);
    expect(d.getState().open).toBe(true);
    d.toggle();
    expect(d.getState().open).toBe(false);
    expect(seen).toEqual([true, false]);
  });

  it('受控:不改内部,只回调', () => {
    const seen: boolean[] = [];
    const d = createDisclosure({ open: true, onOpenChange: (o) => seen.push(o) });
    expect(d.getState().open).toBe(true);
    d.setOpen(false);
    expect(d.getState().open).toBe(true);
    expect(seen).toEqual([false]);
  });
});

describe('createRovingFocus', () => {
  const items = [{}, { disabled: true }, {}, {}];

  it('first / last / next / prev / loop', () => {
    const r = createRovingFocus(items, { loop: true });
    expect(r.first()).toBe(0);
    expect(r.last()).toBe(3);
    expect(r.next(0)).toBe(2);
    expect(r.prev(2)).toBe(0);
    expect(r.next(3)).toBe(0);
    expect(r.prev(0)).toBe(3);
  });

  it('不 loop:到边界停住;全 disabled 返回 -1', () => {
    const r = createRovingFocus(items, { loop: false });
    expect(r.next(3)).toBe(3);
    expect(r.prev(0)).toBe(0);
    expect(createRovingFocus([{ disabled: true }]).first()).toBe(-1);
  });
});

describe('i18n (P1-P4 加固 + 9 大全球语言与 RTL 兼容)', () => {
  it('内置 9 种全球常用语言包、BCP-47 标签别名归一化与自定义 RTL 注册', () => {
    const locales = listLocales();
    for (const code of [
      'zh-CN',
      'zh-TW',
      'en-US',
      'ja-JP',
      'ko-KR',
      'es-ES',
      'fr-FR',
      'de-DE',
      'ar-SA',
    ]) {
      expect(locales).toContain(code);
    }
    expect(listLocalePacks().length).toBeGreaterThanOrEqual(9);
    expect(normalizeLocaleTag('en_GB')).toBe('en-gb');
    expect(getLocale('zh_HK')?.locale).toBe('zh-TW');
    expect(getLocale('zh-Hant-TW')?.locale).toBe('zh-TW');
    expect(getLocale('es-MX')?.locale).toBe('es-ES');
    expect(getLocale('ar-EG')?.dir).toBe('rtl');
    expect(detectBrowserLocale('en-US')).toBeTruthy();

    const store = createI18nStore({ locale: 'en-US' });
    expect(store.t('dialog.close')).toBe('Close');
    expect(store.t('pagination.page', { page: 3 })).toBe('Page 3');

    store.setLocale('ja-JP');
    expect(store.getState().dir).toBe('ltr');
    expect(store.t('empty.description')).toBe('データがありません');

    store.setLocale('ar-SA');
    expect(store.getState().dir).toBe('rtl');
    expect(store.t('empty.description')).toBe('لا توجد بيانات');

    registerLocale({
      locale: 'he-IL',
      label: 'עברית',
      dir: 'rtl',
      messages: { ...enUSLocale.messages, 'dialog.close': 'סגור' },
    });
    store.setLocale('he-IL');
    expect(store.getState().dir).toBe('rtl');
    expect(store.t('dialog.close')).toBe('סגור');

    const applied = applyDocumentLocale('zh-CN');
    expect(applied.locale).toBe('zh-CN');
  });

  it('P1:作用域栈卸载不误伤兄弟 Provider', () => {
    const store = createI18nStore({ locale: 'zh-CN' });
    const popA = store.pushScope({ messages: { 'dialog.close': 'A 关闭' } });
    const popB = store.pushScope({ messages: { 'dialog.close': 'B 关闭' } });
    expect(store.t('dialog.close')).toBe('B 关闭');
    popB();
    expect(store.t('dialog.close')).toBe('A 关闭');
    popA();
    expect(store.t('dialog.close')).toBe('关闭');
  });
});

describe('createTabsMachine', () => {
  it('选择、跳过 disabled、roving 键盘导航与 ARIA 关联 id', () => {
    const changed: string[] = [];
    const m = createTabsMachine({
      items: [{ value: 'a' }, { value: 'b', disabled: true }, { value: 'c' }],
      idBase: 'tabs-1',
      onChange: (v) => changed.push(v),
    });
    expect(m.getState().selected).toBe('a');
    expect(m.getTabProps({ value: 'a' }, 0)['aria-selected']).toBe(true);
    expect(m.getTabPanelProps('c').hidden).toBe(true);

    const intent = m.onKeyDown(0, 'ArrowRight');
    expect(intent).toEqual({ activateIndex: 2, value: 'c' });
    expect(m.getState().selected).toBe('c');
    expect(changed).toEqual(['c']);
  });
});

describe('createAccordionMachine', () => {
  it('single / multiple 折叠逻辑与键盘 roving', () => {
    const single = createAccordionMachine({
      items: [{ value: '1' }, { value: '2' }],
      type: 'single',
      collapsible: true,
      idBase: 'acc',
    });
    single.toggle('1');
    expect(single.isOpen('1')).toBe(true);
    single.toggle('2');
    expect(single.isOpen('1')).toBe(false);
    expect(single.isOpen('2')).toBe(true);
    single.toggle('2');
    expect(single.isOpen('2')).toBe(false);

    const multi = createAccordionMachine({
      items: [{ value: '1' }, { value: '2' }],
      type: 'multiple',
      idBase: 'acc2',
    });
    multi.toggle('1');
    multi.toggle('2');
    expect(multi.getState().openValues).toEqual(['1', '2']);
  });
});

describe('createSelectMachine', () => {
  it('打开、键盘上下移动、Enter 提交并关闭', () => {
    const picked: string[] = [];
    const m = createSelectMachine({
      options: [
        { value: 'react', label: 'React' },
        { value: 'vue', label: 'Vue', disabled: true },
        { value: 'wc', label: 'Web Components' },
      ],
      idBase: 'sel',
      onChange: (v) => picked.push(v),
    });
    expect(m.onTriggerKeyDown('ArrowDown').open).toBe(true);
    expect(m.getState().activeIndex).toBe(0);
    m.onListKeyDown('ArrowDown');
    expect(m.getState().activeIndex).toBe(2);
    const commit = m.onListKeyDown('Enter');
    expect(commit.commitValue).toBe('wc');
    expect(m.getState().open).toBe(false);
    expect(picked).toEqual(['wc']);
  });
});

describe('Pagination / Breadcrumb / NumberInput / Placement / Config', () => {
  it('Pagination buildRange & clampPage', () => {
    expect(clampPage(99, 10)).toBe(10);
    expect(buildRange(5, 10, 1)).toEqual([1, 'ellipsis-start', 4, 5, 6, 'ellipsis-end', 10]);
  });

  it('Breadcrumb buildRenderEntries', () => {
    const entries = buildRenderEntries(['a', 'b', 'c', 'd', 'e'], { maxItems: 3 }, false);
    expect(entries.length).toBe(3);
    expect(entries[1]?.ellipsis).toBe(true);
  });

  it('NumberInput 无浮点尾差', () => {
    expect(stepNumber(0.1, 1, { step: 0.2 })).toBe(0.3);
    expect(clampNumber(15, { min: 0, max: 10 })).toBe(10);
    expect(parseNumber(' 42.5 ')).toBe(42.5);
  });

  it('Placement 12 向使用合法 span-all', () => {
    expect(resolvePlacement('top')).toEqual({
      side: 'top',
      align: 'center',
      positionArea: 'block-start span-all',
    });
    expect(resolvePlacement('bottom-start').positionArea).toBe('block-end span-inline-end');
  });

  it('Config resolveDataAttrs', () => {
    expect(resolveDataAttrs({ density: 'compact', motion: 'reduced', fx: 'on' })).toEqual({
      'data-ms-density': 'compact',
      'data-ms-motion': 'subtle',
      'data-ms-fx': 'full',
    });
  });
});

describe('Toast store & timer', () => {
  it('添加、替换、退场与自动倒计时暂停/恢复', () => {
    vi.useFakeTimers();
    try {
      const store = createToastStore<string>();
      store.setConfig({ exitMs: 100 });
      const id = store.add('保存成功', { variant: 'success' });
      expect(store.getState().items.length).toBe(1);
      store.dismiss(id, 'manual');
      expect(store.getState().items[0]?.dismissing).toBe(true);
      vi.advanceTimersByTime(100);
      expect(store.getState().items.length).toBe(0);

      let expired = false;
      const timer = createToastTimer(1000, () => {
        expired = true;
      });
      vi.advanceTimersByTime(400);
      timer.pause();
      vi.advanceTimersByTime(2000);
      expect(expired).toBe(false);
      timer.resume();
      vi.advanceTimersByTime(600);
      expect(expired).toBe(true);
      timer.dispose();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('util', () => {
  it('clamp & getInitials', () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-1, 0, 10)).toBe(0);
    expect(getInitials('Lyra Vex')).toBe('LV');
    expect(getInitials('   ')).toBe('');
  });
});

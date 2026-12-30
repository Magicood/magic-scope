// @vitest-environment jsdom
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { h } from 'vue';
import {
  Accordion,
  Alert,
  Avatar,
  Badge,
  Breadcrumb,
  Button,
  ButtonGroup,
  CalendarScheduler,
  CapabilityMatrix,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  CardTitle,
  Checkbox,
  CheckboxGroup,
  ConfigProvider,
  CopyButton,
  DataGrid,
  Descriptions,
  DeviceTelemetry,
  Dialog,
  DiffViewer,
  Divider,
  Drawer,
  Empty,
  EyeDropper,
  FileUploadManager,
  FlowCanvas,
  FormDesigner,
  GanttTimeline,
  HardwareBridge,
  IdlePresenceDetector,
  Input,
  JsonInspector,
  KanbanBoard,
  Kbd,
  Link,
  MagicScope,
  MessagesProvider,
  NativeShareButton,
  NumberInput,
  OpfsDrive,
  Pagination,
  PipWindow,
  Popover,
  Progress,
  QueryBuilder,
  Radio,
  RadioGroup,
  Rate,
  RealtimeCollabHub,
  Result,
  Reveal,
  RichTextComposer,
  Segmented,
  Select,
  Skeleton,
  Slider,
  Spinner,
  Statistic,
  Steps,
  Switch,
  TabSyncBadge,
  Tabs,
  Tag,
  Textarea,
  Timeline,
  Toaster,
  Toggle,
  Tooltip,
  toast,
  VoiceInput,
  WakeLockSwitch,
  WebCryptoVault,
} from './index';

describe('@magic-scope/vue Actions', () => {
  it('Button 渲染变体、tone、loading 与禁用状态', () => {
    const w = mount(Button, {
      props: { variant: 'solid', tone: 'accent', size: 'lg', loading: true },
      slots: { default: () => '确认操作' },
    });
    const btn = w.get('button');
    expect(btn.classes()).toContain('ms-button--solid');
    expect(btn.classes()).toContain('ms-tone-accent');
    expect(btn.classes()).toContain('ms-button--loading');
    expect(btn.attributes('disabled')).toBeDefined();
    expect(btn.attributes('aria-busy')).toBe('true');
  });

  it('ButtonGroup / Toggle / Link / CopyButton 正常渲染与交互', async () => {
    const group = mount(ButtonGroup, { slots: { default: () => [h(Button, null, () => 'A')] } });
    expect(group.get('[role="group"]').classes()).toContain('ms-button-group--attached');

    const toggle = mount(Toggle, {
      props: { defaultPressed: false },
      slots: { default: () => '加粗' },
    });
    expect(toggle.get('button').attributes('aria-pressed')).toBe('false');
    await toggle.get('button').trigger('click');
    expect(toggle.get('button').attributes('aria-pressed')).toBe('true');

    const link = mount(Link, {
      props: { href: 'https://example.com', external: true },
      slots: { default: () => '文档' },
    });
    expect(link.get('a').attributes('target')).toBe('_blank');
    expect(link.text()).toContain('文档');

    const copy = mount(CopyButton, { props: { value: 'hello' } });
    await copy.get('button').trigger('click');
    expect(copy.emitted('copy')?.[0]).toEqual(['hello']);
  });
});

describe('@magic-scope/vue Inputs', () => {
  it('Input 支持 v-model 与 clearable', async () => {
    const w = mount(Input, {
      props: { defaultValue: 'abc', clearable: true, showCount: true, maxLength: 10 },
    });
    expect(w.get('.ms-input__count').text()).toBe('3/10');
    await w.get('.ms-input__action').trigger('click');
    expect(w.emitted('update:modelValue')?.[0]).toEqual(['']);
    expect(w.emitted('clear')).toBeTruthy();
  });

  it('Switch / CheckboxGroup / RadioGroup / Textarea / Slider / NumberInput', async () => {
    const sw = mount(Switch, { props: { defaultChecked: false, label: '启用光影' } });
    await sw.get('input').setValue(true);
    expect(sw.emitted('update:modelValue')?.[0]).toEqual([true]);

    const cbg = mount(CheckboxGroup, {
      props: { modelValue: ['a'] },
      slots: {
        default: () => [
          h(Checkbox, { value: 'a', label: 'A' }),
          h(Checkbox, { value: 'b', label: 'B' }),
        ],
      },
    });
    const cbs = cbg.findAll('input[type="checkbox"]');
    await cbs[1]?.setValue(true);
    expect(cbg.emitted('update:modelValue')?.[0]).toEqual([['a', 'b']]);

    const rg = mount(RadioGroup, {
      props: { defaultValue: 'r1', variant: 'card' },
      slots: {
        default: () => [
          h(Radio, { value: 'r1', label: '方案一' }),
          h(Radio, { value: 'r2', label: '方案二' }),
        ],
      },
    });
    const radios = rg.findAll('input[type="radio"]');
    await radios[1]?.setValue(true);
    expect(rg.emitted('update:modelValue')?.[0]).toEqual(['r2']);

    const ta = mount(Textarea, { props: { defaultValue: 'hi', showCount: true } });
    expect(ta.get('textarea').element.value).toBe('hi');

    const sl = mount(Slider, { props: { defaultValue: 40, showValue: true } });
    expect(sl.get('output').text()).toBe('40');

    const ni = mount(NumberInput, { props: { defaultValue: 0.1, step: 0.2 } });
    await ni.get('.ms-number-input__step--inc').trigger('click');
    expect(ni.emitted('update:modelValue')?.[0]).toEqual([0.3]);
  });

  it('Select 键盘展开与选中提交', async () => {
    const w = mount(Select, {
      props: {
        options: [
          { value: 'react', label: 'React' },
          { value: 'vue', label: 'Vue 3' },
        ],
      },
    });
    await w.get('button.ms-select').trigger('click');
    const opts = w.findAll('.ms-select__option');
    expect(opts.length).toBe(2);
    await opts[1]?.trigger('click');
    expect(w.emitted('update:modelValue')?.[0]).toEqual(['vue']);
    expect(w.get('.ms-select__value').text()).toBe('Vue 3');
  });
});

describe('@magic-scope/vue Display & Feedback', () => {
  it('Card / Badge / Tag / Avatar / Kbd / Empty / Statistic / Divider', async () => {
    const card = mount(Card, {
      props: { variant: 'elevated', interactive: true },
      slots: {
        default: () => [
          h(CardHeader, null, () => h(CardTitle, { subtitle: '副标题' }, () => '卡片标题')),
          h(CardBody, null, () => '内容'),
          h(CardFooter, null, () => '操作'),
        ],
      },
    });
    expect(card.text()).toContain('卡片标题');

    expect(mount(Badge, { props: { count: 120, max: 99 } }).text()).toBe('99+');

    const tag = mount(Tag, { props: { closable: true }, slots: { default: () => 'Vue' } });
    await tag.get('.ms-tag__close').trigger('click');
    expect(tag.emitted('close')).toBeTruthy();

    expect(mount(Avatar, { props: { name: 'Lyra Vex', status: 'online' } }).text()).toBe('LV');
    expect(mount(Kbd, { props: { keys: ['⌘', 'K'] } }).findAll('.ms-kbd__key').length).toBe(2);
    expect(mount(Empty).text()).toContain('暂无数据');
    expect(
      mount(Statistic, { props: { title: '延迟', value: '12', suffix: 'ms', trend: 'up' } }).text(),
    ).toContain('12ms');
    expect(mount(Divider, { props: { label: '或者' } }).text()).toContain('或者');
  });

  it('Alert / Progress / Spinner / Skeleton / Dialog / Drawer / Toaster', async () => {
    const alert = mount(Alert, {
      props: { tone: 'success', title: '完成', closable: true },
      slots: { default: () => '已部署' },
    });
    await alert.get('.ms-alert__close').trigger('click');
    expect(alert.emitted('close')).toBeTruthy();

    expect(mount(Progress, { props: { value: 65, showLabel: true } }).text()).toContain('65%');
    expect(
      mount(Progress, { props: { value: 65, variant: 'circular', showLabel: true } })
        .find('svg')
        .exists(),
    ).toBe(true);
    expect(mount(Spinner, { props: { label: '载入中' } }).text()).toContain('载入中');
    expect(mount(Skeleton, { props: { lines: 3 } }).findAll('.ms-skeleton__line').length).toBe(3);

    const dialog = mount(Dialog, {
      props: { open: true, title: '确认' },
      slots: { default: () => '正文' },
    });
    expect(dialog.get('dialog').element.open).toBe(true);
    await dialog.get('.ms-dialog__close').trigger('click');
    expect(dialog.emitted('update:open')?.[0]).toEqual([false]);

    const drawer = mount(Drawer, {
      props: { open: true, title: '抽屉', placement: 'end' },
      slots: { default: () => '侧边内容' },
    });
    expect(drawer.get('dialog').element.open).toBe(true);

    toast.clear();
    const toaster = mount(Toaster, { attachTo: document.body });
    toast.success('Vue 通知已送达');
    await toaster.vm.$nextTick();
    expect(document.body.textContent).toContain('Vue 通知已送达');
    toast.clear();
    toaster.unmount();
  });
});

describe('@magic-scope/vue Navigation, Overlays, ConfigProvider, i18n, Reveal & Plugin', () => {
  it('Tabs / Accordion / Breadcrumb / Pagination / Segmented / Tooltip / Popover', async () => {
    const tabs = mount(Tabs, {
      props: {
        variant: 'pill',
        items: [
          { value: 'a', label: '概览', content: '概览内容' },
          { value: 'b', label: '设置', content: '设置内容' },
        ],
      },
    });
    expect(tabs.text()).toContain('概览内容');
    await tabs.findAll('[role="tab"]')[1]?.trigger('click');
    expect(tabs.text()).toContain('设置内容');

    const acc = mount(Accordion, {
      props: { items: [{ value: '1', title: '问题一', content: '答案一' }] },
    });
    await acc.get('.ms-accordion__trigger').trigger('click');
    expect(acc.get('.ms-accordion__item').classes()).toContain('ms-accordion__item--open');

    const bc = mount(Breadcrumb, {
      props: {
        items: [{ label: '首页', href: '#' }, { label: 'A' }, { label: 'B' }, { label: '详情' }],
        maxItems: 2,
      },
    });
    await bc.get('.ms-breadcrumb__ellipsis').trigger('click');
    expect(bc.findAll('.ms-breadcrumb__item').length).toBe(4);

    const pg = mount(Pagination, { props: { total: 10, defaultPage: 1 } });
    await pg.get('[aria-label="下一页"]').trigger('click');
    expect(pg.emitted('update:modelValue')?.[0]).toEqual([2]);

    const seg = mount(Segmented, {
      props: {
        options: [
          { value: 'day', label: '日' },
          { value: 'week', label: '周' },
        ],
      },
    });
    await seg.findAll('[role="radio"]')[1]?.trigger('click');
    expect(seg.emitted('update:modelValue')?.[0]).toEqual(['week']);

    const tip = mount(Tooltip, {
      props: { content: '提示' },
      slots: { default: () => h('button', '悬停') },
    });
    expect(tip.get('[role="tooltip"]').text()).toBe('提示');

    const pop = mount(Popover, {
      slots: { trigger: () => h('button', '打开'), default: () => '浮层正文' },
    });
    await pop.get('button').trigger('click');
    expect(pop.emitted('update:open')?.[0]).toEqual([true]);
  });

  it('ConfigProvider + MessagesProvider(en-US) + Reveal + MagicScope 插件注册', () => {
    const w = mount(ConfigProvider, {
      props: { density: 'compact', motion: 'reduced', fx: 'full', locale: 'en-US' },
      slots: { default: () => h(Empty) },
    });
    expect(w.attributes('data-ms-density')).toBe('compact');
    expect(w.attributes('data-ms-motion')).toBe('subtle');
    expect(w.attributes('data-ms-fx')).toBe('full');
    expect(w.text()).toContain('No data');

    const rev = mount(Reveal, {
      props: { variant: 'blur', trigger: 'mount' },
      slots: { default: () => 'Hello' },
    });
    expect(rev.attributes('data-ms-reveal')).toBe('blur');

    const custom = mount(MessagesProvider, {
      props: { messages: { 'empty.description': '自定义空态' } },
      slots: { default: () => h(Empty) },
    });
    expect(custom.text()).toContain('自定义空态');

    const rtl = mount(ConfigProvider, {
      props: { locale: 'ar-SA' },
      slots: { default: () => h(Empty) },
    });
    expect(rtl.attributes('lang')).toBe('ar-SA');
    expect(rtl.attributes('dir')).toBe('rtl');
    expect(rtl.text()).toContain('لا توجد بيانات');

    const plugged = mount(
      { template: '<MsButton>插件注册</MsButton>' },
      { global: { plugins: [[MagicScope, { prefix: 'Ms' }]] } },
    );
    expect(plugged.find('.ms-button').exists()).toBe(true);
  });
});

describe('@magic-scope/vue Browser Capabilities, Scenarios & Extended Components', () => {
  it('CapabilityMatrix / EyeDropper / PipWindow / VoiceInput / WakeLock / Share / TabSync', () => {
    expect(mount(CapabilityMatrix).text()).toContain('原生支持');
    expect(mount(EyeDropper, { props: { defaultColor: '#8B5CF6' } }).text()).toContain('oklch(');
    const pip = mount(PipWindow, { slots: { default: () => 'PiP内容' } });
    expect(pip.text()).toContain('PiP内容');
    expect(
      mount(VoiceInput, { props: { modelValue: '测试语音' } })
        .find('textarea')
        .exists(),
    ).toBe(true);
    expect(mount(WakeLockSwitch).text()).toContain('屏幕常亮');
    expect(mount(NativeShareButton, { props: { title: 'magic-scope' } }).text()).toContain(
      '系统级分享',
    );
    expect(mount(TabSyncBadge).text()).toContain('跨标签页');
  });

  it('DataGrid / KanbanBoard / FlowCanvas / DiffViewer & Steps / Descriptions / Timeline / Result / Rate', async () => {
    const grid = mount(DataGrid, {
      props: {
        columns: [{ key: 'id', title: '编号', sortable: true }],
        rows: [{ id: 'R-1' }, { id: 'R-2' }],
      },
    });
    expect(grid.text()).toContain('R-1');

    const kb = mount(KanbanBoard, {
      props: {
        initialColumns: [
          { id: 'a', title: '待办', cards: [{ id: 'c1', title: '核心重构' }] },
          { id: 'b', title: '完成', cards: [] },
        ],
      },
    });
    await kb.get('.ms-kanban__move').trigger('click');
    expect(kb.text()).toContain('撤销');

    const flow = mount(FlowCanvas, {
      props: {
        initialNodes: [{ id: 'n1', title: '入口节点', x: 20, y: 20 }],
        initialEdges: [],
      },
    });
    expect(flow.text()).toContain('入口节点');

    const diff = mount(DiffViewer, { props: { oldText: 'a\nb', newText: 'a\nc' } });
    expect(diff.text()).toContain('+1');
    expect(diff.text()).toContain('-1');

    expect(
      mount(Steps, { props: { items: [{ title: '注册' }, { title: '验证' }], current: 1 } }).text(),
    ).toContain('验证');
    expect(
      mount(Descriptions, { props: { items: [{ label: '版本', value: '0.3.0' }] } }).text(),
    ).toContain('0.3.0');
    expect(
      mount(Timeline, { props: { items: [{ title: '上线', time: '09:00' }] } }).text(),
    ).toContain('上线');
    expect(mount(Result, { props: { title: '部署完成' } }).text()).toContain('部署完成');
    expect(mount(Rate, { props: { modelValue: 4 } }).findAll('.ms-rate__star--active').length).toBe(
      4,
    );
  });

  it('Batch 2 浏览器与复合组件（Telemetry / CryptoVault / Idle / RichEditor / Query / Gantt / JsonInspector）', () => {
    expect(mount(DeviceTelemetry).text()).toContain('设备硬件与网络实时遥测');
    expect(mount(WebCryptoVault).text()).toContain('AES-256-GCM');
    expect(mount(IdlePresenceDetector).text()).toContain('活跃态');
    expect(mount(RichTextComposer).text()).toContain('Markdown');
    expect(
      mount(QueryBuilder, {
        props: {
          fields: [{ key: 'env', label: '环境', type: 'enum' }],
          initialGroup: { kind: 'group', id: 'g1', combinator: 'AND', children: [] },
        },
      }).text(),
    ).toContain('SELECT * FROM services');
    expect(
      mount(GanttTimeline, {
        props: {
          initialTasks: [
            {
              id: 't1',
              title: '架构评审',
              group: '内核',
              startDay: 0,
              durationDays: 3,
              progress: 60,
            },
          ],
        },
      }).text(),
    ).toContain('架构评审');
    expect(mount(JsonInspector, { props: { initialValue: { ok: true } } }).text()).toContain('ok:');
  });

  it('Batch 3 浏览器、复合与全栈组件（HardwareBridge / OpfsDrive / CalendarScheduler / FormDesigner / FileUploadManager / RealtimeCollabHub）', () => {
    expect(mount(HardwareBridge).text()).toContain('硬件外设桥接');
    expect(mount(OpfsDrive).text()).toContain('OPFS 私有沙盒磁盘');
    expect(mount(CalendarScheduler).text()).toContain('Vue 3 架构评审');
    expect(mount(FormDesigner).text()).toContain('json-schema.org/draft/2020-12');
    expect(mount(FileUploadManager).text()).toContain('分片上传队列适配器');
    expect(mount(RealtimeCollabHub).text()).toContain('实时协同');
  });

  it('94/94 全量三框架对齐组件（布局/表单/数据/导航/浮层）均可用', async () => {
    const mod = await import('./index');
    const names = [
      'Grid',
      'Container',
      'Center',
      'AspectRatio',
      'ScrollArea',
      'Splitter',
      'VisuallyHidden',
      'Watermark',
      'List',
      'Prose',
      'Marquee',
      'Toolbar',
      'Form',
      'DatePicker',
      'TimePicker',
      'PinInput',
      'ColorPicker',
      'Upload',
      'Cascader',
      'Transfer',
      'Mentions',
      'AutoComplete',
      'TagInput',
      'Editable',
      'Calendar',
      'Table',
      'Tree',
      'Carousel',
      'Image',
      'Tour',
      'Affix',
      'Anchor',
      'BackTop',
      'FloatButton',
      'Command',
      'Menu',
      'Dropdown',
      'Menubar',
      'NavigationMenu',
      'AlertDialog',
      'ContextMenu',
      'HoverCard',
      'Popconfirm',
    ] as const;
    for (const name of names) {
      const comp = mod[name];
      expect(comp).toBeDefined();
      const w = mount(comp as never);
      expect(w.html().length).toBeGreaterThan(0);
    }

    for (const ent of [
      'EnterpriseForm',
      'EnterpriseTable',
      'ApprovalWorkflow',
      'PermissionMatrix',
      'ImportWizard',
      'AuditTrail',
    ] as const) {
      const comp = mod[ent];
      expect(comp).toBeDefined();
      const w = mount(comp as never);
      expect(w.html()).toContain('ms-ent-shell');
    }
  });
});

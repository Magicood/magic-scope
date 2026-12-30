import * as MsVue from '@magic-scope/vue';
import { toast as wcToast } from '@magic-scope/wc';
import { createApp, defineComponent, h, ref } from 'vue';
import type { ControlValues } from '../types';
import { buildInteractiveSnippet } from './transpileDemo';

/** 已 100% 全量对齐 React / Vue 3 / Web Components 三框架的全部 94 个核心组件清单。 */
export const MULTI_FRAMEWORK_IDS = new Set([
  'accordion',
  'affix',
  'alert',
  'alert-dialog',
  'anchor',
  'aspect-ratio',
  'auto-complete',
  'avatar',
  'back-top',
  'badge',
  'blockquote',
  'breadcrumb',
  'button',
  'calendar',
  'card',
  'carousel',
  'cascader',
  'center',
  'checkbox',
  'code',
  'collapsible',
  'color-picker',
  'command',
  'config-provider',
  'container',
  'context-menu',
  'copy-button',
  'date-picker',
  'descriptions',
  'dialog',
  'divider',
  'drawer',
  'dropdown',
  'editable',
  'empty',
  'flex',
  'float-button',
  'form',
  'grid',
  'heading',
  'hover-card',
  'image',
  'input',
  'kbd',
  'label',
  'link',
  'list',
  'mark',
  'marquee',
  'mentions',
  'menu',
  'menubar',
  'navigation-menu',
  'number-input',
  'pagination',
  'paragraph',
  'pin-input',
  'popconfirm',
  'popover',
  'progress',
  'prose',
  'radio',
  'rate',
  'result',
  'scroll-area',
  'segmented',
  'select',
  'skeleton',
  'slider',
  'spin',
  'spinner',
  'splitter',
  'stack',
  'statistic',
  'steps',
  'switch',
  'table',
  'tabs',
  'tag',
  'tag-input',
  'text',
  'textarea',
  'time-picker',
  'timeline',
  'toast',
  'toggle',
  'toolbar',
  'tooltip',
  'tour',
  'transfer',
  'tree',
  'upload',
  'visually-hidden',
  'watermark',
]);

export function hasMultiFramework(id: string): boolean {
  return MULTI_FRAMEWORK_IDS.has(id);
}

const DEMO_AVATAR_SRC = 'https://i.pravatar.cc/120?img=13';

function strOf(values: ControlValues, key: string, fallback: string): string {
  const v = values[key];
  return typeof v === 'string' && v.length > 0 ? v : fallback;
}

function numOf(values: ControlValues, key: string, fallback: number): number {
  const v = values[key];
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

function boolOf(values: ControlValues, key: string, fallback = false): boolean {
  const v = values[key];
  return typeof v === 'boolean' ? v : fallback;
}

function escAttr(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escHtml(raw: string): string {
  return raw.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function wcAttrs(map: Record<string, string | number | boolean | undefined>): string {
  const parts: string[] = [];
  for (const [k, v] of Object.entries(map)) {
    if (v === undefined || v === false) continue;
    if (v === true) {
      parts.push(k);
    } else {
      parts.push(`${k}="${escAttr(String(v))}"`);
    }
  }
  return parts.join(' ');
}

function toKebabAttr(prop: string): string {
  return prop.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
}

/** 挂载真实可交互的 Vue 3 组件演示到指定 DOM 容器，实时响应参数面板全部控制项。 */
export function mountVueDemo(
  id: string,
  container: HTMLElement,
  values: ControlValues = {},
): () => void {
  const Demo = defineComponent({
    name: `VueDemo_${id}`,
    setup() {
      const text = ref(strOf(values, 'value', 'magic-scope'));
      const checked = ref(boolOf(values, 'checked', true));
      const num = ref(numOf(values, 'value', 12));
      const slide = ref(numOf(values, 'value', 64));
      const tab = ref('overview');
      const seg = ref('vue');
      const page = ref(2);
      const sel = ref('vue');
      const open = ref(boolOf(values, 'open', false));
      const pressed = ref(boolOf(values, 'pressed', true));
      const radio = ref('pro');
      const rateVal = ref(4);
      const scrollItems = ref(
        Array.from({ length: 8 }, (_, i) => `Vue 3 滚动条目 #${i + 1} · Aurora Craft`),
      );
      const scrollLoading = ref(false);
      const listItems = ref([
        'React 19 (94 组件 · 支持左/右滑操作)',
        'Vue 3 (94 核心 + 场景 · 支持左/右滑操作)',
        'Web Components (94 原生标签 · 支持左/右滑操作)',
      ]);

      return () => {
        const row = (children: unknown[]) =>
          h(
            'div',
            { style: { display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center' } },
            children as never,
          );

        switch (id) {
          case 'button':
            return h(
              MsVue.Button,
              {
                variant: strOf(values, 'variant', 'solid') as never,
                tone: strOf(values, 'tone', 'primary') as never,
                size: strOf(values, 'size', 'md') as never,
                shape: strOf(values, 'shape', 'default') as never,
                glow: strOf(values, 'glow', 'auto') as never,
                shine: boolOf(values, 'shine', false),
                ripple: boolOf(values, 'ripple', true),
                loading: boolOf(values, 'loading', false),
                fullWidth: boolOf(values, 'fullWidth', false),
                disabled: boolOf(values, 'disabled', false),
              },
              () => strOf(values, 'children', '保存更改'),
            );
          case 'copy-button':
            return h(
              MsVue.CopyButton,
              {
                value: strOf(values, 'value', 'pnpm add @magic-scope/vue @magic-scope/tokens'),
                variant: strOf(values, 'variant', 'outline') as never,
                tone: strOf(values, 'tone', 'primary') as never,
                size: strOf(values, 'size', 'sm') as never,
                timeout: numOf(values, 'timeout', 1800),
                disabled: boolOf(values, 'disabled', false),
              },
              () => strOf(values, 'children', '复制命令'),
            );
          case 'toggle':
            return h(
              MsVue.Toggle,
              {
                modelValue: pressed.value,
                'onUpdate:modelValue': (v: boolean) => {
                  pressed.value = v;
                },
                variant: strOf(values, 'variant', 'outline') as never,
                tone: strOf(values, 'tone', 'primary') as never,
                size: strOf(values, 'size', 'md') as never,
                shape: strOf(values, 'shape', 'default') as never,
                glow: strOf(values, 'glow', 'auto') as never,
                disabled: boolOf(values, 'disabled', false),
              },
              () => strOf(values, 'children', pressed.value ? '已开启极光' : '开启极光'),
            );
          case 'link': {
            const muted = boolOf(values, 'muted', false);
            return h(
              MsVue.Link,
              {
                href: '#/~studio',
                underline: strOf(values, 'underline', 'auto') as never,
                tone: (muted ? 'neutral' : strOf(values, 'tone', 'primary')) as never,
                size: strOf(values, 'size', 'inherit') as never,
                external: boolOf(values, 'external', false),
                disabled: boolOf(values, 'disabled', false),
              },
              () => strOf(values, 'children', '组件工作台'),
            );
          }
          case 'input':
            return h('div', { style: { maxWidth: '340px', width: '100%' } }, [
              h(MsVue.Input, {
                modelValue: text.value,
                'onUpdate:modelValue': (v: string) => {
                  text.value = v;
                },
                type: strOf(values, 'type', 'text') as never,
                size: strOf(values, 'size', 'md') as never,
                tone: strOf(values, 'tone', 'primary') as never,
                clearable: boolOf(values, 'clearable', true),
                passwordToggle: boolOf(values, 'passwordToggle', false),
                showCount: boolOf(values, 'showCount', false),
                maxLength: values.maxLength ? numOf(values, 'maxLength', 32) : undefined,
                invalid: boolOf(values, 'invalid', false),
                disabled: boolOf(values, 'disabled', false),
                readonly: boolOf(values, 'readOnly', false),
                placeholder: strOf(values, 'placeholder', '输入内容…'),
              }),
            ]);
          case 'textarea':
            return h('div', { style: { maxWidth: '400px', width: '100%' } }, [
              h(MsVue.Textarea, {
                modelValue: text.value,
                'onUpdate:modelValue': (v: string) => {
                  text.value = v;
                },
                rows: numOf(values, 'rows', 3),
                tone: strOf(values, 'tone', 'primary') as never,
                showCount: boolOf(values, 'showCount', false),
                maxLength: values.maxLength ? numOf(values, 'maxLength', 120) : undefined,
                invalid: boolOf(values, 'invalid', false),
                disabled: boolOf(values, 'disabled', false),
                placeholder: strOf(values, 'placeholder', '输入多行描述…'),
              }),
            ]);
          case 'switch':
            return h(MsVue.Switch, {
              modelValue: checked.value,
              'onUpdate:modelValue': (v: boolean) => {
                checked.value = v;
              },
              size: strOf(values, 'size', 'md') as never,
              tone: strOf(values, 'tone', 'primary') as never,
              loading: boolOf(values, 'loading', false),
              disabled: boolOf(values, 'disabled', false),
              label: strOf(values, 'label', checked.value ? '极光材质：开启' : '极光材质：关闭'),
            });
          case 'checkbox':
            return h(MsVue.Checkbox, {
              modelValue: checked.value,
              'onUpdate:modelValue': (v: boolean) => {
                checked.value = v;
              },
              size: strOf(values, 'size', 'md') as never,
              tone: strOf(values, 'tone', 'primary') as never,
              indeterminate: boolOf(values, 'indeterminate', false),
              disabled: boolOf(values, 'disabled', false),
              label: strOf(values, 'label', '同步全局设计令牌'),
              description: strOf(
                values,
                'description',
                'React / Vue / Web Components 共享一套 CSS 变量',
              ),
            });
          case 'radio':
            return h(
              MsVue.RadioGroup,
              {
                modelValue: radio.value,
                'onUpdate:modelValue': (v: string) => {
                  radio.value = v;
                },
                variant: strOf(values, 'variant', 'default') as never,
                orientation: strOf(values, 'orientation', 'horizontal') as never,
                tone: strOf(values, 'tone', 'primary') as never,
                size: strOf(values, 'size', 'md') as never,
                disabled: boolOf(values, 'disabled', false),
              },
              () => [
                h(MsVue.Radio, { value: 'starter', label: '基础版' }),
                h(MsVue.Radio, { value: 'pro', label: '专业版' }),
              ],
            );
          case 'slider':
            return h('div', { style: { maxWidth: '340px', width: '100%' } }, [
              h(MsVue.Slider, {
                modelValue: slide.value,
                'onUpdate:modelValue': (v: number) => {
                  slide.value = v;
                },
                min: numOf(values, 'min', 0),
                max: numOf(values, 'max', 100),
                step: numOf(values, 'step', 1),
                size: strOf(values, 'size', 'md') as never,
                tone: strOf(values, 'tone', 'primary') as never,
                showValue: boolOf(values, 'showValue', true),
                showTooltip: boolOf(values, 'showTooltip', false),
                disabled: boolOf(values, 'disabled', false),
              }),
            ]);
          case 'number-input':
            return h('div', { style: { maxWidth: '200px' } }, [
              h(MsVue.NumberInput, {
                modelValue: num.value,
                'onUpdate:modelValue': (v: number) => {
                  num.value = v;
                },
                min: numOf(values, 'min', 0),
                max: numOf(values, 'max', 100),
                step: numOf(values, 'step', 1),
                precision: numOf(values, 'precision', 0),
                size: strOf(values, 'size', 'md') as never,
                tone: strOf(values, 'tone', 'primary') as never,
                invalid: boolOf(values, 'invalid', false),
                disabled: boolOf(values, 'disabled', false),
              }),
            ]);
          case 'select':
            return h('div', { style: { maxWidth: '280px', width: '100%' } }, [
              h(MsVue.Select, {
                modelValue: sel.value,
                'onUpdate:modelValue': (v: string) => {
                  sel.value = v;
                },
                size: strOf(values, 'size', 'md') as never,
                tone: strOf(values, 'tone', 'primary') as never,
                clearable: boolOf(values, 'clearable', true),
                disabled: boolOf(values, 'disabled', false),
                placeholder: strOf(values, 'placeholder', '请选择生态…'),
                options: [
                  { value: 'react', label: 'React 19', description: '@magic-scope/react' },
                  { value: 'vue', label: 'Vue 3', description: '@magic-scope/vue' },
                  { value: 'wc', label: 'Web Components', description: '@magic-scope/wc' },
                ],
              }),
            ]);
          case 'card':
            return h(
              MsVue.Card,
              {
                variant: strOf(values, 'variant', 'elevated') as never,
                padding: strOf(values, 'padding', 'md') as never,
                tone: strOf(values, 'tone', 'primary') as never,
                interactive: boolOf(values, 'interactive', false),
                spotlight: boolOf(values, 'spotlight', false),
                tilt: boolOf(values, 'tilt', false),
                style: { maxWidth: '340px', width: '100%' },
              },
              () => [
                h(MsVue.CardHeader, null, () =>
                  h(
                    MsVue.CardTitle,
                    { subtitle: '极光工艺材质 · Vue 3 实时渲染' },
                    () => '统一设计语言',
                  ),
                ),
                h(
                  MsVue.CardBody,
                  null,
                  () => '顶部微高光棱线、明暗自适应多层阴影与零依赖无头内核。',
                ),
                h(MsVue.CardFooter, null, () => h(MsVue.Button, { size: 'sm' }, () => '查看详情')),
              ],
            );
          case 'badge':
            return h(
              MsVue.Badge,
              {
                variant: strOf(values, 'variant', 'soft') as never,
                tone: strOf(values, 'tone', 'primary') as never,
                size: strOf(values, 'size', 'md') as never,
                dot: boolOf(values, 'dot', false),
                pulse: boolOf(values, 'pulse', false),
                count:
                  values.count !== undefined && typeof values.count === 'number' && values.count > 0
                    ? values.count
                    : undefined,
                max: numOf(values, 'max', 99),
              },
              () => strOf(values, 'children', '在线'),
            );
          case 'tag':
            return h(
              MsVue.Tag,
              {
                variant: strOf(values, 'variant', 'soft') as never,
                tone: strOf(values, 'tone', 'primary') as never,
                size: strOf(values, 'size', 'md') as never,
                closable: boolOf(values, 'closable', false),
                checkable: boolOf(values, 'checkable', false) || boolOf(values, 'selected', false),
                selected: boolOf(values, 'selected', false),
              },
              () => strOf(values, 'children', 'Design System'),
            );
          case 'avatar': {
            const rawStatus = strOf(values, 'status', 'none');
            const pulse = boolOf(values, 'statusPulse', false);
            const status = rawStatus === 'none' ? (pulse ? 'online' : undefined) : rawStatus;
            return h(MsVue.Avatar, {
              name: strOf(values, 'name', 'Mira Chen'),
              src: boolOf(values, 'showImage', false) ? DEMO_AVATAR_SRC : undefined,
              size: strOf(values, 'size', 'md') as never,
              shape: strOf(values, 'shape', 'circle') as never,
              tone: strOf(values, 'tone', 'primary') as never,
              status: status as never,
              ring: boolOf(values, 'ring', false),
            });
          }
          case 'kbd':
            return h(MsVue.Kbd, {
              keys: strOf(values, 'keys', '⌘,K')
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
              separator: strOf(values, 'separator', '+'),
              size: strOf(values, 'size', 'md') as never,
              tone: strOf(values, 'tone', 'neutral') as never,
            });
          case 'empty':
            return h(MsVue.Empty, {
              description: strOf(values, 'description', '当前筛选条件下暂无记录'),
              size: strOf(values, 'size', 'md') as never,
            });
          case 'statistic':
            return h(MsVue.Statistic, {
              title: '本月营收',
              value: String(numOf(values, 'value', 12840)),
              prefix: '¥',
              trend:
                strOf(values, 'trend', 'none') === 'none'
                  ? undefined
                  : (strOf(values, 'trend', 'up') as never),
              size: strOf(values, 'size', 'md') as never,
              tone: strOf(values, 'tone', 'primary') as never,
            });
          case 'divider':
            return h('div', { style: { width: '100%' } }, [
              h(MsVue.Divider, {
                orientation: strOf(values, 'orientation', 'horizontal') as never,
                label: strOf(values, 'label', '极光分隔线'),
                align: strOf(values, 'align', 'center') as never,
                dashed: boolOf(values, 'dashed', false),
                tone: strOf(values, 'tone', 'neutral') as never,
              }),
            ]);
          case 'alert':
            return h('div', { style: { width: '100%', maxWidth: '460px' } }, [
              h(
                MsVue.Alert,
                {
                  tone: strOf(values, 'tone', 'info') as never,
                  title: strOf(values, 'title', '多框架同源架构'),
                  closable: boolOf(values, 'closable', false),
                },
                () =>
                  strOf(
                    values,
                    'children',
                    '样式由 @magic-scope/styles 统一托管，行为由 @magic-scope/core 驱动。',
                  ),
              ),
            ]);
          case 'progress':
            return h('div', { style: { width: 'min(320px, 100%)' } }, [
              h(MsVue.Progress, {
                value: numOf(values, 'value', 72),
                max: numOf(values, 'max', 100),
                buffer: values.buffer !== undefined ? numOf(values, 'buffer', 0) : undefined,
                variant: strOf(values, 'variant', 'linear') as never,
                size: strOf(values, 'size', 'md') as never,
                tone: strOf(values, 'tone', 'primary') as never,
                indeterminate: boolOf(values, 'indeterminate', false),
                striped: boolOf(values, 'striped', false),
                animated: boolOf(values, 'animated', false),
                showLabel: boolOf(values, 'showLabel', true),
              }),
            ]);
          case 'spinner':
            return h(MsVue.Spinner, {
              variant: strOf(values, 'variant', 'ring') as never,
              size: strOf(values, 'size', 'md') as never,
              tone: strOf(values, 'tone', 'primary') as never,
              label: strOf(values, 'label', '同步中'),
            });
          case 'skeleton':
            return h('div', { style: { width: 'min(320px, 100%)' } }, [
              h(MsVue.Skeleton, {
                variant: strOf(values, 'variant', 'text') as never,
                animation: strOf(values, 'animation', 'shimmer') as never,
                lines: numOf(values, 'lines', 3),
              }),
            ]);
          case 'toast':
            return row([
              h(
                MsVue.Button,
                {
                  onClick: () =>
                    MsVue.toast.success(strOf(values, 'message', 'Vue 3 通知已触发'), {
                      description: boolOf(values, 'withDescription', true)
                        ? '由 @magic-scope/core 共享 store 驱动'
                        : undefined,
                    }),
                },
                () => '触发成功通知',
              ),
              h(
                MsVue.Button,
                {
                  variant: 'outline',
                  tone: 'info',
                  onClick: () => MsVue.toast.info(strOf(values, 'message', '正在同步令牌配置')),
                },
                () => '信息通知',
              ),
            ]);
          case 'dialog':
            return h('div', null, [
              h(MsVue.Button, { onClick: () => (open.value = true) }, () => '打开 Vue Dialog'),
              h(
                MsVue.Dialog,
                {
                  open: open.value,
                  'onUpdate:open': (v: boolean) => (open.value = v),
                  title: strOf(values, 'title', '极光工艺模态框'),
                  description: strOf(values, 'description', '基于原生 <dialog> 与磨砂玻璃材质'),
                  size: strOf(values, 'size', 'md') as never,
                  placement: strOf(values, 'placement', 'center') as never,
                  backdrop: strOf(values, 'backdrop', 'blur') as never,
                  closable: !boolOf(values, 'hideCloseButton', false),
                  closeOnBackdrop: boolOf(values, 'dismissable', true),
                },
                {
                  default: () =>
                    '此模态框由 Vue 3 与 @magic-scope/core 共同驱动，按 Esc 或点击遮罩均可平滑关闭。',
                  footer: () =>
                    h(
                      MsVue.Button,
                      { size: 'sm', onClick: () => (open.value = false) },
                      () => '知道了',
                    ),
                },
              ),
            ]);
          case 'drawer':
            return h('div', null, [
              h(
                MsVue.Button,
                { variant: 'outline', onClick: () => (open.value = true) },
                () => '打开 Vue Drawer',
              ),
              h(
                MsVue.Drawer,
                {
                  open: open.value,
                  'onUpdate:open': (v: boolean) => (open.value = v),
                  title: strOf(values, 'title', '配置抽屉'),
                  placement: strOf(values, 'side', strOf(values, 'placement', 'end')) as never,
                  size: strOf(values, 'size', 'md') as never,
                  backdrop: strOf(values, 'backdrop', 'blur') as never,
                  closable: !boolOf(values, 'hideCloseButton', false),
                  closeOnBackdrop: boolOf(values, 'dismissable', true),
                },
                {
                  default: () => '支持 start / end / top / bottom 四向滑入与安全区自适应。',
                  footer: () =>
                    h(
                      MsVue.Button,
                      { size: 'sm', onClick: () => (open.value = false) },
                      () => '关闭',
                    ),
                },
              ),
            ]);
          case 'tabs':
            return h('div', { style: { width: '100%', maxWidth: '460px' } }, [
              h(MsVue.Tabs, {
                modelValue: tab.value,
                'onUpdate:modelValue': (v: string) => (tab.value = v),
                variant: strOf(values, 'variant', 'line') as never,
                orientation: strOf(values, 'orientation', 'horizontal') as never,
                size: strOf(values, 'size', 'md') as never,
                tone: strOf(values, 'tone', 'primary') as never,
                items: [
                  {
                    value: 'overview',
                    label: '概览',
                    content: 'Vue 3 Tabs 复用 core 无头 roving 状态机。',
                    badge: 3,
                  },
                  {
                    value: 'tokens',
                    label: '令牌',
                    content: '所有色彩与阴影均实时响应主题引擎切换。',
                  },
                  {
                    value: 'a11y',
                    label: '无障碍',
                    content: '完整支持左右方向键、Home/End 导航。',
                  },
                ],
              }),
            ]);
          case 'accordion':
            return h('div', { style: { width: '100%', maxWidth: '460px' } }, [
              h(MsVue.Accordion, {
                type: strOf(values, 'type', 'single') as never,
                collapsible: boolOf(values, 'collapsible', true),
                tone: strOf(values, 'tone', 'primary') as never,
                defaultValue: ['1'],
                items: [
                  {
                    value: '1',
                    title: '为何抽离 @magic-scope/core？',
                    content: '把键盘导航、受控状态机与 i18n 沉淀在一处，让三框架行为 100% 一致。',
                  },
                  {
                    value: '2',
                    title: '样式如何零漂移？',
                    content:
                      '全部 94 份组件样式集中在 @magic-scope/styles，多框架共享同一份 CSS 真相源。',
                  },
                ],
              }),
            ]);
          case 'breadcrumb':
            return h(MsVue.Breadcrumb, {
              separator: strOf(values, 'separator', '/'),
              maxItems: numOf(values, 'maxItems', 3),
              items: [
                { label: '首页', href: '#/~studio' },
                { label: '组件库', href: '#/button' },
                { label: 'Vue 3', href: '#/breadcrumb' },
                { label: 'Breadcrumb' },
              ],
            });
          case 'pagination':
            return h(MsVue.Pagination, {
              modelValue: page.value,
              'onUpdate:modelValue': (v: number) => (page.value = v),
              total: numOf(values, 'total', 12),
              siblingCount: numOf(values, 'siblingCount', 1),
              size: strOf(values, 'size', 'md') as never,
              tone: strOf(values, 'tone', 'primary') as never,
            });
          case 'segmented':
            return h(MsVue.Segmented, {
              modelValue: seg.value,
              'onUpdate:modelValue': (v: string) => (seg.value = v),
              size: strOf(values, 'size', 'md') as never,
              tone: strOf(values, 'tone', 'primary') as never,
              block: boolOf(values, 'block', false),
              vertical: boolOf(values, 'vertical', false),
              disabled: boolOf(values, 'disabled', false),
              options: [
                { value: 'react', label: 'React' },
                { value: 'vue', label: 'Vue 3' },
                { value: 'wc', label: 'Web Components' },
              ],
            });
          case 'tooltip':
            return h(
              MsVue.Tooltip,
              {
                content: strOf(values, 'content', '基于 CSS Anchor Positioning 的磨砂提示'),
                placement: strOf(values, 'placement', 'top') as never,
                tone: strOf(values, 'tone', 'neutral') as never,
                arrow: boolOf(values, 'arrow', true),
              },
              () => h(MsVue.Button, { variant: 'outline' }, () => '悬停查看 Tooltip'),
            );
          case 'popover':
            return h(
              MsVue.Popover,
              {
                placement: strOf(values, 'placement', 'bottom') as never,
                tone: strOf(values, 'tone', 'neutral') as never,
                arrow: boolOf(values, 'arrow', true),
              },
              {
                trigger: () => h(MsVue.Button, { variant: 'soft' }, () => '点击展开 Popover'),
                default: () => '支持 12 向定位与自动贴边翻转的磨砂浮层。',
              },
            );
          case 'steps':
            return h('div', { style: { width: 'min(40rem, 100%)' } }, [
              h(MsVue.Steps, {
                current: numOf(values, 'current', 1),
                direction: strOf(values, 'direction', 'horizontal') as never,
                labelPlacement: strOf(values, 'labelPlacement', 'horizontal') as never,
                size: strOf(values, 'size', 'default') as never,
                progressDot: boolOf(values, 'progressDot', false),
                tone: strOf(values, 'tone', 'primary'),
                items: [
                  { title: '注册', description: '提交基本信息' },
                  { title: '验证', description: '校验与确认' },
                  { title: '支付', description: '完成订单付款' },
                  { title: '完成', description: '结果归档' },
                ],
              }),
            ]);
          case 'descriptions':
            return h('div', { style: { width: 'min(560px, 100%)' } }, [
              h(MsVue.Descriptions, {
                title: '成员档案',
                columns: numOf(values, 'columns', 2),
                bordered: boolOf(values, 'bordered', true),
                layout: strOf(values, 'layout', 'horizontal') as never,
                tone: strOf(values, 'tone', 'primary'),
                items: [
                  { label: '成员', value: 'Mira Chen' },
                  { label: '角色', value: '产品负责人' },
                  { label: '权限', value: 'Owner 管理员' },
                  { label: '席位上限', value: '1280' },
                ],
              }),
            ]);
          case 'timeline':
            return h('div', { style: { width: 'min(600px, 100%)' } }, [
              h(MsVue.Timeline, {
                items: [
                  {
                    title: strOf(values, 'title', '发布 0.3.0'),
                    time: boolOf(values, 'showTime', true) ? '10:00' : undefined,
                    body: '新增浏览器能力与复杂场景引擎',
                    tone: strOf(values, 'variant', 'primary'),
                  },
                  {
                    title: '三框架构建通过',
                    time: boolOf(values, 'showTime', true) ? '10:25' : undefined,
                    body: 'React / Vue 3 / Web Components',
                    tone: 'success',
                  },
                  {
                    title: '样式契约验收',
                    time: boolOf(values, 'showTime', true) ? '10:40' : undefined,
                    body: '全库零重叠零孤儿类',
                    tone: 'info',
                  },
                ],
              }),
            ]);
          case 'result':
            return h(MsVue.Result, {
              status: strOf(values, 'status', 'success') as never,
              title: strOf(values, 'title', '发布校验通过'),
              subtitle: strOf(
                values,
                'subtitle',
                '三框架产物构建、类型检查与自动化几何防重叠检测全部通过。',
              ),
            });
          case 'rate':
            return h(MsVue.Rate, {
              modelValue: rateVal.value,
              'onUpdate:modelValue': (v: number) => {
                rateVal.value = v;
              },
              count: numOf(values, 'count', 5),
              tone: strOf(values, 'tone', 'warning'),
            });
          case 'table':
            return h('div', { style: { inlineSize: 'min(640px, 100%)' } }, [
              h(MsVue.Table, {
                stripe: boolOf(values, 'stripe', false),
                hoverable: boolOf(values, 'hoverable', true),
              }),
            ]);
          case 'config-provider':
            return h(
              MsVue.ConfigProvider,
              {
                density: strOf(values, 'density', 'comfortable') as never,
                motion: strOf(values, 'motion', 'full') as never,
                fx: strOf(values, 'fx', 'subtle') as never,
                tone: strOf(values, 'tone', 'primary') as never,
                locale: strOf(values, 'locale', 'zh-CN') as never,
              },
              () =>
                row([
                  h(
                    MsVue.Button,
                    null,
                    () => `Density: ${strOf(values, 'density', 'comfortable')}`,
                  ),
                  h(MsVue.Badge, null, () => strOf(values, 'locale', 'zh-CN')),
                ]),
            );
          case 'text':
            return h(
              MsVue.Text,
              {
                size: strOf(values, 'size', 'base') as never,
                tone: strOf(values, 'tone', 'primary') as never,
                dimmed: boolOf(values, 'dimmed', false),
              },
              () => strOf(values, 'children', 'Vue 3 语义排版文本 Text'),
            );
          case 'heading':
            return h(MsVue.Heading, { level: numOf(values, 'level', 2) as never }, () =>
              strOf(values, 'children', 'Vue 3 极光工艺标题 Heading'),
            );
          case 'paragraph':
            return h(MsVue.Paragraph, { dimmed: boolOf(values, 'dimmed', false) }, () =>
              strOf(values, 'children', '统一光学排版比例与共享令牌的多框架正文段落。'),
            );
          case 'code':
            return h(MsVue.Code, null, () =>
              strOf(values, 'children', 'pnpm add @magic-scope/vue @magic-scope/mcp'),
            );
          case 'blockquote':
            return h(
              MsVue.Blockquote,
              {
                tone: strOf(values, 'tone', 'primary') as never,
                cite: strOf(values, 'cite', ''),
              },
              () => strOf(values, 'children', '100% 逐行自研，三框架共享样式与无头状态机。'),
            );
          case 'mark':
            return h('p', null, [
              '聚焦 ',
              h(MsVue.Mark, null, () => strOf(values, 'search', 'OKLCH 极光色域')),
              ' 视觉高光',
            ]);
          case 'label':
            return h(MsVue.Label, { required: boolOf(values, 'required', true) }, () =>
              strOf(values, 'children', '服务节点名称'),
            );
          case 'list':
            return h('div', { style: { inlineSize: '100%', maxInlineSize: '26rem' } }, [
              h(MsVue.List, {
                ordered: boolOf(values, 'ordered', false),
                items: listItems.value,
                leftActions: [{ key: 'pin', label: '置顶', tone: 'primary' }],
                rightActions: [{ key: 'delete', label: '删除', tone: 'danger' }],
                onSwipeAction: (key: string, idx: number) => {
                  if (key === 'delete') {
                    listItems.value = listItems.value.filter((_, i) => i !== idx);
                  }
                },
              }),
            ]);
          case 'prose':
            return h(MsVue.Prose, null, () => [
              h('h3', null, 'Vue 3 长文排印'),
              h('p', null, '自动优化标题阶梯、段落行宽与引用块间距。'),
            ]);
          case 'stack':
            return h(
              MsVue.Stack,
              {
                direction: strOf(values, 'direction', 'horizontal') as never,
                gap: strOf(values, 'gap', '3') as never,
              },
              () => [
                h(MsVue.Badge, { tone: 'primary' }, () => 'Stack 1'),
                h(MsVue.Badge, { tone: 'accent' }, () => 'Stack 2'),
              ],
            );
          case 'flex':
            return h(MsVue.Flex, { style: { gap: `${numOf(values, 'gap', 12)}px` } }, () => [
              h(MsVue.Button, { size: 'sm' }, () => 'Flex A'),
              h(MsVue.Button, { size: 'sm', variant: 'outline' }, () => 'Flex B'),
            ]);
          case 'grid':
            return h(
              MsVue.Grid,
              { columns: numOf(values, 'columns', 3), style: { inlineSize: '100%' } },
              () => [
                h(MsVue.Card, null, () => '网格 1'),
                h(MsVue.Card, null, () => '网格 2'),
                h(MsVue.Card, null, () => '网格 3'),
              ],
            );
          case 'container':
            return h(MsVue.Container, null, () =>
              h(MsVue.Card, null, () => '居中定宽容器 Container'),
            );
          case 'center':
            return h(
              MsVue.Center,
              {
                style: {
                  minBlockSize: '5rem',
                  border: '1px dashed var(--ms-color-border)',
                  borderRadius: '10px',
                  inlineSize: '100%',
                },
              },
              () => '居中内容 Center',
            );
          case 'aspect-ratio':
            return h('div', { style: { inlineSize: '16rem' } }, [
              h(MsVue.AspectRatio, { ratio: numOf(values, 'ratio', 16 / 9) }, () =>
                h(
                  'div',
                  {
                    style: {
                      background: 'linear-gradient(135deg,#8B5CF6,#0EA5E9)',
                      color: '#fff',
                      display: 'grid',
                      placeItems: 'center',
                      blockSize: '100%',
                    },
                  },
                  String(values.ratio ?? '16 : 9'),
                ),
              ),
            ]);
          case 'scroll-area':
            return h(
              MsVue.ScrollArea,
              {
                maxHeight: '11rem',
                style: { inlineSize: '100%', maxInlineSize: '26rem' },
                onRefresh: async () => {
                  await new Promise((r) => setTimeout(r, 320));
                  scrollItems.value = [
                    `↻ 刷新同步 · ${new Date().toLocaleTimeString()}`,
                    ...scrollItems.value.slice(0, 15),
                  ];
                },
                hasMore: scrollItems.value.length < 18,
                loadingMore: scrollLoading.value,
                onLoadMore: async () => {
                  scrollLoading.value = true;
                  await new Promise((r) => setTimeout(r, 300));
                  const start = scrollItems.value.length + 1;
                  scrollItems.value = [
                    ...scrollItems.value,
                    ...Array.from({ length: 4 }, (_, i) => `↓ 加载追加条目 #${start + i} · Aurora`),
                  ].slice(0, 18);
                  scrollLoading.value = false;
                },
              },
              () =>
                scrollItems.value.map((line) =>
                  h(
                    'div',
                    { key: line, class: 'ms-feed-item', style: { marginBlockEnd: '0.35rem' } },
                    line,
                  ),
                ),
            );
          case 'splitter':
            return h('div', { style: { inlineSize: '100%' } }, [
              h(MsVue.Splitter, null, {
                first: () => '左侧导航区（点击分割条切换比例）',
                second: () => '右侧工作画布',
              }),
            ]);
          case 'visually-hidden':
            return row([
              h(MsVue.VisuallyHidden, null, () => strOf(values, 'children', '读屏可见文本')),
              h(MsVue.Badge, { tone: 'info' }, () => '读屏专享节点已挂载'),
            ]);
          case 'watermark':
            return h(
              MsVue.Watermark,
              {
                content: strOf(values, 'content', 'magic-scope Vue 3'),
                style: { inlineSize: '100%', minBlockSize: '7rem', padding: '1rem' },
              },
              () => '带版权保护水印层的业务区域',
            );
          case 'marquee':
            return h('div', { style: { inlineSize: '100%' } }, [
              h(MsVue.Marquee, {
                items: ['React 19', 'Vue 3', 'Web Components', '@magic-scope/mcp', 'Aurora Craft'],
              }),
            ]);
          case 'toolbar':
            return h(MsVue.Toolbar, {
              items: [
                { id: 'b', label: '加粗', active: true },
                { id: 'i', label: '斜体' },
                { id: 'c', label: '代码' },
              ],
            });
          case 'form':
            return h(
              MsVue.Form,
              {
                layout: strOf(values, 'layout', 'horizontal') as never,
                style: { inlineSize: 'min(580px, 100%)' },
              },
              () => [
                h(MsVue.FormItem, { label: '项目名称', help: 'Vue 3 表单项与校验反馈' }, () =>
                  h(MsVue.Input, {
                    modelValue: text.value,
                    disabled: boolOf(values, 'disabled', false),
                    'onUpdate:modelValue': (v: string) => {
                      text.value = v;
                    },
                  }),
                ),
                h(
                  MsVue.Button,
                  { type: 'submit', size: 'sm', disabled: boolOf(values, 'disabled', false) },
                  () => '提交',
                ),
              ],
            );
          case 'date-picker':
            return h(MsVue.DatePicker, {
              placeholder: strOf(values, 'placeholder', '选择日期'),
            });
          case 'time-picker':
            return h(MsVue.TimePicker);
          case 'pin-input':
            return h(MsVue.PinInput, { length: numOf(values, 'length', 6) });
          case 'color-picker':
            return h(MsVue.ColorPicker);
          case 'upload':
            return h('div', { style: { inlineSize: '100%', maxInlineSize: '24rem' } }, [
              h(MsVue.Upload, { multiple: boolOf(values, 'multiple', true) }),
            ]);
          case 'cascader':
            return h(MsVue.Cascader);
          case 'transfer':
            return h('div', { style: { inlineSize: '100%' } }, [h(MsVue.Transfer)]);
          case 'mentions':
            return h('div', { style: { inlineSize: '100%', maxInlineSize: '24rem' } }, [
              h(MsVue.Mentions),
            ]);
          case 'auto-complete':
            return h('div', { style: { inlineSize: '100%', maxInlineSize: '22rem' } }, [
              h(MsVue.AutoComplete),
            ]);
          case 'tag-input':
            return h('div', { style: { inlineSize: '100%', maxInlineSize: '24rem' } }, [
              h(MsVue.TagInput),
            ]);
          case 'editable':
            return h(MsVue.Editable);
          case 'calendar':
            return h(MsVue.Calendar);
          case 'tree':
            return h('div', { style: { inlineSize: '100%', maxInlineSize: '22rem' } }, [
              h(MsVue.Tree),
            ]);
          case 'carousel':
            return h('div', { style: { inlineSize: '100%', maxInlineSize: '28rem' } }, [
              h(MsVue.Carousel),
            ]);
          case 'image':
            return h('div', { style: { maxInlineSize: '20rem' } }, [
              h(MsVue.Image, {
                alt: strOf(values, 'alt', '极光图片'),
                rounded: strOf(values, 'radius', 'lg') as never,
              }),
            ]);
          case 'spin':
            return h(
              MsVue.Spin,
              {
                spinning: boolOf(values, 'spinning', true),
                tip: strOf(values, 'tip', 'Vue 3 局部加载遮罩…'),
              },
              () => h(MsVue.Card, null, () => '受保护的数据面板'),
            );
          case 'tour':
            return h(MsVue.Tour);
          case 'collapsible':
            return h('div', { style: { inlineSize: '100%', maxInlineSize: '24rem' } }, [
              h(
                MsVue.Collapsible,
                {
                  defaultOpen: boolOf(values, 'defaultOpen', true),
                  title: strOf(values, 'title', '展开 Vue 3 折叠面板'),
                },
                () => '所有 94 个核心组件现已全量支持三框架。',
              ),
            ]);
          case 'affix':
            return h(MsVue.Affix, null, () =>
              h(MsVue.Badge, { variant: 'solid', tone: 'primary' }, () => 'Vue 3 固钉元素'),
            );
          case 'anchor':
            return h(MsVue.Anchor);
          case 'back-top':
            return h(MsVue.BackTop);
          case 'float-button':
            return h(MsVue.FloatButton, { description: strOf(values, 'description', 'AI') });
          case 'command':
            return h('div', { style: { inlineSize: '100%', maxInlineSize: '24rem' } }, [
              h(MsVue.Command),
            ]);
          case 'menu':
            return h('div', { style: { inlineSize: '14rem' } }, [h(MsVue.Menu)]);
          case 'dropdown':
            return h(MsVue.Dropdown);
          case 'menubar':
            return h(MsVue.Menubar);
          case 'navigation-menu':
            return h(MsVue.NavigationMenu);
          case 'alert-dialog':
            return h(MsVue.AlertDialog);
          case 'context-menu':
            return h('div', { style: { inlineSize: '100%', maxInlineSize: '24rem' } }, [
              h(MsVue.ContextMenu),
            ]);
          case 'hover-card':
            return h(MsVue.HoverCard);
          case 'popconfirm':
            return h(MsVue.Popconfirm);
          default:
            return h(MsVue.Button, null, () => id);
        }
      };
    },
  });

  const app = createApp(Demo);
  app.mount(container);
  return () => {
    app.unmount();
    container.innerHTML = '';
  };
}

/** 挂载真实可交互的原生 Web Components (`<ms-*>`) 演示到指定 DOM 容器，实时响应参数面板全部控制项。 */
export function mountWcDemo(
  id: string,
  container: HTMLElement,
  values: ControlValues = {},
): () => void {
  const buildFallbackAttrs = () => {
    const mapped: Record<string, string | number | boolean | undefined> = {};
    for (const [k, v] of Object.entries(values)) {
      if (k === 'children') continue;
      if (typeof v === 'boolean' || typeof v === 'number' || typeof v === 'string') {
        mapped[toKebabAttr(k)] = v;
      }
    }
    return wcAttrs(mapped);
  };

  const avatarStatusRaw = strOf(values, 'status', 'none');
  const avatarStatus =
    avatarStatusRaw === 'none'
      ? boolOf(values, 'statusPulse', false)
        ? 'online'
        : undefined
      : avatarStatusRaw;

  const templates: Record<string, string> = {
    button: `<ms-button ${wcAttrs({
      variant: strOf(values, 'variant', 'solid'),
      tone: strOf(values, 'tone', 'primary'),
      size: strOf(values, 'size', 'md'),
      shape: strOf(values, 'shape', 'default'),
      glow: strOf(values, 'glow', 'auto'),
      shine: boolOf(values, 'shine', false),
      ripple: boolOf(values, 'ripple', true) ? undefined : 'false',
      loading: boolOf(values, 'loading', false),
      'full-width': boolOf(values, 'fullWidth', false),
      disabled: boolOf(values, 'disabled', false),
    })}>${escHtml(strOf(values, 'children', '保存更改'))}</ms-button>`,
    'copy-button': `<ms-copy-button ${wcAttrs({
      value: strOf(values, 'value', 'pnpm add @magic-scope/wc @magic-scope/tokens'),
      variant: strOf(values, 'variant', 'outline'),
      tone: strOf(values, 'tone', 'primary'),
      size: strOf(values, 'size', 'sm'),
      timeout: numOf(values, 'timeout', 1800),
      disabled: boolOf(values, 'disabled', false),
    })}>${escHtml(strOf(values, 'children', '复制'))}</ms-copy-button>`,
    toggle: `<ms-toggle ${wcAttrs({
      pressed: boolOf(values, 'pressed', true),
      variant: strOf(values, 'variant', 'outline'),
      tone: strOf(values, 'tone', 'primary'),
      size: strOf(values, 'size', 'md'),
      shape: strOf(values, 'shape', 'default'),
      glow: strOf(values, 'glow', 'auto'),
      disabled: boolOf(values, 'disabled', false),
    })}>${escHtml(strOf(values, 'children', '原生自定义切换'))}</ms-toggle>`,
    link: `<ms-link ${wcAttrs({
      href: '#/~studio',
      underline: strOf(values, 'underline', 'auto'),
      tone: boolOf(values, 'muted', false) ? 'neutral' : strOf(values, 'tone', 'primary'),
      size: strOf(values, 'size', 'inherit'),
      external: boolOf(values, 'external', false),
      disabled: boolOf(values, 'disabled', false),
    })}>${escHtml(strOf(values, 'children', '组件工作台'))}</ms-link>`,
    input: `<div style="max-width:340px;width:100%"><ms-input ${wcAttrs({
      value: strOf(values, 'value', 'magic-scope'),
      type: strOf(values, 'type', 'text'),
      size: strOf(values, 'size', 'md'),
      tone: strOf(values, 'tone', 'primary'),
      clearable: boolOf(values, 'clearable', true),
      'password-toggle': boolOf(values, 'passwordToggle', false),
      'show-count': boolOf(values, 'showCount', false),
      'max-length': values.maxLength ? numOf(values, 'maxLength', 32) : undefined,
      invalid: boolOf(values, 'invalid', false),
      disabled: boolOf(values, 'disabled', false),
      readonly: boolOf(values, 'readOnly', false),
      placeholder: strOf(values, 'placeholder', '输入内容…'),
    })}></ms-input></div>`,
    textarea: `<div style="max-width:400px;width:100%"><ms-textarea ${wcAttrs({
      value: '零框架依赖原生 Custom Elements',
      rows: numOf(values, 'rows', 3),
      tone: strOf(values, 'tone', 'primary'),
      invalid: boolOf(values, 'invalid', false),
      disabled: boolOf(values, 'disabled', false),
      'show-count': boolOf(values, 'showCount', false),
      'max-length': values.maxLength ? numOf(values, 'maxLength', 120) : undefined,
      placeholder: strOf(values, 'placeholder', '输入多行描述…'),
    })}></ms-textarea></div>`,
    switch: `<ms-switch ${wcAttrs({
      checked: boolOf(values, 'checked', true),
      size: strOf(values, 'size', 'md'),
      tone: strOf(values, 'tone', 'primary'),
      loading: boolOf(values, 'loading', false),
      disabled: boolOf(values, 'disabled', false),
      label: strOf(values, 'label', '极光材质'),
    })}></ms-switch>`,
    checkbox: `<ms-checkbox ${wcAttrs({
      checked: boolOf(values, 'checked', true),
      indeterminate: boolOf(values, 'indeterminate', false),
      size: strOf(values, 'size', 'md'),
      tone: strOf(values, 'tone', 'primary'),
      disabled: boolOf(values, 'disabled', false),
      label: strOf(values, 'label', '零依赖原生 Web 标准'),
      description: strOf(values, 'description', '可在 HTML / Svelte / Angular / Astro 直接使用'),
    })}></ms-checkbox>`,
    radio: `<ms-radio-group ${wcAttrs({
      variant: strOf(values, 'variant', 'default'),
      orientation: strOf(values, 'orientation', 'horizontal'),
      tone: strOf(values, 'tone', 'primary'),
      size: strOf(values, 'size', 'md'),
      disabled: boolOf(values, 'disabled', false),
      value: 'pro',
    })} options='[{"value":"starter","label":"基础版"},{"value":"pro","label":"专业版"}]'></ms-radio-group>`,
    slider: `<div style="max-width:340px;width:100%"><ms-slider ${wcAttrs({
      value: numOf(values, 'value', 68),
      min: numOf(values, 'min', 0),
      max: numOf(values, 'max', 100),
      step: numOf(values, 'step', 1),
      size: strOf(values, 'size', 'md'),
      tone: strOf(values, 'tone', 'primary'),
      'show-value': boolOf(values, 'showValue', true),
      disabled: boolOf(values, 'disabled', false),
    })}></ms-slider></div>`,
    'number-input': `<div style="max-width:200px"><ms-number-input ${wcAttrs({
      value: numOf(values, 'value', 12),
      min: numOf(values, 'min', 0),
      max: numOf(values, 'max', 100),
      step: numOf(values, 'step', 1),
      precision: numOf(values, 'precision', 0),
      size: strOf(values, 'size', 'md'),
      tone: strOf(values, 'tone', 'primary'),
      invalid: boolOf(values, 'invalid', false),
      disabled: boolOf(values, 'disabled', false),
    })}></ms-number-input></div>`,
    select: `<div style="max-width:280px;width:100%"><ms-select ${wcAttrs({
      value: 'wc',
      size: strOf(values, 'size', 'md'),
      tone: strOf(values, 'tone', 'primary'),
      clearable: boolOf(values, 'clearable', true),
      disabled: boolOf(values, 'disabled', false),
      placeholder: strOf(values, 'placeholder', '请选择生态…'),
    })} options='[{"value":"react","label":"React 19","description":"@magic-scope/react"},{"value":"vue","label":"Vue 3","description":"@magic-scope/vue"},{"value":"wc","label":"Web Components","description":"@magic-scope/wc"}]'></ms-select></div>`,
    card: `<div style="max-width:340px;width:100%"><ms-card ${wcAttrs({
      variant: strOf(values, 'variant', 'elevated'),
      padding: strOf(values, 'padding', 'md'),
      tone: strOf(values, 'tone', 'primary'),
      interactive: boolOf(values, 'interactive', false),
      spotlight: boolOf(values, 'spotlight', false),
      tilt: boolOf(values, 'tilt', false),
      title: '统一设计语言',
      subtitle: '极光工艺材质 · 原生 Custom Element',
    })}>零框架运行时，直接共享 @magic-scope/styles 样式真源与主题引擎。</ms-card></div>`,
    badge: `<ms-badge ${wcAttrs({
      variant: strOf(values, 'variant', 'soft'),
      tone: strOf(values, 'tone', 'primary'),
      size: strOf(values, 'size', 'md'),
      dot: boolOf(values, 'dot', false),
      pulse: boolOf(values, 'pulse', false),
      count:
        values.count !== undefined && typeof values.count === 'number' && values.count > 0
          ? values.count
          : undefined,
      max: numOf(values, 'max', 99),
    })}>${escHtml(strOf(values, 'children', 'Web Components'))}</ms-badge>`,
    tag: `<ms-tag ${wcAttrs({
      variant: strOf(values, 'variant', 'soft'),
      tone: strOf(values, 'tone', 'primary'),
      size: strOf(values, 'size', 'md'),
      closable: boolOf(values, 'closable', false),
      checkable: boolOf(values, 'checkable', false) || boolOf(values, 'selected', false),
      selected: boolOf(values, 'selected', false),
    })}>${escHtml(strOf(values, 'children', 'Custom Elements'))}</ms-tag>`,
    avatar: `<ms-avatar ${wcAttrs({
      name: strOf(values, 'name', 'Mira Chen'),
      src: boolOf(values, 'showImage', false) ? DEMO_AVATAR_SRC : undefined,
      size: strOf(values, 'size', 'md'),
      shape: strOf(values, 'shape', 'circle'),
      tone: strOf(values, 'tone', 'primary'),
      status: avatarStatus,
      ring: boolOf(values, 'ring', false),
    })}></ms-avatar>`,
    kbd: `<ms-kbd ${wcAttrs({
      keys: strOf(values, 'keys', '⌘,K'),
      separator: strOf(values, 'separator', '+'),
      size: strOf(values, 'size', 'md'),
      tone: strOf(values, 'tone', 'neutral'),
    })}></ms-kbd>`,
    empty: `<ms-empty ${wcAttrs({
      description: strOf(values, 'description', '当前筛选条件下暂无记录'),
      size: strOf(values, 'size', 'md'),
    })}></ms-empty>`,
    statistic: `<ms-statistic ${wcAttrs({
      title: '本月营收',
      value: numOf(values, 'value', 12840),
      prefix: '¥',
      trend: strOf(values, 'trend', 'none') === 'none' ? undefined : strOf(values, 'trend', 'up'),
      size: strOf(values, 'size', 'md'),
      tone: strOf(values, 'tone', 'primary'),
    })}></ms-statistic>`,
    divider: `<div style="width:100%"><ms-divider ${wcAttrs({
      orientation: strOf(values, 'orientation', 'horizontal'),
      label: strOf(values, 'label', '极光分隔线'),
      align: strOf(values, 'align', 'center'),
      dashed: boolOf(values, 'dashed', false),
      tone: strOf(values, 'tone', 'neutral'),
    })}></ms-divider></div>`,
    alert: `<div style="max-width:460px;width:100%"><ms-alert ${wcAttrs({
      tone: strOf(values, 'tone', 'info'),
      title: strOf(values, 'title', '跨框架原生标准'),
      closable: boolOf(values, 'closable', false),
    })}>${escHtml(
      strOf(values, 'children', '在 Svelte / Angular / Astro / 原生 HTML 中直接写标签即可生效。'),
    )}</ms-alert></div>`,
    progress: `<div style="width:min(320px,100%)"><ms-progress ${wcAttrs({
      value: numOf(values, 'value', 76),
      max: numOf(values, 'max', 100),
      buffer: values.buffer !== undefined ? numOf(values, 'buffer', 0) : undefined,
      variant: strOf(values, 'variant', 'linear'),
      size: strOf(values, 'size', 'md'),
      tone: strOf(values, 'tone', 'primary'),
      indeterminate: boolOf(values, 'indeterminate', false),
      striped: boolOf(values, 'striped', false),
      animated: boolOf(values, 'animated', false),
      'show-label': boolOf(values, 'showLabel', true),
    })}></ms-progress></div>`,
    spinner: `<ms-spinner ${wcAttrs({
      variant: strOf(values, 'variant', 'ring'),
      size: strOf(values, 'size', 'md'),
      tone: strOf(values, 'tone', 'primary'),
      label: strOf(values, 'label', '加载中'),
    })}></ms-spinner>`,
    skeleton: `<div style="width:min(320px,100%)"><ms-skeleton ${wcAttrs({
      variant: strOf(values, 'variant', 'text'),
      animation: strOf(values, 'animation', 'shimmer'),
      lines: numOf(values, 'lines', 3),
    })}></ms-skeleton></div>`,
    toast: `<div style="display:flex;gap:12px"><ms-button data-wc-toast="success">触发成功通知</ms-button><ms-button variant="outline" tone="info" data-wc-toast="info">信息通知</ms-button></div>`,
    dialog: `<div><ms-button data-wc-open="dialog">打开原生 &lt;ms-dialog&gt;</ms-button><ms-dialog ${wcAttrs(
      {
        title: strOf(values, 'title', '极光工艺模态框'),
        description: strOf(values, 'description', '原生 Web Component 封装'),
        size: strOf(values, 'size', 'md'),
        placement: strOf(values, 'placement', 'center'),
        backdrop: strOf(values, 'backdrop', 'blur'),
        dismissable: boolOf(values, 'dismissable', true) ? 'true' : 'false',
        closable: boolOf(values, 'hideCloseButton', false) ? 'false' : 'true',
      },
    )}>不依赖任何前端框架，按 Esc 或点击遮罩均可关闭。</ms-dialog></div>`,
    drawer: `<div><ms-button variant="outline" data-wc-open="drawer">打开原生 &lt;ms-drawer&gt;</ms-button><ms-drawer ${wcAttrs(
      {
        title: strOf(values, 'title', '原生抽屉面板'),
        placement: strOf(values, 'side', strOf(values, 'placement', 'end')),
        size: strOf(values, 'size', 'md'),
        backdrop: strOf(values, 'backdrop', 'blur'),
        dismissable: boolOf(values, 'dismissable', true) ? 'true' : 'false',
        closable: boolOf(values, 'hideCloseButton', false) ? 'false' : 'true',
      },
    )}>支持四向滑入与安全区自适应。</ms-drawer></div>`,
    tabs: `<div style="max-width:460px;width:100%"><ms-tabs ${wcAttrs({
      variant: strOf(values, 'variant', 'line'),
      orientation: strOf(values, 'orientation', 'horizontal'),
      size: strOf(values, 'size', 'md'),
      tone: strOf(values, 'tone', 'primary'),
    })} items='[{"value":"a","label":"概览","content":"原生 Custom Element 复用 core 状态机。","badge":3},{"value":"b","label":"令牌","content":"实时响应主题切换与密度调节。"},{"value":"c","label":"无障碍","content":"完整 roving 键盘导航与 ARIA 语义。"}]'></ms-tabs></div>`,
    accordion: `<div style="max-width:460px;width:100%"><ms-accordion ${wcAttrs({
      type: strOf(values, 'type', 'single'),
      collapsible: boolOf(values, 'collapsible', true),
      tone: strOf(values, 'tone', 'primary'),
      value: '1',
    })} items='[{"value":"1","title":"原生 Custom Element 兼容哪些框架？","content":"Svelte、Angular、Astro、Solid、Vue、React 以及零构建 HTML 均可直接使用。"},{"value":"2","title":"样式如何同步主题？","content":"采用 Light DOM 与 @magic-scope/styles 共享 CSS 变量与级联层。"}]'></ms-accordion></div>`,
    breadcrumb: `<ms-breadcrumb ${wcAttrs({
      separator: strOf(values, 'separator', '/'),
      'max-items': numOf(values, 'maxItems', 3),
    })} items='[{"label":"首页","href":"#/~studio"},{"label":"组件库","href":"#/button"},{"label":"Web Components"},{"label":"Breadcrumb"}]'></ms-breadcrumb>`,
    pagination: `<ms-pagination ${wcAttrs({
      total: numOf(values, 'total', 12),
      page: 2,
      'sibling-count': numOf(values, 'siblingCount', 1),
      size: strOf(values, 'size', 'md'),
      tone: strOf(values, 'tone', 'primary'),
    })}></ms-pagination>`,
    segmented: `<ms-segmented ${wcAttrs({
      value: 'wc',
      size: strOf(values, 'size', 'md'),
      tone: strOf(values, 'tone', 'primary'),
      block: boolOf(values, 'block', false),
      vertical: boolOf(values, 'vertical', false),
      disabled: boolOf(values, 'disabled', false),
    })} options='[{"value":"react","label":"React"},{"value":"vue","label":"Vue 3"},{"value":"wc","label":"Web Components"}]'></ms-segmented>`,
    tooltip: `<ms-tooltip ${wcAttrs({
      content: strOf(values, 'content', '原生 Custom Element 磨砂提示'),
      placement: strOf(values, 'placement', 'top'),
      tone: strOf(values, 'tone', 'neutral'),
      arrow: boolOf(values, 'arrow', true),
    })}><ms-button variant="outline">悬停查看 Tooltip</ms-button></ms-tooltip>`,
    popover: `<ms-popover ${wcAttrs({
      'trigger-label': '点击展开 Popover',
      placement: strOf(values, 'placement', 'bottom'),
      tone: strOf(values, 'tone', 'neutral'),
      arrow: boolOf(values, 'arrow', true),
    })}>支持 12 向锚定与磨砂玻璃材质的原生浮层。</ms-popover>`,
    steps: `<div style="width:min(40rem,100%)"><ms-steps ${wcAttrs({
      current: numOf(values, 'current', 1),
      direction: strOf(values, 'direction', 'horizontal'),
      'label-placement': strOf(values, 'labelPlacement', 'horizontal'),
      size: strOf(values, 'size', 'default'),
      tone: strOf(values, 'tone', 'primary'),
    })} items='[{"title":"注册","description":"提交基本信息"},{"title":"验证","description":"校验与确认"},{"title":"支付","description":"完成订单付款"},{"title":"完成","description":"结果归档"}]'></ms-steps></div>`,
    descriptions: `<div style="width:min(560px,100%)"><ms-descriptions ${wcAttrs({
      title: '成员档案',
      columns: numOf(values, 'columns', 2),
      bordered: boolOf(values, 'bordered', true),
      layout: strOf(values, 'layout', 'horizontal'),
      tone: strOf(values, 'tone', 'primary'),
    })} items='[{"label":"成员","value":"Mira Chen"},{"label":"角色","value":"产品负责人"},{"label":"权限","value":"Owner 管理员"},{"label":"席位上限","value":"1280"}]'></ms-descriptions></div>`,
    table: `<div style="inline-size:min(640px,100%)"><ms-table ${wcAttrs({
      stripe: boolOf(values, 'stripe', false),
      hoverable: boolOf(values, 'hoverable', true) ? 'true' : 'false',
    })}></ms-table></div>`,
    timeline: `<div style="width:min(600px,100%)"><ms-timeline items='[{"title":"${escAttr(strOf(values, 'title', '发布 0.3.0'))}","time":"10:00","body":"新增浏览器能力与复杂场景引擎","tone":"${escAttr(strOf(values, 'variant', 'primary'))}"},{"title":"三框架构建通过","time":"10:25","body":"React / Vue 3 / Web Components","tone":"success"}]'></ms-timeline></div>`,
    result: `<ms-result ${wcAttrs({
      status: strOf(values, 'status', 'success'),
      title: strOf(values, 'title', '发布校验通过'),
      subtitle: strOf(values, 'subtitle', '三框架产物构建与视觉检查全部通过。'),
    })}></ms-result>`,
    rate: `<ms-rate ${wcAttrs({
      value: 4,
      count: numOf(values, 'count', 5),
      tone: strOf(values, 'tone', 'warning'),
    })}></ms-rate>`,
    spin: `<div style="inline-size:min(360px,100%)"><ms-spin ${wcAttrs({
      spinning: boolOf(values, 'spinning', true) ? 'true' : 'false',
      size: strOf(values, 'size', 'md'),
      tone: strOf(values, 'tone', 'primary'),
      tip: strOf(values, 'tip', '加载中…'),
    })}></ms-spin></div>`,
    watermark: `<div style="inline-size:min(480px,100%)"><ms-watermark ${wcAttrs({
      content: strOf(values, 'content', '@magic-scope'),
    })}></ms-watermark></div>`,
    'config-provider': `<ms-config-provider ${wcAttrs({
      density: strOf(values, 'density', 'comfortable'),
      motion: strOf(values, 'motion', 'full'),
      fx: strOf(values, 'fx', 'subtle'),
      tone: strOf(values, 'tone', 'primary'),
      locale: strOf(values, 'locale', 'zh-CN'),
    })}><ms-button>Config: ${escHtml(strOf(values, 'density', 'comfortable'))}</ms-button></ms-config-provider>`,
    text: `<ms-text ${wcAttrs({
      size: strOf(values, 'size', 'base'),
      tone: strOf(values, 'tone', 'primary'),
      dimmed: boolOf(values, 'dimmed', false),
    })}>${escHtml(strOf(values, 'children', 'Web Components 语义排版'))}</ms-text>`,
    heading: `<ms-heading ${wcAttrs({ level: numOf(values, 'level', 2) })}>${escHtml(strOf(values, 'children', '极光标题 Heading'))}</ms-heading>`,
    paragraph: `<ms-paragraph ${wcAttrs({ dimmed: boolOf(values, 'dimmed', false) })}>${escHtml(strOf(values, 'children', '共享光学排版令牌的原生段落。'))}</ms-paragraph>`,
    blockquote: `<ms-blockquote ${wcAttrs({
      tone: strOf(values, 'tone', 'primary'),
      cite: strOf(values, 'cite', ''),
    })}>${escHtml(strOf(values, 'children', '100% 逐行自研，三框架共享样式。'))}</ms-blockquote>`,
    mark: `<ms-mark ${wcAttrs({ tone: strOf(values, 'tone', 'warning') })}>${escHtml(strOf(values, 'search', 'magic'))}</ms-mark>`,
    label: `<ms-label ${wcAttrs({ required: boolOf(values, 'required', true) })}>${escHtml(strOf(values, 'children', '服务节点名称'))}</ms-label>`,
    list: `<div style="inline-size:100%;max-inline-size:26rem"><ms-list swipeable ${wcAttrs({ ordered: boolOf(values, 'ordered', false) })} items='["React 19 · 左右滑动试试","Vue 3 · 左右滑动试试","Web Components · 左右滑动试试"]'></ms-list></div>`,
    'scroll-area': `<div style="inline-size:100%;max-inline-size:26rem"><ms-scroll-area refreshable infinite max-height="11rem"></ms-scroll-area></div>`,
    stack: `<ms-stack ${wcAttrs({
      direction: strOf(values, 'direction', 'horizontal'),
      gap: strOf(values, 'gap', '3'),
    })}><ms-badge tone="primary">Stack 1</ms-badge><ms-badge tone="accent">Stack 2</ms-badge></ms-stack>`,
    grid: `<div style="inline-size:100%"><ms-grid ${wcAttrs({ columns: numOf(values, 'columns', 3) })}><ms-card>网格 1</ms-card><ms-card>网格 2</ms-card><ms-card>网格 3</ms-card></ms-grid></div>`,
    'aspect-ratio': `<div style="inline-size:16rem"><ms-aspect-ratio ${wcAttrs({ ratio: numOf(values, 'ratio', 16 / 9) })}></ms-aspect-ratio></div>`,
    'pin-input': `<ms-pin-input ${wcAttrs({ length: numOf(values, 'length', 6) })}></ms-pin-input>`,
  };

  const fallbackAttrs = buildFallbackAttrs();
  container.innerHTML =
    templates[id] ??
    `<div style="inline-size:100%"><ms-${id}${fallbackAttrs ? ` ${fallbackAttrs}` : ''}>${escHtml(
      strOf(values, 'children', ''),
    )}</ms-${id}></div>`;

  const onClick = (e: Event) => {
    const target = (e.target as HTMLElement | null)?.closest<HTMLElement>(
      '[data-wc-toast],[data-wc-open]',
    );
    if (!target) return;
    const toastKind = target.getAttribute('data-wc-toast');
    if (toastKind === 'success')
      wcToast.success(strOf(values, 'message', 'Web Component 通知已触发'), {
        description: boolOf(values, 'withDescription', true)
          ? '与 Vue 共享 coreToastStore'
          : undefined,
      });
    if (toastKind === 'info') wcToast.info(strOf(values, 'message', '零框架依赖原生通知'));
    const openKind = target.getAttribute('data-wc-open');
    if (openKind === 'dialog') container.querySelector('ms-dialog')?.setAttribute('open', '');
    if (openKind === 'drawer') container.querySelector('ms-drawer')?.setAttribute('open', '');
  };
  container.addEventListener('click', onClick);
  return () => {
    container.removeEventListener('click', onClick);
    container.innerHTML = '';
  };
}

/** 获取 Vue 3 / Web Components 对应示例源码（结合实时参数面板）。 */
export function getFrameworkSnippet(
  id: string,
  fw: 'vue' | 'wc',
  values: ControlValues = {},
): string {
  return buildInteractiveSnippet(id, fw, values);
}

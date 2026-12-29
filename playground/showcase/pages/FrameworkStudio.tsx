import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  CardTitle,
  Checkbox,
  Dialog,
  Input,
  Kbd,
  Progress,
  Segmented,
  Slider,
  Switch,
  Tabs,
  Tag,
  toast,
} from '@magic-scope/react';
import { getTheme, presetFamilies, withViewTransition } from '@magic-scope/tokens';
import * as MsVue from '@magic-scope/vue';
import { toast as wcToast } from '@magic-scope/wc';
import { useEffect, useRef, useState } from 'react';
import { createApp, defineComponent, h, ref } from 'vue';
import { setPrefs, useThemePrefs } from '../core/themeState';
import { CodeBlock } from '../ui/CodeBlock';

type ViewMode = 'compare' | 'react' | 'vue' | 'wc';

/** 在展示站内挂载真实 Vue 3 综合面板（与 React / WC 逐像素并排对比）。 */
function VueLiveColumn() {
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const Panel = defineComponent({
      name: 'StudioVueColumn',
      setup() {
        const name = ref('Aurora Craft');
        const enabled = ref(true);
        const progress = ref(74);
        const tab = ref('design');
        const seg = ref('vue');
        const dlgOpen = ref(false);
        return () =>
          h('div', { class: 'sc-studio-stack' }, [
            h('div', { class: 'sc-studio-row' }, [
              h(MsVue.Button, { variant: 'solid', tone: 'primary' }, () => '主操作'),
              h(MsVue.Button, { variant: 'soft', tone: 'accent' }, () => '柔色'),
              h(MsVue.Button, { variant: 'outline', tone: 'info' }, () => '描边'),
            ]),
            h('div', { class: 'sc-studio-row' }, [
              h(MsVue.Badge, { variant: 'solid', tone: 'primary' }, () => 'Vue 3.5'),
              h(MsVue.Badge, { variant: 'soft', tone: 'success' }, () => '94/94 核心'),
              h(MsVue.Tag, { variant: 'outline', tone: 'info', closable: true }, () => 'v-model'),
              h(MsVue.Kbd, { keys: ['⌘', 'K'] }),
            ]),
            h(MsVue.Input, {
              modelValue: name.value,
              'onUpdate:modelValue': (v: string) => {
                name.value = v;
              },
              clearable: true,
              placeholder: 'Vue 响应式输入…',
            }),
            h('div', { class: 'sc-studio-row sc-studio-row--between' }, [
              h(MsVue.Switch, {
                modelValue: enabled.value,
                'onUpdate:modelValue': (v: boolean) => {
                  enabled.value = v;
                },
                label: '极光材质',
              }),
              h(MsVue.Checkbox, { defaultChecked: true, label: '同步令牌' }),
            ]),
            h(MsVue.Slider, {
              modelValue: progress.value,
              'onUpdate:modelValue': (v: number) => {
                progress.value = v;
              },
              showValue: true,
            }),
            h(MsVue.Progress, { value: progress.value, showLabel: true }),
            h(MsVue.Segmented, {
              modelValue: seg.value,
              'onUpdate:modelValue': (v: string) => {
                seg.value = v;
              },
              options: [
                { value: 'vue', label: '组合式' },
                { value: 'ssr', label: 'SSR' },
                { value: 'a11y', label: '无障碍' },
              ],
            }),
            h(MsVue.Tabs, {
              modelValue: tab.value,
              'onUpdate:modelValue': (v: string) => {
                tab.value = v;
              },
              variant: 'pill',
              items: [
                {
                  value: 'design',
                  label: '材质',
                  content: '顶部微高光棱线 + 磨砂浮层，与 React 零像素差。',
                },
                {
                  value: 'core',
                  label: '内核',
                  content: '直接消费 @magic-scope/core 状态机与 i18n。',
                },
              ],
            }),
            h(
              MsVue.Alert,
              { tone: 'success', title: 'Vue 3 已就绪' },
              () => '完整支持 v-model、具名插槽、provide/inject 与 v-reveal 指令。',
            ),
            h('div', { class: 'sc-studio-row' }, [
              h(
                MsVue.Button,
                { size: 'sm', variant: 'outline', onClick: () => (dlgOpen.value = true) },
                () => '测试弹窗',
              ),
              h(
                MsVue.Button,
                {
                  size: 'sm',
                  variant: 'soft',
                  tone: 'success',
                  onClick: () => MsVue.toast.success('Vue 3 通知触发成功'),
                },
                () => '触发通知',
              ),
              h(MsVue.Avatar, { name: 'Mira Lin', size: 'sm', status: 'online' }),
            ]),
            h(
              MsVue.Dialog,
              {
                open: dlgOpen.value,
                'onUpdate:open': (v: boolean) => (dlgOpen.value = v),
                title: 'Vue 3 模态框',
                description: '原生 <dialog> + 磨砂工艺面板',
              },
              {
                default: () =>
                  '此弹窗由 @magic-scope/vue 渲染，背景滚动锁与 Esc 关闭由 @magic-scope/core 统一托管。',
                footer: () =>
                  h(
                    MsVue.Button,
                    { size: 'sm', onClick: () => (dlgOpen.value = false) },
                    () => '关闭',
                  ),
              },
            ),
          ]);
      },
    });
    const app = createApp(Panel);
    app.mount(el);
    return () => {
      app.unmount();
      el.innerHTML = '';
    };
  }, []);

  return <div ref={hostRef} />;
}

/** 在展示站内挂载真实原生 Web Components 综合面板。 */
function WcLiveColumn() {
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    el.innerHTML = `
      <div class="sc-studio-stack">
        <div class="sc-studio-row">
          <ms-button variant="solid" tone="primary">主操作</ms-button>
          <ms-button variant="soft" tone="accent">柔色</ms-button>
          <ms-button variant="outline" tone="info">描边</ms-button>
        </div>
        <div class="sc-studio-row">
          <ms-badge variant="solid" tone="primary">Native WC</ms-badge>
          <ms-badge variant="soft" tone="success">94/94 核心</ms-badge>
          <ms-tag variant="outline" tone="info" closable>Zero Dep</ms-tag>
          <ms-kbd keys="⌘,K"></ms-kbd>
        </div>
        <ms-input value="Aurora Craft" clearable placeholder="原生 Custom Element 输入…"></ms-input>
        <div class="sc-studio-row sc-studio-row--between">
          <ms-switch checked label="极光材质"></ms-switch>
          <ms-checkbox checked label="同步令牌"></ms-checkbox>
        </div>
        <ms-slider data-wc-sync-slider value="74" show-value></ms-slider>
        <ms-progress data-wc-sync-progress value="74" show-label></ms-progress>
        <ms-segmented value="wc" options='[{"value":"wc","label":"原生标准"},{"value":"svelte","label":"Svelte"},{"value":"ng","label":"Angular"}]'></ms-segmented>
        <ms-tabs variant="pill" items='[{"value":"design","label":"材质","content":"Light DOM 直享 @magic-scope/styles，零重复样式注入。"},{"value":"core","label":"内核","content":"零框架运行时，原生派发 ms-change 等标准事件。"}]'></ms-tabs>
        <ms-alert tone="info" title="全生态通吃">无需任何框架依赖，在原生 HTML / Svelte / Angular / Astro 中直接写标签。</ms-alert>
        <div class="sc-studio-row">
          <ms-button size="sm" variant="outline" data-studio-wc-dlg>测试弹窗</ms-button>
          <ms-button size="sm" variant="soft" tone="success" data-studio-wc-toast>触发通知</ms-button>
          <ms-avatar name="Web Platform" size="sm" status="online"></ms-avatar>
        </div>
        <ms-dialog title="Web Component 模态框" description="原生 Custom Element <ms-dialog>">
          由 @magic-scope/wc 驱动，与 React / Vue 共享同一套磨砂视觉与键盘无障碍契约。
        </ms-dialog>
      </div>
    `;

    const onInput = (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (target?.hasAttribute('data-wc-sync-slider')) {
        const val = (e as CustomEvent<{ value: number }>).detail?.value;
        if (val !== undefined) {
          el.querySelector('[data-wc-sync-progress]')?.setAttribute('value', String(val));
        }
      }
    };
    const onClick = (e: Event) => {
      const target = (e.target as HTMLElement | null)?.closest<HTMLElement>(
        '[data-studio-wc-dlg],[data-studio-wc-toast]',
      );
      if (!target) return;
      if (target.hasAttribute('data-studio-wc-dlg')) {
        el.querySelector('ms-dialog')?.setAttribute('open', '');
      }
      if (target.hasAttribute('data-studio-wc-toast')) {
        wcToast.success('Web Component 通知触发成功');
      }
    };
    el.addEventListener('ms-input', onInput);
    el.addEventListener('click', onClick);
    return () => {
      el.removeEventListener('ms-input', onInput);
      el.removeEventListener('click', onClick);
      el.innerHTML = '';
    };
  }, []);

  return <div ref={hostRef} />;
}

/** React 实景对照列。 */
function ReactLiveColumn() {
  const [name, setName] = useState('Aurora Craft');
  const [enabled, setEnabled] = useState(true);
  const [progress, setProgress] = useState(74);
  const [seg, setSeg] = useState('react');
  const [dlgOpen, setDlgOpen] = useState(false);

  return (
    <div className="sc-studio-stack">
      <div className="sc-studio-row">
        <Button variant="solid" tone="primary">
          主操作
        </Button>
        <Button variant="soft" tone="accent">
          柔色
        </Button>
        <Button variant="outline" tone="info">
          描边
        </Button>
      </div>
      <div className="sc-studio-row">
        <Badge variant="solid" tone="primary">
          React 19
        </Badge>
        <Badge variant="soft" tone="success">
          94 组件
        </Badge>
        <Tag variant="outline" tone="info" closable onClose={() => {}}>
          Strict TS
        </Tag>
        <Kbd keys={['⌘', 'K']} />
      </div>
      <Input
        value={name}
        onChange={(e) => setName(e.target.value)}
        clearable
        placeholder="React 受控输入…"
      />
      <div className="sc-studio-row sc-studio-row--between">
        <Switch checked={enabled} onChange={(e) => setEnabled(e.target.checked)}>
          极光材质
        </Switch>
        <Checkbox defaultChecked>同步令牌</Checkbox>
      </div>
      <Slider
        value={progress}
        onChange={(e) => setProgress(Number(e.target.value))}
        showValue
        aria-label="React 滑块"
      />
      <Progress value={progress} showValue />
      <Segmented
        value={seg}
        onChange={setSeg}
        options={[
          { value: 'react', label: 'Hooks' },
          { value: 'rsc', label: 'SSR' },
          { value: 'a11y', label: '无障碍' },
        ]}
      />
      <Tabs
        variant="pill"
        items={[
          { value: 'design', label: '材质', content: '顶部微高光棱线 + 磨砂浮层，明暗双模校准。' },
          { value: 'core', label: '内核', content: '向后兼容既有全部 94 个组件 API 与测试契约。' },
        ]}
      />
      <Alert variant="info" title="React 完整生态">
        保留既有 94 组件全部 API 兼容，同步升级极光工艺视觉与无头内核。
      </Alert>
      <div className="sc-studio-row">
        <Button size="sm" variant="outline" onClick={() => setDlgOpen(true)}>
          测试弹窗
        </Button>
        <Button
          size="sm"
          variant="soft"
          tone="success"
          onClick={() => toast.success('React 通知触发成功')}
        >
          触发通知
        </Button>
        <Avatar name="React Team" size="sm" status="online" />
      </div>
      <Dialog
        open={dlgOpen}
        onClose={() => setDlgOpen(false)}
        title="React 模态框"
        description="原生 <dialog> + 磨砂工艺面板"
        footer={
          <Button size="sm" onClick={() => setDlgOpen(false)}>
            关闭
          </Button>
        }
      >
        此弹窗由 @magic-scope/react 渲染，与 Vue 3 / Web Components 保持一致的极光材质和交互细节。
      </Dialog>
    </div>
  );
}

const INSTALL_SNIPPETS = {
  react: `pnpm add @magic-scope/react @magic-scope/tokens

import { applyTheme, registerProperties } from '@magic-scope/tokens';
import { arcaneDark } from '@magic-scope/tokens/themes';
import { Button } from '@magic-scope/react';
import '@magic-scope/react/styles.css';

registerProperties();
applyTheme(arcaneDark);`,
  vue: `pnpm add @magic-scope/vue @magic-scope/tokens

import { createApp } from 'vue';
import { arcaneDark } from '@magic-scope/tokens/themes';
import { MagicScope } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';

createApp(App).use(MagicScope, { theme: arcaneDark }).mount('#app');`,
  wc: `pnpm add @magic-scope/wc @magic-scope/tokens

import { applyTheme, registerProperties } from '@magic-scope/tokens';
import { arcaneDark } from '@magic-scope/tokens/themes';
import { registerAll } from '@magic-scope/wc';
import '@magic-scope/wc/styles.css';

registerProperties();
applyTheme(arcaneDark);
registerAll(); // 注册全部 <ms-*> 原生标签`,
};

/** 多框架极光工作台：同屏实景对比 React 19 / Vue 3 / Web Components。 */
export function FrameworkStudio() {
  const prefs = useThemePrefs();
  const [mode, setMode] = useState<ViewMode>('compare');

  return (
    <article className="sc-studio">
      <header className="sc-studio-hero">
        <div className="sc-studio-hero__badge">
          <span className="sc-studio-hero__dot" aria-hidden="true" />
          Aurora Craft · 多框架同源重构
        </div>
        <h1 className="sc-studio-hero__title">
          一套极光设计语言，
          <span className="sc-studio-hero__accent">跨框架原生呈现</span>
        </h1>
        <p className="sc-studio-hero__desc">
          底层由 <code>@magic-scope/tokens</code>（28 套 OKLCH 主题）、
          <code>@magic-scope/styles</code>（共享级联层与极光材质）、
          <code>@magic-scope/core</code>（22 大无头场景引擎）、
          <code>@magic-scope/browser</code>（34 项全端/移动前沿 Web API）、
          <code>@magic-scope/server</code>（配套全栈后端）与 <code>@magic-scope/mcp</code>（独立 AI
          协议服务）统一驱动，上层原生对齐 <strong>React</strong>、<strong>Vue 3</strong> 与{' '}
          <strong>Web Components</strong>。
        </p>

        <div className="sc-studio-bar">
          <fieldset className="sc-studio-themes" aria-label="快速切换配色家族">
            {presetFamilies.map((f) => {
              const t = getTheme(f.name, prefs.scheme);
              return (
                <button
                  key={f.name}
                  type="button"
                  className="sc-theme-chip"
                  data-active={prefs.family === f.name ? '' : undefined}
                  onClick={() => withViewTransition(() => setPrefs({ family: f.name }))}
                >
                  <span
                    className="sc-theme-chip__dot"
                    style={{ background: t?.color.primary ?? '#8B5CF6' }}
                  />
                  {f.label}
                </button>
              );
            })}
          </fieldset>

          <fieldset className="sc-studio-modes" aria-label="框架展示模式">
            {(
              [
                ['compare', '三框架并排对比'],
                ['react', 'React 19'],
                ['vue', 'Vue 3'],
                ['wc', 'Web Components'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                className="sc-mode-btn"
                data-active={mode === k ? '' : undefined}
                onClick={() => setMode(k)}
              >
                {label}
              </button>
            ))}
          </fieldset>
        </div>
      </header>

      <section
        className={`sc-studio-grid ${mode !== 'compare' ? 'sc-studio-grid--single' : ''}`}
        aria-label="多框架实时渲染对比区"
      >
        {(mode === 'compare' || mode === 'react') && (
          <Card variant="elevated" padding="md" className="sc-fw-card">
            <CardHeader
              action={
                <Badge variant="soft" tone="info">
                  @magic-scope/react
                </Badge>
              }
            >
              <CardTitle subtitle="94 核心 + 26 浏览器 + 22 场景">React 19</CardTitle>
            </CardHeader>
            <CardBody>
              <ReactLiveColumn />
            </CardBody>
          </Card>
        )}

        {(mode === 'compare' || mode === 'vue') && (
          <Card variant="elevated" padding="md" className="sc-fw-card">
            <CardHeader
              action={
                <Badge variant="soft" tone="success">
                  @magic-scope/vue
                </Badge>
              }
            >
              <CardTitle subtitle="125+ 组件 · 94/94 全量对齐">Vue 3</CardTitle>
            </CardHeader>
            <CardBody>
              <VueLiveColumn />
            </CardBody>
          </Card>
        )}

        {(mode === 'compare' || mode === 'wc') && (
          <Card variant="elevated" padding="md" className="sc-fw-card">
            <CardHeader
              action={
                <Badge variant="soft" tone="accent">
                  @magic-scope/wc
                </Badge>
              }
            >
              <CardTitle subtitle="111 原生标签 · 94/94 全量对齐">Web Components</CardTitle>
            </CardHeader>
            <CardBody>
              <WcLiveColumn />
            </CardBody>
          </Card>
        )}
      </section>

      <section className="sc-section">
        <h2 className="sc-h2">三框架安装与接入 Quick Start</h2>
        <div className="sc-quickstart-grid">
          <div className="sc-quickstart-card">
            <div className="sc-quickstart-card__head">
              <strong>React</strong>
              <code>@magic-scope/react</code>
            </div>
            <CodeBlock sources={{ react: INSTALL_SNIPPETS.react }} />
          </div>
          <div className="sc-quickstart-card">
            <div className="sc-quickstart-card__head">
              <strong>Vue 3</strong>
              <code>@magic-scope/vue</code>
            </div>
            <CodeBlock sources={{ vue: INSTALL_SNIPPETS.vue }} />
          </div>
          <div className="sc-quickstart-card">
            <div className="sc-quickstart-card__head">
              <strong>Web Components</strong>
              <code>@magic-scope/wc</code>
            </div>
            <CodeBlock sources={{ wc: INSTALL_SNIPPETS.wc }} />
          </div>
        </div>
      </section>
    </article>
  );
}

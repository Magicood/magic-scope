import { type CommandWorkbenchItem, listLocalePacks } from '@magic-scope/core';
import { AlertDialogHost, ConfigProvider, Toaster } from '@magic-scope/react';
import { CommandWorkbench } from '@magic-scope/react/scenarios';
import { presetFamilies, withViewTransition } from '@magic-scope/tokens';
import { Component, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { CATALOG, categoryLabel, findCatalog } from './core/catalog';
import { useDomShowcaseTranslator, useShowcaseTranslator } from './core/localeCatalog';
import { getV2 } from './core/registry2';
import { getShowcaseText } from './core/showcaseI18n';
import { setPrefs, useThemePrefs } from './core/themeState';
import { AiStudioPage } from './pages/AiStudioPage';
import { BrowserLab } from './pages/BrowserLab';
import { CommonEvents } from './pages/CommonEvents';
import { ComponentDocV2 } from './pages/ComponentDocV2';
import { CompositesLab } from './pages/CompositesLab';
import { DataVizLab } from './pages/DataVizLab';
import { FrameworkStudio } from './pages/FrameworkStudio';
import { FullstackLab } from './pages/FullstackLab';
import { IconStudio } from './pages/IconStudio';
import { MotionStudio } from './pages/MotionStudio';
import { ScenariosLab } from './pages/ScenariosLab';
import { ThemeGallery } from './pages/ThemeGallery';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { type CopilotTab, GlobalAiCopilot } from './ui/GlobalAiCopilot';

// 特殊路由(非单组件文档页)
export const STUDIO_ROUTE = '~studio';
export const AI_ROUTE = '~ai';
export const BROWSER_ROUTE = '~browser';
export const CHARTS_ROUTE = '~charts';
export const COMPOSITES_ROUTE = '~composites';
export const SCENARIOS_ROUTE = '~scenarios';
export const FULLSTACK_ROUTE = '~fullstack';
export const MOTION_ROUTE = '~motion';
export const ICONS_ROUTE = '~icons';
export const GALLERY_ROUTE = '~theme';
export const EVENTS_ROUTE = '~events';
const SPECIAL_ROUTES = new Set([
  STUDIO_ROUTE,
  AI_ROUTE,
  BROWSER_ROUTE,
  CHARTS_ROUTE,
  COMPOSITES_ROUTE,
  SCENARIOS_ROUTE,
  FULLSTACK_ROUTE,
  MOTION_ROUTE,
  ICONS_ROUTE,
  GALLERY_ROUTE,
  EVENTS_ROUTE,
]);

function currentId(): string {
  const id = window.location.hash.replace(/^#\/?/, '');
  if (!id) return STUDIO_ROUTE;
  if (id === '~themes') return GALLERY_ROUTE;
  if (SPECIAL_ROUTES.has(id)) return id;
  return findCatalog(id) ? id : STUDIO_ROUTE;
}

class PageBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <div className="sc-page-error">
          <h2>该页面渲染出错</h2>
          <pre>{this.state.error.message}</pre>
        </div>
      );
    }
    return this.props.children;
  }
}

/** 挂载原生 `<ms-toaster>` 供 Vue / Web Components 演示的命令式 toast 渲染。 */
function CoreToasterMount() {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const host = ref.current;
    if (!host) return;
    const toaster = document.createElement('ms-toaster');
    toaster.setAttribute('position', 'bottom-start');
    host.appendChild(toaster);
    return () => {
      host.innerHTML = '';
    };
  }, []);
  return <div ref={ref} />;
}

export function App() {
  const [activeId, setActiveId] = useState<string>(currentId);
  const [query, setQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiTab, setAiTab] = useState<CopilotTab>('compose');
  const prefs = useThemePrefs();
  const tr = useShowcaseTranslator(prefs.locale);
  useDomShowcaseTranslator(prefs.locale);

  const openAiDrawer = (tab: CopilotTab = 'compose') => {
    setMenuOpen(false);
    setAiTab(tab);
    setAiOpen(true);
  };

  useEffect(() => {
    const onHash = () => {
      setActiveId(currentId());
      setMenuOpen(false);
      window.scrollTo({ top: 0 });
    };
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        setAiOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setMenuOpen(false);
      }
    };
    window.addEventListener('hashchange', onHash);
    window.addEventListener('keydown', onKey);
    if (!window.location.hash) {
      window.location.hash = `#/${STUDIO_ROUTE}`;
    }
    return () => {
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [menuOpen]);

  const commandItems = useMemo<CommandWorkbenchItem[]>(() => {
    const go = (hash: string) => {
      window.location.hash = hash;
    };
    return [
      {
        id: 'action-ai-copilot',
        label: tr('唤起全局 AI 副驾驶抽屉（带当前页上下文）'),
        group: tr('AI 基础设施'),
        description: tr('任意页面生成三框架代码、静态审计、一键换肤与个人 API Key (BYOK) 设置'),
        shortcut: ['⌘', 'J'],
        onSelect: () => {
          setAiTab('compose');
          setAiOpen(true);
        },
      },
      {
        id: 'nav-ai',
        label: tr('AI 智能编排台 & 独立 MCP'),
        group: tr('AI 基础设施'),
        description: tr('全屏 AI 意图编排（访客自带 Key / 零网络蓝图）+ 独立 npm MCP'),
        shortcut: ['G', 'A'],
        onSelect: () => go('#/~ai'),
      },
      {
        id: 'nav-studio',
        label: tr('多框架极光工作台'),
        group: tr('核心实验室'),
        description: tr('同屏实景对比 React 19 / Vue 3 / Web Components'),
        shortcut: ['G', 'S'],
        onSelect: () => go('#/~studio'),
      },
      {
        id: 'nav-browser',
        label: tr('浏览器前沿能力实验室'),
        group: tr('核心实验室'),
        description: tr('Document PiP · EyeDropper OKLCH · 本地文件系统 · 录屏 · 语音'),
        shortcut: ['G', 'B'],
        onSelect: () => go('#/~browser'),
      },
      {
        id: 'nav-scenarios',
        label: tr('高复杂度业务场景引擎'),
        group: tr('核心实验室'),
        description: tr(
          '22 大纯自研引擎：DataGrid · 下拉刷新 · 上拉加载 · 滑动操作 · 瀑布流 · 通知中心 · 对话流 · 组织架构',
        ),
        shortcut: ['G', 'P'],
        onSelect: () => go('#/~scenarios'),
      },
      {
        id: 'nav-motion',
        label: tr('动效与物理交互实验室'),
        group: tr('核心实验室'),
        description: tr('20 种 Reveal 动效重播、3D 光学倾斜、圆形波纹换肤与弹性手势沙箱'),
        shortcut: ['G', 'D'],
        onSelect: () => go('#/~motion'),
      },
      {
        id: 'nav-charts',
        label: tr('表格与数据可视化（10 大自研图表 + 多维表格）'),
        group: tr('核心实验室'),
        description: tr(
          '折线/柱状/饼环玫瑰/K线/雷达/散点/漏斗/仪表盘/热力/微图 + 企业级多维表与万级虚拟网格',
        ),
        shortcut: ['G', 'C'],
        onSelect: () => go('#/~charts'),
      },
      {
        id: 'nav-composites',
        label: tr('常用业务复合组件（购物车 / 放大镜 / 收银台等 10 大模块）'),
        group: tr('核心实验室'),
        description: tr(
          '商品高清放大镜 · 购物车 · 收银台 · 定价表 · 认证卡 · 评价楼中楼 · 地址簿 · 灯箱 · 对比卷帘 · KPI 卡',
        ),
        shortcut: ['G', 'W'],
        onSelect: () => go('#/~composites'),
      },
      {
        id: 'nav-icons',
        label: tr('自研几何图标库 (@magic-scope/icons · 152 枚)'),
        group: tr('核心实验室'),
        description: tr(
          '24×24 光学网格纯自研图标（含 24 枚金融与支付），支持空心 / 双色 / 实心三态直出',
        ),
        shortcut: ['G', 'I'],
        onSelect: () => go('#/~icons'),
      },
      {
        id: 'nav-fullstack',
        label: tr('全栈后端协同 & MCP AI 服务台'),
        group: tr('核心实验室'),
        description: tr('分片秒传 · SSE 实时推送 · 十万级服务端网格 · 独立 MCP JSON-RPC 2.0'),
        shortcut: ['G', 'M'],
        onSelect: () => go('#/~fullstack'),
      },
      {
        id: 'action-scheme',
        label: prefs.scheme === 'dark' ? tr('切换为亮色模式') : tr('切换为暗色模式'),
        group: tr('外观与主题'),
        description: tr('经 View Transitions 平滑过渡整站配色'),
        onSelect: () =>
          withViewTransition(() =>
            setPrefs({ scheme: prefs.scheme === 'dark' ? 'light' : 'dark' }),
          ),
      },
      {
        id: 'action-locale',
        label: tr('切换界面语言 / Switch Language (9 Locales · RTL)…'),
        group: tr('外观与主题'),
        description:
          '简体中文 · 繁體中文 · English · 日本語 · 한국어 · Español · Français · Deutsch · العربية (RTL)',
        children: listLocalePacks().map((pack) => ({
          id: `loc-${pack.locale}`,
          label: `${pack.label} (${pack.locale}${pack.dir === 'rtl' ? ' · RTL' : ''})`,
          group: tr('国际语言包 (i18n)'),
          onSelect: () => setPrefs({ locale: pack.locale }),
        })),
      },
      {
        id: 'action-theme-family',
        label: tr('切换主题配色家族…'),
        group: tr('外观与主题'),
        description: tr('钻取选择 14 大 OKLCH 极光配色家族（28 套明暗主题）'),
        children: presetFamilies.map((f) => ({
          id: `fam-${f.name}`,
          label: `${tr(f.label)} (${f.name})`,
          group: tr('主题家族'),
          onSelect: () => withViewTransition(() => setPrefs({ family: f.name })),
        })),
      },
      ...CATALOG.map((c) => ({
        id: `comp-${c.id}`,
        label: c.name,
        group: tr('全部组件 (94)'),
        description: tr(c.summary),
        keywords: [c.id, c.category],
        onSelect: () => go(`#/${c.id}`),
      })),
    ];
  }, [prefs.scheme, tr]);

  const special = SPECIAL_ROUTES.has(activeId) ? activeId : undefined;
  const id = special ? special : findCatalog(activeId) ? activeId : (CATALOG[0]?.id ?? '');
  const doc = special ? undefined : getV2(id);
  const txt = getShowcaseText(prefs.locale);

  return (
    <ConfigProvider locale={prefs.locale} className="sc-app">
      <Topbar
        activeId={id}
        query={query}
        menuOpen={menuOpen}
        onToggleMenu={() => setMenuOpen((v) => !v)}
        onQuery={setQuery}
        onOpenCommand={() => {
          setMenuOpen(false);
          setCmdOpen(true);
        }}
        onOpenAi={() => openAiDrawer('compose')}
      />
      <nav className="sc-mobile-tabs" aria-label="Quick routes">
        {[
          { route: STUDIO_ROUTE, label: txt.nav.studio },
          { route: AI_ROUTE, label: txt.nav.ai },
          { route: GALLERY_ROUTE, label: txt.nav.theme },
          { route: CHARTS_ROUTE, label: txt.nav.charts },
          { route: COMPOSITES_ROUTE, label: txt.nav.composites },
          { route: SCENARIOS_ROUTE, label: txt.nav.scenarios },
          { route: BROWSER_ROUTE, label: txt.nav.browser },
          { route: MOTION_ROUTE, label: txt.nav.motion },
          { route: ICONS_ROUTE, label: txt.nav.icons },
          { route: FULLSTACK_ROUTE, label: txt.nav.fullstack },
          { route: EVENTS_ROUTE, label: txt.nav.events },
        ].map((item) => (
          <a
            key={item.route}
            className="sc-mobile-tab"
            href={`#/${item.route}`}
            data-active={id === item.route ? '' : undefined}
          >
            {item.label}
          </a>
        ))}
      </nav>
      <div className="sc-body">
        <button
          type="button"
          className="sc-drawer-backdrop"
          aria-label={txt.topbar.closeMenu}
          data-open={menuOpen ? '' : undefined}
          tabIndex={menuOpen ? 0 : -1}
          onClick={() => setMenuOpen(false)}
        />
        <Sidebar
          activeId={id}
          query={query}
          onQuery={setQuery}
          open={menuOpen}
          onClose={() => setMenuOpen(false)}
        />
        <main className="sc-main">
          {special === STUDIO_ROUTE ? (
            <PageBoundary key="studio">
              <FrameworkStudio />
            </PageBoundary>
          ) : special === AI_ROUTE ? (
            <PageBoundary key="ai">
              <AiStudioPage
                onOpenCopilot={() => openAiDrawer('compose')}
                onOpenKeyConfig={() => openAiDrawer('channel')}
              />
            </PageBoundary>
          ) : special === BROWSER_ROUTE ? (
            <PageBoundary key="browser">
              <BrowserLab />
            </PageBoundary>
          ) : special === CHARTS_ROUTE ? (
            <PageBoundary key="charts">
              <DataVizLab />
            </PageBoundary>
          ) : special === COMPOSITES_ROUTE ? (
            <PageBoundary key="composites">
              <CompositesLab />
            </PageBoundary>
          ) : special === SCENARIOS_ROUTE ? (
            <PageBoundary key="scenarios">
              <ScenariosLab onOpenCommand={() => setCmdOpen(true)} />
            </PageBoundary>
          ) : special === FULLSTACK_ROUTE ? (
            <PageBoundary key="fullstack">
              <FullstackLab onOpenKeyConfig={() => openAiDrawer('channel')} />
            </PageBoundary>
          ) : special === MOTION_ROUTE ? (
            <PageBoundary key="motion">
              <MotionStudio />
            </PageBoundary>
          ) : special === ICONS_ROUTE ? (
            <PageBoundary key="icons">
              <IconStudio />
            </PageBoundary>
          ) : special === GALLERY_ROUTE ? (
            <PageBoundary key="gallery">
              <ThemeGallery />
            </PageBoundary>
          ) : special === EVENTS_ROUTE ? (
            <PageBoundary key="events">
              <CommonEvents />
            </PageBoundary>
          ) : doc ? (
            <PageBoundary key={doc.meta.id}>
              <ComponentDocV2
                doc={doc}
                categoryLabel={
                  txt.sidebar.categories[doc.meta.category] ?? categoryLabel(doc.meta.category)
                }
              />
            </PageBoundary>
          ) : (
            <p className="sc-empty">{txt.sidebar.noMatch}</p>
          )}
        </main>
      </div>
      <GlobalAiCopilot
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        activeId={id}
        initialTab={aiTab}
      />
      <CommandWorkbench open={cmdOpen} onOpenChange={setCmdOpen} items={commandItems} />
      <Toaster position="bottom-end" />
      <CoreToasterMount />
      <AlertDialogHost />
    </ConfigProvider>
  );
}

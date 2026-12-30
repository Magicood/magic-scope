import { applyDocumentLocale, type CommandWorkbenchItem, listLocalePacks } from '@magic-scope/core';
import { AlertDialogHost, ConfigProvider, Drawer, Toaster, toast } from '@magic-scope/react';
import { CommandWorkbench, NotificationCenter } from '@magic-scope/react/scenarios';
import { setTheme, withViewTransition } from '@magic-scope/tokens';
import { presetFamilies } from '@magic-scope/tokens/themes';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { type AetherPrefs, ShellHeader } from './components/ShellHeader';
import { LandingView } from './pages/LandingView';
import { type WorkspaceSection, WorkspaceView } from './pages/WorkspaceView';
import { AetherStoreProvider, useAetherStore } from './store/aetherStore';

function readHashRoute(): string {
  const raw = window.location.hash.replace(/^#/, '');
  return raw.startsWith('/') ? raw : '/';
}

function resolveSection(route: string): WorkspaceSection {
  if (route.startsWith('/app/incidents')) return 'incidents';
  if (route.startsWith('/app/topology')) return 'topology';
  if (route.startsWith('/app/delivery')) return 'delivery';
  if (route.startsWith('/app/edge')) return 'edge';
  return 'telemetry';
}

function AetherAppInner() {
  const store = useAetherStore();
  const [route, setRoute] = useState<string>(readHashRoute);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [prefs, setPrefs] = useState<AetherPrefs>({
    family: 'arcane',
    scheme: 'dark',
    density: 'comfortable',
    motion: 'full',
    fx: 'subtle',
    radiusScale: 'default',
    surfaceStyle: 'aurora',
    locale: 'zh-CN',
  });

  useEffect(() => {
    const onHash = () => {
      setRoute(readHashRoute());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const updatePrefs = useCallback(
    (patch: Partial<AetherPrefs>) => {
      const next: AetherPrefs = { ...prefs, ...patch };
      setPrefs(next);
      if (patch.family !== undefined || patch.scheme !== undefined) {
        setTheme(next.family, next.scheme);
      }
      if (patch.locale !== undefined) {
        applyDocumentLocale(next.locale);
      }
    },
    [prefs],
  );

  const commandItems = useMemo<CommandWorkbenchItem[]>(() => {
    const go = (hash: string) => {
      window.location.hash = hash;
    };
    return [
      {
        id: 'go-home',
        label: '返回总览首页',
        group: '导航',
        description: 'Aether Ops 实时态势概览与 14 家族换肤',
        shortcut: ['G', 'H'],
        onSelect: () => go('#/'),
      },
      {
        id: 'go-telemetry',
        label: '万级监控与规则联动台',
        group: '指挥台工作区',
        description: 'QueryBuilder 实时过滤 10,000 行 DataGrid + 节点诊断抽屉',
        shortcut: ['G', 'T'],
        onSelect: () => go('#/app/telemetry'),
      },
      {
        id: 'go-incidents',
        label: '实时告警流与 AI Copilot 值班台',
        group: '指挥台工作区',
        description: 'PullToRefresh + InfiniteScroll + SwipeAction + OrgChart + ChatThread',
        shortcut: ['G', 'I'],
        onSelect: () => go('#/app/incidents'),
      },
      {
        id: 'go-topology',
        label: '金丝雀灰度向导、拓扑与配置 Diff',
        group: '指挥台工作区',
        description: 'Steps 放量向导 + FlowCanvas + DiffViewer + SplitWorkbench',
        shortcut: ['G', 'F'],
        onSelect: () => go('#/app/topology'),
      },
      {
        id: 'go-delivery',
        label: '敏捷发布看板与甘特排期',
        group: '指挥台工作区',
        description: '联动告警升级工单的 KanbanBoard + GanttTimeline + CalendarScheduler',
        shortcut: ['G', 'D'],
        onSelect: () => go('#/app/delivery'),
      },
      {
        id: 'go-edge',
        label: '浏览器前沿工具箱（34 项 API）',
        group: '指挥台工作区',
        description: 'WebGPU / AES-256-GCM / Passkey / 录屏 / OPFS / 外设桥接',
        shortcut: ['G', 'E'],
        onSelect: () => go('#/app/edge'),
      },
      {
        id: 'switch-locale',
        label: '切换界面语言 (9 种全球语言 / RTL)…',
        group: '主题外观',
        description:
          '简体中文 · 繁體中文 · English · 日本語 · 한국어 · Español · Français · Deutsch · العربية (RTL)',
        children: listLocalePacks().map((pack) => ({
          id: `ae-loc-${pack.locale}`,
          label: `${pack.label} (${pack.locale}${pack.dir === 'rtl' ? ' · RTL' : ''})`,
          group: '语言包',
          onSelect: () => updatePrefs({ locale: pack.locale }),
        })),
      },
      {
        id: 'toggle-scheme',
        label: prefs.scheme === 'dark' ? '切换为亮色模式' : '切换为暗色模式',
        group: '主题外观',
        description: '经 View Transitions 平滑切换全站明暗主题',
        onSelect: () =>
          withViewTransition(() =>
            updatePrefs({ scheme: prefs.scheme === 'dark' ? 'light' : 'dark' }),
          ),
      },
      {
        id: 'switch-family',
        label: '切换 OKLCH 主题配色家族…',
        group: '主题外观',
        description: '14 套预设色系（28 套明暗主题）实时切换',
        children: presetFamilies.map((f) => ({
          id: `fam-${f.name}`,
          label: `${f.label} (${f.name})`,
          group: '主题家族',
          onSelect: () => {
            withViewTransition(() => updatePrefs({ family: f.name }));
            toast.success(`已切换至「${f.label}」主题家族`);
          },
        })),
      },
    ];
  }, [prefs.scheme, updatePrefs]);

  const inWorkspace = route.startsWith('/app');

  return (
    <ConfigProvider locale={prefs.locale} className="ae-shell">
      <ShellHeader
        route={route}
        prefs={prefs}
        unreadCount={store.unreadCount}
        onUpdatePrefs={updatePrefs}
        onOpenCommand={() => setCmdOpen(true)}
        onOpenNotifications={() => setNotifOpen(true)}
      />

      {inWorkspace ? (
        <WorkspaceView section={resolveSection(route)} scheme={prefs.scheme} />
      ) : (
        <LandingView
          scheme={prefs.scheme}
          family={prefs.family}
          onSelectFamily={(name) => setPrefs((p) => ({ ...p, family: name }))}
          onOpenCommand={() => setCmdOpen(true)}
        />
      )}

      <footer className="ae-footer">
        <span>Aether Ops · 由 @magic-scope 全套多框架组件与浏览器引擎驱动（Apache-2.0）</span>
        <div className="ae-pill-bar">
          <a className="ae-nav__link" href="../">
            主展示站
          </a>
          <a className="ae-nav__link" href="../docs/">
            文档站
          </a>
          <a className="ae-nav__link" href="../shop/">
            Lumina 造物馆样板
          </a>
        </div>
      </footer>

      <Drawer
        open={notifOpen}
        onOpenChange={setNotifOpen}
        title="全局消息与告警中心"
        side="end"
        size="md"
      >
        <NotificationCenter
          items={store.notifications}
          dnd={store.dnd}
          onToggleDnd={store.setDnd}
          onMarkRead={store.markNotifRead}
          onMarkAllRead={store.markAllNotifRead}
          onDelete={store.deleteNotif}
          onAction={(item) => {
            store.markNotifRead(item.id);
            setNotifOpen(false);
            if (item.actionLabel === '查看看板') {
              window.location.hash = '#/app/delivery';
            } else if (item.actionLabel === '前往发布台') {
              window.location.hash = '#/app/topology';
            } else {
              window.location.hash = '#/app/telemetry';
              store.selectNodeById('NODE-00004');
            }
          }}
        />
      </Drawer>

      <CommandWorkbench open={cmdOpen} onOpenChange={setCmdOpen} items={commandItems} />
      <Toaster position="bottom-end" max={4} />
      <AlertDialogHost />
    </ConfigProvider>
  );
}

export function App() {
  return (
    <AetherStoreProvider>
      <AetherAppInner />
    </AetherStoreProvider>
  );
}

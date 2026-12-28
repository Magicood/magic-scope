import type { CommandWorkbenchItem } from '@magic-scope/core';
import { AlertDialogHost, Toaster, toast } from '@magic-scope/react';
import { CommandWorkbench } from '@magic-scope/react/scenarios';
import { setTheme, withViewTransition } from '@magic-scope/tokens';
import { presetFamilies } from '@magic-scope/tokens/themes';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { type AetherPrefs, ShellHeader } from './components/ShellHeader';
import { LandingView } from './pages/LandingView';
import { type WorkspaceSection, WorkspaceView } from './pages/WorkspaceView';

function readHashRoute(): string {
  const raw = window.location.hash.replace(/^#/, '');
  return raw.startsWith('/') ? raw : '/';
}

function resolveSection(route: string): WorkspaceSection {
  if (route.startsWith('/app/delivery')) return 'delivery';
  if (route.startsWith('/app/topology')) return 'topology';
  if (route.startsWith('/app/edge')) return 'edge';
  if (route.startsWith('/app/incidents')) return 'incidents';
  return 'telemetry';
}

export function App() {
  const [route, setRoute] = useState<string>(readHashRoute);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [prefs, setPrefs] = useState<AetherPrefs>({
    family: 'arcane',
    scheme: 'dark',
    density: 'comfortable',
    motion: 'full',
    fx: 'subtle',
  });

  useEffect(() => {
    const onHash = () => {
      setRoute(readHashRoute());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const updatePrefs = useCallback((patch: Partial<AetherPrefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      if (patch.family !== undefined || patch.scheme !== undefined) {
        setTheme(`${next.family}-${next.scheme}`);
      }
      return next;
    });
  }, []);

  const commandItems = useMemo<CommandWorkbenchItem[]>(() => {
    const go = (hash: string) => {
      window.location.hash = hash;
    };
    return [
      {
        id: 'go-home',
        label: '返回能力总览首页',
        group: '导航',
        description: 'Aether Ops 平台概览、KPI 与屏幕取色换肤',
        shortcut: ['G', 'H'],
        onSelect: () => go('#/'),
      },
      {
        id: 'go-telemetry',
        label: '万级节点监控与告警规则',
        group: '指挥台工作区',
        description: 'DataGrid 10,000 行 + QueryBuilder + Document PiP 盯盘',
        shortcut: ['G', 'T'],
        onSelect: () => go('#/app/telemetry'),
      },
      {
        id: 'go-delivery',
        label: '敏捷发布看板与甘特排期',
        group: '指挥台工作区',
        description: 'KanbanBoard WIP + GanttTimeline + CalendarScheduler',
        shortcut: ['G', 'D'],
        onSelect: () => go('#/app/delivery'),
      },
      {
        id: 'go-topology',
        label: '拓扑编排、配置 Diff 与分屏终端',
        group: '指挥台工作区',
        description: 'FlowCanvas + DiffViewer + JsonInspector + SplitWorkbench',
        shortcut: ['G', 'F'],
        onSelect: () => go('#/app/topology'),
      },
      {
        id: 'go-edge',
        label: '端侧浏览器前沿能力工具箱',
        group: '指挥台工作区',
        description: 'WebGPU / AES-256-GCM / Passkey / 录屏 / OPFS / 外设桥接',
        shortcut: ['G', 'E'],
        onSelect: () => go('#/app/edge'),
      },
      {
        id: 'go-incidents',
        label: '故障复盘文档与零代码工单',
        group: '指挥台工作区',
        description: 'RichTextComposer + FormDesigner + FileUploadManager',
        shortcut: ['G', 'I'],
        onSelect: () => go('#/app/incidents'),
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
        description: '6 套预设色系实时切换',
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
    <div className="ae-shell">
      <ShellHeader
        route={route}
        prefs={prefs}
        onUpdatePrefs={updatePrefs}
        onOpenCommand={() => setCmdOpen(true)}
      />

      {inWorkspace ? (
        <WorkspaceView section={resolveSection(route)} scheme={prefs.scheme} />
      ) : (
        <LandingView scheme={prefs.scheme} onOpenCommand={() => setCmdOpen(true)} />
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

      <CommandWorkbench open={cmdOpen} onOpenChange={setCmdOpen} items={commandItems} />
      <Toaster position="bottom-end" max={4} />
      <AlertDialogHost />
    </div>
  );
}

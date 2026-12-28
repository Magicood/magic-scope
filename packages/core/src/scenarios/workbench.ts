import { createStore, type Store } from '../store';
import { clamp } from '../util';

/**
 * SplitWorkbench 纯自研 IDE 级二进制拆分多标签工作区引擎：
 * 递归二叉树分屏布局（horizontal / vertical）+ 任意分屏/关屏 + 拖拽比例 + 单屏最大化。
 */

export interface WorkbenchTab {
  readonly id: string;
  readonly title: string;
  readonly badge?: string | undefined;
  readonly contentKey: string;
}

export interface WorkbenchPaneNode {
  readonly kind: 'pane';
  readonly id: string;
  readonly tabs: ReadonlyArray<WorkbenchTab>;
  readonly activeTabId: string | null;
}

export interface WorkbenchSplitNode {
  readonly kind: 'split';
  readonly id: string;
  readonly direction: 'horizontal' | 'vertical';
  /** 首分支占比 0.18..0.82。 */
  readonly ratio: number;
  readonly first: WorkbenchLayoutNode;
  readonly second: WorkbenchLayoutNode;
}

export type WorkbenchLayoutNode = WorkbenchPaneNode | WorkbenchSplitNode;

export interface WorkbenchState {
  readonly root: WorkbenchLayoutNode;
  readonly activePaneId: string;
  readonly maximizedPaneId: string | null;
}

export interface WorkbenchStore extends Store<WorkbenchState> {
  focusPane(paneId: string): void;
  selectTab(paneId: string, tabId: string): void;
  addTab(paneId: string, tab: WorkbenchTab): void;
  closeTab(paneId: string, tabId: string): void;
  splitPane(paneId: string, direction: 'horizontal' | 'vertical', initialTab: WorkbenchTab): void;
  setSplitRatio(splitId: string, ratio: number): void;
  toggleMaximize(paneId: string): void;
  reset(root: WorkbenchLayoutNode, activePaneId: string): void;
}

function mapNode(
  node: WorkbenchLayoutNode,
  fn: (n: WorkbenchLayoutNode) => WorkbenchLayoutNode | null,
): WorkbenchLayoutNode | null {
  const direct = fn(node);
  if (direct !== node) return direct;
  if (node.kind === 'pane') return node;
  const first = mapNode(node.first, fn);
  const second = mapNode(node.second, fn);
  if (!first && !second) return null;
  if (!first) return second;
  if (!second) return first;
  if (first === node.first && second === node.second) return node;
  return { ...node, first, second };
}

function findFirstPaneId(node: WorkbenchLayoutNode): string {
  if (node.kind === 'pane') return node.id;
  return findFirstPaneId(node.first);
}

export function createWorkbenchStore(
  initialRoot: WorkbenchLayoutNode,
  initialActivePaneId?: string,
): WorkbenchStore {
  let seq = 1;
  const store = createStore<WorkbenchState>({
    root: initialRoot,
    activePaneId: initialActivePaneId ?? findFirstPaneId(initialRoot),
    maximizedPaneId: null,
  });

  return {
    getState: store.getState,
    subscribe: store.subscribe,
    focusPane(paneId) {
      const s = store.getState();
      if (s.activePaneId === paneId) return;
      store.setState({ ...s, activePaneId: paneId });
    },
    selectTab(paneId, tabId) {
      const s = store.getState();
      const nextRoot = mapNode(s.root, (n) =>
        n.kind === 'pane' && n.id === paneId ? { ...n, activeTabId: tabId } : n,
      );
      if (nextRoot) store.setState({ ...s, root: nextRoot, activePaneId: paneId });
    },
    addTab(paneId, tab) {
      const s = store.getState();
      const nextRoot = mapNode(s.root, (n) => {
        if (n.kind !== 'pane' || n.id !== paneId) return n;
        const exists = n.tabs.some((t) => t.id === tab.id);
        return {
          ...n,
          tabs: exists ? n.tabs : [...n.tabs, tab],
          activeTabId: tab.id,
        };
      });
      if (nextRoot) store.setState({ ...s, root: nextRoot, activePaneId: paneId });
    },
    closeTab(paneId, tabId) {
      const s = store.getState();
      const nextRoot = mapNode(s.root, (n) => {
        if (n.kind !== 'pane' || n.id !== paneId) return n;
        const tabs = n.tabs.filter((t) => t.id !== tabId);
        if (tabs.length === 0) {
          // 若当前不是唯一面板，自动折叠空面板；唯一面板则保留空态
          return s.root.kind === 'pane' ? { ...n, tabs: [], activeTabId: null } : null;
        }
        const nextActive =
          n.activeTabId === tabId ? (tabs[tabs.length - 1]?.id ?? null) : n.activeTabId;
        return { ...n, tabs, activeTabId: nextActive };
      });
      if (nextRoot) {
        store.setState({
          root: nextRoot,
          activePaneId: findFirstPaneId(nextRoot),
          maximizedPaneId: s.maximizedPaneId === paneId ? null : s.maximizedPaneId,
        });
      }
    },
    splitPane(paneId, direction, initialTab) {
      const s = store.getState();
      const newPaneId = `pane-${Date.now().toString(36)}-${seq++}`;
      const newSplitId = `split-${Date.now().toString(36)}-${seq++}`;
      const nextRoot = mapNode(s.root, (n) => {
        if (n.kind !== 'pane' || n.id !== paneId) return n;
        const newPane: WorkbenchPaneNode = {
          kind: 'pane',
          id: newPaneId,
          tabs: [initialTab],
          activeTabId: initialTab.id,
        };
        return {
          kind: 'split',
          id: newSplitId,
          direction,
          ratio: 0.5,
          first: n,
          second: newPane,
        };
      });
      if (nextRoot) {
        store.setState({
          root: nextRoot,
          activePaneId: newPaneId,
          maximizedPaneId: null,
        });
      }
    },
    setSplitRatio(splitId, ratio) {
      const s = store.getState();
      const clamped = clamp(Math.round(ratio * 1000) / 1000, 0.18, 0.82);
      const nextRoot = mapNode(s.root, (n) =>
        n.kind === 'split' && n.id === splitId ? { ...n, ratio: clamped } : n,
      );
      if (nextRoot) store.setState({ ...s, root: nextRoot });
    },
    toggleMaximize(paneId) {
      const s = store.getState();
      store.setState({
        ...s,
        activePaneId: paneId,
        maximizedPaneId: s.maximizedPaneId === paneId ? null : paneId,
      });
    },
    reset(root, activePaneId) {
      store.setState({ root, activePaneId, maximizedPaneId: null });
    },
  };
}

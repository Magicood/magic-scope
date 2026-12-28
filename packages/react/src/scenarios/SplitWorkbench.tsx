import {
  createWorkbenchStore,
  type WorkbenchLayoutNode,
  type WorkbenchPaneNode,
  type WorkbenchState,
  type WorkbenchTab,
} from '@magic-scope/core';
import {
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useRef,
  useState,
} from 'react';

export interface SplitWorkbenchProps {
  initialRoot: WorkbenchLayoutNode;
  renderTabContent: (tab: WorkbenchTab, paneId: string) => ReactNode;
  createNewTab?: (seq: number) => WorkbenchTab;
  className?: string;
}

function findPane(node: WorkbenchLayoutNode, id: string): WorkbenchPaneNode | null {
  if (node.kind === 'pane') return node.id === id ? node : null;
  return findPane(node.first, id) ?? findPane(node.second, id);
}

export function SplitWorkbench({
  initialRoot,
  renderTabContent,
  createNewTab,
  className,
}: SplitWorkbenchProps) {
  const storeRef = useRef<ReturnType<typeof createWorkbenchStore> | null>(null);
  if (!storeRef.current) {
    storeRef.current = createWorkbenchStore(initialRoot);
  }
  const store = storeRef.current;
  const seqRef = useRef(1);
  const [state, setState] = useState<WorkbenchState>(() => store.getState());

  useEffect(() => {
    return store.subscribe(() => setState(store.getState()));
  }, [store]);

  const makeTab = (): WorkbenchTab => {
    const n = seqRef.current++;
    if (createNewTab) return createNewTab(n);
    return { id: `tab-new-${n}`, title: `面板 #${n}`, contentKey: 'scratch' };
  };

  const startResize = (
    splitId: string,
    direction: 'horizontal' | 'vertical',
    e: ReactPointerEvent<HTMLDivElement>,
  ) => {
    e.preventDefault();
    const parent = e.currentTarget.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    const onMove = (ev: PointerEvent) => {
      const ratio =
        direction === 'horizontal'
          ? (ev.clientX - rect.left) / Math.max(1, rect.width)
          : (ev.clientY - rect.top) / Math.max(1, rect.height);
      store.setSplitRatio(splitId, ratio);
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const renderPane = (pane: WorkbenchPaneNode) => {
    const activeTab = pane.tabs.find((t) => t.id === pane.activeTabId) ?? pane.tabs[0] ?? null;
    const isMax = state.maximizedPaneId === pane.id;
    return (
      <section
        key={pane.id}
        className="ms-workbench__pane"
        data-focused={state.activePaneId === pane.id ? '' : undefined}
        aria-label={`工作区面板 ${pane.id}`}
      >
        <div className="ms-workbench__tabbar">
          <div className="ms-workbench__tabs">
            {pane.tabs.map((tab) => (
              <div
                key={tab.id}
                className="ms-workbench__tab"
                data-active={activeTab?.id === tab.id ? '' : undefined}
              >
                <button
                  type="button"
                  className="ms-workbench__tab-close"
                  onClick={() => store.selectTab(pane.id, tab.id)}
                >
                  {tab.title}
                </button>
                <button
                  type="button"
                  className="ms-workbench__tab-close"
                  aria-label={`关闭 ${tab.title}`}
                  onClick={() => store.closeTab(pane.id, tab.id)}
                >
                  ×
                </button>
              </div>
            ))}
          </div>

          <div className="ms-workbench__pane-actions">
            <button
              type="button"
              className="ms-workbench__icon-btn"
              title="新增标签"
              aria-label="新增标签"
              onClick={() => store.addTab(pane.id, makeTab())}
            >
              +
            </button>
            <button
              type="button"
              className="ms-workbench__icon-btn"
              title="向右分屏"
              aria-label="向右分屏"
              onClick={() => store.splitPane(pane.id, 'horizontal', makeTab())}
            >
              ◫
            </button>
            <button
              type="button"
              className="ms-workbench__icon-btn"
              title="向下分屏"
              aria-label="向下分屏"
              onClick={() => store.splitPane(pane.id, 'vertical', makeTab())}
            >
              ⬓
            </button>
            <button
              type="button"
              className="ms-workbench__icon-btn"
              title={isMax ? '还原面板' : '最大化面板'}
              aria-label={isMax ? '还原面板' : '最大化面板'}
              onClick={() => store.toggleMaximize(pane.id)}
            >
              {isMax ? '↙' : '⤢'}
            </button>
          </div>
        </div>

        <div className="ms-workbench__content">
          {activeTab ? (
            renderTabContent(activeTab, pane.id)
          ) : (
            <p className="ms-browser-sub">空面板，点击右上角「+」新建标签</p>
          )}
        </div>
      </section>
    );
  };

  const renderNode = (node: WorkbenchLayoutNode): ReactNode => {
    if (node.kind === 'pane') return renderPane(node);
    const firstPct = `${(node.ratio * 100).toFixed(2)}%`;
    const secondPct = `${((1 - node.ratio) * 100).toFixed(2)}%`;
    return (
      <div
        key={node.id}
        className={['ms-workbench__split', `ms-workbench__split--${node.direction}`].join(' ')}
      >
        <div
          className="ms-workbench__branch"
          style={{ flexBasis: firstPct, flexGrow: 0, flexShrink: 0 }}
        >
          {renderNode(node.first)}
        </div>
        <div
          className="ms-workbench__divider"
          aria-hidden="true"
          onPointerDown={(e) => startResize(node.id, node.direction, e)}
        />
        <div
          className="ms-workbench__branch"
          style={{ flexBasis: secondPct, flexGrow: 1, flexShrink: 1 }}
        >
          {renderNode(node.second)}
        </div>
      </div>
    );
  };

  const maxPane = state.maximizedPaneId ? findPane(state.root, state.maximizedPaneId) : null;

  return (
    <section className={['ms-workbench', className].filter(Boolean).join(' ')}>
      {maxPane ? renderPane(maxPane) : renderNode(state.root)}
    </section>
  );
}

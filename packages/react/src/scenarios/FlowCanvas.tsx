import {
  computeBezierEdge,
  createFlowStore,
  DEFAULT_NODE_HEIGHT,
  DEFAULT_NODE_WIDTH,
  type FlowEdge,
  type FlowNode,
  type FlowState,
} from '@magic-scope/core';
import { type PointerEvent as ReactPointerEvent, useEffect, useRef, useState } from 'react';

export interface FlowCanvasProps {
  initialNodes: ReadonlyArray<FlowNode>;
  initialEdges: ReadonlyArray<FlowEdge>;
  onChange?: (state: FlowState) => void;
  className?: string;
}

export function FlowCanvas({ initialNodes, initialEdges, onChange, className }: FlowCanvasProps) {
  const storeRef = useRef<ReturnType<typeof createFlowStore> | null>(null);
  if (!storeRef.current) {
    storeRef.current = createFlowStore({
      nodes: [...initialNodes],
      edges: [...initialEdges],
      viewport: { x: 32, y: 48, zoom: 1 },
    });
  }
  const store = storeRef.current;
  const stageRef = useRef<HTMLDivElement | null>(null);

  const [state, setState] = useState<FlowState>(() => store.getState());
  const [connectFrom, setConnectFrom] = useState<string | null>(null);
  const [statusTip, setStatusTip] = useState('拖动画布平移 · Ctrl/⌘+滚轮缩放 · 点击端口建立连线');

  useEffect(() => {
    return store.subscribe(() => {
      const next = store.getState();
      setState(next);
      onChange?.(next);
    });
  }, [store, onChange]);

  const startPan = (e: ReactPointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('.ms-flow__node, .ms-flow__toolbar')) return;
    store.selectNode(null);
    setConnectFrom(null);
    let lastX = e.clientX;
    let lastY = e.clientY;

    const onMove = (ev: PointerEvent) => {
      store.pan(ev.clientX - lastX, ev.clientY - lastY);
      lastX = ev.clientX;
      lastY = ev.clientY;
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const startDragNode = (node: FlowNode, e: ReactPointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('.ms-flow__port')) return;
    e.stopPropagation();
    store.selectNode(node.id);
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = node.x;
    const origY = node.y;

    const onMove = (ev: PointerEvent) => {
      const zoom = store.getState().viewport.zoom;
      store.moveNode(
        node.id,
        Math.round(origX + (ev.clientX - startX) / zoom),
        Math.round(origY + (ev.clientY - startY) / zoom),
      );
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    store.zoomBy(e.deltaY > 0 ? 0.9 : 1.1, {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  const handlePortInClick = (targetId: string) => {
    if (!connectFrom) return;
    const ok = store.connect(connectFrom, targetId);
    setStatusTip(
      ok
        ? `已建立连接：${connectFrom} → ${targetId}`
        : '连线被拒：检测到有向环路或重复连线（DAG 防环保护）',
    );
    setConnectFrom(null);
  };

  const addNewNode = () => {
    const idx = state.nodes.length + 1;
    const id = `node-${idx}`;
    store.addNode({
      id,
      title: `处理节点 #${idx}`,
      subtitle: '可拖拽并从右侧端口连线',
      kind: 'process',
      x: 100 + (idx % 4) * 230,
      y: 70 + Math.floor(idx / 4) * 120,
    });
    setStatusTip(`已创建节点 ${id}`);
  };

  const nodeMap = new Map(state.nodes.map((n) => [n.id, n]));

  return (
    <section className={['ms-flow', className].filter(Boolean).join(' ')}>
      <div className="ms-flow__toolbar">
        <button type="button" className="ms-flow__btn" onClick={() => store.zoomBy(1.15)}>
          ＋
        </button>
        <button type="button" className="ms-flow__btn" onClick={() => store.zoomBy(0.85)}>
          －
        </button>
        <button
          type="button"
          className="ms-flow__btn"
          onClick={() => {
            store.autoLayout();
            store.resetViewport();
            setStatusTip('已按拓扑层级完成自动布局');
          }}
        >
          自动布局
        </button>
        <button type="button" className="ms-flow__btn" onClick={addNewNode}>
          + 节点
        </button>
        {state.selectedNodeId && (
          <button
            type="button"
            className="ms-flow__btn"
            onClick={() => {
              if (state.selectedNodeId) store.removeNode(state.selectedNodeId);
            }}
          >
            删除选中
          </button>
        )}
        <span className="ms-browser-sub">
          {Math.round(state.viewport.zoom * 100)}% · {statusTip}
        </span>
      </div>

      <div ref={stageRef} className="ms-flow__stage" onPointerDown={startPan} onWheel={handleWheel}>
        <div
          className="ms-flow__world"
          style={{
            transform: `translate(${state.viewport.x}px, ${state.viewport.y}px) scale(${state.viewport.zoom})`,
          }}
        >
          <svg className="ms-flow__edges" width="2200" height="1400" aria-hidden="true">
            {state.edges.map((edge) => {
              const src = nodeMap.get(edge.source);
              const tgt = nodeMap.get(edge.target);
              if (!src || !tgt) return null;
              const sw = src.width ?? DEFAULT_NODE_WIDTH;
              const sh = src.height ?? DEFAULT_NODE_HEIGHT;
              const th = tgt.height ?? DEFAULT_NODE_HEIGHT;
              const curve = computeBezierEdge(
                { x: src.x + sw, y: src.y + sh / 2 },
                { x: tgt.x, y: tgt.y + th / 2 },
              );
              return (
                <path
                  key={edge.id}
                  d={curve.path}
                  className={[
                    'ms-flow__edge-path',
                    edge.animated !== false && 'ms-flow__edge-path--animated',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                />
              );
            })}
          </svg>

          {state.nodes.map((node) => (
            <div
              key={node.id}
              className="ms-flow__node"
              data-selected={state.selectedNodeId === node.id ? '' : undefined}
              style={{ transform: `translate(${node.x}px, ${node.y}px)` }}
              onPointerDown={(e) => startDragNode(node, e)}
            >
              <button
                type="button"
                className="ms-flow__port ms-flow__port--in"
                aria-label={`连接到 ${node.title} 输入端口`}
                onClick={(e) => {
                  e.stopPropagation();
                  handlePortInClick(node.id);
                }}
              />
              <div className="ms-flow__node-head">
                <span className="ms-flow__node-title">{node.title}</span>
                <span className="ms-flow__node-kind">{node.kind ?? 'process'}</span>
              </div>
              {node.subtitle && <div className="ms-flow__node-sub">{node.subtitle}</div>}
              <button
                type="button"
                className="ms-flow__port ms-flow__port--out"
                data-connecting={connectFrom === node.id ? '' : undefined}
                aria-label={`从 ${node.title} 输出端口开始连线`}
                onClick={(e) => {
                  e.stopPropagation();
                  setConnectFrom((prev) => (prev === node.id ? null : node.id));
                  setStatusTip(`已选中源端口 ${node.title}，请点击任意目标节点的左侧端口`);
                }}
              />
            </div>
          ))}
        </div>
      </div>

      <svg className="ms-flow__minimap" viewBox="0 0 960 560" aria-hidden="true">
        {state.nodes.map((n) => (
          <rect
            key={n.id}
            x={Math.max(8, n.x)}
            y={Math.max(8, n.y)}
            width={140}
            height={52}
            rx={10}
            fill="currentColor"
            opacity={state.selectedNodeId === n.id ? 0.85 : 0.35}
          />
        ))}
      </svg>
    </section>
  );
}

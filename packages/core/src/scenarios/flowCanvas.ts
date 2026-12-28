import { createStore, type Store } from '../store';
import { clamp } from '../util';

export interface FlowPoint {
  readonly x: number;
  readonly y: number;
}

export interface FlowNode {
  readonly id: string;
  readonly title: string;
  readonly subtitle?: string | undefined;
  readonly kind?: 'trigger' | 'process' | 'condition' | 'output' | undefined;
  readonly status?: 'idle' | 'running' | 'success' | 'error' | undefined;
  readonly x: number;
  readonly y: number;
  readonly width?: number | undefined;
  readonly height?: number | undefined;
}

export interface FlowEdge {
  readonly id: string;
  readonly source: string;
  readonly target: string;
  readonly label?: string | undefined;
  readonly animated?: boolean | undefined;
}

export interface FlowViewport {
  readonly x: number;
  readonly y: number;
  readonly zoom: number;
}

export interface FlowState {
  readonly nodes: ReadonlyArray<FlowNode>;
  readonly edges: ReadonlyArray<FlowEdge>;
  readonly viewport: FlowViewport;
  readonly selectedNodeId: string | null;
}

export interface FlowStore extends Store<FlowState> {
  moveNode(id: string, x: number, y: number): void;
  selectNode(id: string | null): void;
  addNode(node: FlowNode): void;
  removeNode(id: string): void;
  connect(source: string, target: string, label?: string): boolean;
  removeEdge(edgeId: string): void;
  pan(dx: number, dy: number): void;
  zoomBy(factor: number, anchor?: FlowPoint): void;
  resetViewport(): void;
  autoLayout(): void;
}

export const DEFAULT_NODE_WIDTH = 200;
export const DEFAULT_NODE_HEIGHT = 82;

/** 计算水平方向优雅三次贝塞尔曲线路径与中点坐标。 */
export function computeBezierEdge(
  from: FlowPoint,
  to: FlowPoint,
): { path: string; midX: number; midY: number } {
  const dx = Math.max(56, Math.abs(to.x - from.x) * 0.5);
  const c1x = from.x + dx;
  const c2x = to.x - dx;
  return {
    path: `M ${from.x} ${from.y} C ${c1x} ${from.y}, ${c2x} ${to.y}, ${to.x} ${to.y}`,
    midX: (from.x + to.x) / 2,
    midY: (from.y + to.y) / 2,
  };
}

/** 屏幕坐标 → 画布逻辑坐标。 */
export function screenToCanvas(point: FlowPoint, vp: FlowViewport): FlowPoint {
  return {
    x: (point.x - vp.x) / vp.zoom,
    y: (point.y - vp.y) / vp.zoom,
  };
}

/** 以指定锚点为中心缩放视口，保持锚点视觉不动。 */
export function zoomAtPoint(vp: FlowViewport, factor: number, anchor: FlowPoint): FlowViewport {
  const nextZoom = clamp(Math.round(vp.zoom * factor * 100) / 100, 0.35, 2.2);
  const ratio = nextZoom / vp.zoom;
  return {
    x: anchor.x - (anchor.x - vp.x) * ratio,
    y: anchor.y - (anchor.y - vp.y) * ratio,
    zoom: nextZoom,
  };
}

/** 简单环检测：判断新增 source → target 后是否形成有向环。 */
export function wouldCreateCycle(
  edges: ReadonlyArray<FlowEdge>,
  source: string,
  target: string,
): boolean {
  if (source === target) return true;
  const visited = new Set<string>();
  const stack = [target];
  while (stack.length > 0) {
    const cur = stack.pop();
    if (!cur || visited.has(cur)) continue;
    if (cur === source) return true;
    visited.add(cur);
    for (const e of edges) {
      if (e.source === cur) stack.push(e.target);
    }
  }
  return false;
}

/**
 * FlowCanvas 无头画布引擎：拖拽节点、端口连线（防环/防重复）、缩放平移、拓扑自动布局。
 */
export function createFlowStore(initial: {
  nodes: ReadonlyArray<FlowNode>;
  edges: ReadonlyArray<FlowEdge>;
  viewport?: FlowViewport | undefined;
}): FlowStore {
  const initialVp: FlowViewport = initial.viewport ?? { x: 24, y: 24, zoom: 1 };
  const store = createStore<FlowState>({
    nodes: initial.nodes,
    edges: initial.edges,
    viewport: initialVp,
    selectedNodeId: null,
  });

  return {
    getState: store.getState,
    subscribe: store.subscribe,
    moveNode(id, x, y) {
      const s = store.getState();
      store.setState({
        ...s,
        nodes: s.nodes.map((n) => (n.id === id ? { ...n, x: Math.round(x), y: Math.round(y) } : n)),
      });
    },
    selectNode(id) {
      const s = store.getState();
      if (s.selectedNodeId === id) return;
      store.setState({ ...s, selectedNodeId: id });
    },
    addNode(node) {
      const s = store.getState();
      store.setState({ ...s, nodes: [...s.nodes, node], selectedNodeId: node.id });
    },
    removeNode(id) {
      const s = store.getState();
      store.setState({
        ...s,
        nodes: s.nodes.filter((n) => n.id !== id),
        edges: s.edges.filter((e) => e.source !== id && e.target !== id),
        selectedNodeId: s.selectedNodeId === id ? null : s.selectedNodeId,
      });
    },
    connect(source, target, label) {
      const s = store.getState();
      if (s.edges.some((e) => e.source === source && e.target === target)) return false;
      if (wouldCreateCycle(s.edges, source, target)) return false;
      const edge: FlowEdge = {
        id: `e-${source}-${target}-${Date.now().toString(36)}`,
        source,
        target,
        label,
        animated: true,
      };
      store.setState({ ...s, edges: [...s.edges, edge] });
      return true;
    },
    removeEdge(edgeId) {
      const s = store.getState();
      store.setState({ ...s, edges: s.edges.filter((e) => e.id !== edgeId) });
    },
    pan(dx, dy) {
      const s = store.getState();
      store.setState({
        ...s,
        viewport: { ...s.viewport, x: s.viewport.x + dx, y: s.viewport.y + dy },
      });
    },
    zoomBy(factor, anchor = { x: 240, y: 160 }) {
      const s = store.getState();
      store.setState({ ...s, viewport: zoomAtPoint(s.viewport, factor, anchor) });
    },
    resetViewport() {
      const s = store.getState();
      store.setState({ ...s, viewport: initialVp });
    },
    autoLayout() {
      const s = store.getState();
      const depth = new Map<string, number>();
      for (const n of s.nodes) depth.set(n.id, 0);
      for (let pass = 0; pass < s.nodes.length; pass += 1) {
        for (const e of s.edges) {
          const nextD = (depth.get(e.source) ?? 0) + 1;
          if (nextD > (depth.get(e.target) ?? 0)) depth.set(e.target, nextD);
        }
      }
      const columns = new Map<number, FlowNode[]>();
      for (const n of s.nodes) {
        const d = depth.get(n.id) ?? 0;
        const arr = columns.get(d) ?? [];
        arr.push(n);
        columns.set(d, arr);
      }
      const positioned = new Map<string, FlowPoint>();
      for (const [colIdx, list] of columns.entries()) {
        list.forEach((n, rowIdx) => {
          positioned.set(n.id, { x: 36 + colIdx * 268, y: 40 + rowIdx * 124 });
        });
      }
      store.setState({
        ...s,
        nodes: s.nodes.map((n) => {
          const p = positioned.get(n.id);
          return p ? { ...n, x: p.x, y: p.y } : n;
        }),
      });
    },
  };
}

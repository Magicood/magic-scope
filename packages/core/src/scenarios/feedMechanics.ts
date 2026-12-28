/**
 * 移动端与桌面端通用滚动/手势/瀑布流无头物理引擎：
 * - PullToRefresh：橡皮筋指数阻尼曲线与 4 态机（idle / pulling / ready / refreshing）
 * - SwipeAction：左右滑动操作槽位移阻尼与吸附判定
 * - Masonry：响应式最短列贪心均衡瀑布流分桶算法
 */

export type PullRefreshState = 'idle' | 'pulling' | 'ready' | 'refreshing';

export interface PullPhysicsResult {
  readonly distance: number;
  readonly progress: number;
  readonly state: PullRefreshState;
}

/** 计算下拉阻尼距离与状态：超过阈值后进入 ready，继续下拉呈指数衰减手感。 */
export function computePullResistance(
  rawDeltaY: number,
  threshold = 68,
  maxPull = 128,
): PullPhysicsResult {
  const safeThreshold = Math.max(24, threshold);
  const safeMax = Math.max(safeThreshold + 16, maxPull);
  if (rawDeltaY <= 0) {
    return { distance: 0, progress: 0, state: 'idle' };
  }
  const distance = Math.round(safeMax * (1 - Math.exp(-rawDeltaY / (safeThreshold * 1.45))));
  const progress = Math.min(1, Number((distance / safeThreshold).toFixed(3)));
  return {
    distance,
    progress,
    state: distance >= safeThreshold ? 'ready' : 'pulling',
  };
}

export type SwipeActionTone = 'primary' | 'success' | 'warning' | 'danger' | 'neutral';

export interface SwipeActionItem {
  readonly key: string;
  readonly label: string;
  readonly tone?: SwipeActionTone | undefined;
}

export type SwipeSide = 'closed' | 'left' | 'right';

/** 对水平拖拽位移做边界钳制，超过操作栏宽度时平滑施加 0.25x 橡皮筋阻尼。 */
export function clampSwipeOffset(rawDeltaX: number, leftWidth: number, rightWidth: number): number {
  const maxRight = Math.max(0, leftWidth);
  const maxLeft = Math.max(0, rightWidth);
  if (rawDeltaX > 0) {
    if (maxRight === 0) return Math.round(rawDeltaX * 0.14);
    if (rawDeltaX <= maxRight) return Math.round(rawDeltaX);
    return Math.round(maxRight + (rawDeltaX - maxRight) * 0.25);
  }
  if (rawDeltaX < 0) {
    const abs = Math.abs(rawDeltaX);
    if (maxLeft === 0) return -Math.round(abs * 0.14);
    if (abs <= maxLeft) return -Math.round(abs);
    return -Math.round(maxLeft + (abs - maxLeft) * 0.25);
  }
  return 0;
}

/** 根据释放时的偏移量与水平速度，决定吸附到左侧、右侧或回弹关闭。 */
export function resolveSwipeSnap(
  offsetX: number,
  leftWidth: number,
  rightWidth: number,
  velocityX = 0,
): { readonly side: SwipeSide; readonly targetOffset: number } {
  const maxRight = Math.max(0, leftWidth);
  const maxLeft = Math.max(0, rightWidth);
  const triggerRatio = 0.42;

  if (maxRight > 0 && (offsetX >= maxRight * triggerRatio || (offsetX > 16 && velocityX > 0.35))) {
    return { side: 'left', targetOffset: maxRight };
  }
  if (maxLeft > 0 && (-offsetX >= maxLeft * triggerRatio || (offsetX < -16 && velocityX < -0.35))) {
    return { side: 'right', targetOffset: -maxLeft };
  }
  return { side: 'closed', targetOffset: 0 };
}

export interface MasonryPlacedItem<T> {
  readonly item: T;
  readonly originalIndex: number;
}

export interface MasonryColumn<T> {
  readonly index: number;
  readonly estimatedHeight: number;
  readonly items: readonly MasonryPlacedItem<T>[];
}

/** 根据容器宽度与最小列宽计算响应式瀑布流列数。 */
export function resolveResponsiveColumns(
  containerWidth: number,
  minColumnWidth = 260,
  maxColumns = 4,
): number {
  if (!Number.isFinite(containerWidth) || containerWidth <= 0) return 1;
  const cols = Math.floor(containerWidth / Math.max(120, minColumnWidth));
  return Math.max(1, Math.min(Math.max(1, maxColumns), cols));
}

/** 最短列贪心均衡算法：逐项放入当前累计高度最低的列，避免高差失衡。 */
export function distributeMasonry<T>(
  items: readonly T[],
  columnCount: number,
  estimateHeight: (item: T, index: number) => number = () => 180,
): MasonryColumn<T>[] {
  const count = Math.max(1, Math.floor(columnCount));
  const buckets: Array<{ index: number; estimatedHeight: number; items: MasonryPlacedItem<T>[] }> =
    Array.from({ length: count }, (_, index) => ({
      index,
      estimatedHeight: 0,
      items: [],
    }));

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (item === undefined) continue;
    let shortest = buckets[0];
    for (let c = 1; c < buckets.length; c++) {
      const candidate = buckets[c];
      if (candidate && shortest && candidate.estimatedHeight < shortest.estimatedHeight) {
        shortest = candidate;
      }
    }
    if (!shortest) continue;
    const h = Math.max(40, estimateHeight(item, i));
    shortest.items.push({ item, originalIndex: i });
    shortest.estimatedHeight += h;
  }

  return buckets;
}

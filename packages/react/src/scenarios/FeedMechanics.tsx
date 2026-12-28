import {
  clampSwipeOffset,
  computePullResistance,
  cx,
  distributeMasonry,
  type PullRefreshState,
  resolveResponsiveColumns,
  resolveSwipeSnap,
  type SwipeActionItem,
  type SwipeSide,
} from '@magic-scope/core';
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';

/* ============================================================================
 * PullToRefresh —— 下拉刷新（支持移动端触摸 + 桌面端鼠标下拉 + 快捷刷新按钮）
 * ============================================================================ */

export interface PullToRefreshProps {
  readonly onRefresh: () => Promise<void> | void;
  readonly threshold?: number | undefined;
  readonly maxPull?: number | undefined;
  readonly pullText?: string | undefined;
  readonly readyText?: string | undefined;
  readonly refreshingText?: string | undefined;
  readonly hint?: string | undefined;
  readonly disabled?: boolean | undefined;
  readonly showTriggerButton?: boolean | undefined;
  readonly children: ReactNode;
  readonly className?: string | undefined;
}

export function PullToRefresh({
  onRefresh,
  threshold = 68,
  maxPull = 124,
  pullText = '下拉即可刷新',
  readyText = '松开立即刷新',
  refreshingText = '正在同步最新数据…',
  hint = '在列表区域向下拖拽，或点击右侧按钮刷新',
  disabled = false,
  showTriggerButton = true,
  children,
  className,
}: PullToRefreshProps) {
  const [distance, setDistance] = useState(0);
  const [state, setState] = useState<PullRefreshState>('idle');
  const [dragging, setDragging] = useState(false);
  const startYRef = useRef<number | null>(null);
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const activeRef = useRef(false);

  const triggerRefresh = useCallback(async () => {
    if (disabled || state === 'refreshing') return;
    setState('refreshing');
    setDistance(Math.min(threshold, 54));
    try {
      await onRefresh();
    } finally {
      setState('idle');
      setDistance(0);
    }
  }, [disabled, onRefresh, state, threshold]);

  const beginDrag = (clientY: number, target: EventTarget | null) => {
    if (disabled || state === 'refreshing') return;
    if (
      target instanceof HTMLElement &&
      target.closest('button, a, input, select, textarea, [data-swipe-interactive]')
    ) {
      return;
    }
    if ((bodyRef.current?.scrollTop ?? 0) > 2) return;
    startYRef.current = clientY;
    activeRef.current = true;
    setDragging(true);
  };

  const moveDrag = (clientY: number) => {
    if (!activeRef.current || startYRef.current === null || state === 'refreshing') return;
    const rawDelta = clientY - startYRef.current;
    if (rawDelta <= 0) {
      setDistance(0);
      setState('idle');
      return;
    }
    const physics = computePullResistance(rawDelta, threshold, maxPull);
    setDistance(physics.distance);
    setState(physics.state);
  };

  const endDrag = () => {
    if (!activeRef.current) return;
    activeRef.current = false;
    startYRef.current = null;
    setDragging(false);
    if (state === 'ready') {
      void triggerRefresh();
    } else if (state !== 'refreshing') {
      setDistance(0);
      setState('idle');
    }
  };

  const statusText =
    state === 'refreshing' ? refreshingText : state === 'ready' ? readyText : pullText;

  return (
    <section
      className={cx('ms-ptr', className)}
      data-state={state}
      data-dragging={dragging ? '' : undefined}
    >
      <div className="ms-ptr__bar">
        <span>{hint}</span>
        {showTriggerButton ? (
          <button
            type="button"
            className="ms-ptr__trigger"
            disabled={disabled || state === 'refreshing'}
            onClick={() => void triggerRefresh()}
          >
            {state === 'refreshing' ? '刷新中…' : '↻ 立即刷新'}
          </button>
        ) : null}
      </div>
      <div className="ms-ptr__indicator" style={{ blockSize: `${distance}px` }} aria-live="polite">
        {distance > 12 ? (
          <>
            <span className="ms-ptr__spinner" aria-hidden="true">
              {state === 'refreshing' ? '◌' : '↓'}
            </span>
            <span>{statusText}</span>
          </>
        ) : null}
      </div>
      <div
        ref={bodyRef}
        className="ms-ptr__body"
        onPointerDown={(e) => {
          if (e.button === 0) {
            beginDrag(e.clientY, e.target);
            if (activeRef.current) {
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                /* synthetic event */
              }
            }
          }
        }}
        onPointerMove={(e) => moveDrag(e.clientY)}
        onPointerUp={(e) => {
          try {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
          } catch {
            /* noop */
          }
          endDrag();
        }}
        onPointerCancel={endDrag}
        onTouchStart={(e) => {
          const t = e.touches[0];
          if (t) beginDrag(t.clientY, e.target);
        }}
        onTouchMove={(e) => {
          const t = e.touches[0];
          if (t) moveDrag(t.clientY);
        }}
        onTouchEnd={endDrag}
      >
        {children}
      </div>
    </section>
  );
}

/* ============================================================================
 * InfiniteScroll —— 上拉加载更多（IntersectionObserver 哨兵 + 手动兜底 + 重试）
 * ============================================================================ */

export interface InfiniteScrollProps {
  readonly hasMore: boolean;
  readonly loading?: boolean | undefined;
  readonly error?: string | null | undefined;
  readonly onLoadMore: () => Promise<void> | void;
  readonly itemCount?: number | undefined;
  readonly totalCount?: number | undefined;
  readonly maxHeight?: string | undefined;
  readonly rootMargin?: string | undefined;
  readonly endText?: string | undefined;
  readonly loadingText?: string | undefined;
  readonly loadMoreText?: string | undefined;
  readonly children: ReactNode;
  readonly className?: string | undefined;
}

export function InfiniteScroll({
  hasMore,
  loading = false,
  error = null,
  onLoadMore,
  itemCount,
  totalCount,
  maxHeight,
  rootMargin = '120px',
  endText = '已加载全部内容',
  loadingText = '正在加载下一批…',
  loadMoreText = '加载更多',
  children,
  className,
}: InfiniteScrollProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const pendingRef = useRef(false);
  const [internalLoading, setInternalLoading] = useState(false);
  const isBusy = loading || internalLoading;

  const safeLoadMore = useCallback(async () => {
    if (!hasMore || loading || pendingRef.current) return;
    pendingRef.current = true;
    setInternalLoading(true);
    try {
      await onLoadMore();
    } finally {
      pendingRef.current = false;
      setInternalLoading(false);
    }
  }, [hasMore, loading, onLoadMore]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !hasMore || isBusy || error || typeof IntersectionObserver === 'undefined') {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          void safeLoadMore();
        }
      },
      { root: maxHeight ? viewportRef.current : null, rootMargin },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [error, hasMore, isBusy, maxHeight, rootMargin, safeLoadMore]);

  const handleViewportScroll = () => {
    const vp = viewportRef.current;
    if (!vp || !hasMore || isBusy || error) return;
    if (vp.scrollHeight - vp.scrollTop - vp.clientHeight <= 64) {
      void safeLoadMore();
    }
  };

  const inner = (
    <>
      <div className="ms-inf__content">{children}</div>
      <div ref={sentinelRef} className="ms-inf__sentinel" aria-hidden="true" />
      <div className="ms-inf__footer" aria-live="polite">
        {error ? (
          <>
            <span className="ms-inf__error">{error}</span>
            <button type="button" className="ms-inf__btn" onClick={() => void safeLoadMore()}>
              重新加载
            </button>
          </>
        ) : isBusy ? (
          <span>◌ {loadingText}</span>
        ) : hasMore ? (
          <button type="button" className="ms-inf__btn" onClick={() => void safeLoadMore()}>
            ↓ {loadMoreText}
          </button>
        ) : (
          <span>✓ {endText}</span>
        )}
        {typeof itemCount === 'number' ? (
          <span className="ms-inf__meta">
            {typeof totalCount === 'number'
              ? `已展示 ${itemCount} / ${totalCount} 项`
              : `已展示 ${itemCount} 项`}
          </span>
        ) : null}
      </div>
    </>
  );

  return (
    <div className={cx('ms-inf', maxHeight && 'ms-inf--framed', className)}>
      {maxHeight ? (
        <div
          ref={viewportRef}
          className="ms-inf__viewport"
          style={{ maxBlockSize: maxHeight }}
          onScroll={handleViewportScroll}
        >
          {inner}
        </div>
      ) : (
        inner
      )}
    </div>
  );
}

/* ============================================================================
 * SwipeAction —— 左/右滑动操作项（支持触屏 + 桌面指针水平滑动 + 橡皮筋吸附）
 * ============================================================================ */

export interface SwipeActionProps {
  readonly leftActions?: readonly SwipeActionItem[] | undefined;
  readonly rightActions?: readonly SwipeActionItem[] | undefined;
  readonly onAction?: ((key: string) => void) | undefined;
  readonly actionWidth?: number | undefined;
  readonly disabled?: boolean | undefined;
  readonly children: ReactNode;
  readonly className?: string | undefined;
}

export function SwipeAction({
  leftActions = [],
  rightActions = [],
  onAction,
  actionWidth = 76,
  disabled = false,
  children,
  className,
}: SwipeActionProps) {
  const leftWidth = leftActions.length * actionWidth;
  const rightWidth = rightActions.length * actionWidth;
  const [offset, setOffset] = useState(0);
  const [side, setSide] = useState<SwipeSide>('closed');
  const [dragging, setDragging] = useState(false);

  const startXRef = useRef<number | null>(null);
  const baseOffsetRef = useRef(0);
  const startTimeRef = useRef(0);

  const startSwipe = (clientX: number) => {
    if (disabled) return;
    startXRef.current = clientX;
    baseOffsetRef.current = offset;
    startTimeRef.current = Date.now();
    setDragging(true);
  };

  const moveSwipe = (clientX: number) => {
    if (!dragging || startXRef.current === null) return;
    const raw = baseOffsetRef.current + (clientX - startXRef.current);
    setOffset(clampSwipeOffset(raw, leftWidth, rightWidth));
  };

  const endSwipe = () => {
    if (!dragging) return;
    setDragging(false);
    const moved = Math.abs(offset - baseOffsetRef.current);
    if (moved < 4 && side !== 'closed') {
      setSide('closed');
      setOffset(0);
      startXRef.current = null;
      return;
    }
    const dt = Math.max(16, Date.now() - startTimeRef.current);
    const velocity = (offset - baseOffsetRef.current) / dt;
    const snapped = resolveSwipeSnap(offset, leftWidth, rightWidth, velocity);
    setSide(snapped.side);
    setOffset(snapped.targetOffset);
    startXRef.current = null;
  };

  const handleAction = (key: string) => {
    onAction?.(key);
    setSide('closed');
    setOffset(0);
  };

  return (
    <div
      className={cx('ms-swipe', className)}
      data-side={side}
      data-dragging={dragging ? '' : undefined}
      data-swipe-interactive=""
    >
      {leftActions.length > 0 ? (
        <div
          className="ms-swipe__tray ms-swipe__tray--left"
          style={{ inlineSize: `${leftWidth}px` }}
        >
          {leftActions.map((act) => (
            <button
              key={act.key}
              type="button"
              className={cx('ms-swipe__act', act.tone && `ms-swipe__act--${act.tone}`)}
              style={{ inlineSize: `${actionWidth}px` }}
              onClick={() => handleAction(act.key)}
            >
              {act.label}
            </button>
          ))}
        </div>
      ) : null}

      {rightActions.length > 0 ? (
        <div
          className="ms-swipe__tray ms-swipe__tray--right"
          style={{ inlineSize: `${rightWidth}px` }}
        >
          {rightActions.map((act) => (
            <button
              key={act.key}
              type="button"
              className={cx('ms-swipe__act', act.tone && `ms-swipe__act--${act.tone}`)}
              style={{ inlineSize: `${actionWidth}px` }}
              onClick={() => handleAction(act.key)}
            >
              {act.label}
            </button>
          ))}
        </div>
      ) : null}

      <div
        className="ms-swipe__content"
        style={{ transform: `translate3d(${offset}px, 0, 0)` }}
        onPointerDown={(e) => {
          if (e.button === 0) startSwipe(e.clientX);
        }}
        onPointerMove={(e) => moveSwipe(e.clientX)}
        onPointerUp={endSwipe}
        onPointerCancel={endSwipe}
        onPointerLeave={() => {
          if (dragging) endSwipe();
        }}
      >
        {children}
      </div>
    </div>
  );
}

/* ============================================================================
 * Masonry —— 智能响应式瀑布流（ResizeObserver + 最短列贪心均衡）
 * ============================================================================ */

export interface MasonryProps<T> {
  readonly items: readonly T[];
  readonly renderItem: (item: T, index: number) => ReactNode;
  readonly getKey?: ((item: T, index: number) => string | number) | undefined;
  readonly columns?: number | undefined;
  readonly minColumnWidth?: number | undefined;
  readonly maxColumns?: number | undefined;
  readonly gap?: number | undefined;
  readonly estimateHeight?: ((item: T, index: number) => number) | undefined;
  readonly className?: string | undefined;
}

export function Masonry<T>({
  items,
  renderItem,
  getKey,
  columns,
  minColumnWidth = 260,
  maxColumns = 4,
  gap = 16,
  estimateHeight,
  className,
}: MasonryProps<T>) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [measuredCols, setMeasuredCols] = useState(columns ?? 3);

  useEffect(() => {
    if (columns) {
      setMeasuredCols(columns);
      return;
    }
    const el = rootRef.current;
    if (!el) return;
    const sync = () => {
      const width = el.clientWidth || el.getBoundingClientRect().width || 900;
      setMeasuredCols(resolveResponsiveColumns(width, minColumnWidth, maxColumns));
    };
    sync();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, [columns, maxColumns, minColumnWidth]);

  const cols = useMemo(
    () => distributeMasonry(items, columns ?? measuredCols, estimateHeight),
    [columns, estimateHeight, items, measuredCols],
  );

  return (
    <div
      ref={rootRef}
      className={cx('ms-masonry', className)}
      style={{
        gridTemplateColumns: `repeat(${cols.length}, minmax(0, 1fr))`,
        gap: `${gap}px`,
      }}
    >
      {cols.map((col) => (
        <div key={col.index} className="ms-masonry__col" style={{ gap: `${gap}px` }}>
          {col.items.map(({ item, originalIndex }) => (
            <div
              key={getKey ? getKey(item, originalIndex) : originalIndex}
              className="ms-masonry__item"
            >
              {renderItem(item, originalIndex)}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

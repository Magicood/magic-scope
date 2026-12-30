import type { Placement, PlacementAlign, PlacementSide } from './placement';
import { resolvePlacement } from './placement';

/** 模态弹窗 / 抽屉通用蒙层风格。 */
export type ModalBackdrop = 'blur' | 'dim' | 'transparent' | 'none';

export interface FloatingRect {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

export interface ViewportSize {
  readonly width: number;
  readonly height: number;
}

export interface FloatingPositionOptions {
  /** 首选方位（12 向）。默认 `bottom-start`。 */
  readonly placement?: Placement | undefined;
  /** 主轴间距（px）。默认 `8`。 */
  readonly offset?: number | undefined;
  /** 距离视口四边的安全留白（px）。默认 `8`。 */
  readonly padding?: number | undefined;
  /** 触碰主轴视口边界时自动翻面。默认 `true`。 */
  readonly flip?: boolean | undefined;
  /** 触碰副轴视口边界时自动平移防溢出。默认 `true`。 */
  readonly shift?: boolean | undefined;
  /** 可选最大高度上限（px）。默认按剩余视口高度自动限高以允许内部滚动。 */
  readonly maxHeight?: number | undefined;
}

export interface ComputedFloatingPosition {
  readonly x: number;
  readonly y: number;
  readonly side: PlacementSide;
  readonly align: PlacementAlign;
  readonly maxHeight: number;
  readonly maxWidth: number;
  readonly flipped: boolean;
}

const OPPOSITE_SIDE: Record<PlacementSide, PlacementSide> = {
  top: 'bottom',
  bottom: 'top',
  left: 'right',
  right: 'left',
};

function placeCoords(
  anchor: FloatingRect,
  floating: { width: number; height: number },
  side: PlacementSide,
  align: PlacementAlign,
  offset: number,
): { x: number; y: number } {
  const anchorRight = anchor.left + anchor.width;
  const anchorBottom = anchor.top + anchor.height;

  let x = anchor.left;
  let y = anchorBottom + offset;

  if (side === 'top' || side === 'bottom') {
    y = side === 'bottom' ? anchorBottom + offset : anchor.top - floating.height - offset;
    if (align === 'center') x = anchor.left + (anchor.width - floating.width) / 2;
    else if (align === 'end') x = anchorRight - floating.width;
    else x = anchor.left;
  } else {
    x = side === 'right' ? anchorRight + offset : anchor.left - floating.width - offset;
    if (align === 'center') y = anchor.top + (anchor.height - floating.height) / 2;
    else if (align === 'end') y = anchorBottom - floating.height;
    else y = anchor.top;
  }
  return { x, y };
}

function availableAlongSide(
  anchor: FloatingRect,
  viewport: ViewportSize,
  side: PlacementSide,
  offset: number,
  padding: number,
): number {
  if (side === 'bottom') return viewport.height - (anchor.top + anchor.height) - offset - padding;
  if (side === 'top') return anchor.top - offset - padding;
  if (side === 'right') return viewport.width - (anchor.left + anchor.width) - offset - padding;
  return anchor.left - offset - padding;
}

/**
 * 100% 纯自研浮层视口防溢出碰撞定位引擎（Flip + Shift + Available-Space Clamp）。
 * - 主轴触碰边界：自动比较对侧可用空间并翻面（`bottom ↔ top`、`left ↔ right`）
 * - 副轴触碰边界：自动平移贴紧视口内侧安全边距，绝不裁切或撑出页面横向滚动条
 * - 高度/宽度溢出：按当前侧真实可用视口尺寸动态收敛 `maxHeight` / `maxWidth`，让内部平滑滚动
 */
export function computeFloatingPosition(
  anchor: FloatingRect,
  floating: { readonly width: number; readonly height: number },
  viewport: ViewportSize,
  options: FloatingPositionOptions = {},
): ComputedFloatingPosition {
  const { side: initialSide, align } = resolvePlacement(options.placement ?? 'bottom-start');
  const offset = options.offset ?? 8;
  const padding = options.padding ?? 8;
  const flip = options.flip ?? true;
  const shift = options.shift ?? true;

  let side = initialSide;
  let flipped = false;

  const isVertical = side === 'top' || side === 'bottom';
  const needed = isVertical ? floating.height : floating.width;
  const availInitial = availableAlongSide(anchor, viewport, side, offset, padding);

  if (flip && availInitial < needed) {
    const opposite = OPPOSITE_SIDE[side];
    const availOpposite = availableAlongSide(anchor, viewport, opposite, offset, padding);
    if (availOpposite > availInitial) {
      side = opposite;
      flipped = true;
    }
  }

  const maxWidth = Math.max(120, Math.floor(viewport.width - padding * 2));
  const rawAvailH =
    side === 'top' || side === 'bottom'
      ? availableAlongSide(anchor, viewport, side, offset, padding)
      : viewport.height - padding * 2;
  const unclampedMaxH = Math.max(120, Math.floor(rawAvailH));
  const maxHeight =
    options.maxHeight != null ? Math.min(options.maxHeight, unclampedMaxH) : unclampedMaxH;

  const effectiveW = Math.min(floating.width, maxWidth);
  const effectiveH = Math.min(floating.height, maxHeight);

  let { x, y } = placeCoords(
    anchor,
    { width: effectiveW, height: effectiveH },
    side,
    align,
    offset,
  );

  if (shift) {
    const minX = padding;
    const maxX = Math.max(padding, viewport.width - effectiveW - padding);
    const minY = padding;
    const maxY = Math.max(padding, viewport.height - effectiveH - padding);
    x = Math.min(Math.max(x, minX), maxX);
    y = Math.min(Math.max(y, minY), maxY);
  }

  return {
    x: Math.round(x),
    y: Math.round(y),
    side,
    align,
    maxHeight,
    maxWidth,
    flipped,
  };
}

export interface ObserveFloatingOptions extends FloatingPositionOptions {
  /** 可选同步更新自定义高度限制的目标内层滚动容器。 */
  readonly scrollContainer?: HTMLElement | null | undefined;
}

/**
 * 零依赖浮层跟随定位监听：把浮层固定在视口坐标系（配合 `[popover]` top-layer 彻底逃逸一切
 * `overflow: hidden / auto` 祖先裁剪），并在滚动、缩放、内容尺寸变动时实时执行防溢出碰撞修正。
 */
export function observeFloatingPosition(
  anchor: HTMLElement,
  floating: HTMLElement,
  options: ObserveFloatingOptions = {},
): () => void {
  if (typeof window === 'undefined') return () => {};

  let rafId = 0;

  const update = () => {
    rafId = 0;
    const anchorRect = anchor.getBoundingClientRect();
    // 清除上次临时 max-height 后再测自然尺寸，避免连续打开越缩越小
    const scrollTarget = options.scrollContainer ?? floating;
    const prevMaxH = scrollTarget.style.maxBlockSize;
    scrollTarget.style.maxBlockSize = '';
    const fRect = floating.getBoundingClientRect();
    scrollTarget.style.maxBlockSize = prevMaxH;

    const viewport: ViewportSize = {
      width: window.visualViewport?.width ?? window.innerWidth,
      height: window.visualViewport?.height ?? window.innerHeight,
    };
    const pos = computeFloatingPosition(
      {
        left: anchorRect.left,
        top: anchorRect.top,
        width: anchorRect.width,
        height: anchorRect.height,
      },
      {
        width: Math.max(fRect.width, floating.offsetWidth || 240),
        height: Math.max(fRect.height, floating.offsetHeight || 160),
      },
      viewport,
      options,
    );

    floating.style.position = 'fixed';
    floating.style.inset = 'auto';
    floating.style.margin = '0';
    floating.style.left = `${pos.x}px`;
    floating.style.top = `${pos.y}px`;
    floating.style.maxInlineSize = `${pos.maxWidth}px`;
    scrollTarget.style.maxBlockSize = `${pos.maxHeight}px`;
    floating.dataset.msSide = pos.side;
    floating.dataset.msAlign = pos.align;
  };

  const schedule = () => {
    if (!rafId) rafId = window.requestAnimationFrame(update);
  };

  update();
  window.addEventListener('resize', schedule, { passive: true });
  window.addEventListener('scroll', schedule, { capture: true, passive: true });
  window.visualViewport?.addEventListener('resize', schedule);
  window.visualViewport?.addEventListener('scroll', schedule);

  let ro: ResizeObserver | undefined;
  if (typeof ResizeObserver !== 'undefined') {
    ro = new ResizeObserver(schedule);
    ro.observe(anchor);
    ro.observe(floating);
  }

  return () => {
    if (rafId) window.cancelAnimationFrame(rafId);
    window.removeEventListener('resize', schedule);
    window.removeEventListener('scroll', schedule, true);
    window.visualViewport?.removeEventListener('resize', schedule);
    window.visualViewport?.removeEventListener('scroll', schedule);
    ro?.disconnect();
  };
}

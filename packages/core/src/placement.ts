/**
 * 12 向浮层定位解析(Tooltip / Popover / HoverCard / Dropdown 共享)。
 * 把语义 placement 映射为合法的 CSS Anchor Positioning `position-area` + data-ms-side/align。
 * 注意:跨轴全跨用 `span-all`(绝不用非法的裸 `span-inline`/`span-block`)。
 */
export type PlacementSide = 'top' | 'bottom' | 'left' | 'right';
export type PlacementAlign = 'center' | 'start' | 'end';
export type Placement =
  | 'top'
  | 'top-start'
  | 'top-end'
  | 'bottom'
  | 'bottom-start'
  | 'bottom-end'
  | 'left'
  | 'left-start'
  | 'left-end'
  | 'right'
  | 'right-start'
  | 'right-end';

export interface ResolvedPlacement {
  readonly side: PlacementSide;
  readonly align: PlacementAlign;
  readonly positionArea: string;
}

const AREA_MAP: Record<Placement, string> = {
  top: 'block-start span-all',
  'top-start': 'block-start span-inline-end',
  'top-end': 'block-start span-inline-start',
  bottom: 'block-end span-all',
  'bottom-start': 'block-end span-inline-end',
  'bottom-end': 'block-end span-inline-start',
  left: 'inline-start span-all',
  'left-start': 'inline-start span-block-end',
  'left-end': 'inline-start span-block-start',
  right: 'inline-end span-all',
  'right-start': 'inline-end span-block-end',
  'right-end': 'inline-end span-block-start',
};

export function resolvePlacement(placement: Placement = 'bottom'): ResolvedPlacement {
  const [rawSide, rawAlign] = placement.split('-') as [PlacementSide, PlacementAlign | undefined];
  return {
    side: rawSide,
    align: rawAlign ?? 'center',
    positionArea: AREA_MAP[placement],
  };
}

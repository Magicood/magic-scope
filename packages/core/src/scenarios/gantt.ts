import { clamp } from '../util';

/**
 * GanttTimeline 纯自研排期与里程碑时间轴引擎：
 * 日/周缩放坐标投影 + 拖拽平移与边界缩放排期计算 + 依赖折线路径生成。
 */

export type GanttZoomScale = 'day' | 'week';

export interface GanttTask {
  readonly id: string;
  readonly title: string;
  readonly group: string;
  /** 相对项目第 0 天的起始偏移天数（整数，从 0 开始）。 */
  readonly startDay: number;
  /** 持续天数（>= 1）。 */
  readonly durationDays: number;
  /** 完成进度 0..100。 */
  readonly progress: number;
  readonly tone?: 'primary' | 'accent' | 'info' | 'success' | 'warning' | 'danger' | undefined;
  readonly dependsOn?: ReadonlyArray<string> | undefined;
}

export interface GanttBarBox {
  readonly task: GanttTask;
  readonly rowIndex: number;
  readonly leftPx: number;
  readonly widthPx: number;
  readonly centerY: number;
}

export const GANTT_ROW_HEIGHT = 42;

export function getDayWidthPx(scale: GanttZoomScale): number {
  return scale === 'day' ? 38 : 22;
}

/** 计算所有任务条在时间轴上的精确像素位置与总画布尺寸。 */
export function computeGanttLayout(
  tasks: ReadonlyArray<GanttTask>,
  scale: GanttZoomScale,
  totalDays = 28,
): {
  dayWidth: number;
  totalWidth: number;
  totalHeight: number;
  bars: GanttBarBox[];
} {
  const dayWidth = getDayWidthPx(scale);
  const maxEnd = tasks.reduce(
    (acc, t) => Math.max(acc, t.startDay + t.durationDays + 3),
    totalDays,
  );
  const bars: GanttBarBox[] = tasks.map((task, idx) => ({
    task,
    rowIndex: idx,
    leftPx: task.startDay * dayWidth,
    widthPx: Math.max(dayWidth, task.durationDays * dayWidth),
    centerY: idx * GANTT_ROW_HEIGHT + GANTT_ROW_HEIGHT / 2,
  }));
  return {
    dayWidth,
    totalWidth: maxEnd * dayWidth,
    totalHeight: Math.max(1, tasks.length) * GANTT_ROW_HEIGHT,
    bars,
  };
}

/** 平移或调整任务时长（保证不小于第 0 天且时长至少 1 天）。 */
export function rescheduleGanttTask(
  tasks: ReadonlyArray<GanttTask>,
  taskId: string,
  mode: 'move' | 'resize-start' | 'resize-end',
  deltaDays: number,
): GanttTask[] {
  return tasks.map((t) => {
    if (t.id !== taskId) return t;
    if (mode === 'move') {
      return { ...t, startDay: Math.max(0, t.startDay + deltaDays) };
    }
    if (mode === 'resize-end') {
      return { ...t, durationDays: Math.max(1, t.durationDays + deltaDays) };
    }
    const maxShift = t.durationDays - 1;
    const clamped = clamp(deltaDays, -t.startDay, maxShift);
    return {
      ...t,
      startDay: t.startDay + clamped,
      durationDays: t.durationDays - clamped,
    };
  });
}

/** 计算前置任务尾部 → 后继任务首部的正交圆角 SVG 依赖连线。 */
export function computeDependencyPath(from: GanttBarBox, to: GanttBarBox): string {
  const x1 = from.leftPx + from.widthPx;
  const y1 = from.centerY;
  const x2 = to.leftPx;
  const y2 = to.centerY;
  const midX = x2 >= x1 + 18 ? (x1 + x2) / 2 : x1 + 14;
  if (x2 >= x1 + 18) {
    return `M ${x1} ${y1} L ${midX} ${y1} L ${midX} ${y2} L ${x2} ${y2}`;
  }
  const midY = (y1 + y2) / 2;
  return `M ${x1} ${y1} L ${x1 + 14} ${y1} L ${x1 + 14} ${midY} L ${x2 - 14} ${midY} L ${x2 - 14} ${y2} L ${x2} ${y2}`;
}

export function formatOffsetDate(baseIsoDate: string, offsetDays: number): string {
  const base = new Date(`${baseIsoDate}T00:00:00Z`);
  base.setUTCDate(base.getUTCDate() + offsetDays);
  const m = String(base.getUTCMonth() + 1).padStart(2, '0');
  const d = String(base.getUTCDate()).padStart(2, '0');
  return `${m}/${d}`;
}

/**
 * 日历排程调度引擎（纯自研） —— 支持周视图时间轴、时间重叠自动分列算法（零遮挡）、
 * 跨日平移、时长伸缩与新建/删除事件。
 */

export type SchedulerTone = 'primary' | 'accent' | 'success' | 'warning' | 'info' | 'danger';

export interface CalendarEventItem {
  readonly id: string;
  readonly title: string;
  /** 0 = 周一 .. 6 = 周日 */
  readonly dayIndex: number;
  /** 当天起始分钟（如 9:30 = 570） */
  readonly startMinute: number;
  /** 持续分钟数（最小 30 分钟） */
  readonly durationMinutes: number;
  readonly tone?: SchedulerTone;
  readonly location?: string;
}

export interface PositionedCalendarEvent {
  readonly event: CalendarEventItem;
  /** 在当前重叠簇中的列号（0-based） */
  readonly lane: number;
  /** 当前重叠簇总列数（用于计算 100% / laneCount 宽度避免重叠） */
  readonly laneCount: number;
  /** 距离起始小时的顶部偏移百分比（0..100） */
  readonly topPct: number;
  /** 高度百分比（0..100） */
  readonly heightPct: number;
}

export function formatMinutesLabel(minutes: number): string {
  const clamped = Math.max(0, Math.min(24 * 60, Math.round(minutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * 扫描线分簇 + 贪心分泳道算法：
 * 将同一天相互重叠的日程分配到互不冲突的水平列中，确保同一时间段内卡片永不遮挡。
 */
export function layoutDayEvents(
  events: ReadonlyArray<CalendarEventItem>,
  startHour = 8,
  endHour = 20,
): PositionedCalendarEvent[] {
  const totalMinutes = Math.max(60, (endHour - startHour) * 60);
  const startMin = startHour * 60;
  const sorted = [...events].sort((a, b) =>
    a.startMinute !== b.startMinute
      ? a.startMinute - b.startMinute
      : b.durationMinutes - a.durationMinutes,
  );

  // 先分成彼此时间相连的重叠簇
  const clusters: CalendarEventItem[][] = [];
  let current: CalendarEventItem[] = [];
  let clusterEnd = -1;

  for (const ev of sorted) {
    const evEnd = ev.startMinute + Math.max(30, ev.durationMinutes);
    if (current.length === 0 || ev.startMinute < clusterEnd) {
      current.push(ev);
      clusterEnd = Math.max(clusterEnd, evEnd);
    } else {
      clusters.push(current);
      current = [ev];
      clusterEnd = evEnd;
    }
  }
  if (current.length > 0) clusters.push(current);

  const output: PositionedCalendarEvent[] = [];

  for (const cluster of clusters) {
    const laneEnds: number[] = [];
    const assigned: Array<{ ev: CalendarEventItem; lane: number }> = [];

    for (const ev of cluster) {
      const evEnd = ev.startMinute + Math.max(30, ev.durationMinutes);
      let lane = laneEnds.findIndex((end) => end <= ev.startMinute);
      if (lane === -1) {
        lane = laneEnds.length;
        laneEnds.push(evEnd);
      } else {
        laneEnds[lane] = evEnd;
      }
      assigned.push({ ev, lane });
    }

    const laneCount = Math.max(1, laneEnds.length);
    for (const { ev, lane } of assigned) {
      const clampedStart = Math.max(startMin, ev.startMinute);
      const clampedEnd = Math.min(endHour * 60, ev.startMinute + Math.max(30, ev.durationMinutes));
      const topPct = ((clampedStart - startMin) / totalMinutes) * 100;
      const heightPct = Math.max(4, ((clampedEnd - clampedStart) / totalMinutes) * 100);
      output.push({ event: ev, lane, laneCount, topPct, heightPct });
    }
  }

  return output;
}

export function clampScheduledEvent(
  ev: CalendarEventItem,
  daysCount = 5,
  startHour = 8,
  endHour = 20,
): CalendarEventItem {
  const minStart = startHour * 60;
  const maxEnd = endHour * 60;
  const duration = Math.max(
    30,
    Math.min(maxEnd - minStart, Math.round(ev.durationMinutes / 15) * 15),
  );
  const startMinute = Math.max(
    minStart,
    Math.min(maxEnd - duration, Math.round(ev.startMinute / 15) * 15),
  );
  const dayIndex = Math.max(0, Math.min(daysCount - 1, Math.round(ev.dayIndex)));
  return { ...ev, dayIndex, startMinute, durationMinutes: duration };
}

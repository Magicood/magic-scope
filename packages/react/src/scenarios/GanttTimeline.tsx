import {
  computeDependencyPath,
  computeGanttLayout,
  formatOffsetDate,
  GANTT_ROW_HEIGHT,
  type GanttTask,
  type GanttZoomScale,
  rescheduleGanttTask,
} from '@magic-scope/core';
import { type PointerEvent as ReactPointerEvent, useMemo, useState } from 'react';

export interface GanttTimelineProps {
  initialTasks: ReadonlyArray<GanttTask>;
  baseDate?: string;
  todayOffset?: number;
  onChange?: (tasks: GanttTask[]) => void;
  className?: string;
}

export function GanttTimeline({
  initialTasks,
  baseDate = '2026-12-28',
  todayOffset = 5,
  onChange,
  className,
}: GanttTimelineProps) {
  const [tasks, setTasks] = useState<GanttTask[]>(() => [...initialTasks]);
  const [scale, setScale] = useState<GanttZoomScale>('day');

  const layout = useMemo(() => computeGanttLayout(tasks, scale, 24), [tasks, scale]);
  const barById = useMemo(() => new Map(layout.bars.map((b) => [b.task.id, b])), [layout.bars]);
  const dayColumns = Math.ceil(layout.totalWidth / layout.dayWidth);

  const startDrag = (
    taskId: string,
    mode: 'move' | 'resize-start' | 'resize-end',
    e: ReactPointerEvent<HTMLElement>,
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const snapshot = tasks;
    const dw = layout.dayWidth;

    const onMove = (ev: PointerEvent) => {
      const deltaDays = Math.round((ev.clientX - startX) / dw);
      const next = rescheduleGanttTask(snapshot, taskId, mode, deltaDays);
      setTasks(next);
      onChange?.(next);
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const dayList = useMemo(
    () =>
      Array.from({ length: dayColumns }, (_, d) => ({
        day: d,
        label: formatOffsetDate(baseDate, d),
      })),
    [dayColumns, baseDate],
  );

  return (
    <section className={['ms-gantt', className].filter(Boolean).join(' ')}>
      <div className="ms-gantt__bar">
        <span className="ms-browser-sub">
          拖动任务条即可调整起止排期，拖动左右边缘可伸缩工期，自动重算前置依赖折线
        </span>
        <div className="ms-gantt__controls">
          <button
            type="button"
            className="ms-gantt__btn"
            data-active={scale === 'day' ? '' : undefined}
            onClick={() => setScale('day')}
          >
            日视图
          </button>
          <button
            type="button"
            className="ms-gantt__btn"
            data-active={scale === 'week' ? '' : undefined}
            onClick={() => setScale('week')}
          >
            紧凑周视图
          </button>
        </div>
      </div>

      <div className="ms-gantt__body">
        <div className="ms-gantt__sidebar">
          <div className="ms-gantt__side-head">任务与里程碑</div>
          {tasks.map((t) => (
            <div key={t.id} className="ms-gantt__side-row">
              <span className="ms-gantt__task-name">{t.title}</span>
              <span className="ms-gantt__task-meta">
                {t.group} · {t.durationDays}天 · {t.progress}%
              </span>
            </div>
          ))}
        </div>

        <div className="ms-gantt__scroll">
          <div className="ms-gantt__timeline-head" style={{ inlineSize: `${layout.totalWidth}px` }}>
            {dayList.map((d) => (
              <div
                key={d.day}
                className="ms-gantt__day-cell"
                style={{ inlineSize: `${layout.dayWidth}px` }}
              >
                {scale === 'day' || d.day % 2 === 0 ? d.label : ''}
              </div>
            ))}
          </div>

          <div
            className="ms-gantt__grid"
            style={{
              inlineSize: `${layout.totalWidth}px`,
              blockSize: `${layout.totalHeight}px`,
              backgroundSize: `${layout.dayWidth}px 100%`,
            }}
          >
            <div
              className="ms-gantt__today"
              style={{ insetInlineStart: `${todayOffset * layout.dayWidth}px` }}
              aria-hidden="true"
            />

            <svg
              className="ms-gantt__deps"
              width={layout.totalWidth}
              height={layout.totalHeight}
              aria-hidden="true"
            >
              {layout.bars.flatMap((bar) =>
                (bar.task.dependsOn ?? []).map((depId) => {
                  const prev = barById.get(depId);
                  if (!prev) return null;
                  return (
                    <path
                      key={`${depId}->${bar.task.id}`}
                      d={computeDependencyPath(prev, bar)}
                      className="ms-gantt__dep-path"
                    />
                  );
                }),
              )}
            </svg>

            {layout.bars.map((bar) => (
              <div
                key={bar.task.id}
                className={['ms-gantt__task-bar', bar.task.tone && `ms-tone-${bar.task.tone}`]
                  .filter(Boolean)
                  .join(' ')}
                style={{
                  insetBlockStart: `${bar.rowIndex * GANTT_ROW_HEIGHT + 8}px`,
                  insetInlineStart: `${bar.leftPx}px`,
                  inlineSize: `${bar.widthPx}px`,
                }}
                onPointerDown={(e) => startDrag(bar.task.id, 'move', e)}
              >
                <div
                  className="ms-gantt__task-progress"
                  style={{ inlineSize: `${bar.task.progress}%` }}
                />
                <span className="ms-gantt__task-label">
                  {bar.task.title} ({bar.task.progress}%)
                </span>
                <div
                  className="ms-gantt__handle ms-gantt__handle--start"
                  aria-hidden="true"
                  onPointerDown={(e) => startDrag(bar.task.id, 'resize-start', e)}
                />
                <div
                  className="ms-gantt__handle ms-gantt__handle--end"
                  aria-hidden="true"
                  onPointerDown={(e) => startDrag(bar.task.id, 'resize-end', e)}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

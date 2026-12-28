import {
  type CalendarEventItem,
  clampScheduledEvent,
  formatMinutesLabel,
  layoutDayEvents,
  type SchedulerTone,
} from '@magic-scope/core';
import { useMemo, useState } from 'react';

const DAYS = ['周一', '周二', '周三', '周四', '周五'] as const;
const TONES: ReadonlyArray<SchedulerTone> = ['primary', 'accent', 'success', 'warning'];

const DEFAULT_EVENTS: ReadonlyArray<CalendarEventItem> = [
  {
    id: 'cal-1',
    title: '极光架构设计评审',
    dayIndex: 0,
    startMinute: 9 * 60,
    durationMinutes: 90,
    tone: 'primary',
  },
  {
    id: 'cal-2',
    title: '三框架对齐走查（并发重叠）',
    dayIndex: 0,
    startMinute: 9 * 60 + 30,
    durationMinutes: 60,
    tone: 'accent',
  },
  {
    id: 'cal-3',
    title: 'MCP 工具链协议压测',
    dayIndex: 1,
    startMinute: 11 * 60,
    durationMinutes: 90,
    tone: 'success',
  },
  {
    id: 'cal-4',
    title: '服务端十万级网格调优',
    dayIndex: 2,
    startMinute: 14 * 60,
    durationMinutes: 120,
    tone: 'warning',
  },
  {
    id: 'cal-5',
    title: '分片秒传联调验收',
    dayIndex: 3,
    startMinute: 10 * 60,
    durationMinutes: 90,
    tone: 'primary',
  },
  {
    id: 'cal-6',
    title: '发布前几何零重叠回归',
    dayIndex: 4,
    startMinute: 15 * 60,
    durationMinutes: 90,
    tone: 'success',
  },
];

export interface CalendarSchedulerProps {
  initialEvents?: ReadonlyArray<CalendarEventItem>;
  startHour?: number;
  endHour?: number;
  onChange?: (events: CalendarEventItem[]) => void;
}

/** 周视图时间轴日程调度器：点击任意空白时段快速新建，内置扫描线重叠分列防遮挡。 */
export function CalendarScheduler({
  initialEvents = DEFAULT_EVENTS,
  startHour = 8,
  endHour = 18,
  onChange,
}: CalendarSchedulerProps) {
  const [events, setEvents] = useState<CalendarEventItem[]>(() => [...initialEvents]);
  const hours = useMemo(
    () => Array.from({ length: endHour - startHour }, (_, i) => startHour + i),
    [endHour, startHour],
  );

  const commit = (updater: (prev: CalendarEventItem[]) => CalendarEventItem[]) => {
    setEvents((prev) => {
      const next = updater(prev);
      onChange?.(next);
      return next;
    });
  };

  const addAtSlot = (dayIndex: number, hour: number) => {
    commit((prev) => [
      ...prev,
      clampScheduledEvent(
        {
          id: `cal-${Date.now()}-${prev.length}`,
          title: `新建排程 #${prev.length + 1}`,
          dayIndex,
          startMinute: hour * 60,
          durationMinutes: 60,
          tone: TONES[prev.length % TONES.length] ?? 'primary',
        },
        DAYS.length,
        startHour,
        endHour,
      ),
    ]);
  };

  const shiftEvent = (id: string, dayDelta: number, durationDelta: number) => {
    commit((prev) =>
      prev.map((ev) =>
        ev.id === id
          ? clampScheduledEvent(
              {
                ...ev,
                dayIndex: ev.dayIndex + dayDelta,
                durationMinutes: ev.durationMinutes + durationDelta,
              },
              DAYS.length,
              startHour,
              endHour,
            )
          : ev,
      ),
    );
  };

  const removeEvent = (id: string) => {
    commit((prev) => prev.filter((ev) => ev.id !== id));
  };

  return (
    <section className="ms-scheduler">
      <div className="ms-scheduler__bar">
        <div>
          <h3 className="ms-browser-title">周视图时间轴日程调度器（CalendarScheduler）</h3>
          <p className="ms-browser-sub">
            共 {events.length} 项排程 · 扫描线自动分列保证并发日程零重叠 · 点击任意时间格新建
          </p>
        </div>
        <div className="ms-scheduler__actions">
          <button
            type="button"
            className="ms-scheduler__btn ms-scheduler__btn--primary"
            onClick={() => addAtSlot(0, 9)}
          >
            + 制造周一 09:00 并发日程
          </button>
          <button
            type="button"
            className="ms-scheduler__btn"
            onClick={() => commit(() => [...initialEvents])}
          >
            重置示例
          </button>
        </div>
      </div>

      <div className="ms-scheduler__scroll">
        <div className="ms-scheduler__grid">
          <div className="ms-scheduler__head-cell">时段</div>
          {DAYS.map((day) => (
            <div key={day} className="ms-scheduler__head-cell">
              {day}
            </div>
          ))}

          <div className="ms-scheduler__gutter">
            {hours.map((h) => (
              <div key={h} className="ms-scheduler__hour-label">
                {String(h).padStart(2, '0')}:00
              </div>
            ))}
          </div>

          {DAYS.map((day, dayIdx) => {
            const positioned = layoutDayEvents(
              events.filter((e) => e.dayIndex === dayIdx),
              startHour,
              endHour,
            );
            return (
              <div key={day} className="ms-scheduler__day-col">
                {hours.map((h) => (
                  <button
                    key={`${day}-${h}`}
                    type="button"
                    className="ms-scheduler__slot-btn"
                    aria-label={`在${day} ${h}:00 新建日程`}
                    onClick={() => addAtSlot(dayIdx, h)}
                  >
                    +
                  </button>
                ))}
                {positioned.map((pos) => {
                  const widthPct = 100 / pos.laneCount;
                  const leftPct = pos.lane * widthPct;
                  return (
                    <article
                      key={pos.event.id}
                      className="ms-scheduler__event"
                      data-tone={pos.event.tone ?? 'primary'}
                      style={{
                        insetBlockStart: `${pos.topPct}%`,
                        blockSize: `${pos.heightPct}%`,
                        insetInlineStart: `calc(${leftPct}% + 2px)`,
                        inlineSize: `calc(${widthPct}% - 4px)`,
                      }}
                    >
                      <div className="ms-scheduler__event-title">{pos.event.title}</div>
                      <div className="ms-scheduler__event-time">
                        {formatMinutesLabel(pos.event.startMinute)}–
                        {formatMinutesLabel(pos.event.startMinute + pos.event.durationMinutes)}
                      </div>
                      <div className="ms-scheduler__event-ops">
                        <button
                          type="button"
                          className="ms-scheduler__mini-op"
                          title="移至前一天"
                          onClick={() => shiftEvent(pos.event.id, -1, 0)}
                        >
                          ←
                        </button>
                        <button
                          type="button"
                          className="ms-scheduler__mini-op"
                          title="移至后一天"
                          onClick={() => shiftEvent(pos.event.id, 1, 0)}
                        >
                          →
                        </button>
                        <button
                          type="button"
                          className="ms-scheduler__mini-op"
                          title="延长 30 分钟"
                          onClick={() => shiftEvent(pos.event.id, 0, 30)}
                        >
                          +30m
                        </button>
                        <button
                          type="button"
                          className="ms-scheduler__mini-op"
                          title="删除日程"
                          onClick={() => removeEvent(pos.event.id)}
                        >
                          ×
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

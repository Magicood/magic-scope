import { describe, expect, it } from 'vitest';
import {
  appendChatMessage,
  clampSwipeOffset,
  computePullResistance,
  countActiveFilters,
  countOrgNodes,
  countUnreadNotifications,
  distributeMasonry,
  filterNotifications,
  flattenOrgNodes,
  getActiveFilterTags,
  markAllNotificationsRead,
  markNotificationRead,
  removeNotification,
  resolveResponsiveColumns,
  resolveSwipeSnap,
  toggleOrgNodeCollapse,
} from './index';

describe('Feed Mechanics core engines', () => {
  it('PullToRefresh 阻尼曲线在超过阈值后进入 ready 状态且不会超过 maxPull', () => {
    expect(computePullResistance(0)).toEqual({ distance: 0, progress: 0, state: 'idle' });
    const mid = computePullResistance(40, 68, 128);
    expect(mid.state).toBe('pulling');
    expect(mid.distance).toBeGreaterThan(0);
    expect(mid.distance).toBeLessThan(68);
    const ready = computePullResistance(220, 68, 128);
    expect(ready.state).toBe('ready');
    expect(ready.progress).toBe(1);
    expect(ready.distance).toBeLessThanOrEqual(128);
  });

  it('SwipeAction 位移阻尼与吸附判定覆盖左滑、右滑与回弹关闭', () => {
    expect(clampSwipeOffset(-80, 0, 140)).toBe(-80);
    expect(clampSwipeOffset(-220, 0, 140)).toBe(-160);
    expect(resolveSwipeSnap(-90, 0, 140)).toEqual({ side: 'right', targetOffset: -140 });
    expect(resolveSwipeSnap(-20, 0, 140)).toEqual({ side: 'closed', targetOffset: 0 });
    expect(resolveSwipeSnap(75, 120, 0)).toEqual({ side: 'left', targetOffset: 120 });
  });

  it('Masonry 最短列贪心算法使各列高度保持均衡', () => {
    expect(resolveResponsiveColumns(1080, 260, 4)).toBe(4);
    expect(resolveResponsiveColumns(560, 260, 4)).toBe(2);
    const items = [300, 100, 100, 120, 140, 110];
    const cols = distributeMasonry(items, 3, (h) => h);
    expect(cols).toHaveLength(3);
    const heights = cols.map((c) => c.estimatedHeight);
    expect(Math.max(...heights) - Math.min(...heights)).toBeLessThanOrEqual(120);
  });
});

describe('Composite Widgets core engines', () => {
  it('NotificationCenter 支持未读统计、分类筛选、单条已读、全部已读与删除', () => {
    const items = [
      { id: '1', title: 'A', message: 'm1', category: 'alert' as const, time: 'now', read: false },
      { id: '2', title: 'B', message: 'm2', category: 'system' as const, time: 'now', read: true },
    ];
    expect(countUnreadNotifications(items)).toBe(1);
    expect(filterNotifications(items, 'unread')).toHaveLength(1);
    expect(filterNotifications(items, 'alert')).toHaveLength(1);
    expect(countUnreadNotifications(markNotificationRead(items, '1'))).toBe(0);
    expect(countUnreadNotifications(markAllNotificationsRead(items))).toBe(0);
    expect(removeNotification(items, '1')).toHaveLength(1);
  });

  it('ChatThread / ProFilterBar / OrgChart 状态辅助函数正确计算', () => {
    const msgs = appendChatMessage([], {
      id: 'm1',
      role: 'user',
      author: 'u',
      content: 'hi',
      time: 'now',
    });
    expect(msgs).toHaveLength(1);

    const fields = [
      {
        key: 'env',
        label: '环境',
        type: 'select' as const,
        options: [
          { value: 'all', label: '全部' },
          { value: 'prod', label: '生产' },
        ],
      },
    ];
    expect(countActiveFilters('gateway', { env: 'prod' })).toBe(2);
    expect(getActiveFilterTags('gateway', { env: 'prod' }, fields)).toHaveLength(2);

    const root = {
      id: 'r',
      name: 'Root',
      title: 'VP',
      children: [{ id: 'c1', name: 'Child', title: 'Lead' }],
    };
    expect(countOrgNodes(root)).toBe(2);
    expect(flattenOrgNodes(root)).toHaveLength(2);
    const toggled = toggleOrgNodeCollapse(new Set(), 'r');
    expect(toggled.has('r')).toBe(true);
    expect(toggleOrgNodeCollapse(toggled, 'r').has('r')).toBe(false);
  });
});

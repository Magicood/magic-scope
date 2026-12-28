import { List } from '@magic-scope/react';
import { useState } from 'react';

export const meta = {
  title: '内置左右滑动操作项（Swipe）',
  description:
    '在基础 List.Item 上直接传 leftActions / rightActions 与 onSwipeAction，即可实现移动端与桌面端通用的滑动处置操作栏。',
  order: 5,
};

export default function SwipeActionsListDemo() {
  const [rows, setRows] = useState([
    {
      id: 'r1',
      text: '告警 #101 · 亚太边缘延迟波动（← 左滑静默/删除，右滑置顶 →）',
      pinned: false,
    },
    { id: 'r2', text: '发布单 #204 · 极光设计系统 v0.4.0 变更确认', pinned: true },
  ]);

  return (
    <div style={{ inlineSize: 'min(480px, 100%)' }}>
      <List marker="none" spacing="sm">
        {rows.map((row) => (
          <List.Item
            key={row.id}
            leftActions={[{ key: 'pin', label: row.pinned ? '取消置顶' : '置顶', tone: 'primary' }]}
            rightActions={[
              { key: 'mute', label: '静默', tone: 'warning' },
              { key: 'delete', label: '删除', tone: 'danger' },
            ]}
            onSwipeAction={(key) => {
              if (key === 'delete') {
                setRows((prev) => prev.filter((x) => x.id !== row.id));
              } else if (key === 'pin') {
                setRows((prev) =>
                  prev.map((x) => (x.id === row.id ? { ...x, pinned: !x.pinned } : x)),
                );
              }
            }}
          >
            <span>
              {row.pinned ? '📌 ' : ''}
              {row.text}
            </span>
          </List.Item>
        ))}
      </List>
    </div>
  );
}

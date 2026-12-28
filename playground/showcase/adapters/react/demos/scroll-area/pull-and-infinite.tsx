import { ScrollArea } from '@magic-scope/react';
import { useState } from 'react';

export const meta = {
  title: '内置下拉刷新与上拉加载更多',
  description:
    '在基础 ScrollArea 上直接传入 onRefresh 与 hasMore / onLoadMore，即可原生具备阻尼下拉刷新与滚动触底自动加载。',
  order: 5,
};

export default function PullAndInfiniteDemo() {
  const [items, setItems] = useState([
    '事件 #01 · 边缘节点延迟 12ms',
    '事件 #02 · OKLCH 28 套主题已就绪',
    '事件 #03 · 虚拟表格引擎 60fps 运行中',
    '事件 #04 · 向下拖拽可刷新，滚到底部自动加载',
  ]);
  const [loadingMore, setLoadingMore] = useState(false);

  return (
    <ScrollArea
      style={{
        blockSize: '230px',
        inlineSize: 'min(420px, 100%)',
        border: '1px solid var(--ms-color-border)',
        borderRadius: 'var(--ms-radius-md)',
      }}
      refreshHint="向下拖拽或点右侧刷新"
      onRefresh={async () => {
        await new Promise((r) => setTimeout(r, 360));
        setItems((prev) => [`最新同步 · ${new Date().toLocaleTimeString()}`, ...prev]);
      }}
      hasMore={items.length < 12}
      loadingMore={loadingMore}
      onLoadMore={async () => {
        setLoadingMore(true);
        await new Promise((r) => setTimeout(r, 360));
        setItems((prev) => [
          ...prev,
          `历史记录 #${prev.length + 1}`,
          `历史记录 #${prev.length + 2}`,
        ]);
        setLoadingMore(false);
      }}
    >
      <div style={{ display: 'grid', gap: '0.5rem', padding: '0.75rem' }}>
        {items.map((text) => (
          <div
            key={text}
            style={{
              padding: '0.55rem 0.7rem',
              borderRadius: 'var(--ms-radius-sm)',
              border: '1px solid var(--ms-color-border)',
              background: 'var(--ms-color-surface-sunken)',
              fontSize: '0.84rem',
            }}
          >
            {text}
          </div>
        ))}
      </div>
    </ScrollArea>
  );
}

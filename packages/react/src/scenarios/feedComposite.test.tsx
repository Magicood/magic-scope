// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  ChatThread,
  InfiniteScroll,
  Masonry,
  NotificationCenter,
  OrgChart,
  ProFilterBar,
  PullToRefresh,
  SwipeAction,
} from './index';

describe('Feed Mechanics & Composite Modules (React)', () => {
  it('PullToRefresh 支持点击触发与指针下拉刷新', async () => {
    const onRefresh = vi.fn();
    render(
      <PullToRefresh onRefresh={onRefresh}>
        <div>列表项 A</div>
      </PullToRefresh>,
    );
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /立即刷新/ }));
    });
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it('InfiniteScroll 渲染加载更多与错误重试按钮', async () => {
    const onLoadMore = vi.fn();
    const { rerender } = render(
      <InfiniteScroll hasMore itemCount={4} totalCount={12} onLoadMore={onLoadMore}>
        <div>Row 1</div>
      </InfiniteScroll>,
    );
    expect(screen.getByText('已展示 4 / 12 项')).toBeInTheDocument();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /加载更多/ }));
    });
    expect(onLoadMore).toHaveBeenCalledTimes(1);

    rerender(
      <InfiniteScroll hasMore error="网络超时" onLoadMore={onLoadMore}>
        <div>Row 1</div>
      </InfiniteScroll>,
    );
    expect(screen.getByText('网络超时')).toBeInTheDocument();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: '重新加载' }));
    });
    expect(onLoadMore).toHaveBeenCalledTimes(2);
  });

  it('SwipeAction 点击左右操作按钮触发对应回调', () => {
    const onAction = vi.fn();
    render(
      <SwipeAction
        leftActions={[{ key: 'fav', label: '收藏', tone: 'primary' }]}
        rightActions={[{ key: 'del', label: '删除', tone: 'danger' }]}
        onAction={onAction}
      >
        <div>告警条目</div>
      </SwipeAction>,
    );
    fireEvent.click(screen.getByRole('button', { name: '删除' }));
    expect(onAction).toHaveBeenCalledWith('del');
  });

  it('Masonry 按指定列数均衡渲染全部卡片', () => {
    const items = ['A', 'B', 'C', 'D', 'E'];
    const { container } = render(
      <Masonry items={items} columns={3} renderItem={(item) => <div>卡片 {item}</div>} />,
    );
    expect(container.querySelectorAll('.ms-masonry__col')).toHaveLength(3);
    expect(screen.getByText('卡片 E')).toBeInTheDocument();
  });

  it('NotificationCenter 支持分类筛选、单条已读与全部已读', () => {
    const onMarkRead = vi.fn();
    const onMarkAllRead = vi.fn();
    render(
      <NotificationCenter
        items={[
          {
            id: 'n1',
            title: '节点告警',
            message: 'P99 > 200ms',
            category: 'alert',
            time: '刚刚',
            read: false,
            tone: 'danger',
          },
          {
            id: 'n2',
            title: '发布成功',
            message: 'v4.2 已上线',
            category: 'system',
            time: '10m',
            read: true,
            tone: 'success',
          },
        ]}
        onMarkRead={onMarkRead}
        onMarkAllRead={onMarkAllRead}
      />,
    );
    fireEvent.click(screen.getByRole('tab', { name: '未读' }));
    expect(screen.getByText('节点告警')).toBeInTheDocument();
    expect(screen.queryByText('发布成功')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '已读' }));
    expect(onMarkRead).toHaveBeenCalledWith('n1');
    fireEvent.click(screen.getByRole('button', { name: '全部已读' }));
    expect(onMarkAllRead).toHaveBeenCalledTimes(1);
  });

  it('ChatThread 支持输入发送与点击快捷指令和行内动作', () => {
    const onSend = vi.fn();
    const onActionClick = vi.fn();
    render(
      <ChatThread
        messages={[
          {
            id: 'm1',
            role: 'assistant',
            author: 'Ops Bot',
            content: '检测到 1 个降级节点',
            time: '12:00',
            actions: [{ id: 'heal', label: '一键自愈', tone: 'primary' }],
          },
        ]}
        quickPrompts={['诊断延迟']}
        onSend={onSend}
        onActionClick={onActionClick}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: '一键自愈' }));
    expect(onActionClick).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: /诊断延迟/ }));
    expect(onSend).toHaveBeenCalledWith('诊断延迟');
  });

  it('ProFilterBar 支持关键词输入、展开高级筛选与保存视图', () => {
    const onKeywordChange = vi.fn();
    const onValuesChange = vi.fn();
    const onSaveView = vi.fn();
    render(
      <ProFilterBar
        fields={[
          {
            key: 'status',
            label: '状态',
            type: 'select',
            options: [
              { value: 'all', label: '全部' },
              { value: 'active', label: '运行中' },
            ],
          },
          { key: 'owner', label: '负责人', type: 'text', advanced: true },
        ]}
        keyword=""
        values={{ status: 'active' }}
        resultCount={42}
        onKeywordChange={onKeywordChange}
        onValuesChange={onValuesChange}
        onSaveView={onSaveView}
      />,
    );
    expect(screen.getByText('命中 42 项')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /高级筛选/ }));
    expect(screen.getByText('负责人')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '+ 保存当前筛选' }));
    fireEvent.change(screen.getByPlaceholderText('输入视图名称…'), {
      target: { value: '我的视图' },
    });
    fireEvent.click(screen.getByRole('button', { name: '保存' }));
    expect(onSaveView).toHaveBeenCalledWith('我的视图');
  });

  it('OrgChart 支持节点点击与折叠展开子节点', () => {
    const onSelect = vi.fn();
    render(
      <OrgChart
        root={{
          id: 'r',
          name: '林远',
          title: '指挥官',
          status: 'oncall',
          children: [{ id: 'c1', name: '周宁', title: '网关值班', status: 'online' }],
        }}
        onSelect={onSelect}
      />,
    );
    expect(screen.getByText('周宁')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /收起/ }));
    expect(screen.queryByText('周宁')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /林远/ }));
    expect(onSelect).toHaveBeenCalledTimes(1);
  });
});

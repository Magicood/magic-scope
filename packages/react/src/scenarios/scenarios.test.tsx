// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CalendarScheduler } from './CalendarScheduler';
import { CommandWorkbench } from './CommandWorkbench';
import { DataGrid } from './DataGrid';
import { DiffViewer } from './DiffViewer';
import { FileUploadManager } from './FileUploadManager';
import { FlowCanvas } from './FlowCanvas';
import { FormDesigner } from './FormDesigner';
import {
  IntentBlueprintStudio,
  McpStudioConsole,
  RealtimeCollabHub,
  ServerDataGrid,
} from './FullstackWidgets';
import { GanttTimeline } from './GanttTimeline';
import { ImageCropper } from './ImageCropper';
import { JsonInspector } from './JsonInspector';
import { KanbanBoard } from './KanbanBoard';
import { QueryBuilder } from './QueryBuilder';
import { RichTextComposer } from './RichTextComposer';
import { SplitWorkbench } from './SplitWorkbench';

describe('React High-Complexity Scenarios', () => {
  it('DataGrid 仅渲染可视窗口行并支持实时搜索与排序', () => {
    const rows = Array.from({ length: 1200 }, (_, i) => ({
      id: `R-${i + 1}`,
      name: i === 500 ? '核心网关节点' : `服务实例 #${i + 1}`,
      latency: (i * 7) % 200,
    }));
    const { container } = render(
      <DataGrid
        columns={[
          { key: 'id', title: '编号', width: 100, pinned: 'left', sortable: true },
          { key: 'name', title: '服务名', width: 180, editable: true },
          { key: 'latency', title: '延迟(ms)', width: 110, sortable: true },
        ]}
        rows={rows}
        rowKey={(r) => r.id}
        height={320}
      />,
    );
    expect(container.querySelectorAll('.ms-datagrid__row').length).toBeLessThan(40);
    fireEvent.change(screen.getByLabelText('搜索表格数据'), { target: { value: '核心网关节点' } });
    expect(screen.getByText('核心网关节点')).toBeInTheDocument();
  });

  it('KanbanBoard 支持按钮移卡、新增卡片与撤销重做', () => {
    render(
      <KanbanBoard
        initialColumns={[
          {
            id: 'todo',
            title: '待处理',
            wipLimit: 3,
            cards: [{ id: 'c1', title: '虚拟滚动内核', priority: 'high' }],
          },
          { id: 'doing', title: '进行中', wipLimit: 1, cards: [] },
        ]}
      />,
    );
    fireEvent.click(screen.getByLabelText('将 虚拟滚动内核 移至 进行中'));
    expect(screen.getByRole('button', { name: /撤销/ })).not.toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: /撤销/ }));
    expect(screen.getByRole('button', { name: /重做/ })).not.toBeDisabled();
  });

  it('FlowCanvas 渲染节点、连线、自动布局并阻止形成环路', () => {
    render(
      <FlowCanvas
        initialNodes={[
          { id: 'n1', title: '入口', x: 20, y: 20, kind: 'trigger' },
          { id: 'n2', title: '校验', x: 260, y: 20, kind: 'process' },
        ]}
        initialEdges={[{ id: 'e1', source: 'n1', target: 'n2' }]}
      />,
    );
    expect(screen.getByText('入口')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('从 校验 输出端口开始连线'));
    fireEvent.click(screen.getByLabelText('连接到 入口 输入端口'));
    expect(screen.getByText(/防环保护/)).toBeInTheDocument();
  });

  it('DiffViewer 计算行级与词级差异并支持分栏/统一视图切换', () => {
    render(
      <DiffViewer
        oldText={'const a = 1;\nconst b = 2;'}
        newText={'const a = 1;\nconst b = 9;\nconst c = 3;'}
      />,
    );
    expect(screen.getByText('+2')).toBeInTheDocument();
    expect(screen.getByText('-1')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '统一 Unified' }));
    expect(screen.getByText('const c = 3;')).toBeInTheDocument();
  });

  it('CommandWorkbench 支持字符级模糊检索与多层级子菜单钻取', () => {
    const onRun = vi.fn();
    render(
      <CommandWorkbench
        open
        onOpenChange={() => {}}
        items={[
          {
            id: 'themes',
            label: '切换极光主题',
            group: '主题',
            children: [{ id: 'frost', label: '寒霜蓝 Frost', group: '主题家族', onSelect: onRun }],
          },
        ]}
      />,
    );
    fireEvent.click(screen.getByRole('option', { name: /切换极光主题/ }));
    expect(screen.getByText('寒霜蓝 Frost')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('option', { name: /寒霜蓝 Frost/ }));
    expect(onRun).toHaveBeenCalledTimes(1);
  });

  it('RichTextComposer / QueryBuilder / GanttTimeline / JsonInspector / SplitWorkbench 交互可用', () => {
    render(
      <div>
        <RichTextComposer />
        <QueryBuilder
          fields={[
            { key: 'region', label: '区域', type: 'enum', options: ['上海', '北京'] },
            { key: 'qps', label: 'QPS', type: 'number' },
          ]}
          initialGroup={{
            kind: 'group',
            id: 'root',
            combinator: 'AND',
            children: [
              { kind: 'rule', id: 'r1', field: 'region', operator: 'equals', value: '上海' },
            ],
          }}
          sampleRecords={[
            { name: '网关-A', region: '上海', qps: 500 },
            { name: '网关-B', region: '北京', qps: 300 },
          ]}
        />
        <GanttTimeline
          initialTasks={[
            {
              id: 't1',
              title: '内核设计',
              group: '架构',
              startDay: 0,
              durationDays: 4,
              progress: 80,
            },
          ]}
        />
        <JsonInspector initialValue={{ project: 'magic-scope', count: 10 }} />
        <SplitWorkbench
          initialRoot={{
            kind: 'pane',
            id: 'p1',
            tabs: [{ id: 'tab-1', title: '主编辑器', contentKey: 'editor' }],
            activeTabId: 'tab-1',
          }}
          renderTabContent={(tab) => <span>内容：{tab.title}</span>}
        />
      </div>,
    );

    expect(screen.getByText(/SELECT \* FROM services WHERE/)).toBeInTheDocument();
    expect(screen.getByText('✓ 网关-A')).toBeInTheDocument();
    expect(screen.getByText('内核设计')).toBeInTheDocument();
    expect(screen.getByText('"magic-scope"')).toBeInTheDocument();
    expect(screen.getByText('内容：主编辑器')).toBeInTheDocument();
  });

  it('三期场景与全栈组件（CalendarScheduler / ImageCropper / FileUploadManager / FormDesigner / Fullstack / MCP）正常渲染', () => {
    render(
      <div>
        <CalendarScheduler />
        <ImageCropper />
        <FileUploadManager />
        <FormDesigner />
        <RealtimeCollabHub />
        <ServerDataGrid />
        <McpStudioConsole />
        <IntentBlueprintStudio />
      </div>,
    );
    expect(screen.getByText(/AI 意图 → 三框架页面蓝图实时编排台/)).toBeInTheDocument();
    expect(screen.getByText(/周视图时间轴日程调度器/)).toBeInTheDocument();
    expect(screen.getByText('生成裁剪成片')).toBeInTheDocument();
    expect(screen.getByText(/大文件分片上传/)).toBeInTheDocument();
    expect(screen.getByText('可视化表单设计器（FormDesigner）')).toBeInTheDocument();
    expect(screen.getByText(/SSE 实时服务端遥测/)).toBeInTheDocument();
    expect(screen.getByText(/十万级服务端真查询网格/)).toBeInTheDocument();
    expect(screen.getByText(/@magic-scope\/mcp 独立 AI 协议服务台/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'JSON Schema' }));
    expect(screen.getByText(/json-schema.org\/draft\/2020-12/)).toBeInTheDocument();
  });
});

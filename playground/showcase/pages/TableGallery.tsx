import {
  Badge,
  Button,
  DataGrid,
  type DataGridColumn,
  Dialog,
  Input,
  Pagination,
  Progress,
  type RowKey,
  Select,
  Sparkline,
  Switch,
  Table,
  type TableColumn,
  type TableSize,
} from '@magic-scope/react';
import { useMemo, useState } from 'react';
import { CodeBlock } from '../ui/CodeBlock';

interface ServiceNode extends Record<string, unknown> {
  id: string;
  name: string;
  region: '华东-上海' | '华南-深圳' | '亚太-新加坡';
  status: '健康' | '波动' | '已归档';
  qps: number;
  p99Ms: number;
  sla: number;
  cost: number;
  owner: string;
  trend: number[];
  locked?: boolean;
}

const INITIAL_NODES: ServiceNode[] = [
  {
    id: 'GW-01',
    name: '核心支付网关 Alpha',
    region: '华东-上海',
    status: '健康',
    qps: 8420,
    p99Ms: 11,
    sla: 99.98,
    cost: 12800,
    owner: '林远',
    trend: [62, 70, 74, 81, 88, 92, 95],
  },
  {
    id: 'GW-02',
    name: '风控决策引擎 Beta',
    region: '华南-深圳',
    status: '健康',
    qps: 6310,
    p99Ms: 16,
    sla: 99.92,
    cost: 9600,
    owner: '苏衡',
    trend: [50, 54, 59, 61, 65, 63, 68],
  },
  {
    id: 'GW-03',
    name: '跨境结算路由 Edge',
    region: '亚太-新加坡',
    status: '波动',
    qps: 3940,
    p99Ms: 42,
    sla: 98.4,
    cost: 15400,
    owner: '周宁',
    trend: [72, 68, 60, 55, 61, 58, 52],
  },
  {
    id: 'GW-04',
    name: '订单账务总线 Core',
    region: '华东-上海',
    status: '健康',
    qps: 9120,
    p99Ms: 9,
    sla: 99.99,
    cost: 14200,
    owner: '陈墨',
    trend: [78, 82, 85, 89, 91, 94, 98],
    locked: true,
  },
  {
    id: 'GW-05',
    name: '实时通知信令 Push',
    region: '华南-深圳',
    status: '健康',
    qps: 5280,
    p99Ms: 19,
    sla: 99.85,
    cost: 7400,
    owner: '沈宁',
    trend: [42, 46, 51, 49, 55, 58, 60],
  },
  {
    id: 'GW-06',
    name: '旧版清分归档节点',
    region: '亚太-新加坡',
    status: '已归档',
    qps: 180,
    p99Ms: 68,
    sla: 95.2,
    cost: 2100,
    owner: '陆川',
    trend: [25, 22, 19, 15, 12, 10, 8],
    locked: true,
  },
  {
    id: 'GW-07',
    name: '会员积分清算中心',
    region: '华东-上海',
    status: '健康',
    qps: 4760,
    p99Ms: 14,
    sla: 99.94,
    cost: 8300,
    owner: '林远',
    trend: [38, 41, 44, 48, 52, 54, 57],
  },
  {
    id: 'GW-08',
    name: '发票税务回执网关',
    region: '华南-深圳',
    status: '波动',
    qps: 2890,
    p99Ms: 37,
    sla: 98.9,
    cost: 6200,
    owner: '苏衡',
    trend: [45, 44, 41, 39, 43, 40, 38],
  },
];

const VIRTUAL_10K_ROWS: Array<Record<string, unknown>> = Array.from({ length: 10000 }, (_, i) => ({
  id: `NODE-${String(i + 1).padStart(5, '0')}`,
  name: `极光边缘服务 #${i + 1}`,
  region: i % 3 === 0 ? '华东-上海' : i % 3 === 1 ? '华南-深圳' : '亚太-新加坡',
  qps: 1200 + ((i * 137) % 8800),
  p99Ms: 6 + (i % 48),
  status: i % 11 === 0 ? '降级' : '健康',
}));

function statusTone(status: string): 'success' | 'warning' | 'neutral' | 'danger' {
  if (status === '健康') return 'success';
  if (status === '波动') return 'warning';
  if (status === '降级') return 'danger';
  return 'neutral';
}

function ExampleCard({
  num,
  title,
  desc,
  controls,
  sources,
  children,
}: {
  num: string;
  title: string;
  desc: string;
  controls?: React.ReactNode;
  sources: { react: string; vue: string; wc: string };
  children: React.ReactNode;
}) {
  return (
    <section className="ms-biz-card sc-tgallery__card">
      <div className="sc-tgallery__head">
        <div>
          <span className="sc-tgallery__num">{num}</span>
          <h3 className="ms-biz-title">{title}</h3>
          <p className="ms-biz-muted">{desc}</p>
        </div>
        {controls ? <div className="sc-tgallery__controls">{controls}</div> : null}
      </div>
      <div className="sc-tgallery__body">{children}</div>
      <CodeBlock sources={sources} defaultOpen={false} />
    </section>
  );
}

/**
 * Vuetify v-data-table 级全场景数据表格画廊（100% 纯自研，共 8 大可运行交互示例 + 源码）。
 */
export function TableGallery() {
  // 1. 搜索 + 排序 + 密度
  const [search, setSearch] = useState('');
  const [density, setDensity] = useState<TableSize>('md');
  const [stripe, setStripe] = useState(true);

  // 2. 插槽点击反馈
  const [slotActionLog, setSlotActionLog] = useState('');

  // 4. 行选择（多选/单选 + 禁用锁定行）
  const [selMode, setSelMode] = useState<'checkbox' | 'radio'>('checkbox');
  const [selectedKeys, setSelectedKeys] = useState<RowKey[]>(['GW-01']);

  // 5. 分页 + 加载态 + 空态
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(4);
  const [loadingDemo, setLoadingDemo] = useState(false);
  const [emptyDemo, setEmptyDemo] = useState(false);

  // 6. 分组折叠 + 底部汇总行
  const [groupField, setGroupField] = useState<'none' | 'region' | 'status'>('region');
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  // 7. 固定列 + CRUD 弹窗
  const [crudRows, setCrudRows] = useState<ServiceNode[]>(() => INITIAL_NODES.slice(0, 5));
  const [crudOpen, setCrudOpen] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [draftRegion, setDraftRegion] = useState<ServiceNode['region']>('华东-上海');
  const [draftOwner, setDraftOwner] = useState('');

  // 8. 10,000 行虚拟网格
  const [gridDensity, setGridDensity] = useState<'compact' | 'default' | 'comfortable'>('default');
  const [gridEditTip, setGridEditTip] = useState('');

  const filteredNodes = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return INITIAL_NODES;
    return INITIAL_NODES.filter(
      (n) =>
        n.name.toLowerCase().includes(q) ||
        n.id.toLowerCase().includes(q) ||
        n.region.toLowerCase().includes(q) ||
        n.owner.toLowerCase().includes(q),
    );
  }, [search]);

  const basicCols: TableColumn<ServiceNode>[] = [
    { key: 'id', header: '节点 ID', width: 96, sortable: true },
    { key: 'name', header: '核心服务', sortable: true },
    { key: 'region', header: '可用区', sortable: true },
    {
      key: 'qps',
      header: '吞吐 QPS',
      align: 'end',
      sortable: true,
      sorter: (a, b) => a.qps - b.qps,
      render: (r) => <code>{r.qps.toLocaleString()}</code>,
    },
    {
      key: 'p99Ms',
      header: 'P99 延迟',
      align: 'end',
      sortable: true,
      sorter: (a, b) => a.p99Ms - b.p99Ms,
      render: (r) => `${r.p99Ms} ms`,
    },
    { key: 'owner', header: '负责人', width: 88 },
  ];

  const slotCols: TableColumn<ServiceNode>[] = [
    { key: 'name', header: '服务实例' },
    {
      key: 'status',
      header: '运行态',
      width: 94,
      render: (r) => <Badge tone={statusTone(r.status)}>{r.status}</Badge>,
    },
    {
      key: 'sla',
      header: 'SLA 健康度',
      width: 170,
      render: (r) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Progress
            size="sm"
            value={r.sla}
            tone={r.sla >= 99.5 ? 'success' : r.sla >= 98 ? 'warning' : 'danger'}
          />
          <code style={{ fontSize: '0.75rem' }}>{r.sla}%</code>
        </div>
      ),
    },
    {
      key: 'trend',
      header: '7 日吞吐微图',
      width: 120,
      render: (r) => (
        <Sparkline
          data={r.trend}
          width={92}
          height={24}
          variant="area"
          color={r.status === '波动' ? 'var(--ms-color-warning)' : 'var(--ms-color-primary)'}
        />
      ),
    },
    {
      key: 'actions',
      header: '快捷操作',
      align: 'end',
      width: 140,
      render: (r) => (
        <Button
          size="sm"
          variant="outline"
          onClick={() => setSlotActionLog(`已对 ${r.name}（${r.id}）触发健康探针检测`)}
        >
          探测节点
        </Button>
      ),
    },
  ];

  const pagedRows = useMemo(() => {
    if (emptyDemo) return [];
    const start = (page - 1) * pageSize;
    return INITIAL_NODES.slice(start, start + pageSize);
  }, [page, pageSize, emptyDemo]);

  const groupedEntries = useMemo(() => {
    if (groupField === 'none') return [['全部服务节点', INITIAL_NODES]] as const;
    const map = new Map<string, ServiceNode[]>();
    for (const n of INITIAL_NODES) {
      const k = n[groupField];
      const arr = map.get(k) ?? [];
      arr.push(n);
      map.set(k, arr);
    }
    return [...map.entries()];
  }, [groupField]);

  const summaryCols: TableColumn<ServiceNode>[] = [
    { key: 'id', header: 'ID', width: 88, renderSummary: () => <strong>汇总</strong> },
    { key: 'name', header: '服务名称', renderSummary: (rows) => `共 ${rows.length} 个实例` },
    { key: 'region', header: '区域' },
    {
      key: 'qps',
      header: 'QPS 合计',
      align: 'end',
      render: (r) => r.qps.toLocaleString(),
      renderSummary: (rows) => (
        <strong>{rows.reduce((s, r) => s + r.qps, 0).toLocaleString()} req/s</strong>
      ),
    },
    {
      key: 'cost',
      header: '月度算力成本',
      align: 'end',
      render: (r) => `¥${r.cost.toLocaleString()}`,
      renderSummary: (rows) => (
        <strong>¥{rows.reduce((s, r) => s + r.cost, 0).toLocaleString()}</strong>
      ),
    },
  ];

  const crudCols: TableColumn<ServiceNode>[] = [
    { key: 'id', header: '编号', width: 96, fixed: 'left' },
    { key: 'name', header: '服务名称', width: 190 },
    { key: 'region', header: '部署区域', width: 130 },
    { key: 'owner', header: '负责人', width: 100 },
    { key: 'qps', header: 'QPS', width: 110, align: 'end', render: (r) => r.qps.toLocaleString() },
    { key: 'cost', header: '成本', width: 110, align: 'end', render: (r) => `¥${r.cost}` },
    {
      key: 'op',
      header: '操作',
      width: 110,
      fixed: 'right',
      align: 'end',
      render: (r) => (
        <Button
          size="sm"
          variant="ghost"
          tone="danger"
          onClick={() => setCrudRows((prev) => prev.filter((x) => x.id !== r.id))}
        >
          删除
        </Button>
      ),
    },
  ];

  const virtualCols: DataGridColumn<Record<string, unknown>>[] = useMemo(
    () => [
      { key: 'id', title: '节点 ID', width: 120, pinned: 'left', sortable: true },
      { key: 'name', title: '服务实例（双击编辑）', width: 200, editable: true },
      { key: 'region', title: '可用区', width: 130, sortable: true },
      {
        key: 'qps',
        title: '实时 QPS',
        width: 130,
        align: 'end',
        sortable: true,
        formatter: (v) => `${Number(v).toLocaleString()} req/s`,
      },
      {
        key: 'p99Ms',
        title: 'P99 延迟',
        width: 104,
        align: 'end',
        sortable: true,
        formatter: (v) => `${String(v)} ms`,
      },
      {
        key: 'status',
        title: '运行态（自定义插槽）',
        width: 140,
        renderCell: (v) => <Badge tone={statusTone(String(v))}>{String(v)}</Badge>,
      },
    ],
    [],
  );

  return (
    <div className="sc-tgallery">
      {/* 示例 1：搜索、排序与三档密度 */}
      <ExampleCard
        num="示例 01"
        title="搜索过滤 + 自定义比较器排序 + 三档行高密度"
        desc="对标 Vuetify v-data-table 基础查询、density 密度切换与表头三态排序（点击 QPS / P99 列头即可升降序切换）。"
        controls={
          <>
            <Input
              size="sm"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜服务 / 区域 / 负责人…"
              aria-label="过滤基础表格"
            />
            <Select
              size="sm"
              aria-label="行高密度"
              value={density}
              options={[
                { value: 'sm', label: 'sm 紧凑' },
                { value: 'md', label: 'md 标准' },
                { value: 'lg', label: 'lg 宽松' },
              ]}
              onChange={(v) => setDensity(v as TableSize)}
            />
            <Switch size="sm" checked={stripe} onChange={(e) => setStripe(e.target.checked)}>
              斑马纹
            </Switch>
          </>
        }
        sources={{
          react: `import { Table, Input, Select, type TableColumn } from '@magic-scope/react';

const columns: TableColumn<ServiceNode>[] = [
  { key: 'id', header: '节点 ID', sortable: true },
  { key: 'name', header: '核心服务', sortable: true },
  { key: 'qps', header: '吞吐 QPS', align: 'end', sortable: true, sorter: (a, b) => a.qps - b.qps },
];

<Table columns={columns} data={filteredRows} size="${density}" stripe={${stripe}} hoverable getRowKey={(r) => r.id} />`,
          vue: `<script setup lang="ts">
import { Table } from '@magic-scope/vue';
</script>

<template>
  <Table :columns="columns" :data="filteredRows" size="${density}" :stripe="${stripe}" hoverable />
</template>`,
          wc: `<ms-table size="${density}" ${stripe ? 'stripe' : ''} hoverable></ms-table>`,
        }}
      >
        <Table
          columns={basicCols}
          data={filteredNodes}
          size={density}
          stripe={stripe}
          hoverable
          getRowKey={(r) => r.id}
        />
      </ExampleCard>

      {/* 示例 2：自定义单元格插槽渲染 */}
      <ExampleCard
        num="示例 02"
        title="自定义单元格插槽（Badge + Progress + Sparkline 微图 + 行内动作）"
        desc="通过 columns[].render(row, index) 函数将任意业务组件嵌进表格列，零模板限制。"
        controls={slotActionLog ? <span className="ms-biz-muted">{slotActionLog}</span> : undefined}
        sources={{
          react: `const columns: TableColumn<ServiceNode>[] = [
  { key: 'name', header: '服务实例' },
  { key: 'status', header: '运行态', render: (r) => <Badge tone={r.status === '健康' ? 'success' : 'warning'}>{r.status}</Badge> },
  { key: 'sla', header: 'SLA 健康度', render: (r) => <Progress size="sm" value={r.sla} /> },
  { key: 'trend', header: '7 日微图', render: (r) => <Sparkline data={r.trend} width={92} height={24} /> },
  { key: 'actions', header: '操作', align: 'end', render: (r) => <Button size="sm" onClick={() => probe(r.id)}>探测</Button> },
];

<Table columns={columns} data={rows} hoverable getRowKey={(r) => r.id} />`,
          vue: `<template>
  <!-- 通过列定义 render / 插槽在单元格中嵌入徽章、进度条与 Sparkline 微图 -->
  <Table :columns="slotColumns" :data="rows" hoverable />
</template>`,
          wc: `<ms-table hoverable></ms-table>`,
        }}
      >
        <Table
          columns={slotCols}
          data={INITIAL_NODES.slice(0, 5)}
          hoverable
          getRowKey={(r) => r.id}
        />
      </ExampleCard>

      {/* 示例 3：可展开行详情面板 */}
      <ExampleCard
        num="示例 03"
        title="主从可展开行详情（Expandable Rows + 条件禁止展开）"
        desc="点击行首箭头展开节点详情面板；通过 rowExpandable 函数禁用「已归档」行展开。"
        sources={{
          react: `<Table
  columns={columns}
  data={rows}
  getRowKey={(r) => r.id}
  expandable={{
    defaultExpandedKeys: ['GW-01'],
    rowExpandable: (row) => row.status !== '已归档',
    rowRender: (row) => (
      <div className="detail-panel">
        <strong>{row.name}</strong> · 负责人 {row.owner} · SLA {row.sla}% · 月度成本 ¥{row.cost}
      </div>
    ),
  }}
/>`,
          vue: `<template>
  <Table :columns="columns" :data="rows" :expandable="{ rowRender, rowExpandable: (r) => r.status !== '已归档' }" />
</template>`,
          wc: `<ms-table expandable></ms-table>`,
        }}
      >
        <Table
          columns={basicCols.slice(0, 5)}
          data={INITIAL_NODES.slice(0, 6)}
          hoverable
          getRowKey={(r) => r.id}
          expandable={{
            defaultExpandedKeys: ['GW-01'],
            rowExpandable: (r) => r.status !== '已归档',
            rowRender: (r) => (
              <div className="sc-tgallery__expand">
                <div>
                  <strong>{r.name}</strong>（{r.id}） · 部署区域：{r.region} · 负责人：{r.owner}
                </div>
                <div className="ms-biz-muted">
                  SLA 可用率：{r.sla}% · 当前吞吐：{r.qps.toLocaleString()} req/s · 月度资源成本：¥
                  {r.cost.toLocaleString()}
                </div>
              </div>
            ),
          }}
        />
      </ExampleCard>

      {/* 示例 4：行选择（多选 / 单选 + 禁用锁定行） */}
      <ExampleCard
        num="示例 04"
        title="多选 / 单选切换 + 条件禁用锁定行（rowSelection + getCheckboxProps）"
        desc="对标 Vuetify show-select / item-selectable：GW-04 与 GW-06 标记为系统锁定行，自动禁用复选框并跳过全选。"
        controls={
          <>
            <Select
              size="sm"
              aria-label="选择模式"
              value={selMode}
              options={[
                { value: 'checkbox', label: 'checkbox 多选' },
                { value: 'radio', label: 'radio 单选' },
              ]}
              onChange={(v) => {
                setSelMode(v as 'checkbox' | 'radio');
                setSelectedKeys((prev) => prev.slice(0, 1));
              }}
            />
            <span className="ms-biz-muted">已选 {selectedKeys.length} 项</span>
          </>
        }
        sources={{
          react: `<Table
  columns={columns}
  data={rows}
  getRowKey={(r) => r.id}
  rowSelection={{
    type: '${selMode}',
    selectedKeys,
    onChange: (keys, pickedRows) => setSelectedKeys(keys),
    getCheckboxProps: (row) => ({ disabled: Boolean(row.locked) }),
  }}
/>`,
          vue: `<template>
  <Table :columns="columns" :data="rows" :row-selection="{ type: '${selMode}', selectedKeys, onChange }" />
</template>`,
          wc: `<ms-table selectable></ms-table>`,
        }}
      >
        <Table
          columns={basicCols.slice(0, 5)}
          data={INITIAL_NODES.slice(0, 6)}
          hoverable
          getRowKey={(r) => r.id}
          rowSelection={{
            type: selMode,
            selectedKeys,
            onChange: (keys) => setSelectedKeys(keys),
            getCheckboxProps: (r) => ({ disabled: Boolean(r.locked) }),
          }}
        />
      </ExampleCard>

      {/* 示例 5：分页 + 每页条数 + 骨架屏加载态 + 空态 */}
      <ExampleCard
        num="示例 05"
        title="分页、每页条数切换、骨架屏加载态与空状态"
        desc="配合自研 Pagination 组件实现受控分页与每页条数切换；一键预览 loading 遮罩与空数据占位态。"
        controls={
          <>
            <Switch
              size="sm"
              checked={loadingDemo}
              onChange={(e) => setLoadingDemo(e.target.checked)}
            >
              loading 加载态
            </Switch>
            <Switch size="sm" checked={emptyDemo} onChange={(e) => setEmptyDemo(e.target.checked)}>
              empty 空态
            </Switch>
          </>
        }
        sources={{
          react: `<Table
  columns={columns}
  data={pagedRows}
  loading={loading}
  skeletonRows={4}
  empty="当前筛选条件下暂无服务节点"
  getRowKey={(r) => r.id}
/>
<Pagination
  page={page}
  totalItems={total}
  pageSize={pageSize}
  pageSizeOptions={[4, 6, 8]}
  showSizeChanger
  onPageChange={setPage}
  onPageSizeChange={(n) => { setPageSize(n); setPage(1); }}
/>`,
          vue: `<template>
  <Table :columns="columns" :data="pagedRows" :loading="loading" />
  <Pagination :page="page" :total-items="total" :page-size="pageSize" @page-change="page = $event" />
</template>`,
          wc: `<ms-table></ms-table>\n<ms-pagination page="1" total="3"></ms-pagination>`,
        }}
      >
        <Table
          columns={basicCols.slice(0, 5)}
          data={pagedRows}
          loading={loadingDemo}
          skeletonRows={4}
          empty="当前筛选条件下暂无匹配的服务节点"
          getRowKey={(r) => r.id}
        />
        <div style={{ marginBlockStart: '0.75rem', display: 'flex', justifyContent: 'flex-end' }}>
          <Pagination
            size="sm"
            page={page}
            totalItems={emptyDemo ? 0 : INITIAL_NODES.length}
            pageSize={pageSize}
            pageSizeOptions={[4, 6, 8]}
            showSizeChanger
            onPageChange={setPage}
            onPageSizeChange={(n) => {
              setPageSize(n);
              setPage(1);
            }}
          />
        </div>
      </ExampleCard>

      {/* 示例 6：分组折叠 + 底部汇总行 */}
      <ExampleCard
        num="示例 06"
        title="按维度分组折叠 + 底部汇总行（groupBy + summary / renderSummary）"
        desc="对标 Vuetify group-by：支持按大区或运行态动态分组折叠，每组附带底部 QPS 与成本实时汇总行。"
        controls={
          <Select
            size="sm"
            aria-label="分组维度"
            value={groupField}
            options={[
              { value: 'region', label: '按可用区分组' },
              { value: 'status', label: '按运行态分组' },
              { value: 'none', label: '不分组（总汇总）' },
            ]}
            onChange={(v) => setGroupField(v as 'none' | 'region' | 'status')}
          />
        }
        sources={{
          react: `<Table
  columns={[
    { key: 'id', header: 'ID', renderSummary: () => <strong>汇总</strong> },
    { key: 'qps', header: 'QPS', align: 'end', renderSummary: (rows) => rows.reduce((s, r) => s + r.qps, 0).toLocaleString() },
    { key: 'cost', header: '成本', align: 'end', renderSummary: (rows) => \`¥\${rows.reduce((s, r) => s + r.cost, 0).toLocaleString()}\` },
  ]}
  data={groupRows}
  summary
  getRowKey={(r) => r.id}
/>`,
          vue: `<template>
  <Table :columns="summaryColumns" :data="groupRows" summary />
</template>`,
          wc: `<ms-table summary></ms-table>`,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
          {groupedEntries.map(([gName, gRows]) => {
            const isClosed = Boolean(collapsedGroups[gName]);
            return (
              <div key={gName} className="sc-tgallery__group">
                <button
                  type="button"
                  className="sc-tgallery__group-head"
                  aria-expanded={!isClosed}
                  onClick={() => setCollapsedGroups((prev) => ({ ...prev, [gName]: !prev[gName] }))}
                >
                  <span>
                    {isClosed ? '▸' : '▾'} <strong>{gName}</strong>
                  </span>
                  <span className="ms-biz-muted">
                    {gRows.length} 个实例 · 合计 QPS{' '}
                    {gRows.reduce((s, r) => s + r.qps, 0).toLocaleString()}
                  </span>
                </button>
                {!isClosed ? (
                  <Table
                    columns={summaryCols}
                    data={gRows}
                    size="sm"
                    summary
                    getRowKey={(r) => r.id}
                  />
                ) : null}
              </div>
            );
          })}
        </div>
      </ExampleCard>

      {/* 示例 7：粘性表头 + 左右冻结列 + CRUD 弹窗 */}
      <ExampleCard
        num="示例 07"
        title="粘性表头 + 左右冻结列 + CRUD 新增/删除弹窗（对标 Vuetify CRUD Actions）"
        desc="横向滚动时左列编号与右列操作自动 sticky 吸边；点击「新增节点」调用自研 Dialog 实时写入表格。"
        controls={
          <Button size="sm" onClick={() => setCrudOpen(true)}>
            + 新增服务节点
          </Button>
        }
        sources={{
          react: `const columns: TableColumn<ServiceNode>[] = [
  { key: 'id', header: '编号', width: 96, fixed: 'left' },
  { key: 'name', header: '服务名称', width: 190 },
  { key: 'op', header: '操作', width: 110, fixed: 'right', render: (r) => <Button size="sm" tone="danger" onClick={() => remove(r.id)}>删除</Button> },
];

<Table columns={columns} data={rows} stickyHeader maxHeight={240} getRowKey={(r) => r.id} />`,
          vue: `<template>
  <Table :columns="crudColumns" :data="rows" sticky-header :max-height="240" />
</template>`,
          wc: `<ms-table sticky-header></ms-table>`,
        }}
      >
        <Table
          columns={crudCols}
          data={crudRows}
          stickyHeader
          maxHeight={240}
          hoverable
          getRowKey={(r) => r.id}
        />
        <Dialog open={crudOpen} backdrop="blur" onClose={() => setCrudOpen(false)}>
          <Dialog.Header>新增边缘服务节点</Dialog.Header>
          <Dialog.Body>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              <Input
                size="sm"
                placeholder="输入服务名称（如：风控缓存节点）"
                aria-label="服务名称"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
              />
              <Select
                size="sm"
                aria-label="部署大区"
                value={draftRegion}
                options={[
                  { value: '华东-上海', label: '华东-上海' },
                  { value: '华南-深圳', label: '华南-深圳' },
                  { value: '亚太-新加坡', label: '亚太-新加坡' },
                ]}
                onChange={(v) => setDraftRegion(v as ServiceNode['region'])}
              />
              <Input
                size="sm"
                placeholder="负责人姓名"
                aria-label="负责人"
                value={draftOwner}
                onChange={(e) => setDraftOwner(e.target.value)}
              />
            </div>
          </Dialog.Body>
          <Dialog.Footer>
            <Button size="sm" variant="outline" onClick={() => setCrudOpen(false)}>
              取消
            </Button>
            <Button
              size="sm"
              onClick={() => {
                if (!draftName.trim()) return;
                const nextId = `GW-${String(crudRows.length + 10).padStart(2, '0')}`;
                setCrudRows((prev) => [
                  {
                    id: nextId,
                    name: draftName.trim(),
                    region: draftRegion,
                    status: '健康',
                    qps: 4200,
                    p99Ms: 13,
                    sla: 99.95,
                    cost: 6800,
                    owner: draftOwner.trim() || '值班架构师',
                    trend: [40, 44, 48, 52, 55],
                  },
                  ...prev,
                ]);
                setDraftName('');
                setDraftOwner('');
                setCrudOpen(false);
              }}
            >
              确认新增
            </Button>
          </Dialog.Footer>
        </Dialog>
      </ExampleCard>

      {/* 示例 8：10,000 行虚拟滚动 + 自定义 renderCell + 行内编辑 + CSV 导出 */}
      <ExampleCard
        num="示例 08"
        title="10,000 行虚拟滚动 + 自定义 renderCell 插槽 + 格式化函数 + 双击行内编辑"
        desc="对标 Vuetify v-data-table-virtual：O(1) 视口裁剪仅挂载十余个真实行节点，支持万级数据秒级检索、排序与 CSV 导出。"
        controls={
          <>
            <Select
              size="sm"
              aria-label="虚拟网格密度"
              value={gridDensity}
              options={[
                { value: 'compact', label: 'compact 32px' },
                { value: 'default', label: 'default 38px' },
                { value: 'comfortable', label: 'comfortable 46px' },
              ]}
              onChange={(v) => setGridDensity(v as 'compact' | 'default' | 'comfortable')}
            />
            {gridEditTip ? <span className="ms-biz-muted">{gridEditTip}</span> : null}
          </>
        }
        sources={{
          react: `import { Badge, DataGrid, type DataGridColumn } from '@magic-scope/react';

const columns: DataGridColumn<NodeRow>[] = [
  { key: 'id', title: '节点 ID', width: 120, pinned: 'left', sortable: true },
  { key: 'name', title: '服务实例', width: 200, editable: true },
  { key: 'qps', title: '实时 QPS', width: 130, align: 'end', sortable: true, formatter: (v) => \`\${Number(v).toLocaleString()} req/s\` },
  { key: 'status', title: '运行态', width: 120, renderCell: (v) => <Badge tone={v === '健康' ? 'success' : 'danger'}>{String(v)}</Badge> },
];

<DataGrid
  rows={tenThousandRows}
  columns={columns}
  rowKey={(r) => r.id}
  density="${gridDensity}"
  height={320}
  onCellEdit={(id, key, val) => console.log('edited', id, key, val)}
/>`,
          vue: `<template>
  <DataGrid :columns="columns" :rows="tenThousandRows" row-key-field="id" :height="320" />
</template>`,
          wc: `<ms-data-grid height="320"></ms-data-grid>`,
        }}
      >
        <DataGrid
          rows={VIRTUAL_10K_ROWS}
          columns={virtualCols}
          rowKey={(r) => String(r.id)}
          density={gridDensity}
          height={320}
          onCellEdit={(rowId, colKey, val) =>
            setGridEditTip(`已提交行内编辑：${rowId}.${colKey} = "${val}"`)
          }
        />
      </ExampleCard>
    </div>
  );
}

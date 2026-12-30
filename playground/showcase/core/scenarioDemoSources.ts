import type { CodeTabId } from '../ui/CodeBlock';

/**
 * 复杂场景示例完整可运行源码（Part A：企业重度 6 件套 + 网格/手势/复合 8 件套，共 14 项）。
 * 与 ScenariosLab 实景演示 100% 对齐：自带完整初始数据、状态绑定与事件回调，可直接拷贝运行，零占位省略号。
 */
export const SCENARIO_DEMO_SOURCES_A: Record<string, Partial<Record<CodeTabId, string>>> = {
  entform: {
    react: `import type {
  EnterpriseCrossRule,
  EnterpriseFieldSchema,
  EnterpriseFormStep,
} from '@magic-scope/core';
import { EnterpriseForm } from '@magic-scope/react/scenarios';
import '@magic-scope/react/styles.css';

const STEPS: EnterpriseFormStep[] = [
  { id: 'basic', title: '1. 申请基础信息', description: '部门与成本中心动态级联' },
  { id: 'items', title: '2. 采购明细与审批', description: '子表自动汇总，超额自动展开 VP 说明' },
];

const FIELDS: EnterpriseFieldSchema[] = [
  { name: 'projectName', label: '项目名称', type: 'text', step: 0, required: true },
  {
    name: 'department',
    label: '申请部门',
    type: 'select',
    step: 0,
    required: true,
    options: [
      { value: 'rd', label: '基础架构研发部' },
      { value: 'ai', label: 'AI 算力平台部' },
      { value: 'ops', label: '云运维保障部' },
    ],
  },
  {
    name: 'costCenter',
    label: '成本中心（随部门级联）',
    type: 'select',
    step: 0,
    required: true,
    optionsWhen: (v) =>
      v.department === 'ai'
        ? [
            { value: 'CC-AI-GPU', label: 'CC-AI-GPU · 智算集群' },
            { value: 'CC-AI-TRAIN', label: 'CC-AI-TRAIN · 模型训练' },
          ]
        : [
            { value: 'CC-RD-CORE', label: 'CC-RD-CORE · 平台内核' },
            { value: 'CC-OPS-EDGE', label: 'CC-OPS-EDGE · 边缘节点' },
          ],
  },
  {
    name: 'items',
    label: '采购物料明细子表',
    type: 'array',
    step: 1,
    columns: [
      { key: 'sku', label: '物料名称', type: 'text', required: true },
      { key: 'qty', label: '数量', type: 'number', min: 1 },
      { key: 'price', label: '单价 (¥)', type: 'number', min: 0 },
      {
        key: 'subtotal',
        label: '小计',
        type: 'number',
        computed: (row) => Number(row.qty ?? 0) * Number(row.price ?? 0),
      },
    ],
    defaultRow: { sku: 'H200 加速卡', qty: 1, price: 32000 },
  },
  {
    name: 'grandTotal',
    label: '明细汇总总额 (¥)',
    type: 'number',
    step: 1,
    disabledWhen: () => true,
    compute: (v) =>
      Array.isArray(v.items)
        ? v.items.reduce((sum, r) => sum + Number((r as Record<string, unknown>).subtotal ?? 0), 0)
        : 0,
  },
  {
    name: 'vpReason',
    label: 'VP 特批说明（总额 ≥ ¥50,000 自动显现）',
    type: 'textarea',
    step: 1,
    visibleWhen: (v) => Number(v.grandTotal ?? 0) >= 50000,
    required: true,
  },
];

const CROSS_RULES: EnterpriseCrossRule[] = [
  {
    fields: ['grandTotal', 'vpReason'],
    validate: (v) =>
      Number(v.grandTotal ?? 0) >= 50000 && !String(v.vpReason ?? '').trim()
        ? '采购总额达到 ¥50,000 时必须填写 VP 特批说明'
        : null,
  },
];

export default function EnterpriseFormDemo() {
  return (
    <EnterpriseForm
      title="企业采购多步联动审批单"
      steps={STEPS}
      fields={FIELDS}
      crossRules={CROSS_RULES}
      draftStorageKey="ms-po-draft-v1"
      initialValues={{
        projectName: 'Q4 算力扩容采购',
        department: 'rd',
        costCenter: 'CC-RD-CORE',
        items: [{ sku: '边缘计算节点', qty: 2, price: 18000 }],
      }}
      externalValidator={(vals) =>
        Number(vals.grandTotal ?? 0) > 500000 ? { grandTotal: '超出单笔 ¥500,000 年度上限' } : {}
      }
      onSubmit={(vals) => console.log('提交采购单:', vals)}
    />
  );
}`,
    vue: `<script setup lang="ts">
import { EnterpriseForm } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';
</script>

<template>
  <!-- 内置多步向导、部门级联、可增删明细子表与实时汇总总额 -->
  <EnterpriseForm title="Vue 3 企业采购多步联动审批单" />
</template>`,
    wc: `<script type="module">
  import { registerAllElements } from '@magic-scope/wc';
  import '@magic-scope/wc/styles.css';
  registerAllElements();
</script>

<ms-enterprise-form title="Web Components 企业采购多步表单"></ms-enterprise-form>`,
    headless: `import { createEnterpriseFormEngine } from '@magic-scope/core';

const engine = createEnterpriseFormEngine({
  steps: [
    { id: 'basic', title: '1. 基础信息' },
    { id: 'items', title: '2. 采购明细' },
  ],
  fields: [
    { name: 'project', label: '项目名称', type: 'text', step: 0, required: true },
    {
      name: 'items',
      label: '明细',
      type: 'array',
      step: 1,
      columns: [
        { key: 'sku', label: '物料', type: 'text', required: true },
        { key: 'qty', label: '数量', type: 'number', min: 1 },
        { key: 'price', label: '单价', type: 'number', min: 0 },
        { key: 'subtotal', label: '小计', type: 'number', computed: (r) => Number(r.qty ?? 0) * Number(r.price ?? 0) },
      ],
      defaultRow: { sku: 'GPU 节点', qty: 1, price: 24000 },
    },
  ],
  initialValues: { project: 'Q4 扩容', items: [{ sku: '计算节点', qty: 2, price: 18000 }] },
  draftStorageKey: 'po-draft-v1',
});

engine.addArrayRow('items');
await engine.nextStep();
console.log(engine.getState().values);`,
  },

  enttable: {
    react: `import type { EnterpriseColumnNode, EnterpriseTreeRow } from '@magic-scope/core';
import { EnterpriseTable } from '@magic-scope/react/scenarios';
import '@magic-scope/react/styles.css';

const COLUMNS: EnterpriseColumnNode[] = [
  { key: 'unit', title: '业务单元', width: 210, pinned: 'left' },
  {
    key: 'finance',
    title: '营收与预算（万元）',
    children: [
      { key: 'budget', title: '年度预算', width: 120, editable: true, summary: 'sum' },
      { key: 'actual', title: '实际支出', width: 120, editable: true, summary: 'sum' },
      { key: 'rate', title: '执行率 %', width: 110, summary: 'avg' },
    ],
  },
  { key: 'headcount', title: '团队人数', width: 100, summary: 'sum' },
  { key: 'owner', title: '负责人', width: 110, pinned: 'right', editable: true },
];

const ROWS: EnterpriseTreeRow[] = [
  {
    id: 'bu-cloud',
    unit: '云基础设施事业群',
    budget: 2400,
    actual: 1980,
    rate: 82.5,
    headcount: 145,
    owner: '林远',
    children: [
      { id: 'bu-edge', unit: '边缘网关部', budget: 1100, actual: 940, rate: 85.5, headcount: 68, owner: '周宁' },
      { id: 'bu-store', unit: '分布式存储部', budget: 1300, actual: 1040, rate: 80.0, headcount: 77, owner: '苏衡' },
    ],
  },
  {
    id: 'bu-ai',
    unit: 'AI 算力与平台事业群（点击懒加载）',
    budget: 3600,
    actual: 3120,
    rate: 86.7,
    headcount: 192,
    owner: '陈墨',
    hasChildren: true,
  },
];

async function loadSubUnits(parent: EnterpriseTreeRow): Promise<EnterpriseTreeRow[]> {
  await new Promise((r) => setTimeout(r, 260));
  return [
    { id: \`\${parent.id}-gpu\`, unit: '智算集群运维组', budget: 2100, actual: 1850, rate: 88.1, headcount: 112, owner: '陆远' },
    { id: 'bu-ai-sdk', unit: '多端推理引擎组', budget: 1500, actual: 1270, rate: 84.7, headcount: 80, owner: '沈宁' },
  ];
}

export default function EnterpriseTableDemo() {
  return (
    <EnterpriseTable
      title="财务多级表头与树形懒加载报表"
      columns={COLUMNS}
      rows={ROWS}
      storageKey="ms-finance-grid-v1"
      loadChildren={loadSubUnits}
    />
  );
}`,
    vue: `<script setup lang="ts">
import { EnterpriseTable } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';
</script>

<template>
  <!-- 内置多级表头、树形节点展开、左右列固定与底部 SUM 汇总行 -->
  <EnterpriseTable title="Vue 3 财务多级表头与树形表格" />
</template>`,
    wc: `<script type="module">
  import { registerAllElements } from '@magic-scope/wc';
  import '@magic-scope/wc/styles.css';
  registerAllElements();
</script>

<ms-enterprise-table title="Web Components 财务多级表头与树形表格"></ms-enterprise-table>`,
    headless: `import { buildGroupedHeaderRows, createEnterpriseTableEngine } from '@magic-scope/core';

const columns = [
  { key: 'unit', title: '业务单元', width: 200, pinned: 'left' as const },
  {
    key: 'finance',
    title: '营收与预算',
    children: [
      { key: 'budget', title: '预算', width: 120, summary: 'sum' as const },
      { key: 'actual', title: '实际', width: 120, summary: 'sum' as const },
    ],
  },
];
const headerRows = buildGroupedHeaderRows(columns);
const engine = createEnterpriseTableEngine({
  columns,
  rows: [{ id: 'bu-1', unit: '云平台', budget: 2400, actual: 1980 }],
  storageKey: 'finance-grid-v1',
});
console.log(headerRows, engine.computeSummaries());`,
  },

  approval: {
    react: `import type { ApprovalStageNode } from '@magic-scope/core';
import { ApprovalWorkflow } from '@magic-scope/react/scenarios';
import '@magic-scope/react/styles.css';

const STAGES: ApprovalStageNode[] = [
  {
    id: 'st-mgr',
    title: '直属主管初审',
    mode: 'or',
    approvers: ['林远（研发总监）', '苏衡（代理审批）'],
    slaHours: 12,
    escalateTo: 'VP-技术线',
  },
  {
    id: 'st-fin',
    title: '财务 + 法务联合会签',
    mode: 'and',
    approvers: ['财务 BP', '法务合规官'],
    slaHours: 24,
    escalateTo: 'CFO',
    condition: { field: 'amount', op: 'gte', value: 50000 },
  },
  {
    id: 'st-cfo',
    title: 'CFO 终审（超 ¥100,000）',
    mode: 'or',
    approvers: ['CFO'],
    slaHours: 24,
    condition: { field: 'amount', op: 'gte', value: 100000 },
  },
  {
    id: 'st-cc',
    title: '自动抄送采购归档',
    mode: 'cc',
    approvers: ['采购归档机器人', '部门行政'],
    slaHours: 0,
  },
];

export default function ApprovalWorkflowDemo() {
  return <ApprovalWorkflow title="企业多分支采购审批流配置与仿真" initialNodes={STAGES} />;
}`,
    vue: `<script setup lang="ts">
import { ApprovalWorkflow } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';
</script>

<template>
  <!-- 内置金额/部门条件分支、AND 会签 / OR 或签与右侧实时路径仿真 -->
  <ApprovalWorkflow title="Vue 3 企业条件审批流配置台" />
</template>`,
    wc: `<script type="module">
  import { registerAllElements } from '@magic-scope/wc';
  import '@magic-scope/wc/styles.css';
  registerAllElements();
</script>

<ms-approval-workflow title="Web Components 条件审批流配置台"></ms-approval-workflow>`,
    headless: `import { simulateApprovalFlow } from '@magic-scope/core';

const result = simulateApprovalFlow(
  [
    { id: 's1', title: '主管审批', mode: 'or', approvers: ['林远'], slaHours: 12 },
    {
      id: 's2',
      title: '财务+法务会签',
      mode: 'and',
      approvers: ['财务', '法务'],
      slaHours: 24,
      condition: { field: 'amount', op: 'gte', value: 50000 },
    },
  ],
  { amount: 150000, department: 'rd', category: 'cloud', urgent: true },
);
console.log('命中链路:', result.activeNodes.map((n) => n.title), '总 SLA:', result.totalSlaHours);`,
  },

  rbac: {
    react: `import type { RbacModuleDef, RbacRoleDef } from '@magic-scope/core';
import { PermissionMatrix } from '@magic-scope/react/scenarios';
import '@magic-scope/react/styles.css';

const MODULES: RbacModuleDef[] = [
  { id: 'orders', label: '采购与订单', actions: ['view', 'create', 'edit', 'delete', 'approve', 'export'] },
  { id: 'customers', label: '客户与合同', actions: ['view', 'create', 'edit', 'export'] },
  { id: 'audit', label: '审计与合规', actions: ['view', 'export'] },
];

const ROLES: RbacRoleDef[] = [
  {
    id: 'viewer',
    name: '只读访客',
    dataScope: 'self',
    grants: ['orders:view', 'customers:view'],
    fieldMasks: { phone: 'hidden', idCard: 'hidden', salary: 'hidden' },
  },
  {
    id: 'operator',
    name: '业务专员',
    inheritsFrom: 'viewer',
    dataScope: 'department',
    grants: ['orders:create', 'orders:edit', 'customers:create'],
    fieldMasks: { phone: 'partial', idCard: 'hidden', salary: 'hidden' },
  },
  {
    id: 'manager',
    name: '部门主管',
    inheritsFrom: 'operator',
    dataScope: 'all',
    grants: ['orders:approve', 'orders:export', 'audit:view'],
    fieldMasks: { phone: 'none', idCard: 'partial', salary: 'partial' },
  },
];

export default function PermissionMatrixDemo() {
  return <PermissionMatrix title="企业 RBAC 角色继承与字段脱敏矩阵" initialRoles={ROLES} modules={MODULES} />;
}`,
    vue: `<script setup lang="ts">
import { PermissionMatrix } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';
</script>

<template>
  <!-- 内置角色继承、模块×动作矩阵、数据权限范围与字段脱敏实时预览 -->
  <PermissionMatrix title="Vue 3 RBAC 角色权限与字段脱敏台" />
</template>`,
    wc: `<script type="module">
  import { registerAllElements } from '@magic-scope/wc';
  import '@magic-scope/wc/styles.css';
  registerAllElements();
</script>

<ms-permission-matrix title="Web Components RBAC 权限矩阵"></ms-permission-matrix>`,
    headless: `import { applyFieldMask, createPermissionMatrixEngine } from '@magic-scope/core';

const rbac = createPermissionMatrixEngine(
  [
    { id: 'viewer', name: '访客', dataScope: 'self', grants: ['orders:view'], fieldMasks: { phone: 'partial' } },
    { id: 'mgr', name: '主管', inheritsFrom: 'viewer', dataScope: 'all', grants: ['orders:approve'], fieldMasks: { phone: 'none' } },
  ],
  [{ id: 'orders', label: '订单', actions: ['view', 'approve'] }],
);
console.log('主管可审批:', rbac.can('mgr', 'orders', 'approve'));
console.log('手机号脱敏:', applyFieldMask('13800138021', 'partial')); // 138****21`,
  },

  importwiz: {
    react: `import type { ImportTargetField } from '@magic-scope/core';
import { ImportWizard } from '@magic-scope/react/scenarios';
import '@magic-scope/react/styles.css';

const SCHEMA: ImportTargetField[] = [
  { key: 'code', label: '客户编号', required: true, unique: true, aliases: ['编号', 'customer_id'] },
  { key: 'name', label: '客户名称', required: true, aliases: ['名称', 'company'] },
  { key: 'email', label: '联系邮箱', required: true, type: 'email', aliases: ['邮箱', 'mail'] },
  { key: 'budget', label: '年预算', required: true, type: 'number', aliases: ['预算', 'amount'] },
];

const SAMPLE_CSV = \`客户编号,客户名称,联系邮箱,年预算
CUS-001,极光云计算,  OPS@AURORA.DEV ,¥120000
CUS-002,星云智算,bad-email,85000
CUS-001,重复客户示例,dup@aurora.dev,60000\`;

export default function ImportWizardDemo() {
  return (
    <ImportWizard
      title="批量客户 CSV/TSV 清洗与纠错导入"
      schema={SCHEMA}
      initialCsv={SAMPLE_CSV}
      onCommit={(validRows) => console.log('已校验通过的入库行:', validRows)}
    />
  );
}`,
    vue: `<script setup lang="ts">
import { ImportWizard } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';
</script>

<template>
  <!-- 内置 RFC 4180 CSV 解析、模糊列头映射、唯一键查重与一键自动清洗 -->
  <ImportWizard title="Vue 3 批量 CSV 清洗纠错导入向导" />
</template>`,
    wc: `<script type="module">
  import { registerAllElements } from '@magic-scope/wc';
  import '@magic-scope/wc/styles.css';
  registerAllElements();
</script>

<ms-import-wizard title="Web Components 批量 CSV 清洗导入"></ms-import-wizard>`,
    headless: `import { createImportWizardEngine } from '@magic-scope/core';

const schema = [
  { key: 'code', label: '编号', required: true, unique: true },
  { key: 'email', label: '邮箱', required: true, type: 'email' as const },
];
const wiz = createImportWizardEngine(schema, 'code,email\\nC-1, OPS@TEST.DEV \\nC-2,invalid');
wiz.autoCleanAll();
console.log('有效行:', wiz.commitValidRows());`,
  },

  audit: {
    react: `import type { AuditLogEntry } from '@magic-scope/core';
import { AuditTrail } from '@magic-scope/react/scenarios';
import '@magic-scope/react/styles.css';

const ENTRIES: AuditLogEntry[] = [
  {
    id: 'AUD-0001',
    timestamp: '2026-12-30 10:15:22',
    actor: '林远 (Admin)',
    action: 'update_quota',
    resource: 'tenant/aurora-prod',
    risk: 'high',
    ip: '10.24.8.19',
    before: { maxConcurrency: 120, rateLimitRpm: 3000, region: 'cn-shanghai' },
    after: { maxConcurrency: 500, rateLimitRpm: 12000, region: 'cn-shanghai' },
  },
  {
    id: 'AUD-0002',
    timestamp: '2026-12-30 11:02:09',
    actor: '周宁 (SRE)',
    action: 'rotate_secret',
    resource: 'gateway/edge-sg',
    risk: 'critical',
    ip: '10.24.9.42',
    before: { keyVersion: 'v4', mTlsEnabled: false },
    after: { keyVersion: 'v5', mTlsEnabled: true },
  },
];

export default function AuditTrailDemo() {
  return <AuditTrail title="安全合规审计日志与快照回滚" initialEntries={ENTRIES} />;
}`,
    vue: `<script setup lang="ts">
import { AuditTrail } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';
</script>

<template>
  <!-- 内置风险筛选、before → after 字段级差异对比与追加式快照回滚 -->
  <AuditTrail title="Vue 3 合规审计与快照回滚台" />
</template>`,
    wc: `<script type="module">
  import { registerAllElements } from '@magic-scope/wc';
  import '@magic-scope/wc/styles.css';
  registerAllElements();
</script>

<ms-audit-trail title="Web Components 安全合规审计台"></ms-audit-trail>`,
    headless: `import { computeRecordFieldDiffs, createAuditTrailEngine } from '@magic-scope/core';

const diffs = computeRecordFieldDiffs(
  { maxConcurrency: 120, mTls: false },
  { maxConcurrency: 500, mTls: true },
);
const engine = createAuditTrailEngine([
  {
    id: 'AUD-0001',
    timestamp: new Date().toISOString(),
    actor: 'Admin',
    action: 'update_quota',
    resource: 'tenant/prod',
    risk: 'high',
    before: { maxConcurrency: 120 },
    after: { maxConcurrency: 500 },
  },
]);
engine.rollbackEntry('AUD-0001', 'Security Admin');
console.log(diffs, engine.getState().entries.length);`,
  },

  datagrid: {
    react: `import type { GridColumnDef } from '@magic-scope/core';
import { DataGrid } from '@magic-scope/react/scenarios';
import '@magic-scope/react/styles.css';
import { useMemo, useState } from 'react';

interface TelemetryRow extends Record<string, unknown> {
  id: string;
  service: string;
  region: string;
  status: string;
  p99Ms: number;
  qps: number;
  owner: string;
}

const COLUMNS: GridColumnDef<TelemetryRow>[] = [
  { key: 'id', title: '实例编号', width: 126, pinned: 'left', sortable: true },
  { key: 'service', title: '服务节点（双击编辑）', width: 190, sortable: true, editable: true },
  { key: 'region', title: '所属区域', width: 132, sortable: true },
  { key: 'status', title: '运行态', width: 92, sortable: true },
  { key: 'p99Ms', title: 'P99 延迟(ms)', width: 126, sortable: true },
  { key: 'qps', title: '吞吐 QPS', width: 118, sortable: true },
  { key: 'owner', title: '负责人', width: 110, sortable: true, editable: true },
];

function buildTenThousandRows(): TelemetryRow[] {
  const regions = ['华东-上海', '华北-北京', '华南-深圳', '亚太-新加坡', '欧洲-法兰克福'];
  const services = ['核心网关', '令牌引擎', '实时信令', '数据归档', '边缘缓存'];
  const statuses = ['健康', '健康', '健康', '波动', '降级'];
  const owners = ['林澈', '周屿', '苏衡', '陈墨', '陆远'];
  return Array.from({ length: 10000 }, (_, i) => ({
    id: \`SRV-\${String(i + 1).padStart(5, '0')}\`,
    service: \`\${services[i % services.length]}-\${(i % 48) + 1}\`,
    region: regions[i % regions.length] ?? '华东-上海',
    status: statuses[i % statuses.length] ?? '健康',
    p99Ms: 4 + ((i * 19) % 185),
    qps: 120 + ((i * 73) % 9800),
    owner: owners[i % owners.length] ?? '林澈',
  }));
}

export default function DataGridDemo() {
  const initialRows = useMemo(() => buildTenThousandRows(), []);
  const [rows, setRows] = useState<TelemetryRow[]>(initialRows);

  return (
    <DataGrid
      columns={COLUMNS}
      rows={rows}
      rowKey={(r) => r.id}
      height={440}
      onCellEdit={(rowId, colKey, nextVal) => {
        setRows((prev) => prev.map((r) => (r.id === rowId ? { ...r, [colKey]: nextVal } : r)));
      }}
    />
  );
}`,
    vue: `<script setup lang="ts">
import type { GridColumnDef } from '@magic-scope/core';
import { DataGrid } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';

const columns: GridColumnDef<Record<string, unknown>>[] = [
  { key: 'id', title: '实例编号', width: 126, pinned: 'left', sortable: true },
  { key: 'service', title: '服务节点', width: 190, sortable: true, editable: true },
  { key: 'region', title: '所属区域', width: 132, sortable: true },
  { key: 'p99Ms', title: 'P99 延迟(ms)', width: 126, sortable: true },
];

const rows = Array.from({ length: 10000 }, (_, i) => ({
  id: \`SRV-\${String(i + 1).padStart(5, '0')}\`,
  service: \`核心网关-\${(i % 48) + 1}\`,
  region: i % 2 === 0 ? '华东-上海' : '亚太-新加坡',
  p99Ms: 4 + ((i * 19) % 185),
}));
</script>

<template>
  <DataGrid :columns="columns" :rows="rows" :height="440" />
</template>`,
    wc: `<ms-data-grid id="grid" height="440"></ms-data-grid>

<script type="module">
  import { registerAllElements } from '@magic-scope/wc';
  import '@magic-scope/wc/styles.css';
  registerAllElements();

  const grid = document.getElementById('grid');
  grid.gridColumns = [
    { key: 'id', title: '实例编号', width: 126, pinned: 'left', sortable: true },
    { key: 'service', title: '服务节点', width: 190, sortable: true },
    { key: 'region', title: '所属区域', width: 132, sortable: true },
    { key: 'p99Ms', title: 'P99 延迟(ms)', width: 126, sortable: true },
  ];
  grid.gridRows = Array.from({ length: 10000 }, (_, i) => ({
    id: \`SRV-\${String(i + 1).padStart(5, '0')}\`,
    service: \`核心网关-\${(i % 48) + 1}\`,
    region: i % 2 === 0 ? '华东-上海' : '亚太-新加坡',
    p99Ms: 4 + ((i * 19) % 185),
  }));
</script>`,
    headless: `import { computeVirtualWindow, exportRowsToCsv, processGridRows } from '@magic-scope/core';

const columns = [
  { key: 'id', title: '编号' },
  { key: 'region', title: '区域' },
  { key: 'p99Ms', title: 'P99' },
];
const rows = [
  { id: 'SRV-001', region: '华东-上海', p99Ms: 18 },
  { id: 'SRV-002', region: '华北-北京', p99Ms: 42 },
];
const filtered = processGridRows(rows, columns, { query: '上海', sort: { key: 'p99Ms', dir: 'asc' } });
const win = computeVirtualWindow({ totalRows: filtered.length, rowHeight: 38, viewportHeight: 440, scrollTop: 0 });
const csv = exportRowsToCsv(filtered, columns);
console.log(win, csv);`,
  },

  pullrefresh: {
    react: `import { PullToRefresh } from '@magic-scope/react/scenarios';
import '@magic-scope/react/styles.css';
import { useState } from 'react';

export default function PullToRefreshDemo() {
  const [feed, setFeed] = useState([
    '网关节点 #108 延迟 11ms · 同步成功',
    '灰度策略 #REL-432 健康检查通过',
    '审计日志已完成增量归档',
  ]);

  return (
    <PullToRefresh
      onRefresh={async () => {
        await new Promise((r) => setTimeout(r, 420));
        setFeed((prev) => [
          \`实时增量拉取 · \${new Date().toLocaleTimeString()}\`,
          ...prev.slice(0, 6),
        ]);
      }}
    >
      <div className="ms-feed-list">
        {feed.map((entry, idx) => (
          <div key={entry} className="ms-feed-item">
            <span>{entry}</span>
            <span className="ms-feed-item__meta">{idx === 0 ? '刚刚同步' : '已校验'}</span>
          </div>
        ))}
      </div>
    </PullToRefresh>
  );
}`,
    vue: `<script setup lang="ts">
import { PullToRefresh } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';
import { ref } from 'vue';

const items = ref([
  { id: '1', text: '网关节点 #108 延迟 11ms · 同步成功', meta: '华东-上海' },
  { id: '2', text: '灰度策略 #REL-432 健康检查通过', meta: '亚太-新加坡' },
  { id: '3', text: '审计日志已完成增量归档', meta: '华北-北京' },
]);

async function handleRefresh() {
  await new Promise((r) => setTimeout(r, 360));
  items.value = [
    { id: String(Date.now()), text: \`实时增量拉取 · \${new Date().toLocaleTimeString()}\`, meta: '刚刚同步' },
    ...items.value.slice(0, 5),
  ];
}
</script>

<template>
  <PullToRefresh :on-refresh="handleRefresh">
    <div class="ms-feed-list">
      <div v-for="entry in items" :key="entry.id" class="ms-feed-item">
        <span>{{ entry.text }}</span>
        <span class="ms-feed-item__meta">{{ entry.meta }}</span>
      </div>
    </div>
  </PullToRefresh>
</template>`,
    wc: `<script type="module">
  import { registerAllElements } from '@magic-scope/wc';
  import '@magic-scope/wc/styles.css';
  registerAllElements();
</script>

<ms-pull-to-refresh hint="在列表区域向下拖拽，或点击右侧按钮刷新"></ms-pull-to-refresh>`,
    headless: `import { computePullResistance } from '@magic-scope/core';

// 原始手势下拉 140px，阈值 68px，阻尼上限 124px
const physics = computePullResistance(140, 68, 124);
console.log(physics); // { offset, progress, armed }`,
  },

  infinitescroll: {
    react: `import { InfiniteScroll } from '@magic-scope/react/scenarios';
import '@magic-scope/react/styles.css';
import { useState } from 'react';

const ALL_NODES = Array.from({ length: 24 }, (_, i) => ({
  id: \`SRV-\${String(i + 1).padStart(5, '0')}\`,
  service: \`核心网关-\${i + 1}\`,
  region: i % 2 === 0 ? '华东-上海' : '亚太-新加坡',
  p99Ms: 12 + ((i * 7) % 60),
}));

export default function InfiniteScrollDemo() {
  const [count, setCount] = useState(6);
  const [loading, setLoading] = useState(false);

  return (
    <InfiniteScroll
      hasMore={count < ALL_NODES.length}
      loading={loading}
      itemCount={count}
      totalCount={ALL_NODES.length}
      maxHeight="21rem"
      onLoadMore={async () => {
        setLoading(true);
        await new Promise((r) => setTimeout(r, 380));
        setCount((c) => Math.min(ALL_NODES.length, c + 6));
        setLoading(false);
      }}
    >
      {ALL_NODES.slice(0, count).map((row) => (
        <div key={row.id} className="ms-feed-item">
          <span>
            <strong>{row.id}</strong> · {row.service} · {row.region}
          </span>
          <span className="ms-feed-item__meta">P99 {row.p99Ms}ms</span>
        </div>
      ))}
    </InfiniteScroll>
  );
}`,
    vue: `<script setup lang="ts">
import { InfiniteScroll } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';
import { ref } from 'vue';

const allNodes = Array.from({ length: 24 }, (_, i) => ({
  id: \`SRV-\${String(i + 1).padStart(5, '0')}\`,
  service: \`核心网关-\${i + 1}\`,
  p99Ms: 12 + ((i * 7) % 60),
}));
const count = ref(6);
const loading = ref(false);

async function loadMore() {
  loading.value = true;
  await new Promise((r) => setTimeout(r, 340));
  count.value = Math.min(24, count.value + 6);
  loading.value = false;
}
</script>

<template>
  <InfiniteScroll
    :has-more="count < 24"
    :loading="loading"
    :item-count="count"
    :total-count="24"
    max-height="21rem"
    @load-more="loadMore"
  >
    <div v-for="row in allNodes.slice(0, count)" :key="row.id" class="ms-feed-item">
      <span><strong>{{ row.id }}</strong> · {{ row.service }}</span>
      <span class="ms-feed-item__meta">P99 {{ row.p99Ms }}ms</span>
    </div>
  </InfiniteScroll>
</template>`,
    wc: `<script type="module">
  import { registerAllElements } from '@magic-scope/wc';
  import '@magic-scope/wc/styles.css';
  registerAllElements();
</script>

<ms-infinite-scroll total="24" page-size="6" max-height="21rem"></ms-infinite-scroll>`,
  },

  swipeaction: {
    react: `import { SwipeAction } from '@magic-scope/react/scenarios';
import '@magic-scope/react/styles.css';
import { useState } from 'react';

export default function SwipeActionDemo() {
  const [items, setItems] = useState([
    { id: 'sw1', title: '高优告警 · 华东边缘节点连接数 > 85%', pinned: false },
    { id: 'sw2', title: '发布审批 · 极光设计系统 v0.4.0 变更清单', pinned: true },
    { id: 'sw3', title: '性能报告 · 首屏 LCP 降至 480ms', pinned: false },
  ]);

  return (
    <div className="sc-lab-stack">
      {items.map((item) => (
        <SwipeAction
          key={item.id}
          leftActions={[{ key: 'pin', label: item.pinned ? '取消置顶' : '置顶', tone: 'primary' }]}
          rightActions={[
            { key: 'read', label: '标已读', tone: 'success' },
            { key: 'delete', label: '删除', tone: 'danger' },
          ]}
          onAction={(key) => {
            if (key === 'delete') {
              setItems((prev) => prev.filter((x) => x.id !== item.id));
            } else if (key === 'pin') {
              setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, pinned: !x.pinned } : x)));
            }
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
            <strong>{item.pinned ? '📌 ' : ''}{item.title}</strong>
            <span>← 左右拖拽操作 →</span>
          </div>
        </SwipeAction>
      ))}
    </div>
  );
}`,
    vue: `<script setup lang="ts">
import { SwipeAction } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';
import { ref } from 'vue';

const items = ref([
  { id: 'sw1', title: '高优告警 · 华东边缘节点连接数 > 85%', pinned: false },
  { id: 'sw2', title: '发布审批 · 极光设计系统 v0.4.0 变更清单', pinned: true },
]);

function onAction(id: string, key: string) {
  if (key === 'delete') items.value = items.value.filter((x) => x.id !== id);
  if (key === 'pin') items.value = items.value.map((x) => (x.id === id ? { ...x, pinned: !x.pinned } : x));
}
</script>

<template>
  <SwipeAction
    v-for="item in items"
    :key="item.id"
    :left-actions="[{ key: 'pin', label: item.pinned ? '取消置顶' : '置顶', tone: 'primary' }]"
    :right-actions="[{ key: 'delete', label: '删除', tone: 'danger' }]"
    @action="(key) => onAction(item.id, key)"
  >
    <strong>{{ item.pinned ? '📌 ' : '' }}{{ item.title }}</strong>
  </SwipeAction>
</template>`,
    wc: `<ms-swipe-action id="sw-item" label="高优告警 · 华东边缘节点连接数 > 85%"></ms-swipe-action>

<script type="module">
  import { registerAllElements } from '@magic-scope/wc';
  import '@magic-scope/wc/styles.css';
  registerAllElements();

  const el = document.getElementById('sw-item');
  el.addEventListener('ms-action', (ev) => {
    if (ev.detail?.key === 'delete') el.remove();
  });
</script>`,
  },

  masonry: {
    react: `import { Masonry } from '@magic-scope/react/scenarios';
import '@magic-scope/react/styles.css';

const CARDS = [
  { id: 'm1', title: 'OKLCH 28 套主题', tag: 'Tokens', h: 120, desc: '全色域感知均匀派生，暗亮无缝切换。' },
  { id: 'm2', title: '弹性下拉刷新物理引擎', tag: 'Gesture', h: 175, desc: '指数阻尼橡胶拉伸手感，桌面鼠标与触屏同源响应。' },
  { id: 'm3', title: 'IntersectionObserver 上拉加载', tag: 'Feed', h: 140, desc: '零滚动抖动，自带错误重试与计数底栏。' },
  { id: 'm4', title: '万级虚拟 DataGrid', tag: 'Data', h: 130, desc: 'O(1) 视口裁剪，万行筛选丝滑零掉帧。' },
];

export default function MasonryDemo() {
  return (
    <Masonry
      items={CARDS}
      minColumnWidth={240}
      maxColumns={3}
      estimateHeight={(it) => it.h}
      renderItem={(it) => (
        <div className="ms-cap-matrix" style={{ minBlockSize: \`\${it.h}px\` }}>
          <span>{it.tag}</span>
          <h3>{it.title}</h3>
          <p>{it.desc}</p>
        </div>
      )}
    />
  );
}`,
    vue: `<script setup lang="ts">
import { Masonry } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';

const cards = [
  { id: 'm1', title: 'OKLCH 28 套主题', tag: 'Tokens', h: 120, desc: '全色域感知均匀派生。' },
  { id: 'm2', title: '弹性下拉刷新引擎', tag: 'Gesture', h: 175, desc: '指数阻尼拉伸与自动回弹。' },
  { id: 'm3', title: '万级虚拟 DataGrid', tag: 'Data', h: 130, desc: 'O(1) 视口裁剪。' },
];
</script>

<template>
  <Masonry :items="cards" :columns="3">
    <template #item="{ item }">
      <div class="ms-cap-matrix" :style="{ minBlockSize: \`\${item.h}px\` }">
        <h3>{{ item.title }}</h3>
        <p>{{ item.desc }}</p>
      </div>
    </template>
  </Masonry>
</template>`,
    wc: `<script type="module">
  import { registerAllElements } from '@magic-scope/wc';
  import '@magic-scope/wc/styles.css';
  registerAllElements();
</script>

<ms-masonry columns="3"></ms-masonry>`,
  },

  notifications: {
    react: `import type { NotificationItem } from '@magic-scope/core';
import { NotificationCenter } from '@magic-scope/react/scenarios';
import '@magic-scope/react/styles.css';
import { useState } from 'react';

const INITIAL_ITEMS: NotificationItem[] = [
  {
    id: 'sn-1',
    title: '新加坡边缘集群延迟波动',
    message: 'sg-edge-04 过去 2 分钟 P99 升至 192ms，建议切换备用回源节点。',
    category: 'alert',
    time: '刚刚',
    read: false,
    tone: 'danger',
    actionLabel: '一键切换',
  },
  {
    id: 'sn-2',
    title: '金丝雀灰度 50% 健康检查通过',
    message: '核心网关 v4.3.0 零 5xx 报错，等待审批放量至 100%。',
    category: 'system',
    time: '5 分钟前',
    read: false,
    tone: 'success',
  },
];

export default function NotificationCenterDemo() {
  const [items, setItems] = useState<NotificationItem[]>(INITIAL_ITEMS);
  const [dnd, setDnd] = useState(false);

  return (
    <NotificationCenter
      items={items}
      dnd={dnd}
      onToggleDnd={setDnd}
      onMarkRead={(id) => setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)))}
      onMarkAllRead={() => setItems((prev) => prev.map((n) => ({ ...n, read: true })))}
      onDelete={(id) => setItems((prev) => prev.filter((n) => n.id !== id))}
    />
  );
}`,
    vue: `<script setup lang="ts">
import type { NotificationItem } from '@magic-scope/core';
import { NotificationCenter } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';
import { ref } from 'vue';

const dnd = ref(false);
const items = ref<NotificationItem[]>([
  { id: 'sn-1', title: '新加坡边缘集群延迟波动', message: 'P99 升至 192ms。', category: 'alert', time: '刚刚', read: false, tone: 'danger' },
  { id: 'sn-2', title: '金丝雀灰度 50% 通过', message: '零 5xx 报错。', category: 'system', time: '5 分钟前', read: false, tone: 'success' },
]);

const markRead = (id: string) => { items.value = items.value.map((n) => (n.id === id ? { ...n, read: true } : n)); };
const markAll = () => { items.value = items.value.map((n) => ({ ...n, read: true })); };
const remove = (id: string) => { items.value = items.value.filter((n) => n.id !== id); };
</script>

<template>
  <NotificationCenter
    title="Vue 3 消息通知中心"
    :items="items"
    :dnd="dnd"
    @toggle-dnd="(v) => (dnd = v)"
    @mark-read="markRead"
    @mark-all-read="markAll"
    @delete="remove"
  />
</template>`,
    wc: `<script type="module">
  import { registerAllElements } from '@magic-scope/wc';
  import '@magic-scope/wc/styles.css';
  registerAllElements();
</script>

<ms-notification-center title="Web Components 消息通知中心"></ms-notification-center>`,
  },

  chat: {
    react: `import type { ChatMessage } from '@magic-scope/core';
import { ChatThread } from '@magic-scope/react/scenarios';
import '@magic-scope/react/styles.css';
import { useState } from 'react';

export default function ChatThreadDemo() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'cm1',
      role: 'assistant',
      author: 'MagicScope Ops Copilot',
      content: '已接入集群实时遥测。你可以点击下方快捷指令或直接提问。',
      time: '14:30',
      actions: [{ id: 'check', label: '巡检延迟最高节点', tone: 'primary' }],
    },
  ]);

  return (
    <ChatThread
      messages={messages}
      quickPrompts={['排查 P99 最高的服务节点', '生成下拉刷新接入代码']}
      onSend={(text) => {
        const now = new Date().toLocaleTimeString();
        setMessages((prev) => [
          ...prev,
          { id: \`u-\${Date.now()}\`, role: 'user', author: '工程师', content: text, time: now },
          {
            id: \`a-\${Date.now() + 1}\`,
            role: 'assistant',
            author: 'MagicScope Ops Copilot',
            content: \`已分析「\${text}」，推荐开启边缘弹性扩容策略。\`,
            time: now,
            actions: [{ id: 'apply', label: '立即执行巡检', tone: 'success' }],
          },
        ]);
      }}
      onActionClick={(_msg, act) => {
        setMessages((prev) => [
          ...prev,
          { id: \`sys-\${Date.now()}\`, role: 'system', author: 'system', content: \`✓ 已执行「\${act.label}」\`, time: new Date().toLocaleTimeString() },
        ]);
      }}
    />
  );
}`,
    vue: `<script setup lang="ts">
import type { ChatMessage } from '@magic-scope/core';
import { ChatThread } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';
import { ref } from 'vue';

const messages = ref<ChatMessage[]>([
  {
    id: 'vc1',
    role: 'assistant',
    author: 'Vue 3 Ops Copilot',
    content: '已接入集群实时遥测，支持代码块复制与行内动作执行。',
    time: '14:30',
    actions: [{ id: 'ping', label: '巡检延迟最高节点', tone: 'primary' }],
  },
]);

function handleSend(text: string) {
  const time = new Date().toLocaleTimeString();
  messages.value = [
    ...messages.value,
    { id: \`u-\${Date.now()}\`, role: 'user', author: '工程师', content: text, time },
    { id: \`a-\${Date.now() + 1}\`, role: 'assistant', author: 'Vue 3 Ops Copilot', content: \`已收到指令：\${text}\`, time },
  ];
}
</script>

<template>
  <ChatThread
    title="Vue 3 智能协同对话流"
    :messages="messages"
    :quick-prompts="['排查 P99 最高的服务节点', '生成下拉刷新接入代码']"
    @send="handleSend"
  />
</template>`,
    wc: `<script type="module">
  import { registerAllElements } from '@magic-scope/wc';
  import '@magic-scope/wc/styles.css';
  registerAllElements();
</script>

<ms-chat-thread title="Web Components 智能协同对话流"></ms-chat-thread>`,
  },

  filterbar: {
    react: `import type { FilterFieldDef, FilterValues, SavedFilterView } from '@magic-scope/core';
import { ProFilterBar } from '@magic-scope/react/scenarios';
import '@magic-scope/react/styles.css';
import { useMemo, useState } from 'react';

const FIELDS: FilterFieldDef[] = [
  {
    key: 'region',
    label: '区域',
    type: 'select',
    options: [
      { value: 'all', label: '全部区域' },
      { value: '华东-上海', label: '华东-上海' },
      { value: '亚太-新加坡', label: '亚太-新加坡' },
    ],
  },
  {
    key: 'status',
    label: '运行态',
    type: 'select',
    options: [
      { value: 'all', label: '全部状态' },
      { value: '健康', label: '健康' },
      { value: '降级', label: '降级' },
    ],
  },
  { key: 'owner', label: '负责人', type: 'text', placeholder: '如：林澈', advanced: true },
];

const NODES = [
  { id: 'SRV-001', service: '核心网关-1', region: '华东-上海', status: '健康', owner: '林澈' },
  { id: 'SRV-002', service: '边缘缓存-2', region: '亚太-新加坡', status: '降级', owner: '周屿' },
];

export default function ProFilterBarDemo() {
  const [keyword, setKeyword] = useState('');
  const [values, setValues] = useState<FilterValues>({});
  const [savedViews, setSavedViews] = useState<SavedFilterView[]>([
    { id: 'v1', name: '亚太降级节点', keyword: '', values: { region: '亚太-新加坡', status: '降级' } },
  ]);

  const matched = useMemo(
    () =>
      NODES.filter((r) => {
        if (keyword.trim() && !\`\${r.id} \${r.service} \${r.owner}\`.includes(keyword.trim())) return false;
        if (values.region && values.region !== 'all' && r.region !== values.region) return false;
        if (values.status && values.status !== 'all' && r.status !== values.status) return false;
        if (values.owner && !r.owner.includes(values.owner)) return false;
        return true;
      }),
    [keyword, values],
  );

  return (
    <ProFilterBar
      fields={FIELDS}
      keyword={keyword}
      values={values}
      resultCount={matched.length}
      savedViews={savedViews}
      onKeywordChange={setKeyword}
      onValuesChange={setValues}
      onSaveView={(name) => setSavedViews((prev) => [...prev, { id: \`sv-\${Date.now()}\`, name, keyword, values }])}
      onApplyView={(v) => {
        setKeyword(v.keyword);
        setValues(v.values);
      }}
    />
  );
}`,
    vue: `<script setup lang="ts">
import type { FilterFieldDef, FilterValues, SavedFilterView } from '@magic-scope/core';
import { ProFilterBar } from '@magic-scope/vue';
import '@magic-scope/vue/styles.css';
import { ref } from 'vue';

const fields: FilterFieldDef[] = [
  { key: 'region', label: '区域', type: 'select', options: [{ value: 'all', label: '全部区域' }, { value: '华东-上海', label: '华东-上海' }] },
  { key: 'status', label: '运行态', type: 'select', options: [{ value: 'all', label: '全部状态' }, { value: '健康', label: '健康' }, { value: '降级', label: '降级' }] },
];
const keyword = ref('');
const values = ref<FilterValues>({});
const savedViews = ref<SavedFilterView[]>([
  { id: 'v1', name: '上海健康节点', keyword: '', values: { region: '华东-上海', status: '健康' } },
]);
</script>

<template>
  <ProFilterBar
    :fields="fields"
    v-model:keyword="keyword"
    v-model:values="values"
    :saved-views="savedViews"
    @apply-view="(v) => { keyword = v.keyword; values = { ...v.values }; }"
  />
</template>`,
    wc: `<ms-pro-filter-bar id="fbar"></ms-pro-filter-bar>

<script type="module">
  import { registerAllElements } from '@magic-scope/wc';
  import '@magic-scope/wc/styles.css';
  registerAllElements();

  document.getElementById('fbar').addEventListener('ms-filter', (e) => {
    console.log('最新筛选条件:', e.detail);
  });
</script>`,
  },
};

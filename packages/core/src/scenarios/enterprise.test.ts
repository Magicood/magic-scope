import { describe, expect, it } from 'vitest';
import {
  applyFieldMask,
  buildGroupedHeaderRows,
  computeRecordFieldDiffs,
  createApprovalWorkflowEngine,
  createAuditTrailEngine,
  createEnterpriseFormEngine,
  createEnterpriseTableEngine,
  createImportWizardEngine,
  createPermissionMatrixEngine,
  parseDelimitedText,
} from './index';

describe('Enterprise Heavyweight Scenario Engines (28/28)', () => {
  it('createEnterpriseFormEngine: 多步联动、动态子表汇总、跨字段校验与草稿恢复', async () => {
    const engine = createEnterpriseFormEngine({
      steps: [
        { id: 'basic', title: '基础信息' },
        { id: 'items', title: '采购明细' },
      ],
      fields: [
        { name: 'project', label: '项目名', type: 'text', step: 0, required: true, minLength: 2 },
        {
          name: 'department',
          label: '部门',
          type: 'select',
          step: 0,
          options: [
            { value: 'rd', label: '研发部' },
            { value: 'ops', label: '运维部' },
          ],
        },
        {
          name: 'costCenter',
          label: '成本中心',
          type: 'select',
          step: 0,
          optionsWhen: (v) =>
            v.department === 'rd'
              ? [{ value: 'CC-RD-01', label: '研发核心' }]
              : [{ value: 'CC-OPS-01', label: '基础设施' }],
        },
        {
          name: 'vpReason',
          label: 'VP 特批说明',
          type: 'textarea',
          step: 1,
          required: true,
          visibleWhen: (v) => Number(v.grandTotal ?? 0) > 50000,
        },
        {
          name: 'items',
          label: '采购明细',
          type: 'array',
          step: 1,
          required: true,
          columns: [
            { key: 'sku', label: '物料名', type: 'text', required: true },
            { key: 'qty', label: '数量', type: 'number', min: 1 },
            { key: 'price', label: '单价', type: 'number', min: 0 },
            {
              key: 'subtotal',
              label: '小计',
              type: 'number',
              computed: (r) => Number(r.qty ?? 0) * Number(r.price ?? 0),
            },
          ],
          defaultRow: { sku: '', qty: 1, price: 1000 },
        },
        {
          name: 'grandTotal',
          label: '总额',
          type: 'number',
          step: 1,
          compute: (v) =>
            Array.isArray(v.items)
              ? (v.items as Array<Record<string, unknown>>).reduce(
                  (s, r) => s + Number(r.subtotal ?? 0),
                  0,
                )
              : 0,
        },
      ],
      initialValues: {
        project: '',
        department: 'rd',
        costCenter: 'CC-RD-01',
        items: [{ sku: 'GPU 节点', qty: 2, price: 30000 }],
      },
      crossRules: [
        {
          id: 'budget-cap',
          fields: ['grandTotal'],
          validate: (v) => (Number(v.grandTotal) > 200000 ? '单次采购不得超 20 万' : null),
        },
      ],
    });

    expect(engine.getState().values.grandTotal).toBe(60000);
    expect(engine.isFieldVisible('vpReason')).toBe(true);
    expect(await engine.nextStep()).toBe(false);
    expect(engine.getState().errors.project).toBeTruthy();

    engine.setValue('project', '极光算力扩容');
    engine.setValue('department', 'ops');
    expect(engine.getState().values.costCenter).toBe('CC-OPS-01');
    expect(await engine.nextStep()).toBe(true);
    expect(engine.getState().stepIndex).toBe(1);

    engine.addArrayRow('items', { sku: '高速交换机', qty: 1, price: 15000 });
    expect(engine.computeArrayTotal('items', 'subtotal')).toBe(75000);
    expect(await engine.submit()).toBe(false);
    expect(engine.getState().errors.vpReason).toBeTruthy();

    engine.setValue('vpReason', '核心业务集群 Q1 扩容必需');
    let submitted: Record<string, unknown> | null = null;
    expect(
      await engine.submit((v) => {
        submitted = v;
      }),
    ).toBe(true);
    expect(submitted).not.toBeNull();
  });

  it('createEnterpriseTableEngine: 多级表头矩阵、固定列偏移、树形异步懒加载与汇总行', async () => {
    const columns = [
      { key: 'name', title: '部门 / 节点', width: 180, pinned: 'left' as const },
      {
        key: 'finance',
        title: '财务指标',
        children: [
          { key: 'q1', title: 'Q1 营收', width: 120, summary: 'sum' as const },
          { key: 'q2', title: 'Q2 营收', width: 120, summary: 'avg' as const },
        ],
      },
      { key: 'status', title: '状态', width: 100, pinned: 'right' as const },
    ];
    const headerRows = buildGroupedHeaderRows(columns);
    expect(headerRows.length).toBe(2);
    expect(headerRows[0]?.[0]?.rowSpan).toBe(2);
    expect(headerRows[0]?.[1]?.colSpan).toBe(2);

    const engine = createEnterpriseTableEngine({
      columns,
      rows: [
        { id: 'd1', name: '云原生事业部', q1: 120, q2: 150, status: '正常', hasChildren: true },
        { id: 'd2', name: 'AI 平台部', q1: 80, q2: 110, status: '扩张' },
      ],
      loadChildren: async (r) => [
        { id: `${r.id}-c1`, name: '边缘计算组', q1: 50, q2: 60, status: '正常' },
      ],
    });

    expect(engine.getPinnedOffsets().name).toEqual({ side: 'left', offset: 0 });
    expect(engine.getPinnedOffsets().status).toEqual({ side: 'right', offset: 0 });
    expect(engine.getSummaryValues().q1).toBe(200);
    expect(engine.getSummaryValues().q2).toBe(130);

    await engine.toggleExpand('d1');
    expect(engine.getFlatRows().length).toBe(3);
    expect(engine.getFlatRows()[1]?.depth).toBe(1);
    expect(engine.exportCsv()).toContain('边缘计算组');
  });

  it('createApprovalWorkflowEngine: 条件分支路由与实时 SLA 仿真推演', () => {
    const engine = createApprovalWorkflowEngine(
      [
        {
          id: 's1',
          title: '直属主管',
          type: 'approver',
          mode: 'or',
          assignees: ['林澈'],
          slaHours: 4,
          conditions: [],
        },
        {
          id: 's2',
          title: '财务 + 法务会签',
          type: 'approver',
          mode: 'and',
          assignees: ['苏衡', '陈墨'],
          slaHours: 12,
          conditions: [{ field: 'amount', op: '>=', value: 10000 }],
        },
        {
          id: 's3',
          title: 'VP 终审',
          type: 'approver',
          mode: 'or',
          assignees: ['陆远'],
          slaHours: 24,
          conditions: [{ field: 'amount', op: '>', value: 100000 }],
        },
        {
          id: 's4',
          title: '财务归档抄送',
          type: 'cc',
          mode: 'or',
          assignees: ['财务组'],
          slaHours: 0,
          conditions: [],
        },
      ],
      { amount: 25000, department: 'rd', category: 'cloud', urgent: false },
    );

    expect(engine.getState().simResult.activeNodes.map((n) => n.id)).toEqual(['s1', 's2', 's4']);
    expect(engine.getState().simResult.totalSlaHours).toBe(16);

    engine.setSimInput({ amount: 150000 });
    expect(engine.getState().simResult.activeNodes.map((n) => n.id)).toEqual([
      's1',
      's2',
      's3',
      's4',
    ]);
    expect(engine.getState().simResult.totalSlaHours).toBe(40);
  });

  it('createPermissionMatrixEngine: 继承链生效判定、角色 Diff 与字段脱敏', () => {
    const engine = createPermissionMatrixEngine(
      [
        {
          id: 'viewer',
          name: '访客',
          dataScope: 'self',
          grants: ['orders:view'],
          fieldMasks: { 'orders.phone': 'partial' },
        },
        {
          id: 'mgr',
          name: '主管',
          extendsRoleId: 'viewer',
          dataScope: 'department',
          grants: ['orders:approve'],
          fieldMasks: {},
        },
      ],
      [{ id: 'orders', label: '订单', actions: ['view', 'edit', 'approve'] }],
    );

    expect(engine.can('mgr', 'orders', 'view')).toBe(true);
    expect(engine.can('mgr', 'orders', 'approve')).toBe(true);
    expect(engine.can('viewer', 'orders', 'approve')).toBe(false);
    expect(engine.diffRoles('viewer', 'mgr')).toEqual([
      { permission: 'orders:approve', inA: false, inB: true },
    ]);
    expect(applyFieldMask('13800138000', 'partial')).toBe('138****00');
    expect(applyFieldMask('secret', 'hidden')).toBe('••••••••');
  });

  it('createImportWizardEngine: RFC 4180 CSV 解析、模糊列映射、判重与一键自动清洗', () => {
    const csv =
      '姓名,邮箱,手机,薪资\n"林澈,研发", LIN@CORP.COM ,138-0013-8000,¥18,000\n周屿,bad-email,13900139000,15000\n林澈,lin@corp.com,13800138000,18000';
    const parsed = parseDelimitedText(csv);
    expect(parsed.rows[0]?.[0]).toBe('林澈,研发');

    const engine = createImportWizardEngine(
      [
        { key: 'name', label: '姓名', required: true, aliases: ['name'] },
        {
          key: 'email',
          label: '邮箱',
          required: true,
          unique: true,
          type: 'email',
          aliases: ['email'],
        },
        { key: 'phone', label: '手机', type: 'phone', aliases: ['mobile'] },
        { key: 'salary', label: '薪资', type: 'number', aliases: ['amount'] },
      ],
      csv,
    );

    expect(engine.getSummary().errors).toBe(3);
    const cleaned = engine.autoCleanAll();
    expect(cleaned).toBeGreaterThan(0);
    // 第 1 行邮箱/手机/薪资被清洗后合法，第 2 行邮箱非法，第 3 行与第 1 行邮箱重复
    expect(engine.getSummary().valid).toBe(1);
    expect(engine.getSummary().duplicates).toBe(1);

    engine.fixCell(1, 'email', 'zhou@corp.com');
    engine.fixCell(2, 'email', 'lin2@corp.com');
    expect(engine.getSummary().valid).toBe(3);
    expect(engine.commitValidRows().length).toBe(3);
  });

  it('createAuditTrailEngine: 字段级 Diff 与不可篡改追加式回滚', () => {
    const diffs = computeRecordFieldDiffs(
      { budget: 10000, role: 'viewer' },
      { budget: 50000, role: 'admin', tag: 'vip' },
    );
    expect(diffs.length).toBe(3);

    const engine = createAuditTrailEngine([
      {
        id: 'AUD-0001',
        timestamp: '2026-12-30 10:00:00',
        operator: '林澈',
        module: 'RBAC',
        action: 'UPDATE_ROLE',
        entityId: 'ROLE-FINANCE',
        risk: 'high',
        ip: '10.2.1.8',
        before: { scope: 'department', exportAllowed: false },
        after: { scope: 'all', exportAllowed: true },
      },
    ]);
    expect(engine.getSelectedDiffs().length).toBe(2);
    const rolled = engine.rollbackEntry('AUD-0001', '安全审计员');
    expect(rolled?.rolledBackFromId).toBe('AUD-0001');
    expect(rolled?.after).toEqual({ scope: 'department', exportAllowed: false });
    expect(engine.getState().entries.length).toBe(2);
  });
});

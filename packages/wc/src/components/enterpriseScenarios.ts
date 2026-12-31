import {
  applyFieldMask,
  createApprovalWorkflowEngine,
  createAuditTrailEngine,
  createEnterpriseFormEngine,
  createEnterpriseTableEngine,
  createImportWizardEngine,
  createPermissionMatrixEngine,
  translate,
} from '@magic-scope/core';
import { defineElement, hEl, MsElement } from '../base';

/** `<ms-enterprise-form>` —— 原生企业级多步联动与子表表单。 */
export class MsEnterpriseFormElement extends MsElement {
  static observedAttributes = ['title', 'storage-key'];
  private _engine = createEnterpriseFormEngine({
    steps: [
      { id: 'basic', title: '1. 基础信息' },
      { id: 'items', title: '2. 采购明细' },
    ],
    fields: [
      { name: 'project', label: '项目名称', type: 'text', step: 0, required: true },
      {
        name: 'items',
        label: '采购明细',
        type: 'array',
        step: 1,
        columns: [
          { key: 'sku', label: '物料', type: 'text', required: true },
          { key: 'qty', label: '数量', type: 'number', min: 1 },
          { key: 'price', label: '单价', type: 'number', min: 0 },
          {
            key: 'subtotal',
            label: '小计',
            type: 'number',
            computed: (r) => Number(r.qty ?? 0) * Number(r.price ?? 0),
          },
        ],
        defaultRow: { sku: 'GPU 扩展卡', qty: 1, price: 18000 },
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
    initialValues: { project: 'WC 企业级表单', items: [{ sku: '计算节点', qty: 2, price: 24000 }] },
  });

  protected override render(): void {
    const s = this._engine.getState();
    const rows = (s.values.items as Array<Record<string, unknown>>) ?? [];
    this.setContent(
      hEl(
        'section',
        { className: 'ms-ent-shell' },
        hEl(
          'div',
          { className: 'ms-ent-head' },
          hEl(
            'strong',
            { className: 'ms-ent-title' },
            this.str('title', 'Web Components 企业级多步表单'),
          ),
          hEl(
            'span',
            { className: 'ms-ent-badge ms-ent-badge--primary' },
            `${translate('enterprise.grandTotal')}: ¥${Number(s.values.grandTotal ?? 0).toLocaleString()}`,
          ),
        ),
        hEl(
          'div',
          { className: 'ms-ent-actions' },
          hEl(
            'button',
            {
              type: 'button',
              className: 'ms-ent-btn',
              onClick: () => {
                this._engine.addArrayRow('items');
                this.render();
              },
            },
            `+ ${translate('enterprise.addRow')}`,
          ),
          hEl(
            'button',
            {
              type: 'button',
              className: 'ms-ent-btn ms-ent-btn--primary',
              onClick: () => {
                void this._engine.submit();
                this.render();
              },
            },
            translate('enterprise.submit'),
          ),
        ),
        hEl(
          'div',
          { className: 'ms-ent-sub' },
          `${String(s.values.project ?? '')} · ${rows.length} items`,
        ),
      ),
    );
  }
}

/** `<ms-enterprise-table>` —— 原生多级表头、树形懒加载与汇总表格。 */
export class MsEnterpriseTableElement extends MsElement {
  static observedAttributes = ['title', 'storage-key'];
  private _engine = createEnterpriseTableEngine({
    columns: [
      { key: 'unit', title: '组织单元', width: 180, pinned: 'left' },
      {
        key: 'fin',
        title: '财务指标',
        children: [
          { key: 'q1', title: 'Q1', width: 96, summary: 'sum' },
          { key: 'q2', title: 'Q2', width: 96, summary: 'sum' },
        ],
      },
      { key: 'status', title: '状态', width: 96, pinned: 'right', summary: 'count' },
    ],
    rows: [
      { id: 'w1', unit: '云原生基础架构部', q1: 420, q2: 495, status: '超额', hasChildren: true },
      { id: 'w2', unit: 'AI 算力平台部', q1: 310, q2: 460, status: '扩张' },
    ],
    loadChildren: async (r) => [
      { id: `${r.id}-sub`, unit: '边缘计算子组', q1: 160, q2: 210, status: '健康' },
    ],
  });

  protected override render(): void {
    const headers = this._engine.getHeaderRows();
    const leaves = this._engine.getVisibleLeafColumns();
    const flat = this._engine.getFlatRows();
    const sum = this._engine.getSummaryValues();
    this.setContent(
      hEl(
        'section',
        { className: 'ms-ent-shell' },
        hEl(
          'div',
          { className: 'ms-ent-head' },
          hEl(
            'strong',
            { className: 'ms-ent-title' },
            this.str('title', 'Web Components 企业多级树形表格'),
          ),
        ),
        hEl(
          'div',
          { className: 'ms-ent-table-wrap' },
          hEl(
            'table',
            { className: 'ms-ent-table' },
            hEl(
              'thead',
              null,
              headers.map((hr) =>
                hEl(
                  'tr',
                  null,
                  hr.map((c) => hEl('th', { colspan: c.colSpan, rowspan: c.rowSpan }, c.title)),
                ),
              ),
            ),
            hEl(
              'tbody',
              null,
              flat.map((item) =>
                hEl(
                  'tr',
                  null,
                  leaves.map((col, idx) =>
                    hEl(
                      'td',
                      null,
                      idx === 0 && item.hasChildren
                        ? hEl(
                            'button',
                            {
                              type: 'button',
                              className: 'ms-ent-btn',
                              onClick: () => {
                                void this._engine
                                  .toggleExpand(item.row.id)
                                  .then(() => this.render());
                              },
                            },
                            item.expanded ? '▾' : '▸',
                          )
                        : null,
                      ` ${String(item.row[col.key] ?? '')}`,
                    ),
                  ),
                ),
              ),
            ),
            hEl(
              'tfoot',
              null,
              hEl(
                'tr',
                null,
                leaves.map((col, idx) =>
                  hEl(
                    'td',
                    null,
                    idx === 0 ? translate('enterprise.summary') : String(sum[col.key] ?? '—'),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/** `<ms-approval-workflow>` —— 原生企业条件审批流与路径仿真。 */
export class MsApprovalWorkflowElement extends MsElement {
  static observedAttributes = ['title', 'current-user'];
  private _engine = createApprovalWorkflowEngine(
    [
      {
        id: 'w1',
        title: '直属主管',
        type: 'approver',
        mode: 'or',
        assignees: ['林澈'],
        slaHours: 4,
        conditions: [],
      },
      {
        id: 'w2',
        title: '财务+法务会签',
        type: 'approver',
        mode: 'and',
        assignees: ['苏衡', '陈墨'],
        slaHours: 12,
        conditions: [{ field: 'amount', op: '>=', value: 10000 }],
      },
      {
        id: 'w3',
        title: 'VP 终审',
        type: 'approver',
        mode: 'or',
        assignees: ['陆远'],
        slaHours: 24,
        conditions: [{ field: 'amount', op: '>', value: 100000 }],
      },
    ],
    { amount: 25000, department: 'rd', category: 'cloud', urgent: false },
  );

  protected override render(): void {
    const s = this._engine.getState();
    const hits = new Set(s.simResult.activeNodes.map((n) => n.id));
    this.setContent(
      hEl(
        'section',
        { className: 'ms-ent-shell' },
        hEl(
          'div',
          { className: 'ms-ent-head' },
          hEl(
            'strong',
            { className: 'ms-ent-title' },
            this.str('title', 'Web Components 条件审批流'),
          ),
          hEl(
            'span',
            { className: 'ms-ent-badge ms-ent-badge--primary' },
            `SLA ${s.simResult.totalSlaHours}h`,
          ),
        ),
        hEl(
          'div',
          { className: 'ms-ent-actions' },
          [8000, 35000, 150000].map((amt) =>
            hEl(
              'button',
              {
                type: 'button',
                className: 'ms-ent-btn',
                'data-active': s.simInput.amount === amt ? '' : undefined,
                onClick: () => {
                  this._engine.setSimInput({ amount: amt });
                  this.render();
                },
              },
              `¥${amt.toLocaleString()}`,
            ),
          ),
        ),
        hEl(
          'div',
          { className: 'ms-ent-flow-chain' },
          s.nodes.map((n) =>
            hEl(
              'div',
              {
                className: 'ms-ent-stage',
                'data-hit': hits.has(n.id) ? '' : undefined,
                'data-skipped': !hits.has(n.id) ? '' : undefined,
              },
              `${n.title} (${n.mode.toUpperCase()})`,
            ),
          ),
        ),
      ),
    );
  }
}

/** `<ms-permission-matrix>` —— 原生 RBAC 权限矩阵与脱敏台。 */
export class MsPermissionMatrixElement extends MsElement {
  static observedAttributes = ['title', 'readonly'];
  private _engine = createPermissionMatrixEngine(
    [
      {
        id: 'analyst',
        name: '分析师',
        dataScope: 'department',
        grants: ['orders:view'],
        fieldMasks: { 'orders.phone': 'partial' },
      },
      {
        id: 'admin',
        name: '管理员',
        extendsRoleId: 'analyst',
        dataScope: 'all',
        grants: ['orders:edit', 'orders:approve'],
        fieldMasks: { 'orders.phone': 'none' },
      },
    ],
    [{ id: 'orders', label: '订单模块', actions: ['view', 'edit', 'approve'] }],
  );

  protected override render(): void {
    const s = this._engine.getState();
    const role = s.roles.find((r) => r.id === s.activeRoleId) ?? s.roles[0];
    if (!role) return;
    this.setContent(
      hEl(
        'section',
        { className: 'ms-ent-shell' },
        hEl(
          'div',
          { className: 'ms-ent-head' },
          hEl(
            'strong',
            { className: 'ms-ent-title' },
            this.str('title', 'Web Components RBAC 权限矩阵'),
          ),
          hEl(
            'code',
            null,
            applyFieldMask('13800138921', role.fieldMasks['orders.phone'] ?? 'none'),
          ),
        ),
        hEl(
          'div',
          { className: 'ms-ent-actions' },
          s.roles.map((r) =>
            hEl(
              'button',
              {
                type: 'button',
                className: 'ms-ent-btn',
                'data-active': s.activeRoleId === r.id ? '' : undefined,
                onClick: () => {
                  this._engine.selectRole(r.id);
                  this.render();
                },
              },
              r.name,
            ),
          ),
        ),
      ),
    );
  }
}

/** `<ms-import-wizard>` —— 原生 CSV 清洗导入向导。 */
export class MsImportWizardElement extends MsElement {
  static observedAttributes = ['title'];
  private _engine = createImportWizardEngine(
    [
      { key: 'name', label: '姓名', required: true },
      { key: 'email', label: '邮箱', required: true, unique: true, type: 'email' },
    ],
    '姓名,邮箱\n林澈, LIN@CORP.COM \n周屿,bad-email',
  );

  protected override render(): void {
    const sum = this._engine.getSummary();
    this.setContent(
      hEl(
        'section',
        { className: 'ms-ent-shell' },
        hEl(
          'div',
          { className: 'ms-ent-head' },
          hEl(
            'strong',
            { className: 'ms-ent-title' },
            this.str('title', 'Web Components CSV 导入清洗向导'),
          ),
          hEl(
            'button',
            {
              type: 'button',
              className: 'ms-ent-btn ms-ent-btn--primary',
              onClick: () => {
                this._engine.autoCleanAll();
                this.render();
              },
            },
            translate('enterprise.autoFix'),
          ),
        ),
        hEl('div', { className: 'ms-ent-sub' }, `Valid ${sum.valid} / Errors ${sum.errors}`),
      ),
    );
  }
}

/** `<ms-audit-trail>` —— 原生合规审计追踪与快照回滚。 */
export class MsAuditTrailElement extends MsElement {
  static observedAttributes = ['title'];
  private _engine = createAuditTrailEngine([
    {
      id: 'AUD-W01',
      timestamp: '2026-12-30 11:00:00',
      operator: '林澈',
      module: 'RBAC',
      action: 'UPDATE_POLICY',
      entityId: 'ROLE-FINANCE',
      risk: 'critical',
      ip: '10.0.0.8',
      before: { allowExport: false },
      after: { allowExport: true },
    },
  ]);

  protected override render(): void {
    const s = this._engine.getState();
    const sel = s.entries[0];
    this.setContent(
      hEl(
        'section',
        { className: 'ms-ent-shell' },
        hEl(
          'div',
          { className: 'ms-ent-head' },
          hEl(
            'strong',
            { className: 'ms-ent-title' },
            this.str('title', 'Web Components 合规审计回滚台'),
          ),
          sel
            ? hEl(
                'button',
                {
                  type: 'button',
                  className: 'ms-ent-btn ms-ent-btn--danger',
                  onClick: () => {
                    this._engine.rollbackEntry(sel.id);
                    this.render();
                  },
                },
                `↺ ${translate('enterprise.rollback')}`,
              )
            : null,
        ),
        hEl(
          'div',
          { className: 'ms-ent-sub' },
          `${s.entries.length} audit entries · latest: ${sel?.action ?? ''}`,
        ),
      ),
    );
  }
}

export function registerEnterpriseScenarioElements(): void {
  defineElement('ms-enterprise-form', MsEnterpriseFormElement);
  defineElement('ms-enterprise-table', MsEnterpriseTableElement);
  defineElement('ms-approval-workflow', MsApprovalWorkflowElement);
  defineElement('ms-permission-matrix', MsPermissionMatrixElement);
  defineElement('ms-import-wizard', MsImportWizardElement);
  defineElement('ms-audit-trail', MsAuditTrailElement);
}

import {
  applyFieldMask,
  createApprovalWorkflowEngine,
  createAuditTrailEngine,
  createEnterpriseFormEngine,
  createEnterpriseTableEngine,
  createImportWizardEngine,
  createPermissionMatrixEngine,
  type DataScope,
  type FieldMaskMode,
} from '@magic-scope/core';
import { defineComponent, h, ref } from 'vue';
import { useCoreStore } from '../composables/useCoreStore';
import { useMessages } from '../i18n';

/** Vue 3 企业级多步联动与子表表单引擎。 */
export const EnterpriseForm = defineComponent({
  name: 'MsEnterpriseForm',
  props: { title: { type: String, default: 'Vue 3 企业级多步联动表单' } },
  setup(props) {
    const t = useMessages();
    const engine = createEnterpriseFormEngine({
      steps: [
        { id: 'basic', title: '1. 基础信息' },
        { id: 'items', title: '2. 采购明细子表' },
      ],
      fields: [
        { name: 'projectName', label: '项目名称', type: 'text', step: 0, required: true },
        {
          name: 'department',
          label: '部门',
          type: 'select',
          step: 0,
          options: [
            { value: 'rd', label: '研发部' },
            { value: 'ai', label: 'AI 平台部' },
          ],
        },
        {
          name: 'items',
          label: '采购明细',
          type: 'array',
          step: 1,
          required: true,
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
          defaultRow: { sku: 'NVMe 存储阵', qty: 1, price: 12000 },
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
        projectName: 'Vue 3 边缘算力采购',
        department: 'rd',
        items: [{ sku: 'A100 节点', qty: 2, price: 28000 }],
      },
    });
    const state = useCoreStore(engine);
    return () => {
      const s = state.value;
      const rows = (s.values.items as Array<Record<string, unknown>>) ?? [];
      return h('section', { class: 'ms-ent-shell' }, [
        h('div', { class: 'ms-ent-head' }, [
          h('strong', { class: 'ms-ent-title' }, props.title),
          h(
            'span',
            { class: 'ms-ent-badge ms-ent-badge--primary' },
            `${t('enterprise.grandTotal')}: ¥${Number(s.values.grandTotal ?? 0).toLocaleString()}`,
          ),
        ]),
        h(
          'div',
          { class: 'ms-ent-steps' },
          engine.steps.map((st, idx) =>
            h(
              'button',
              {
                type: 'button',
                class: 'ms-ent-step',
                'data-active': s.stepIndex === idx ? '' : undefined,
                onClick: () => engine.goStep(idx),
              },
              st.title,
            ),
          ),
        ),
        s.stepIndex === 0
          ? h('div', { class: 'ms-ent-grid' }, [
              h('label', { class: 'ms-ent-field' }, [
                h('span', { class: 'ms-ent-label' }, '项目名称'),
                h('input', {
                  class: 'ms-ent-input',
                  value: String(s.values.projectName ?? ''),
                  onInput: (e: Event) =>
                    engine.setValue('projectName', (e.target as HTMLInputElement).value),
                }),
              ]),
              h('label', { class: 'ms-ent-field' }, [
                h('span', { class: 'ms-ent-label' }, '部门'),
                h(
                  'select',
                  {
                    class: 'ms-ent-select',
                    value: String(s.values.department ?? 'rd'),
                    onChange: (e: Event) =>
                      engine.setValue('department', (e.target as HTMLSelectElement).value),
                  },
                  [
                    h('option', { value: 'rd' }, '研发部'),
                    h('option', { value: 'ai' }, 'AI 平台部'),
                  ],
                ),
              ]),
            ])
          : h('div', { class: 'ms-ent-flow-chain' }, [
              h(
                'button',
                { type: 'button', class: 'ms-ent-btn', onClick: () => engine.addArrayRow('items') },
                `+ ${t('enterprise.addRow')}`,
              ),
              h(
                'div',
                { class: 'ms-ent-table-wrap' },
                h('table', { class: 'ms-ent-table' }, [
                  h(
                    'thead',
                    h('tr', [
                      h('th', '物料'),
                      h('th', '数量'),
                      h('th', '单价'),
                      h('th', t('enterprise.subtotal')),
                      h('th', '#'),
                    ]),
                  ),
                  h(
                    'tbody',
                    rows.map((row, rIdx) =>
                      h('tr', [
                        h('td', String(row.sku ?? '')),
                        h(
                          'td',
                          h('input', {
                            class: 'ms-ent-input',
                            type: 'number',
                            value: String(row.qty ?? 1),
                            onInput: (e: Event) =>
                              engine.setArrayCell(
                                'items',
                                rIdx,
                                'qty',
                                Number((e.target as HTMLInputElement).value),
                              ),
                          }),
                        ),
                        h('td', String(row.price ?? 0)),
                        h('td', h('strong', String(row.subtotal ?? 0))),
                        h(
                          'td',
                          h(
                            'button',
                            {
                              type: 'button',
                              class: 'ms-ent-btn ms-ent-btn--danger',
                              onClick: () => engine.removeArrayRow('items', rIdx),
                            },
                            t('enterprise.removeRow'),
                          ),
                        ),
                      ]),
                    ),
                  ),
                ]),
              ),
            ]),
        h('div', { class: 'ms-ent-actions' }, [
          s.stepIndex > 0
            ? h(
                'button',
                { type: 'button', class: 'ms-ent-btn', onClick: () => engine.prevStep() },
                t('enterprise.prevStep'),
              )
            : null,
          s.stepIndex === 0
            ? h(
                'button',
                {
                  type: 'button',
                  class: 'ms-ent-btn ms-ent-btn--primary',
                  onClick: () => void engine.nextStep(),
                },
                t('enterprise.nextStep'),
              )
            : h(
                'button',
                {
                  type: 'button',
                  class: 'ms-ent-btn ms-ent-btn--primary',
                  onClick: () => void engine.submit(),
                },
                t('enterprise.submit'),
              ),
        ]),
      ]);
    };
  },
});

/** Vue 3 企业级重度表格（多级表头 / 树形懒加载 / 汇总行）。 */
export const EnterpriseTable = defineComponent({
  name: 'MsEnterpriseTable',
  props: { title: { type: String, default: 'Vue 3 多级表头与树形懒加载表格' } },
  setup(props) {
    const t = useMessages();
    const engine = createEnterpriseTableEngine({
      columns: [
        { key: 'unit', title: '组织单元', width: 200, pinned: 'left', sortable: true },
        {
          key: 'rev',
          title: '季度财务（万元）',
          children: [
            { key: 'q1', title: 'Q1', width: 100, summary: 'sum' },
            { key: 'q2', title: 'Q2', width: 100, summary: 'sum' },
          ],
        },
        { key: 'status', title: '状态', width: 96, pinned: 'right', summary: 'count' },
      ],
      rows: [
        { id: 'v1', unit: '云原生基础架构部', q1: 420, q2: 495, status: '超额', hasChildren: true },
        { id: 'v2', unit: 'AI 算力平台部', q1: 310, q2: 460, status: '扩张' },
      ],
      loadChildren: async (r) => [
        { id: `${r.id}-c`, unit: '边缘计算子组', q1: 180, q2: 220, status: '健康' },
      ],
    });
    const state = useCoreStore(engine);
    return () => {
      void state.value;
      const headers = engine.getHeaderRows();
      const leaves = engine.getVisibleLeafColumns();
      const flat = engine.getFlatRows();
      const sum = engine.getSummaryValues();
      return h('section', { class: 'ms-ent-shell' }, [
        h('div', { class: 'ms-ent-head' }, [
          h('strong', { class: 'ms-ent-title' }, props.title),
          h('span', { class: 'ms-ent-badge' }, `${flat.length} rows`),
        ]),
        h(
          'div',
          { class: 'ms-ent-table-wrap' },
          h('table', { class: 'ms-ent-table' }, [
            h(
              'thead',
              headers.map((hr) =>
                h(
                  'tr',
                  hr.map((c) => h('th', { colspan: c.colSpan, rowspan: c.rowSpan }, c.title)),
                ),
              ),
            ),
            h(
              'tbody',
              flat.map((item) =>
                h(
                  'tr',
                  leaves.map((col, idx) =>
                    h(
                      'td',
                      {
                        style:
                          idx === 0
                            ? { paddingInlineStart: `${0.65 + item.depth * 1.1}rem` }
                            : undefined,
                      },
                      [
                        idx === 0 && item.hasChildren
                          ? h(
                              'button',
                              {
                                type: 'button',
                                class: 'ms-ent-btn',
                                style: { marginInlineEnd: '0.35rem', padding: '0.05rem 0.3rem' },
                                onClick: () => void engine.toggleExpand(item.row.id),
                              },
                              item.expanded ? '▾' : '▸',
                            )
                          : null,
                        String(item.row[col.key] ?? ''),
                      ],
                    ),
                  ),
                ),
              ),
            ),
            h(
              'tfoot',
              h(
                'tr',
                leaves.map((col, idx) =>
                  h('td', idx === 0 ? t('enterprise.summary') : String(sum[col.key] ?? '—')),
                ),
              ),
            ),
          ]),
        ),
      ]);
    };
  },
});

/** Vue 3 条件审批流仿真引擎。 */
export const ApprovalWorkflow = defineComponent({
  name: 'MsApprovalWorkflow',
  props: { title: { type: String, default: 'Vue 3 条件审批流仿真台' } },
  setup(props) {
    const t = useMessages();
    const engine = createApprovalWorkflowEngine(
      [
        {
          id: 'a1',
          title: '直属主管',
          type: 'approver',
          mode: 'or',
          assignees: ['林澈'],
          slaHours: 4,
          conditions: [],
        },
        {
          id: 'a2',
          title: '财务+法务会签',
          type: 'approver',
          mode: 'and',
          assignees: ['苏衡', '陈墨'],
          slaHours: 12,
          conditions: [{ field: 'amount', op: '>=', value: 10000 }],
        },
        {
          id: 'a3',
          title: 'VP 终审',
          type: 'approver',
          mode: 'or',
          assignees: ['陆远'],
          slaHours: 24,
          conditions: [{ field: 'amount', op: '>', value: 100000 }],
        },
      ],
      { amount: 30000, department: 'rd', category: 'cloud', urgent: false },
    );
    const state = useCoreStore(engine);
    return () => {
      const s = state.value;
      const hits = new Set(s.simResult.activeNodes.map((n) => n.id));
      return h('section', { class: 'ms-ent-shell' }, [
        h('div', { class: 'ms-ent-head' }, [
          h('strong', { class: 'ms-ent-title' }, props.title),
          h(
            'span',
            { class: 'ms-ent-badge ms-ent-badge--primary' },
            `SLA ${s.simResult.totalSlaHours}h`,
          ),
        ]),
        h('div', { class: 'ms-ent-actions' }, [
          h('span', { class: 'ms-ent-label' }, `${t('enterprise.simulate')}: ¥`),
          h('input', {
            class: 'ms-ent-input',
            type: 'number',
            style: { inlineSize: '130px' },
            value: s.simInput.amount,
            onInput: (e: Event) =>
              engine.setSimInput({ amount: Number((e.target as HTMLInputElement).value) }),
          }),
        ]),
        h(
          'div',
          { class: 'ms-ent-flow-chain' },
          s.nodes.map((n) =>
            h(
              'div',
              {
                class: 'ms-ent-stage',
                'data-hit': hits.has(n.id) ? '' : undefined,
                'data-skipped': !hits.has(n.id) ? '' : undefined,
              },
              `${n.title} (${n.mode.toUpperCase()}) · ${n.assignees.join(' / ')}`,
            ),
          ),
        ),
      ]);
    };
  },
});

/** Vue 3 RBAC 权限矩阵与脱敏台。 */
export const PermissionMatrix = defineComponent({
  name: 'MsPermissionMatrix',
  props: { title: { type: String, default: 'Vue 3 RBAC 权限与字段脱敏矩阵' } },
  setup(props) {
    const engine = createPermissionMatrixEngine(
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
      [
        {
          id: 'orders',
          label: '订单模块',
          actions: ['view', 'edit', 'approve'],
          sensitiveFields: [{ key: 'phone', label: '手机号', sample: '13800138921' }],
        },
      ],
    );
    const state = useCoreStore(engine);
    return () => {
      const s = state.value;
      const role = s.roles.find((r) => r.id === s.activeRoleId) ?? s.roles[0];
      if (!role) return null;
      const mode = (role.fieldMasks['orders.phone'] ?? 'none') as FieldMaskMode;
      return h('section', { class: 'ms-ent-shell' }, [
        h('div', { class: 'ms-ent-head' }, [
          h('strong', { class: 'ms-ent-title' }, props.title),
          h(
            'div',
            { class: 'ms-ent-actions' },
            s.roles.map((r) =>
              h(
                'button',
                {
                  type: 'button',
                  class: 'ms-ent-btn',
                  'data-active': s.activeRoleId === r.id ? '' : undefined,
                  onClick: () => engine.selectRole(r.id),
                },
                r.name,
              ),
            ),
          ),
        ]),
        h('div', { class: 'ms-ent-actions' }, [
          ...(['all', 'department', 'self'] as DataScope[]).map((sc) =>
            h(
              'button',
              {
                type: 'button',
                class: 'ms-ent-btn',
                'data-active': role.dataScope === sc ? '' : undefined,
                onClick: () => engine.setDataScope(role.id, sc),
              },
              `Scope: ${sc}`,
            ),
          ),
          h('code', applyFieldMask('13800138921', mode)),
        ]),
        h(
          'div',
          { class: 'ms-ent-actions' },
          (['view', 'edit', 'approve'] as const).map((act) =>
            h(
              'button',
              {
                type: 'button',
                class: 'ms-ent-btn',
                'data-active': engine.can(role.id, 'orders', act) ? '' : undefined,
                onClick: () => engine.toggleGrant(role.id, 'orders', act),
              },
              `orders:${act}`,
            ),
          ),
        ),
      ]);
    };
  },
});

/** Vue 3 批量 CSV 清洗纠错导入向导。 */
export const ImportWizard = defineComponent({
  name: 'MsImportWizard',
  props: { title: { type: String, default: 'Vue 3 CSV 清洗导入向导' } },
  setup(props) {
    const t = useMessages();
    const engine = createImportWizardEngine(
      [
        { key: 'name', label: '姓名', required: true },
        { key: 'email', label: '邮箱', required: true, unique: true, type: 'email' },
      ],
      '姓名,邮箱\n林澈, LIN@CORP.COM \n周屿,bad-email',
    );
    const state = useCoreStore(engine);
    const cleaned = ref(0);
    return () => {
      void state.value;
      const sum = engine.getSummary();
      return h('section', { class: 'ms-ent-shell' }, [
        h('div', { class: 'ms-ent-head' }, [
          h('strong', { class: 'ms-ent-title' }, props.title),
          h('div', { class: 'ms-ent-actions' }, [
            h(
              'button',
              {
                type: 'button',
                class: 'ms-ent-btn',
                onClick: () => {
                  cleaned.value = engine.autoCleanAll();
                },
              },
              t('enterprise.autoFix'),
            ),
            h(
              'button',
              {
                type: 'button',
                class: 'ms-ent-btn ms-ent-btn--primary',
                onClick: () => engine.commitValidRows(),
              },
              `${t('enterprise.commitImport')} (${sum.valid})`,
            ),
          ]),
        ]),
        h(
          'div',
          { class: 'ms-ent-sub' },
          `Valid: ${sum.valid} / Errors: ${sum.errors} / Cleaned: ${cleaned.value}`,
        ),
      ]);
    };
  },
});

/** Vue 3 合规审计追踪与快照回滚台。 */
export const AuditTrail = defineComponent({
  name: 'MsAuditTrail',
  props: { title: { type: String, default: 'Vue 3 审计追踪与快照回滚' } },
  setup(props) {
    const t = useMessages();
    const engine = createAuditTrailEngine([
      {
        id: 'AUD-V01',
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
    const state = useCoreStore(engine);
    return () => {
      const s = state.value;
      const sel = s.entries.find((e) => e.id === s.selectedId);
      const diffs = engine.getSelectedDiffs();
      return h('section', { class: 'ms-ent-shell' }, [
        h('div', { class: 'ms-ent-head' }, [
          h('strong', { class: 'ms-ent-title' }, props.title),
          sel
            ? h(
                'button',
                {
                  type: 'button',
                  class: 'ms-ent-btn ms-ent-btn--danger',
                  onClick: () => engine.rollbackEntry(sel.id),
                },
                `↺ ${t('enterprise.rollback')}`,
              )
            : null,
        ]),
        h(
          'div',
          { class: 'ms-ent-sub' },
          `${s.entries.length} entries · ${diffs.map((d) => `${d.field}: ${String(d.before)}→${String(d.after)}`).join(', ')}`,
        ),
      ]);
    };
  },
});

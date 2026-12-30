import {
  type ApprovalSimInput,
  type ApprovalStageNode,
  type AuditLogEntry,
  type AuditRiskLevel,
  applyFieldMask,
  createApprovalWorkflowEngine,
  createAuditTrailEngine,
  createEnterpriseFormEngine,
  createEnterpriseTableEngine,
  createImportWizardEngine,
  createPermissionMatrixEngine,
  type DataScope,
  type EnterpriseColumnNode,
  type EnterpriseCrossRule,
  type EnterpriseFieldSchema,
  type EnterpriseFormStep,
  type EnterpriseTreeRow,
  type FieldMaskMode,
  type ImportTargetField,
  type RbacModuleDef,
  type RbacRoleDef,
} from '@magic-scope/core';
import { useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useMessages } from '../i18n';

// —— 1. EnterpriseForm（企业级复杂联动与分步表单引擎） ——

export interface EnterpriseFormProps {
  title?: string;
  steps?: EnterpriseFormStep[];
  fields?: EnterpriseFieldSchema[];
  initialValues?: Record<string, unknown>;
  crossRules?: EnterpriseCrossRule[];
  externalValidator?: (values: Record<string, unknown>) => Record<string, string>;
  draftStorageKey?: string;
  onSubmit?: (values: Record<string, unknown>) => void | Promise<void>;
}

const DEFAULT_FORM_STEPS: EnterpriseFormStep[] = [
  { id: 'basic', title: '1. 申请基础信息', description: '部门联动成本中心与预算归属' },
  { id: 'items', title: '2. 采购明细子表', description: '动态增删行 · 自动汇总 · 跨字段联动审批' },
  { id: 'confirm', title: '3. 合规确认与提交', description: '汇总校验与本地草稿管理' },
];

const DEFAULT_FORM_FIELDS: EnterpriseFieldSchema[] = [
  {
    name: 'projectName',
    label: '采购项目名称',
    type: 'text',
    step: 0,
    required: true,
    minLength: 2,
    placeholder: '例如：华东集群 GPU 扩容',
  },
  {
    name: 'applicantEmail',
    label: '申请人邮箱',
    type: 'text',
    step: 0,
    required: true,
    email: true,
    placeholder: 'name@company.com',
  },
  {
    name: 'department',
    label: '归属部门',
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
    label: '成本中心（随部门联动）',
    type: 'select',
    step: 0,
    required: true,
    optionsWhen: (v) =>
      v.department === 'ai'
        ? [
            { value: 'CC-AI-GPU', label: 'CC-AI-GPU · 智算中心' },
            { value: 'CC-AI-LAB', label: 'CC-AI-LAB · 算法实验室' },
          ]
        : v.department === 'ops'
          ? [{ value: 'CC-OPS-EDGE', label: 'CC-OPS-EDGE · 边缘机房' }]
          : [
              { value: 'CC-RD-CORE', label: 'CC-RD-CORE · 内核研发' },
              { value: 'CC-RD-SEC', label: 'CC-RD-SEC · 安全基座' },
            ],
  },
  { name: 'startDate', label: '期望交付起始日', type: 'date', step: 0, required: true },
  { name: 'endDate', label: '期望验收截止日', type: 'date', step: 0, required: true },
  {
    name: 'items',
    label: '采购明细行',
    type: 'array',
    step: 1,
    required: true,
    columns: [
      { key: 'sku', label: '品名 / 规格', type: 'text', required: true },
      { key: 'qty', label: '数量', type: 'number', min: 1 },
      { key: 'unitPrice', label: '单价 (¥)', type: 'number', min: 0 },
      {
        key: 'subtotal',
        label: '小计 (¥)',
        type: 'number',
        computed: (r) => Number(r.qty ?? 0) * Number(r.unitPrice ?? 0),
      },
    ],
    defaultRow: { sku: '高速 SSD 阵列', qty: 2, unitPrice: 8500 },
  },
  {
    name: 'grandTotal',
    label: '采购合计总额 (¥)',
    type: 'number',
    step: 1,
    disabledWhen: () => true,
    compute: (v) =>
      Array.isArray(v.items)
        ? (v.items as Array<Record<string, unknown>>).reduce(
            (sum, row) => sum + Number(row.subtotal ?? 0),
            0,
          )
        : 0,
  },
  {
    name: 'vpJustification',
    label: '超 5 万 VP 特批理由（金额 > 50,000 自动显现）',
    type: 'textarea',
    step: 1,
    required: true,
    minLength: 6,
    placeholder: '请说明大额采购 ROI 与紧急程度…',
    visibleWhen: (v) => Number(v.grandTotal ?? 0) > 50000,
  },
  { name: 'needContract', label: '需同步法务电子签章', type: 'switch', step: 2 },
  {
    name: 'contractCode',
    label: '关联框架合同号（开启电子签章后必填）',
    type: 'text',
    step: 2,
    required: true,
    placeholder: 'CTR-2026-001',
    visibleWhen: (v) => Boolean(v.needContract),
  },
];

const DEFAULT_FORM_INITIAL: Record<string, unknown> = {
  projectName: '极光多区域算力扩容',
  applicantEmail: 'linche@aurora.dev',
  department: 'rd',
  costCenter: 'CC-RD-CORE',
  startDate: '2026-12-30',
  endDate: '2027-01-15',
  items: [
    { sku: 'A100 计算节点', qty: 2, unitPrice: 28000 },
    { sku: '100G 交换模块', qty: 4, unitPrice: 3200 },
  ],
  needContract: true,
  contractCode: 'CTR-2026-089',
  vpJustification: '',
};

const DEFAULT_CROSS_RULES: EnterpriseCrossRule[] = [
  {
    id: 'date-order',
    fields: ['endDate', 'startDate'],
    validate: (v) =>
      v.startDate && v.endDate && String(v.endDate) < String(v.startDate)
        ? '验收截止日不得早于交付起始日'
        : null,
  },
];

export function EnterpriseForm({
  title = '企业级多步联动与子表表单引擎',
  steps = DEFAULT_FORM_STEPS,
  fields = DEFAULT_FORM_FIELDS,
  initialValues = DEFAULT_FORM_INITIAL,
  crossRules = DEFAULT_CROSS_RULES,
  externalValidator,
  draftStorageKey = 'ms-ent-form-demo',
  onSubmit,
}: EnterpriseFormProps) {
  const t = useMessages();
  const engine = useMemo(
    () =>
      createEnterpriseFormEngine({
        steps,
        fields,
        initialValues,
        crossRules,
        ...(externalValidator ? { externalValidator } : {}),
        draftStorageKey,
      }),
    [steps, fields, initialValues, crossRules, externalValidator, draftStorageKey],
  );
  const state = useSyncExternalStore(engine.subscribe, engine.getState, engine.getState);
  const [notice, setNotice] = useState('');

  const activeFields = fields.filter(
    (f) => f.step === state.stepIndex && engine.isFieldVisible(f.name),
  );
  const errorEntries = Object.entries(state.errors);

  return (
    <section className="ms-ent-shell">
      <header className="ms-ent-head">
        <div>
          <h3 className="ms-ent-title">{title}</h3>
          <p className="ms-ent-sub">{steps[state.stepIndex]?.description ?? ''}</p>
        </div>
        <div className="ms-ent-actions">
          <button
            type="button"
            className="ms-ent-btn"
            onClick={() => {
              engine.saveDraft();
              setNotice(t('enterprise.draftSaved'));
            }}
          >
            {t('enterprise.saveDraft')}
          </button>
          <button
            type="button"
            className="ms-ent-btn"
            onClick={() => {
              engine.clearDraft();
              engine.reset();
              setNotice('');
            }}
          >
            {t('enterprise.reset')}
          </button>
        </div>
      </header>

      <div className="ms-ent-steps" role="tablist">
        {steps.map((s, idx) => {
          const stepHasErr = fields.some((f) => f.step === idx && Boolean(state.errors[f.name]));
          return (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={state.stepIndex === idx}
              className="ms-ent-step"
              data-active={state.stepIndex === idx ? '' : undefined}
              data-error={stepHasErr ? '' : undefined}
              onClick={() => engine.goStep(idx)}
            >
              <span>{s.title}</span>
              {stepHasErr ? <span>!</span> : null}
            </button>
          );
        })}
      </div>

      {errorEntries.length > 0 && (
        <div className="ms-ent-errbar" role="alert">
          <strong>{t('enterprise.errorsFound', { count: errorEntries.length })}</strong>
          {errorEntries.map(([fieldName, msg]) => {
            const target = fields.find((f) => f.name === fieldName);
            return (
              <button
                key={fieldName}
                type="button"
                className="ms-ent-btn ms-ent-btn--danger"
                onClick={() => {
                  if (target) engine.goStep(target.step);
                }}
              >
                {target?.label ?? fieldName}: {msg}
              </button>
            );
          })}
        </div>
      )}

      <div className="ms-ent-grid">
        {activeFields.map((field) => {
          const val = state.values[field.name];
          const err = state.errors[field.name];
          const disabled = engine.isFieldDisabled(field.name);

          if (field.type === 'array' && field.columns) {
            const rows = Array.isArray(val) ? (val as Array<Record<string, unknown>>) : [];
            return (
              <div key={field.name} className="ms-ent-field ms-ent-field--full">
                <div className="ms-ent-head" style={{ borderBlockEnd: 0, paddingBlockEnd: 0 }}>
                  <span className="ms-ent-label">{field.label}</span>
                  <button
                    type="button"
                    className="ms-ent-btn"
                    onClick={() => engine.addArrayRow(field.name)}
                  >
                    + {t('enterprise.addRow')}
                  </button>
                </div>
                <div className="ms-ent-table-wrap">
                  <table className="ms-ent-table">
                    <thead>
                      <tr>
                        {field.columns.map((col) => (
                          <th key={col.key}>{col.label}</th>
                        ))}
                        <th>#</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row, rIdx) => (
                        <tr
                          key={`${field.name}-${String(row.sku ?? '')}-${String(row.qty ?? '')}-${String(row.unitPrice ?? '')}-${rIdx === 0 ? 'a' : 'b'}`}
                        >
                          {field.columns?.map((col) => (
                            <td key={col.key}>
                              {col.computed ? (
                                <strong>{Number(row[col.key] ?? 0).toLocaleString()}</strong>
                              ) : (
                                <input
                                  className="ms-ent-input"
                                  type={col.type === 'number' ? 'number' : 'text'}
                                  value={String(row[col.key] ?? '')}
                                  onChange={(e) =>
                                    engine.setArrayCell(
                                      field.name,
                                      rIdx,
                                      col.key,
                                      col.type === 'number'
                                        ? Number(e.target.value)
                                        : e.target.value,
                                    )
                                  }
                                />
                              )}
                            </td>
                          ))}
                          <td>
                            <div className="ms-ent-actions">
                              <button
                                type="button"
                                className="ms-ent-btn"
                                onClick={() => engine.duplicateArrayRow(field.name, rIdx)}
                              >
                                {t('enterprise.duplicateRow')}
                              </button>
                              <button
                                type="button"
                                className="ms-ent-btn ms-ent-btn--danger"
                                onClick={() => engine.removeArrayRow(field.name, rIdx)}
                              >
                                {t('enterprise.removeRow')}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {err && <span className="ms-ent-err">{err}</span>}
              </div>
            );
          }

          const inputId = `ms-ent-f-${field.name}`;
          return (
            <div
              key={field.name}
              className={`ms-ent-field ${field.type === 'textarea' ? 'ms-ent-field--full' : ''}`}
            >
              <label htmlFor={inputId} className="ms-ent-label">
                {field.label}
                {field.required ? <span style={{ color: 'var(--ms-color-danger)' }}>*</span> : null}
              </label>
              {field.type === 'select' ? (
                <select
                  id={inputId}
                  className="ms-ent-select"
                  disabled={disabled}
                  value={String(val ?? '')}
                  onChange={(e) => engine.setValue(field.name, e.target.value)}
                >
                  {engine.getFieldOptions(field.name).map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              ) : field.type === 'textarea' ? (
                <textarea
                  id={inputId}
                  className="ms-ent-textarea"
                  rows={3}
                  disabled={disabled}
                  placeholder={field.placeholder}
                  value={String(val ?? '')}
                  onChange={(e) => engine.setValue(field.name, e.target.value)}
                />
              ) : field.type === 'switch' ? (
                <input
                  id={inputId}
                  type="checkbox"
                  checked={Boolean(val)}
                  disabled={disabled}
                  onChange={(e) => engine.setValue(field.name, e.target.checked)}
                />
              ) : (
                <input
                  id={inputId}
                  className="ms-ent-input"
                  type={
                    field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text'
                  }
                  disabled={disabled}
                  placeholder={field.placeholder}
                  value={String(val ?? '')}
                  onChange={(e) =>
                    engine.setValue(
                      field.name,
                      field.type === 'number' ? Number(e.target.value) : e.target.value,
                    )
                  }
                />
              )}
              {err && <span className="ms-ent-err">{err}</span>}
            </div>
          );
        })}
      </div>

      <footer className="ms-ent-head" style={{ borderBlockEnd: 0, paddingBlockEnd: 0 }}>
        <div className="ms-ent-actions">
          <span className="ms-ent-badge ms-ent-badge--primary">
            {t('enterprise.grandTotal')}: ¥{Number(state.values.grandTotal ?? 0).toLocaleString()}
          </span>
          {notice && <span className="ms-ent-badge ms-ent-badge--ok">{notice}</span>}
          {state.submittedAt && <span className="ms-ent-badge ms-ent-badge--ok">✓</span>}
        </div>
        <div className="ms-ent-actions">
          {state.stepIndex > 0 && (
            <button type="button" className="ms-ent-btn" onClick={() => engine.prevStep()}>
              {t('enterprise.prevStep')}
            </button>
          )}
          {state.stepIndex < steps.length - 1 ? (
            <button
              type="button"
              className="ms-ent-btn ms-ent-btn--primary"
              onClick={() => void engine.nextStep()}
            >
              {t('enterprise.nextStep')}
            </button>
          ) : (
            <button
              type="button"
              className="ms-ent-btn ms-ent-btn--primary"
              onClick={async () => {
                const ok = await engine.submit(onSubmit);
                if (ok) setNotice('✓');
              }}
            >
              {t('enterprise.submit')}
            </button>
          )}
        </div>
      </footer>
    </section>
  );
}

// —— 2. EnterpriseTable（企业级重度表格：多级表头 / 固定列 / 拖拽列宽 / 树形懒加载 / 汇总行） ——

export interface EnterpriseTableProps {
  title?: string;
  columns?: EnterpriseColumnNode[];
  rows?: EnterpriseTreeRow[];
  storageKey?: string;
  loadChildren?: (row: EnterpriseTreeRow) => Promise<EnterpriseTreeRow[]>;
}

const DEFAULT_TABLE_COLUMNS: EnterpriseColumnNode[] = [
  { key: 'unit', title: '组织 / 成本单元', width: 210, pinned: 'left', sortable: true },
  {
    key: 'revenueGroup',
    title: '营收与预算（万元）',
    children: [
      { key: 'q1', title: 'Q1 实际', width: 112, sortable: true, editable: true, summary: 'sum' },
      { key: 'q2', title: 'Q2 预测', width: 112, sortable: true, editable: true, summary: 'sum' },
      { key: 'margin', title: '毛利率 %', width: 110, sortable: true, summary: 'avg' },
    ],
  },
  {
    key: 'opsGroup',
    title: '运营指标',
    children: [
      { key: 'headcount', title: '编制人数', width: 105, sortable: true, summary: 'sum' },
      { key: 'owner', title: '负责人', width: 110, editable: true },
    ],
  },
  { key: 'status', title: '健康度', width: 100, pinned: 'right', summary: 'count' },
];

const DEFAULT_TABLE_ROWS: EnterpriseTreeRow[] = [
  {
    id: 'bu-cloud',
    unit: '云原生基础架构事业部',
    q1: 420,
    q2: 495,
    margin: 68.5,
    headcount: 84,
    owner: '林澈',
    status: '超额完成',
    hasChildren: true,
    children: [
      {
        id: 'bu-cloud-1',
        unit: '容器与网关组',
        q1: 240,
        q2: 280,
        margin: 71.2,
        headcount: 46,
        owner: '周屿',
        status: '健康',
      },
      {
        id: 'bu-cloud-2',
        unit: '可观测与链路组',
        q1: 180,
        q2: 215,
        margin: 64.8,
        headcount: 38,
        owner: '苏衡',
        status: '健康',
      },
    ],
  },
  {
    id: 'bu-ai',
    unit: 'AI 算力与模型平台部（异步懒加载）',
    q1: 310,
    q2: 460,
    margin: 62.4,
    headcount: 52,
    owner: '陈墨',
    status: '高速扩张',
    hasChildren: true,
  },
  {
    id: 'bu-sec',
    unit: '零信任安全与合规部',
    q1: 165,
    q2: 190,
    margin: 74.0,
    headcount: 29,
    owner: '陆远',
    status: '达标',
  },
];

async function defaultLazyLoad(row: EnterpriseTreeRow): Promise<EnterpriseTreeRow[]> {
  await new Promise((r) => setTimeout(r, 220));
  return [
    {
      id: `${row.id}-a`,
      unit: '推理调度引擎组',
      q1: 190,
      q2: 285,
      margin: 65.1,
      headcount: 31,
      owner: '沈宁',
      status: '健康',
    },
    {
      id: `${row.id}-b`,
      unit: '端侧 WebGPU 组',
      q1: 120,
      q2: 175,
      margin: 58.6,
      headcount: 21,
      owner: '顾川',
      status: '扩张',
    },
  ];
}

export function EnterpriseTable({
  title = '企业级重度表格（多级表头 · 树形懒加载 · 固定列 · 汇总）',
  columns = DEFAULT_TABLE_COLUMNS,
  rows = DEFAULT_TABLE_ROWS,
  storageKey = 'ms-ent-table-demo',
  loadChildren = defaultLazyLoad,
}: EnterpriseTableProps) {
  const t = useMessages();
  const engine = useMemo(
    () => createEnterpriseTableEngine({ columns, rows, storageKey, loadChildren }),
    [columns, rows, storageKey, loadChildren],
  );
  const state = useSyncExternalStore(engine.subscribe, engine.getState, engine.getState);
  const [colMenuOpen, setColMenuOpen] = useState(false);
  const [csvPreview, setCsvPreview] = useState('');
  const dragRef = useRef<{ key: string; startX: number; startW: number } | null>(null);

  const headerRows = engine.getHeaderRows();
  const leaves = engine.getVisibleLeafColumns();
  const allLeaves = engine.getLeafColumns();
  const pinnedOffsets = engine.getPinnedOffsets();
  const flatRows = engine.getFlatRows();
  const summary = engine.getSummaryValues();

  const startResize = (key: string, startX: number) => {
    dragRef.current = { key, startX, startW: state.widths[key] ?? 140 };
    const onMove = (e: PointerEvent) => {
      if (!dragRef.current) return;
      engine.resizeColumn(
        dragRef.current.key,
        dragRef.current.startW + (e.clientX - dragRef.current.startX),
      );
    };
    const onUp = () => {
      dragRef.current = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  return (
    <section className="ms-ent-shell">
      <header className="ms-ent-head">
        <div>
          <h3 className="ms-ent-title">{title}</h3>
          <p className="ms-ent-sub">
            {flatRows.length} rows · {leaves.length}/{allLeaves.length} cols
          </p>
        </div>
        <div className="ms-ent-actions">
          <input
            className="ms-ent-input"
            style={{ inlineSize: '150px' }}
            placeholder={t('scenario.search')}
            value={state.query}
            onChange={(e) => engine.setQuery(e.target.value)}
          />
          <button
            type="button"
            className="ms-ent-btn"
            data-active={colMenuOpen ? '' : undefined}
            onClick={() => setColMenuOpen((v) => !v)}
          >
            {t('enterprise.columns')}
          </button>
          <button
            type="button"
            className="ms-ent-btn"
            onClick={() => setCsvPreview(engine.exportCsv())}
          >
            {t('enterprise.exportCsv')}
          </button>
          <button type="button" className="ms-ent-btn" onClick={() => engine.resetView()}>
            {t('enterprise.reset')}
          </button>
        </div>
      </header>

      {colMenuOpen && (
        <div className="ms-ent-panel">
          <div className="ms-ent-actions">
            {allLeaves.map((col) => {
              const hidden = state.hiddenKeys.includes(col.key);
              const pin = state.pinnedMap[col.key] ?? null;
              return (
                <div
                  key={col.key}
                  className="ms-ent-badge"
                  style={{ gap: '0.35rem', padding: '0.25rem 0.5rem' }}
                >
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                    <input
                      type="checkbox"
                      checked={!hidden}
                      onChange={() => engine.toggleColumnVisible(col.key)}
                    />
                    <span>{col.title}</span>
                  </label>
                  <button
                    type="button"
                    className="ms-ent-btn"
                    style={{ padding: '0.1rem 0.35rem', fontSize: '0.68rem' }}
                    onClick={() =>
                      engine.pinColumn(
                        col.key,
                        pin === 'left' ? 'right' : pin === 'right' ? null : 'left',
                      )
                    }
                  >
                    {pin === 'left'
                      ? t('enterprise.pinLeft')
                      : pin === 'right'
                        ? t('enterprise.pinRight')
                        : t('enterprise.unpin')}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="ms-ent-table-wrap">
        <table className="ms-ent-table">
          <thead>
            {headerRows.map((row) => (
              <tr key={row.map((c) => c.key).join('|')}>
                {row.map((cell) => {
                  const pin = cell.isLeaf ? pinnedOffsets[cell.key] : undefined;
                  const width = cell.isLeaf
                    ? (state.widths[cell.key] ?? cell.column.width ?? 140)
                    : undefined;
                  return (
                    <th
                      key={cell.key}
                      colSpan={cell.colSpan}
                      rowSpan={cell.rowSpan}
                      className={pin ? 'ms-ent-pinned' : undefined}
                      style={{
                        minInlineSize: width ? `${width}px` : undefined,
                        insetInlineStart: pin?.side === 'left' ? `${pin.offset}px` : undefined,
                        insetInlineEnd: pin?.side === 'right' ? `${pin.offset}px` : undefined,
                        cursor: cell.isLeaf && cell.column.sortable ? 'pointer' : undefined,
                      }}
                      onClick={() => {
                        if (cell.isLeaf && cell.column.sortable) engine.toggleSort(cell.key);
                      }}
                    >
                      {cell.title}
                      {cell.isLeaf && state.sortKey === cell.key
                        ? state.sortDir === 'asc'
                          ? ' ↑'
                          : ' ↓'
                        : ''}
                      {cell.isLeaf && (
                        <span
                          className="ms-ent-resize"
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            startResize(cell.key, e.clientX);
                          }}
                        />
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {flatRows.map((item) => (
              <tr key={item.row.id}>
                {leaves.map((col, cIdx) => {
                  const pin = pinnedOffsets[col.key];
                  const val = item.row[col.key];
                  return (
                    <td
                      key={col.key}
                      className={pin ? 'ms-ent-pinned' : undefined}
                      style={{
                        insetInlineStart: pin?.side === 'left' ? `${pin.offset}px` : undefined,
                        insetInlineEnd: pin?.side === 'right' ? `${pin.offset}px` : undefined,
                        paddingInlineStart:
                          cIdx === 0 ? `${0.65 + item.depth * 1.1}rem` : undefined,
                      }}
                    >
                      {cIdx === 0 && item.hasChildren ? (
                        <button
                          type="button"
                          className="ms-ent-btn"
                          style={{ padding: '0.08rem 0.35rem', marginInlineEnd: '0.4rem' }}
                          onClick={() => void engine.toggleExpand(item.row.id)}
                        >
                          {item.loading ? '…' : item.expanded ? '▾' : '▸'}
                        </button>
                      ) : null}
                      {col.editable ? (
                        <input
                          className="ms-ent-input"
                          style={{ padding: '0.18rem 0.38rem', inlineSize: '96px' }}
                          value={String(val ?? '')}
                          onChange={(e) =>
                            engine.editCell(
                              item.row.id,
                              col.key,
                              typeof val === 'number' ? Number(e.target.value) : e.target.value,
                            )
                          }
                        />
                      ) : (
                        String(val ?? '')
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              {leaves.map((col, idx) => (
                <td key={`sum-${col.key}`}>
                  {idx === 0
                    ? t('enterprise.summary')
                    : summary[col.key] !== undefined
                      ? `${col.summary?.toUpperCase()}: ${summary[col.key]}`
                      : '—'}
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>

      {csvPreview && (
        <pre className="ms-ent-panel" style={{ margin: 0, overflowX: 'auto', fontSize: '0.72rem' }}>
          <code>{csvPreview}</code>
        </pre>
      )}
    </section>
  );
}

// —— 3. ApprovalWorkflow（企业多分支条件审批流 & 仿真沙箱） ——

export interface ApprovalWorkflowProps {
  title?: string;
  initialNodes?: ApprovalStageNode[];
  initialSimInput?: ApprovalSimInput;
}

const DEFAULT_APPROVAL_NODES: ApprovalStageNode[] = [
  {
    id: 's1',
    title: '直属主管初审',
    type: 'approver',
    mode: 'or',
    assignees: ['林澈', '周屿'],
    slaHours: 4,
    conditions: [],
  },
  {
    id: 's2',
    title: '财务 + 法务联合会签',
    type: 'approver',
    mode: 'and',
    assignees: ['苏衡(财务)', '陈墨(法务)'],
    slaHours: 12,
    escalateTo: 'CFO',
    conditions: [{ field: 'amount', op: '>=', value: 10000 }],
  },
  {
    id: 's3',
    title: '安全架构加急评估',
    type: 'approver',
    mode: 'or',
    assignees: ['陆远(安全)'],
    slaHours: 6,
    conditions: [{ field: 'urgent', op: '==', value: true }],
  },
  {
    id: 's4',
    title: 'VP 大额终审',
    type: 'approver',
    mode: 'or',
    assignees: ['执行副总裁'],
    slaHours: 24,
    conditions: [{ field: 'amount', op: '>', value: 100000 }],
  },
  {
    id: 's5',
    title: '财务归档抄送',
    type: 'cc',
    mode: 'or',
    assignees: ['财务审计组'],
    slaHours: 0,
    conditions: [],
  },
];

const DEFAULT_SIM_INPUT: ApprovalSimInput = {
  amount: 35000,
  department: 'rd',
  category: 'hardware',
  urgent: true,
};

export function ApprovalWorkflow({
  title = '企业条件审批流 & 路径实时仿真沙箱',
  initialNodes = DEFAULT_APPROVAL_NODES,
  initialSimInput = DEFAULT_SIM_INPUT,
}: ApprovalWorkflowProps) {
  const t = useMessages();
  const engine = useMemo(
    () => createApprovalWorkflowEngine(initialNodes, initialSimInput),
    [initialNodes, initialSimInput],
  );
  const state = useSyncExternalStore(engine.subscribe, engine.getState, engine.getState);
  const hitIds = new Set(state.simResult.activeNodes.map((n) => n.id));

  return (
    <section className="ms-ent-shell">
      <header className="ms-ent-head">
        <div>
          <h3 className="ms-ent-title">{title}</h3>
          <p className="ms-ent-sub">
            {state.simResult.activeNodes.length}/{state.nodes.length} stages hit · SLA{' '}
            {state.simResult.totalSlaHours}h
          </p>
        </div>
        <div className="ms-ent-actions">
          <button
            type="button"
            className="ms-ent-btn"
            onClick={() =>
              engine.addNode({
                title: '自定义复核节点',
                type: 'approver',
                mode: 'or',
                assignees: ['部门总监'],
                slaHours: 8,
                conditions: [{ field: 'amount', op: '>=', value: 50000 }],
              })
            }
          >
            + {t('enterprise.addRow')}
          </button>
        </div>
      </header>

      <div className="ms-ent-flow-layout">
        <div className="ms-ent-flow-chain">
          {state.nodes.map((node, idx) => {
            const hit = hitIds.has(node.id);
            return (
              <div
                key={node.id}
                className="ms-ent-stage"
                data-hit={hit ? '' : undefined}
                data-skipped={!hit ? '' : undefined}
              >
                <div className="ms-ent-head" style={{ borderBlockEnd: 0, paddingBlockEnd: 0 }}>
                  <strong>
                    {idx + 1}. {node.title}
                  </strong>
                  <div className="ms-ent-actions">
                    <span className={`ms-ent-badge ${hit ? 'ms-ent-badge--ok' : ''}`}>
                      {node.type === 'cc' ? 'CC' : node.mode === 'and' ? 'AND 会签' : 'OR 或签'}
                    </span>
                    <button
                      type="button"
                      className="ms-ent-btn"
                      onClick={() =>
                        engine.updateNode(node.id, { mode: node.mode === 'and' ? 'or' : 'and' })
                      }
                    >
                      {node.mode.toUpperCase()}
                    </button>
                    <button
                      type="button"
                      className="ms-ent-btn ms-ent-btn--danger"
                      onClick={() => engine.removeNode(node.id)}
                    >
                      {t('enterprise.removeRow')}
                    </button>
                  </div>
                </div>
                <div className="ms-ent-sub">
                  {node.assignees.join(' · ')} · SLA {node.slaHours}h
                  {node.conditions.length > 0
                    ? ` · IF ${node.conditions.map((c) => `${c.field} ${c.op} ${String(c.value)}`).join(' && ')}`
                    : ''}
                </div>
              </div>
            );
          })}
        </div>

        <aside className="ms-ent-panel">
          <strong>{t('enterprise.simulate')}</strong>
          <label className="ms-ent-field">
            <span className="ms-ent-label">申请金额 (¥)</span>
            <input
              className="ms-ent-input"
              type="number"
              step={5000}
              value={state.simInput.amount}
              onChange={(e) => engine.setSimInput({ amount: Number(e.target.value) })}
            />
          </label>
          <label className="ms-ent-field">
            <span className="ms-ent-label">申请部门</span>
            <select
              className="ms-ent-select"
              value={state.simInput.department}
              onChange={(e) => engine.setSimInput({ department: e.target.value })}
            >
              <option value="rd">研发部 (rd)</option>
              <option value="ai">AI 平台 (ai)</option>
              <option value="ops">运维部 (ops)</option>
            </select>
          </label>
          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              fontSize: '0.82rem',
            }}
          >
            <input
              type="checkbox"
              checked={state.simInput.urgent}
              onChange={(e) => engine.setSimInput({ urgent: e.target.checked })}
            />
            <span>加急通道 (urgent)</span>
          </label>
          <div className="ms-ent-badge ms-ent-badge--primary">
            命中路径: {state.simResult.activeNodes.map((n) => n.title).join(' → ')}
          </div>
          <div className="ms-ent-sub">
            预计总 SLA: <strong>{state.simResult.totalSlaHours}h</strong>
          </div>
        </aside>
      </div>
    </section>
  );
}

// —— 4. PermissionMatrix（企业 RBAC 权限矩阵 & 字段脱敏台） ——

export interface PermissionMatrixProps {
  title?: string;
  initialRoles?: RbacRoleDef[];
  modules?: RbacModuleDef[];
}

const DEFAULT_MODULES: RbacModuleDef[] = [
  {
    id: 'orders',
    label: '订单与结算',
    actions: ['view', 'create', 'edit', 'delete', 'export', 'approve'],
    sensitiveFields: [
      { key: 'phone', label: '客户手机号', sample: '13800138921' },
      { key: 'amount', label: '合同金额', sample: '¥185,000' },
    ],
  },
  {
    id: 'users',
    label: '组织与员工',
    actions: ['view', 'create', 'edit', 'delete', 'export'],
    sensitiveFields: [{ key: 'idCard', label: '证件号', sample: '310101199501018824' }],
  },
  {
    id: 'audit',
    label: '合规与审计',
    actions: ['view', 'export', 'approve'],
  },
];

const DEFAULT_ROLES: RbacRoleDef[] = [
  {
    id: 'analyst',
    name: '数据分析师',
    dataScope: 'department',
    grants: ['orders:view', 'orders:export', 'users:view'],
    fieldMasks: { 'orders.phone': 'partial', 'users.idCard': 'hidden' },
  },
  {
    id: 'manager',
    name: '业务主管（继承分析师）',
    extendsRoleId: 'analyst',
    dataScope: 'department',
    grants: ['orders:create', 'orders:edit', 'orders:approve', 'audit:view'],
    fieldMasks: { 'orders.phone': 'partial', 'users.idCard': 'partial' },
  },
  {
    id: 'superadmin',
    name: '安全管理员',
    extendsRoleId: 'manager',
    dataScope: 'all',
    grants: [
      'orders:delete',
      'users:create',
      'users:edit',
      'users:delete',
      'audit:export',
      'audit:approve',
    ],
    fieldMasks: { 'orders.phone': 'none', 'users.idCard': 'none' },
  },
];

const ALL_ACTIONS = ['view', 'create', 'edit', 'delete', 'export', 'approve'] as const;

export function PermissionMatrix({
  title = '企业 RBAC 权限矩阵 & 字段级脱敏策略台',
  initialRoles = DEFAULT_ROLES,
  modules = DEFAULT_MODULES,
}: PermissionMatrixProps) {
  const t = useMessages();
  const engine = useMemo(
    () => createPermissionMatrixEngine(initialRoles, modules),
    [initialRoles, modules],
  );
  const state = useSyncExternalStore(engine.subscribe, engine.getState, engine.getState);
  const activeRole = state.roles.find((r) => r.id === state.activeRoleId) ?? state.roles[0];
  const inherited = activeRole ? engine.getInheritedGrants(activeRole.id) : new Set<string>();
  const diffs =
    activeRole && state.compareRoleId && state.compareRoleId !== activeRole.id
      ? engine.diffRoles(activeRole.id, state.compareRoleId)
      : [];

  return (
    <section className="ms-ent-shell">
      <header className="ms-ent-head">
        <div>
          <h3 className="ms-ent-title">{title}</h3>
          <p className="ms-ent-sub">
            {activeRole?.name} · scope: {activeRole?.dataScope}
          </p>
        </div>
        <div className="ms-ent-actions">
          {state.roles.map((r) => (
            <button
              key={r.id}
              type="button"
              className="ms-ent-btn"
              data-active={state.activeRoleId === r.id ? '' : undefined}
              onClick={() => engine.selectRole(r.id)}
            >
              {r.name}
            </button>
          ))}
        </div>
      </header>

      {activeRole && (
        <>
          <div className="ms-ent-actions">
            {(['all', 'department', 'self'] as DataScope[]).map((sc) => (
              <button
                key={sc}
                type="button"
                className="ms-ent-btn"
                data-active={activeRole.dataScope === sc ? '' : undefined}
                onClick={() => engine.setDataScope(activeRole.id, sc)}
              >
                Scope: {sc}
              </button>
            ))}
            <select
              className="ms-ent-select"
              style={{ inlineSize: '180px' }}
              value={state.compareRoleId ?? ''}
              onChange={(e) => engine.setCompareRole(e.target.value || null)}
            >
              <option value="">{t('enterprise.compareRoles')}…</option>
              {state.roles
                .filter((r) => r.id !== activeRole.id)
                .map((r) => (
                  <option key={r.id} value={r.id}>
                    vs {r.name}
                  </option>
                ))}
            </select>
          </div>

          <div className="ms-ent-table-wrap">
            <table className="ms-ent-table">
              <thead>
                <tr>
                  <th>Module</th>
                  {ALL_ACTIONS.map((a) => (
                    <th key={a}>{a}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {state.modules.map((mod) => (
                  <tr key={mod.id}>
                    <td>
                      <button
                        type="button"
                        className="ms-ent-btn"
                        onClick={() => engine.toggleModuleAll(activeRole.id, mod.id)}
                      >
                        {mod.label}
                      </button>
                    </td>
                    {ALL_ACTIONS.map((act) => {
                      const supported = mod.actions.includes(act);
                      const key = `${mod.id}:${act}`;
                      const isInherited = inherited.has(key);
                      const checked = isInherited || activeRole.grants.includes(key);
                      return (
                        <td key={act}>
                          {supported ? (
                            <label
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.25rem',
                              }}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                disabled={isInherited}
                                onChange={() => engine.toggleGrant(activeRole.id, mod.id, act)}
                              />
                              <span
                                style={{ fontSize: '0.7rem', color: 'var(--ms-color-fg-muted)' }}
                              >
                                {isInherited ? '↑' : checked ? t('enterprise.allow') : ''}
                              </span>
                            </label>
                          ) : (
                            '—'
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="ms-ent-grid">
            {state.modules.flatMap((mod) =>
              (mod.sensitiveFields ?? []).map((sf) => {
                const mk = `${mod.id}.${sf.key}`;
                const mode = activeRole.fieldMasks[mk] ?? 'none';
                return (
                  <div key={mk} className="ms-ent-panel">
                    <div className="ms-ent-head" style={{ borderBlockEnd: 0, paddingBlockEnd: 0 }}>
                      <strong>
                        {mod.label} · {sf.label}
                      </strong>
                      <code>{applyFieldMask(sf.sample, mode)}</code>
                    </div>
                    <div className="ms-ent-actions">
                      {(['none', 'partial', 'hidden'] as FieldMaskMode[]).map((m) => (
                        <button
                          key={m}
                          type="button"
                          className="ms-ent-btn"
                          data-active={mode === m ? '' : undefined}
                          onClick={() => engine.setFieldMask(activeRole.id, mod.id, sf.key, m)}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              }),
            )}
          </div>

          {diffs.length > 0 && (
            <div className="ms-ent-panel">
              <strong>
                {t('enterprise.compareRoles')} ({diffs.length})
              </strong>
              <div className="ms-ent-actions">
                {diffs.map((d) => (
                  <span
                    key={d.permission}
                    className={`ms-ent-badge ${d.inA ? 'ms-ent-badge--ok' : 'ms-ent-badge--warn'}`}
                  >
                    {d.inA ? '+' : '-'} {d.permission}
                  </span>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}

// —— 5. ImportWizard（企业 4 步 CSV/TSV 清洗纠错导入向导） ——

export interface ImportWizardProps {
  title?: string;
  schema?: ImportTargetField[];
  initialCsv?: string;
  onCommit?: (rows: Array<Record<string, string>>) => void;
}

const DEFAULT_IMPORT_SCHEMA: ImportTargetField[] = [
  { key: 'name', label: '姓名', required: true, aliases: ['员工姓名', 'name'] },
  {
    key: 'email',
    label: '企业邮箱',
    required: true,
    unique: true,
    type: 'email',
    aliases: ['邮箱', 'email'],
  },
  { key: 'phone', label: '手机号', type: 'phone', aliases: ['手机', 'mobile'] },
  { key: 'budget', label: '季度预算', type: 'number', aliases: ['预算', 'amount'] },
];

const DEFAULT_CSV = [
  '员工姓名,邮箱,手机,预算',
  '林澈, LINCHE@AURORA.DEV ,138-0013-8001,¥24,000',
  '周屿,zhouyu@invalid,139 0013 8002,18500',
  '苏衡,suheng@aurora.dev,13700138003,31000',
  '陈墨,linche@aurora.dev,13600138004,¥19,500',
].join('\n');

export function ImportWizard({
  title = '企业批量 CSV 映射清洗与纠错导入向导',
  schema = DEFAULT_IMPORT_SCHEMA,
  initialCsv = DEFAULT_CSV,
  onCommit,
}: ImportWizardProps) {
  const t = useMessages();
  const engine = useMemo(() => createImportWizardEngine(schema, initialCsv), [schema, initialCsv]);
  const state = useSyncExternalStore(engine.subscribe, engine.getState, engine.getState);
  const [rawText, setRawText] = useState(initialCsv);
  const [cleanedMsg, setCleanedMsg] = useState('');
  const summary = engine.getSummary();
  const visibleRows =
    state.filterMode === 'errors'
      ? state.validated.filter((r) => Object.keys(r.errors).length > 0)
      : state.validated;

  return (
    <section className="ms-ent-shell">
      <header className="ms-ent-head">
        <div>
          <h3 className="ms-ent-title">{title}</h3>
          <p className="ms-ent-sub">
            Total {summary.total} · Valid {summary.valid} · Errors {summary.errors} · Duplicates{' '}
            {summary.duplicates}
          </p>
        </div>
        <div className="ms-ent-actions">
          <button
            type="button"
            className="ms-ent-btn"
            onClick={() => {
              const fixed = engine.autoCleanAll();
              setCleanedMsg(`✓ ${fixed} cells`);
            }}
          >
            {t('enterprise.autoFix')}
          </button>
          <button
            type="button"
            className="ms-ent-btn ms-ent-btn--primary"
            onClick={() => {
              const rows = engine.commitValidRows();
              onCommit?.(rows);
            }}
          >
            {t('enterprise.commitImport')} ({summary.valid})
          </button>
        </div>
      </header>

      <div className="ms-ent-actions">
        {([0, 1, 2, 3] as const).map((step) => (
          <button
            key={step}
            type="button"
            className="ms-ent-btn"
            data-active={state.step === step ? '' : undefined}
            onClick={() => engine.setStep(step)}
          >
            Step {step + 1}
          </button>
        ))}
        {cleanedMsg && <span className="ms-ent-badge ms-ent-badge--ok">{cleanedMsg}</span>}
        {state.committedCount !== null && (
          <span className="ms-ent-badge ms-ent-badge--ok">✓ {state.committedCount}</span>
        )}
      </div>

      {state.step === 0 && (
        <div className="ms-ent-panel">
          <textarea
            className="ms-ent-textarea"
            rows={5}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
          />
          <button
            type="button"
            className="ms-ent-btn ms-ent-btn--primary"
            onClick={() => engine.loadDelimited(rawText)}
          >
            Parse CSV / TSV →
          </button>
        </div>
      )}

      {state.step === 1 && (
        <div className="ms-ent-grid">
          {schema.map((f) => (
            <label key={f.key} className="ms-ent-field">
              <span className="ms-ent-label">
                {f.label} ({f.key})
              </span>
              <select
                className="ms-ent-select"
                value={state.mapping[f.key] ?? ''}
                onChange={(e) => engine.setMapping(f.key, e.target.value)}
              >
                <option value="">—</option>
                {state.headers.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
      )}

      {(state.step === 2 || state.step === 3) && (
        <>
          <div className="ms-ent-actions">
            <button
              type="button"
              className="ms-ent-btn"
              data-active={state.filterMode === 'all' ? '' : undefined}
              onClick={() => engine.setFilterMode('all')}
            >
              {t('enterprise.allRows')} ({summary.total})
            </button>
            <button
              type="button"
              className="ms-ent-btn ms-ent-btn--danger"
              data-active={state.filterMode === 'errors' ? '' : undefined}
              onClick={() => engine.setFilterMode('errors')}
            >
              {t('enterprise.errorsOnly')} ({summary.errors})
            </button>
          </div>
          <div className="ms-ent-table-wrap">
            <table className="ms-ent-table">
              <thead>
                <tr>
                  <th>#</th>
                  {schema.map((f) => (
                    <th key={f.key}>{f.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((row) => (
                  <tr key={row.rowIndex}>
                    <td>{row.rowIndex + 1}</td>
                    {schema.map((f) => {
                      const err = row.errors[f.key];
                      return (
                        <td key={f.key}>
                          <input
                            className="ms-ent-input"
                            style={{
                              borderColor: err ? 'var(--ms-color-danger)' : undefined,
                              minInlineSize: '120px',
                            }}
                            value={row.mapped[f.key] ?? ''}
                            onChange={(e) => engine.fixCell(row.rowIndex, f.key, e.target.value)}
                          />
                          {err && <div className="ms-ent-err">{err}</div>}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}

// —— 6. AuditTrail（企业合规审计追踪 & 快照回滚台） ——

export interface AuditTrailProps {
  title?: string;
  initialEntries?: AuditLogEntry[];
}

const DEFAULT_AUDIT_ENTRIES: AuditLogEntry[] = [
  {
    id: 'AUD-0001',
    timestamp: '2026-12-30 11:42:18',
    operator: '林澈',
    module: 'RBAC',
    action: 'UPDATE_ROLE_POLICY',
    entityId: 'ROLE-FINANCE',
    risk: 'critical',
    ip: '10.16.4.22',
    before: { dataScope: 'department', allowExport: false, phoneMask: 'partial' },
    after: { dataScope: 'all', allowExport: true, phoneMask: 'none' },
  },
  {
    id: 'AUD-0002',
    timestamp: '2026-12-30 10:15:09',
    operator: '苏衡',
    module: 'Budget',
    action: 'RAISE_THRESHOLD',
    entityId: 'POLICY-CAP-2026',
    risk: 'high',
    ip: '10.16.8.14',
    before: { maxSingleOrder: 50000, requireVp: true },
    after: { maxSingleOrder: 120000, requireVp: false },
  },
  {
    id: 'AUD-0003',
    timestamp: '2026-12-30 09:08:44',
    operator: '周屿',
    module: 'Gateway',
    action: 'UPDATE_RATE_LIMIT',
    entityId: 'GW-EAST-01',
    risk: 'medium',
    ip: '10.16.2.90',
    before: { rps: 2000, burst: 400 },
    after: { rps: 5000, burst: 1000 },
  },
];

export function AuditTrail({
  title = '企业合规审计追踪 & 字段级快照回滚台',
  initialEntries = DEFAULT_AUDIT_ENTRIES,
}: AuditTrailProps) {
  const t = useMessages();
  const engine = useMemo(() => createAuditTrailEngine(initialEntries), [initialEntries]);
  const state = useSyncExternalStore(engine.subscribe, engine.getState, engine.getState);
  const filtered = engine.getFilteredEntries();
  const selected = state.entries.find((e) => e.id === state.selectedId);
  const diffs = engine.getSelectedDiffs();

  return (
    <section className="ms-ent-shell">
      <header className="ms-ent-head">
        <div>
          <h3 className="ms-ent-title">{title}</h3>
          <p className="ms-ent-sub">{filtered.length} audit events</p>
        </div>
        <div className="ms-ent-actions">
          <input
            className="ms-ent-input"
            style={{ inlineSize: '150px' }}
            placeholder={t('scenario.search')}
            value={state.query}
            onChange={(e) => engine.setQuery(e.target.value)}
          />
          {(['all', 'critical', 'high', 'medium', 'low'] as Array<'all' | AuditRiskLevel>).map(
            (r) => (
              <button
                key={r}
                type="button"
                className="ms-ent-btn"
                data-active={state.riskFilter === r ? '' : undefined}
                onClick={() => engine.setRiskFilter(r)}
              >
                {r}
              </button>
            ),
          )}
        </div>
      </header>

      <div className="ms-ent-audit-layout">
        <div className="ms-ent-flow-chain">
          {filtered.map((entry) => (
            <button
              key={entry.id}
              type="button"
              className="ms-ent-audit-item"
              data-active={state.selectedId === entry.id ? '' : undefined}
              onClick={() => engine.selectEntry(entry.id)}
            >
              <div className="ms-ent-head" style={{ borderBlockEnd: 0, paddingBlockEnd: 0 }}>
                <strong>
                  {entry.id} · {entry.action}
                </strong>
                <span
                  className={`ms-ent-badge ${
                    entry.risk === 'critical' || entry.risk === 'high'
                      ? 'ms-ent-badge--danger'
                      : 'ms-ent-badge--warn'
                  }`}
                >
                  {entry.risk}
                </span>
              </div>
              <span className="ms-ent-sub">
                {entry.operator} · {entry.module} · {entry.entityId} · {entry.timestamp}
              </span>
            </button>
          ))}
        </div>

        <aside className="ms-ent-panel">
          {selected ? (
            <>
              <div className="ms-ent-head" style={{ borderBlockEnd: 0, paddingBlockEnd: 0 }}>
                <strong>
                  {selected.id} ({selected.entityId})
                </strong>
                <button
                  type="button"
                  className="ms-ent-btn ms-ent-btn--danger"
                  onClick={() => engine.rollbackEntry(selected.id)}
                >
                  ↺ {t('enterprise.rollback')}
                </button>
              </div>
              <div className="ms-ent-diff-row" style={{ fontWeight: 700 }}>
                <span>Field</span>
                <span>{t('enterprise.before')}</span>
                <span>{t('enterprise.after')}</span>
              </div>
              {diffs.map((d) => (
                <div key={d.field} className="ms-ent-diff-row">
                  <code>{d.field}</code>
                  <span className="ms-ent-diff-old">{JSON.stringify(d.before)}</span>
                  <span className="ms-ent-diff-new">{JSON.stringify(d.after)}</span>
                </div>
              ))}
            </>
          ) : null}
        </aside>
      </div>
    </section>
  );
}

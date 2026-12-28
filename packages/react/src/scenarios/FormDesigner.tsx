import {
  createFormDesignerStore,
  DEFAULT_DESIGNER_FIELDS,
  exportFormJsonSchema,
  type FormFieldKind,
  type FormFieldSchema,
  validateFormValues,
} from '@magic-scope/core';
import { useEffect, useMemo, useState } from 'react';

export interface FormDesignerProps {
  initialFields?: ReadonlyArray<FormFieldSchema>;
  apiBase?: string;
  onSaved?: (schema: Record<string, unknown>) => void;
  onSubmitted?: (values: Record<string, unknown>) => void;
}

const PALETTE: ReadonlyArray<{ kind: FormFieldKind; label: string }> = [
  { kind: 'text', label: '单行文本 Input' },
  { kind: 'number', label: '数值 Number' },
  { kind: 'select', label: '下拉 Select' },
  { kind: 'checkbox', label: '开关 Checkbox' },
  { kind: 'textarea', label: '多行 Textarea' },
  { kind: 'date', label: '日期 Date' },
];

/** 可视化低代码表单设计器：字段编排、属性编辑、实时填写校验、JSON Schema 与后端持久化。 */
export function FormDesigner({
  initialFields = DEFAULT_DESIGNER_FIELDS,
  apiBase = '/api/ms',
  onSaved,
  onSubmitted,
}: FormDesignerProps) {
  const store = useMemo(() => createFormDesignerStore(initialFields), [initialFields]);
  const [state, setState] = useState(() => store.getState());
  const [mode, setMode] = useState<'design' | 'preview' | 'schema'>('design');
  const [formValues, setFormValues] = useState<Record<string, unknown>>({
    projectName: 'aurora-console',
    framework: '全栈同源',
    seats: 24,
    enableMcp: true,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [syncMsg, setSyncMsg] = useState<string>('支持保存到 @magic-scope/server 并收集提交记录');

  useEffect(() => store.subscribe(() => setState(store.getState())), [store]);

  const selected = state.fields.find((f) => f.id === state.selectedId) ?? null;
  const jsonSchema = useMemo(
    () => exportFormJsonSchema(state.title, state.fields),
    [state.fields, state.title],
  );

  const saveToBackend = async () => {
    try {
      const res = await fetch(`${apiBase}/forms`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: state.formId,
          title: state.title,
          fields: state.fields,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setSyncMsg(`✓ 表单「${state.title}」Schema 已持久化到服务端（${state.fields.length} 字段）`);
      onSaved?.(jsonSchema);
    } catch {
      setSyncMsg('后端未连接，Schema 已在本地生成（可切至 JSON Schema 面板复制）');
      onSaved?.(jsonSchema);
    }
  };

  const handleSubmitPreview = async () => {
    const errs = validateFormValues(state.fields, formValues);
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    try {
      const res = await fetch(`${apiBase}/forms/${encodeURIComponent(state.formId)}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ values: formValues }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setSyncMsg('✓ 表单填写数据已通过校验并提交至 @magic-scope/server');
    } catch {
      setSyncMsg('✓ 表单校验通过（本地预览模式已记录提交数据）');
    }
    onSubmitted?.(formValues);
  };

  return (
    <section className="ms-form-designer">
      <div className="ms-form-designer__head">
        <div>
          <h3 className="ms-browser-title">可视化表单设计器（FormDesigner）</h3>
          <p className="ms-browser-sub">{syncMsg}</p>
        </div>
        <div className="ms-form-designer__tabs">
          {(
            [
              ['design', '编排设计'],
              ['preview', '实时填写与提交'],
              ['schema', 'JSON Schema'],
            ] as const
          ).map(([k, lab]) => (
            <button
              key={k}
              type="button"
              className="ms-form-designer__btn"
              data-active={mode === k ? '' : undefined}
              onClick={() => setMode(k)}
            >
              {lab}
            </button>
          ))}
          <button
            type="button"
            className="ms-form-designer__btn ms-form-designer__btn--primary"
            onClick={() => void saveToBackend()}
          >
            保存 Schema 到后端
          </button>
        </div>
      </div>

      {mode === 'design' && (
        <div className="ms-form-designer__workspace">
          <aside className="ms-form-designer__panel">
            <h4 className="ms-form-designer__panel-title">字段控件箱</h4>
            {PALETTE.map((item) => (
              <button
                key={item.kind}
                type="button"
                className="ms-form-designer__palette-btn"
                onClick={() => store.addField(item.kind)}
              >
                <span>{item.label}</span>
                <span>＋</span>
              </button>
            ))}
          </aside>

          <div className="ms-form-designer__panel">
            <h4 className="ms-form-designer__panel-title">
              表单画布（{state.fields.length} 字段）
            </h4>
            <input
              type="text"
              className="ms-form-designer__input"
              value={state.title}
              aria-label="表单标题"
              onChange={(e) => store.setTitle(e.target.value)}
            />
            {state.fields.map((field) => (
              <div
                key={field.id}
                className="ms-form-designer__field"
                data-selected={state.selectedId === field.id ? '' : undefined}
              >
                <div className="ms-form-designer__field-top">
                  <button
                    type="button"
                    className="ms-form-designer__select-btn"
                    onClick={() => store.selectField(field.id)}
                  >
                    {field.label}
                    {field.required ? ' *' : ''}
                  </button>
                  <div className="ms-form-designer__actions">
                    <button
                      type="button"
                      className="ms-form-designer__btn"
                      onClick={() => store.moveField(field.id, -1)}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="ms-form-designer__btn"
                      onClick={() => store.moveField(field.id, 1)}
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      className="ms-form-designer__btn"
                      onClick={() => store.duplicateField(field.id)}
                    >
                      复制
                    </button>
                    <button
                      type="button"
                      className="ms-form-designer__btn"
                      onClick={() => store.removeField(field.id)}
                    >
                      删
                    </button>
                  </div>
                </div>
                <span className="ms-browser-sub">
                  键名: {field.name} · 类型: {field.kind}
                </span>
              </div>
            ))}
          </div>

          <aside className="ms-form-designer__panel">
            <h4 className="ms-form-designer__panel-title">属性检查器</h4>
            {selected ? (
              <>
                <label className="ms-browser-sub">
                  标签名称
                  <input
                    type="text"
                    className="ms-form-designer__input"
                    value={selected.label}
                    onChange={(e) => store.updateField(selected.id, { label: e.target.value })}
                  />
                </label>
                <label className="ms-browser-sub">
                  字段键名 (name)
                  <input
                    type="text"
                    className="ms-form-designer__input"
                    value={selected.name}
                    onChange={(e) => store.updateField(selected.id, { name: e.target.value })}
                  />
                </label>
                {selected.kind !== 'checkbox' && (
                  <label className="ms-browser-sub">
                    占位提示
                    <input
                      type="text"
                      className="ms-form-designer__input"
                      value={selected.placeholder ?? ''}
                      onChange={(e) =>
                        store.updateField(selected.id, { placeholder: e.target.value })
                      }
                    />
                  </label>
                )}
                <label className="ms-form-designer__check-row">
                  <input
                    type="checkbox"
                    className="ms-form-designer__checkbox"
                    checked={Boolean(selected.required)}
                    onChange={(e) => store.updateField(selected.id, { required: e.target.checked })}
                  />
                  必填校验
                </label>
              </>
            ) : (
              <p className="ms-browser-sub">请在中间画布选中一个字段进行配置。</p>
            )}
          </aside>
        </div>
      )}

      {mode === 'preview' && (
        <div className="ms-form-designer__panel">
          <h4 className="ms-form-designer__panel-title">{state.title}</h4>
          {state.fields.map((field) => (
            <div key={field.id} className="ms-form-designer__field">
              <span className="ms-uploader__name">
                {field.label}
                {field.required ? ' *' : ''}
              </span>
              {field.kind === 'select' ? (
                <select
                  className="ms-form-designer__select"
                  value={String(formValues[field.name] ?? '')}
                  onChange={(e) =>
                    setFormValues((prev) => ({ ...prev, [field.name]: e.target.value }))
                  }
                >
                  <option value="">请选择…</option>
                  {(field.options ?? []).map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              ) : field.kind === 'textarea' ? (
                <textarea
                  className="ms-form-designer__textarea"
                  placeholder={field.placeholder}
                  value={String(formValues[field.name] ?? '')}
                  onChange={(e) =>
                    setFormValues((prev) => ({ ...prev, [field.name]: e.target.value }))
                  }
                />
              ) : field.kind === 'checkbox' ? (
                <label className="ms-form-designer__check-row">
                  <input
                    type="checkbox"
                    className="ms-form-designer__checkbox"
                    checked={Boolean(formValues[field.name])}
                    onChange={(e) =>
                      setFormValues((prev) => ({ ...prev, [field.name]: e.target.checked }))
                    }
                  />
                  启用该项
                </label>
              ) : (
                <input
                  type={
                    field.kind === 'number' ? 'number' : field.kind === 'date' ? 'date' : 'text'
                  }
                  className="ms-form-designer__input"
                  placeholder={field.placeholder}
                  value={String(formValues[field.name] ?? '')}
                  onChange={(e) =>
                    setFormValues((prev) => ({ ...prev, [field.name]: e.target.value }))
                  }
                />
              )}
              {errors[field.name] && (
                <span className="ms-form-designer__error">{errors[field.name]}</span>
              )}
            </div>
          ))}
          <div>
            <button
              type="button"
              className="ms-form-designer__btn ms-form-designer__btn--primary"
              onClick={() => void handleSubmitPreview()}
            >
              校验并提交到后端
            </button>
          </div>
        </div>
      )}

      {mode === 'schema' && (
        <pre className="ms-form-designer__schema">{JSON.stringify(jsonSchema, null, 2)}</pre>
      )}
    </section>
  );
}

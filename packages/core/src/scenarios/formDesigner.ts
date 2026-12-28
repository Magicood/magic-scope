/**
 * 可视化表单设计器内核（纯自研、框架无关）。
 * 支持字段编排、属性编辑、实时表单值校验以及标准 JSON Schema (Draft 2020-12) 导出。
 */

export type FormFieldKind = 'text' | 'number' | 'select' | 'checkbox' | 'textarea' | 'date';

export interface FormFieldSchema {
  readonly id: string;
  readonly name: string;
  readonly label: string;
  readonly kind: FormFieldKind;
  readonly required?: boolean | undefined;
  readonly placeholder?: string | undefined;
  readonly options?: ReadonlyArray<string> | undefined;
  readonly min?: number | undefined;
  readonly max?: number | undefined;
}

export interface FormDesignerState {
  readonly formId: string;
  readonly title: string;
  readonly fields: ReadonlyArray<FormFieldSchema>;
  readonly selectedId: string | null;
}

export const DEFAULT_DESIGNER_FIELDS: ReadonlyArray<FormFieldSchema> = [
  {
    id: 'f-project',
    name: 'projectName',
    label: '应用名称',
    kind: 'text',
    required: true,
    placeholder: '例如：aurora-console',
  },
  {
    id: 'f-framework',
    name: 'framework',
    label: '目标前端框架',
    kind: 'select',
    required: true,
    options: ['React 19', 'Vue 3', 'Web Components', '全栈同源'],
  },
  {
    id: 'f-seats',
    name: 'seats',
    label: '团队席位规模',
    kind: 'number',
    required: true,
    min: 1,
    max: 5000,
    placeholder: '20',
  },
  {
    id: 'f-mcp',
    name: 'enableMcp',
    label: '启用 MCP 智能研发接入',
    kind: 'checkbox',
  },
  {
    id: 'f-notes',
    name: 'notes',
    label: '补充需求说明',
    kind: 'textarea',
    placeholder: '描述业务场景、部署环境或定制主题需求…',
  },
];

export function createFormDesignerStore(
  initialFields: ReadonlyArray<FormFieldSchema> = DEFAULT_DESIGNER_FIELDS,
  title = '极光项目立项申请表',
) {
  let state: FormDesignerState = {
    formId: 'aurora-intake',
    title,
    fields: [...initialFields],
    selectedId: initialFields[0]?.id ?? null,
  };
  let seq = initialFields.length + 1;
  const listeners = new Set<() => void>();

  const emit = () => {
    for (const l of listeners) l();
  };

  return {
    getState: () => state,
    subscribe(fn: () => void) {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    setTitle(nextTitle: string) {
      state = { ...state, title: nextTitle };
      emit();
    },
    selectField(id: string | null) {
      state = { ...state, selectedId: id };
      emit();
    },
    addField(kind: FormFieldKind) {
      const idx = seq++;
      const labels: Record<FormFieldKind, string> = {
        text: '单行文本',
        number: '数值输入',
        select: '下拉选择',
        checkbox: '开关复选',
        textarea: '多行描述',
        date: '日期选择',
      };
      const field: FormFieldSchema = {
        id: `f-${idx}`,
        name: `field_${idx}`,
        label: `${labels[kind]} ${idx}`,
        kind,
        required: false,
        placeholder: kind === 'checkbox' ? undefined : `请输入${labels[kind]}`,
        options: kind === 'select' ? ['选项一', '选项二', '选项三'] : undefined,
      };
      state = {
        ...state,
        fields: [...state.fields, field],
        selectedId: field.id,
      };
      emit();
      return field;
    },
    updateField(id: string, patch: Partial<FormFieldSchema>) {
      state = {
        ...state,
        fields: state.fields.map((f) => (f.id === id ? { ...f, ...patch } : f)),
      };
      emit();
    },
    removeField(id: string) {
      const nextFields = state.fields.filter((f) => f.id !== id);
      state = {
        ...state,
        fields: nextFields,
        selectedId: state.selectedId === id ? (nextFields[0]?.id ?? null) : state.selectedId,
      };
      emit();
    },
    moveField(id: string, delta: -1 | 1) {
      const idx = state.fields.findIndex((f) => f.id === id);
      const target = idx + delta;
      if (idx < 0 || target < 0 || target >= state.fields.length) return;
      const copy = [...state.fields];
      const [item] = copy.splice(idx, 1);
      if (!item) return;
      copy.splice(target, 0, item);
      state = { ...state, fields: copy };
      emit();
    },
    duplicateField(id: string) {
      const orig = state.fields.find((f) => f.id === id);
      if (!orig) return;
      const idx = seq++;
      const copy: FormFieldSchema = {
        ...orig,
        id: `f-${idx}`,
        name: `${orig.name}_copy_${idx}`,
        label: `${orig.label}（副本）`,
      };
      const pos = state.fields.findIndex((f) => f.id === id);
      const nextFields = [...state.fields];
      nextFields.splice(pos + 1, 0, copy);
      state = { ...state, fields: nextFields, selectedId: copy.id };
      emit();
    },
  };
}

export function validateFormValues(
  fields: ReadonlyArray<FormFieldSchema>,
  values: Record<string, unknown>,
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const f of fields) {
    const val = values[f.name];
    if (f.required) {
      if (f.kind === 'checkbox') {
        if (val !== true) errors[f.name] = `请勾选「${f.label}」`;
      } else if (val === undefined || val === null || String(val).trim() === '') {
        errors[f.name] = `「${f.label}」为必填项`;
        continue;
      }
    }
    if (f.kind === 'number' && val !== undefined && val !== '' && val !== null) {
      const n = Number(val);
      if (Number.isNaN(n)) {
        errors[f.name] = `「${f.label}」须为有效数字`;
      } else {
        if (f.min !== undefined && n < f.min) errors[f.name] = `不能小于 ${f.min}`;
        if (f.max !== undefined && n > f.max) errors[f.name] = `不能大于 ${f.max}`;
      }
    }
  }
  return errors;
}

export function exportFormJsonSchema(
  title: string,
  fields: ReadonlyArray<FormFieldSchema>,
): Record<string, unknown> {
  const properties: Record<string, Record<string, unknown>> = {};
  const required: string[] = [];

  for (const f of fields) {
    if (f.required) required.push(f.name);
    if (f.kind === 'number') {
      const prop: Record<string, unknown> = { type: 'number', title: f.label };
      if (f.min !== undefined) prop.minimum = f.min;
      if (f.max !== undefined) prop.maximum = f.max;
      properties[f.name] = prop;
    } else if (f.kind === 'checkbox') {
      properties[f.name] = { type: 'boolean', title: f.label };
    } else if (f.kind === 'select') {
      properties[f.name] = {
        type: 'string',
        title: f.label,
        enum: f.options ?? [],
      };
    } else if (f.kind === 'date') {
      properties[f.name] = { type: 'string', format: 'date', title: f.label };
    } else {
      properties[f.name] = { type: 'string', title: f.label };
    }
  }

  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    title,
    type: 'object',
    properties,
    required,
  };
}

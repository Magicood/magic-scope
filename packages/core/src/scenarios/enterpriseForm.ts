import { createStore, type Store } from '../store';

export type EnterpriseFieldType =
  | 'text'
  | 'number'
  | 'select'
  | 'date'
  | 'textarea'
  | 'switch'
  | 'array';

export interface EnterpriseFieldOption {
  value: string;
  label: string;
}

export interface EnterpriseArrayColumn {
  key: string;
  label: string;
  type: 'text' | 'number' | 'select';
  options?: EnterpriseFieldOption[];
  required?: boolean;
  min?: number;
  computed?: (row: Record<string, unknown>) => number | string;
}

export interface EnterpriseFieldSchema {
  name: string;
  label: string;
  type: EnterpriseFieldType;
  step: number;
  placeholder?: string;
  required?: boolean;
  min?: number;
  max?: number;
  minLength?: number;
  maxLength?: number;
  pattern?: RegExp;
  patternMessage?: string;
  email?: boolean;
  options?: EnterpriseFieldOption[];
  /** 动态联动：根据当前表单值动态决定是否显示（隐藏字段不参与校验）。 */
  visibleWhen?: (values: Record<string, unknown>) => boolean;
  /** 动态联动：根据当前表单值决定是否禁用。 */
  disabledWhen?: (values: Record<string, unknown>) => boolean;
  /** 动态选项联动（例如部门改变后联动成本中心 / 审批人）。 */
  optionsWhen?: (values: Record<string, unknown>) => EnterpriseFieldOption[];
  /** 派生计算字段（值随依赖字段变化自动重算）。 */
  compute?: (values: Record<string, unknown>) => unknown;
  /** 字段级同步校验器。 */
  validate?: (value: unknown, values: Record<string, unknown>) => string | null;
  /** 字段级异步校验器（带防竞态序号，适合查重 / 远程预算校验）。 */
  asyncValidate?: (value: unknown, values: Record<string, unknown>) => Promise<string | null>;
  /** 当 type === 'array' 时的可重复子表列定义。 */
  columns?: EnterpriseArrayColumn[];
  /** 当 type === 'array' 时的新增行模板。 */
  defaultRow?: Record<string, unknown>;
}

export interface EnterpriseCrossRule {
  id: string;
  fields: string[];
  validate: (values: Record<string, unknown>) => string | null;
}

export interface EnterpriseFormStep {
  id: string;
  title: string;
  description?: string;
}

export interface EnterpriseFormState {
  stepIndex: number;
  values: Record<string, unknown>;
  errors: Record<string, string>;
  touched: Record<string, boolean>;
  validatingFields: string[];
  dirty: boolean;
  submitting: boolean;
  submittedAt: number | null;
  draftSavedAt: number | null;
}

export interface EnterpriseFormOptions {
  steps: EnterpriseFormStep[];
  fields: EnterpriseFieldSchema[];
  initialValues?: Record<string, unknown>;
  crossRules?: EnterpriseCrossRule[];
  /** 外部 Schema 校验适配器钩子（可直接接入 Zod / Valibot / Yup 等）。 */
  externalValidator?: (values: Record<string, unknown>) => Record<string, string>;
  /** 本地草稿存储键名（留空则不自动读写 localStorage）。 */
  draftStorageKey?: string;
}

export interface EnterpriseFormEngine extends Store<EnterpriseFormState> {
  readonly steps: EnterpriseFormStep[];
  readonly fields: EnterpriseFieldSchema[];
  isFieldVisible(name: string): boolean;
  isFieldDisabled(name: string): boolean;
  getFieldOptions(name: string): EnterpriseFieldOption[];
  setValue(name: string, value: unknown): void;
  setArrayCell(arrayName: string, rowIndex: number, colKey: string, value: unknown): void;
  addArrayRow(arrayName: string, row?: Record<string, unknown>): void;
  removeArrayRow(arrayName: string, rowIndex: number): void;
  duplicateArrayRow(arrayName: string, rowIndex: number): void;
  moveArrayRow(arrayName: string, fromIndex: number, toIndex: number): void;
  computeArrayTotal(arrayName: string, colKey: string): number;
  validateField(name: string): Promise<string | null>;
  validateStep(stepIndex?: number): Promise<boolean>;
  validateAll(): Promise<boolean>;
  nextStep(): Promise<boolean>;
  prevStep(): void;
  goStep(index: number): void;
  submit(onValid?: (values: Record<string, unknown>) => void | Promise<void>): Promise<boolean>;
  saveDraft(): boolean;
  restoreDraft(): boolean;
  clearDraft(): void;
  reset(): void;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function cloneValues(v: Record<string, unknown>): Record<string, unknown> {
  return JSON.parse(JSON.stringify(v)) as Record<string, unknown>;
}

/**
 * 纯自研企业级复杂联动与分步表单引擎（零第三方 Schema/表单库依赖）：
 * 支持多步向导、显隐/禁用/选项/派生联动图、可重复明细子表与实时汇总、
 * 跨字段联合校验、防竞态异步校验、外部 Zod/Valibot 校验适配器与本地草稿自动恢复。
 */
export function createEnterpriseFormEngine(options: EnterpriseFormOptions): EnterpriseFormEngine {
  const { steps, fields, crossRules = [], externalValidator, draftStorageKey } = options;
  const fieldByName = new Map(fields.map((f) => [f.name, f]));
  const asyncSeq = new Map<string, number>();

  const recomputeDerived = (rawValues: Record<string, unknown>): Record<string, unknown> => {
    const next = { ...rawValues };
    for (const f of fields) {
      if (f.type === 'array' && f.columns && Array.isArray(next[f.name])) {
        const rows = (next[f.name] as Array<Record<string, unknown>>).map((row) => {
          const r = { ...row };
          for (const col of f.columns ?? []) {
            if (col.computed) r[col.key] = col.computed(r);
          }
          return r;
        });
        next[f.name] = rows;
      }
    }
    for (const f of fields) {
      if (f.compute) {
        next[f.name] = f.compute(next);
      }
    }
    return next;
  };

  const baseInitial = recomputeDerived(cloneValues(options.initialValues ?? {}));
  const store = createStore<EnterpriseFormState>({
    stepIndex: 0,
    values: cloneValues(baseInitial),
    errors: {},
    touched: {},
    validatingFields: [],
    dirty: false,
    submitting: false,
    submittedAt: null,
    draftSavedAt: null,
  });

  const isFieldVisible = (name: string, values = store.getState().values): boolean => {
    const f = fieldByName.get(name);
    if (!f) return false;
    return f.visibleWhen ? f.visibleWhen(values) : true;
  };

  const isFieldDisabled = (name: string, values = store.getState().values): boolean => {
    const f = fieldByName.get(name);
    if (!f) return false;
    return f.disabledWhen ? f.disabledWhen(values) : false;
  };

  const getFieldOptions = (name: string): EnterpriseFieldOption[] => {
    const f = fieldByName.get(name);
    if (!f) return [];
    const values = store.getState().values;
    return f.optionsWhen ? f.optionsWhen(values) : (f.options ?? []);
  };

  const validateSingleSync = (
    field: EnterpriseFieldSchema,
    values: Record<string, unknown>,
  ): string | null => {
    if (!isFieldVisible(field.name, values)) return null;
    const val = values[field.name];

    if (field.type === 'array') {
      const rows = Array.isArray(val) ? (val as Array<Record<string, unknown>>) : [];
      if (field.required && rows.length === 0) return `${field.label}至少需要 1 条明细`;
      for (let i = 0; i < rows.length; i += 1) {
        const row = rows[i] ?? {};
        for (const col of field.columns ?? []) {
          const cell = row[col.key];
          if (col.required && (cell === undefined || cell === null || String(cell).trim() === '')) {
            return `第 ${i + 1} 行「${col.label}」不能为空`;
          }
          if (col.type === 'number' && col.min !== undefined && Number(cell) < col.min) {
            return `第 ${i + 1} 行「${col.label}」不能小于 ${col.min}`;
          }
        }
      }
      return field.validate ? field.validate(val, values) : null;
    }

    const empty =
      val === undefined || val === null || (typeof val === 'string' && val.trim() === '');
    if (field.required && empty) return `${field.label}为必填项`;
    if (!empty) {
      if (field.type === 'number') {
        const num = Number(val);
        if (!Number.isFinite(num)) return `${field.label}必须为有效数字`;
        if (field.min !== undefined && num < field.min)
          return `${field.label}不能小于 ${field.min}`;
        if (field.max !== undefined && num > field.max)
          return `${field.label}不能大于 ${field.max}`;
      }
      if (typeof val === 'string') {
        if (field.minLength !== undefined && val.length < field.minLength) {
          return `${field.label}至少需要 ${field.minLength} 个字符`;
        }
        if (field.maxLength !== undefined && val.length > field.maxLength) {
          return `${field.label}最多允许 ${field.maxLength} 个字符`;
        }
        if (field.email && !EMAIL_RE.test(val)) return `${field.label}邮箱格式不正确`;
        if (field.pattern && !field.pattern.test(val)) {
          return field.patternMessage ?? `${field.label}格式不正确`;
        }
      }
    }
    return field.validate ? field.validate(val, values) : null;
  };

  const validateField = async (name: string): Promise<string | null> => {
    const field = fieldByName.get(name);
    if (!field) return null;
    const values = store.getState().values;
    const syncErr = validateSingleSync(field, values);
    if (syncErr) {
      store.setState((s) => ({ ...s, errors: { ...s.errors, [name]: syncErr } }));
      return syncErr;
    }

    if (field.asyncValidate && isFieldVisible(name, values)) {
      const seq = (asyncSeq.get(name) ?? 0) + 1;
      asyncSeq.set(name, seq);
      store.setState((s) => ({
        ...s,
        validatingFields: s.validatingFields.includes(name)
          ? s.validatingFields
          : [...s.validatingFields, name],
      }));
      const asyncErr = await field.asyncValidate(values[name], values);
      if (asyncSeq.get(name) !== seq) return null;
      store.setState((s) => {
        const nextErrors = { ...s.errors };
        if (asyncErr) nextErrors[name] = asyncErr;
        else delete nextErrors[name];
        return {
          ...s,
          errors: nextErrors,
          validatingFields: s.validatingFields.filter((x) => x !== name),
        };
      });
      return asyncErr;
    }

    store.setState((s) => {
      if (!(name in s.errors)) return s;
      const nextErrors = { ...s.errors };
      delete nextErrors[name];
      return { ...s, errors: nextErrors };
    });
    return null;
  };

  const runValidation = async (targetFields: EnterpriseFieldSchema[]): Promise<boolean> => {
    const values = store.getState().values;
    const nextErrors: Record<string, string> = { ...store.getState().errors };
    const targetNames = new Set(targetFields.map((f) => f.name));

    for (const f of targetFields) {
      delete nextErrors[f.name];
      const err = validateSingleSync(f, values);
      if (err) nextErrors[f.name] = err;
    }

    for (const rule of crossRules) {
      if (!rule.fields.some((fn) => targetNames.has(fn))) continue;
      if (!rule.fields.every((fn) => isFieldVisible(fn, values))) continue;
      const err = rule.validate(values);
      const anchor = rule.fields[0];
      if (err && anchor && !nextErrors[anchor]) {
        nextErrors[anchor] = err;
      }
    }

    if (externalValidator) {
      const ext = externalValidator(values);
      for (const [k, msg] of Object.entries(ext)) {
        if (targetNames.has(k) && msg && !nextErrors[k]) {
          nextErrors[k] = msg;
        }
      }
    }

    // 执行异步字段校验
    const asyncTargets = targetFields.filter(
      (f) => f.asyncValidate && !nextErrors[f.name] && isFieldVisible(f.name, values),
    );
    if (asyncTargets.length > 0) {
      await Promise.all(
        asyncTargets.map(async (f) => {
          const msg = await f.asyncValidate?.(values[f.name], values);
          if (msg) nextErrors[f.name] = msg;
        }),
      );
    }

    const touchedPatch: Record<string, boolean> = {};
    for (const f of targetFields) touchedPatch[f.name] = true;

    store.setState((s) => ({
      ...s,
      errors: nextErrors,
      touched: { ...s.touched, ...touchedPatch },
    }));

    return targetFields.every((f) => !nextErrors[f.name]);
  };

  const setValue = (name: string, value: unknown): void => {
    store.setState((s) => {
      const nextValues = recomputeDerived({ ...s.values, [name]: value });
      const nextErrors = { ...s.errors };
      // 隐藏字段自动清错；联动选项失配时自动清空
      for (const f of fields) {
        if (!isFieldVisible(f.name, nextValues)) {
          delete nextErrors[f.name];
        } else if (f.optionsWhen) {
          const allowed = f.optionsWhen(nextValues).map((o) => o.value);
          const cur = nextValues[f.name];
          if (typeof cur === 'string' && cur && allowed.length > 0 && !allowed.includes(cur)) {
            nextValues[f.name] = allowed[0] ?? '';
          }
        }
      }
      const field = fieldByName.get(name);
      if (field) {
        const err = validateSingleSync(field, nextValues);
        if (err) nextErrors[name] = err;
        else delete nextErrors[name];
      }
      return {
        ...s,
        values: nextValues,
        errors: nextErrors,
        touched: { ...s.touched, [name]: true },
        dirty: true,
      };
    });
  };

  const updateArray = (
    arrayName: string,
    updater: (rows: Array<Record<string, unknown>>) => Array<Record<string, unknown>>,
  ): void => {
    const cur = store.getState().values[arrayName];
    const rows = Array.isArray(cur) ? [...(cur as Array<Record<string, unknown>>)] : [];
    setValue(arrayName, updater(rows));
  };

  const computeArrayTotal = (arrayName: string, colKey: string): number => {
    const cur = store.getState().values[arrayName];
    if (!Array.isArray(cur)) return 0;
    return (cur as Array<Record<string, unknown>>).reduce((acc, row) => {
      const n = Number(row[colKey]);
      return acc + (Number.isFinite(n) ? n : 0);
    }, 0);
  };

  const saveDraft = (): boolean => {
    if (!draftStorageKey || typeof localStorage === 'undefined') return false;
    try {
      const now = Date.now();
      localStorage.setItem(
        draftStorageKey,
        JSON.stringify({
          stepIndex: store.getState().stepIndex,
          values: store.getState().values,
          savedAt: now,
        }),
      );
      store.setState((s) => ({ ...s, draftSavedAt: now }));
      return true;
    } catch {
      return false;
    }
  };

  const restoreDraft = (): boolean => {
    if (!draftStorageKey || typeof localStorage === 'undefined') return false;
    try {
      const raw = localStorage.getItem(draftStorageKey);
      if (!raw) return false;
      const parsed = JSON.parse(raw) as {
        stepIndex?: number;
        values?: Record<string, unknown>;
        savedAt?: number;
      };
      if (!parsed.values) return false;
      store.setState((s) => ({
        ...s,
        stepIndex: Math.min(Math.max(0, parsed.stepIndex ?? 0), Math.max(0, steps.length - 1)),
        values: recomputeDerived(parsed.values ?? {}),
        draftSavedAt: parsed.savedAt ?? Date.now(),
        dirty: true,
      }));
      return true;
    } catch {
      return false;
    }
  };

  const clearDraft = (): void => {
    if (draftStorageKey && typeof localStorage !== 'undefined') {
      try {
        localStorage.removeItem(draftStorageKey);
      } catch {
        // 忽略隐私模式
      }
    }
    store.setState((s) => ({ ...s, draftSavedAt: null }));
  };

  return {
    steps,
    fields,
    getState: store.getState,
    subscribe: store.subscribe,
    isFieldVisible: (name) => isFieldVisible(name),
    isFieldDisabled: (name) => isFieldDisabled(name),
    getFieldOptions,
    setValue,
    setArrayCell(arrayName, rowIndex, colKey, value) {
      updateArray(arrayName, (rows) =>
        rows.map((r, i) => (i === rowIndex ? { ...r, [colKey]: value } : r)),
      );
    },
    addArrayRow(arrayName, row) {
      const def = fieldByName.get(arrayName)?.defaultRow ?? {};
      updateArray(arrayName, (rows) => [...rows, { ...cloneValues(def), ...(row ?? {}) }]);
    },
    removeArrayRow(arrayName, rowIndex) {
      updateArray(arrayName, (rows) => rows.filter((_, i) => i !== rowIndex));
    },
    duplicateArrayRow(arrayName, rowIndex) {
      updateArray(arrayName, (rows) => {
        const target = rows[rowIndex];
        if (!target) return rows;
        const copy = cloneValues(target);
        return [...rows.slice(0, rowIndex + 1), copy, ...rows.slice(rowIndex + 1)];
      });
    },
    moveArrayRow(arrayName, fromIndex, toIndex) {
      updateArray(arrayName, (rows) => {
        if (fromIndex < 0 || fromIndex >= rows.length || toIndex < 0 || toIndex >= rows.length) {
          return rows;
        }
        const next = [...rows];
        const [item] = next.splice(fromIndex, 1);
        if (item) next.splice(toIndex, 0, item);
        return next;
      });
    },
    computeArrayTotal,
    validateField,
    async validateStep(stepIndex) {
      const idx = stepIndex ?? store.getState().stepIndex;
      return runValidation(fields.filter((f) => f.step === idx));
    },
    async validateAll() {
      return runValidation(fields);
    },
    async nextStep() {
      const idx = store.getState().stepIndex;
      const ok = await runValidation(fields.filter((f) => f.step === idx));
      if (!ok) return false;
      if (idx < steps.length - 1) {
        store.setState((s) => ({ ...s, stepIndex: s.stepIndex + 1 }));
      }
      return true;
    },
    prevStep() {
      store.setState((s) => ({ ...s, stepIndex: Math.max(0, s.stepIndex - 1) }));
    },
    goStep(index) {
      const clamped = Math.min(Math.max(0, index), Math.max(0, steps.length - 1));
      store.setState((s) => ({ ...s, stepIndex: clamped }));
    },
    async submit(onValid) {
      const ok = await runValidation(fields);
      if (!ok) {
        // 自动跳至第一个出错的步骤
        const errs = store.getState().errors;
        const firstErrField = fields.find((f) => Boolean(errs[f.name]));
        if (firstErrField) {
          store.setState((s) => ({ ...s, stepIndex: firstErrField.step }));
        }
        return false;
      }
      store.setState((s) => ({ ...s, submitting: true }));
      try {
        await onValid?.(cloneValues(store.getState().values));
        store.setState((s) => ({ ...s, submitting: false, submittedAt: Date.now(), dirty: false }));
        return true;
      } catch {
        store.setState((s) => ({ ...s, submitting: false }));
        return false;
      }
    },
    saveDraft,
    restoreDraft,
    clearDraft,
    reset() {
      store.setState({
        stepIndex: 0,
        values: cloneValues(baseInitial),
        errors: {},
        touched: {},
        validatingFields: [],
        dirty: false,
        submitting: false,
        submittedAt: null,
        draftSavedAt: null,
      });
    },
  };
}

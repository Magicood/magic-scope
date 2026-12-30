import { createStore, type Store } from '../store';

export interface ImportTargetField {
  key: string;
  label: string;
  required?: boolean;
  unique?: boolean;
  type?: 'string' | 'number' | 'email' | 'phone';
  aliases?: string[];
}

export interface ImportRowValidation {
  rowIndex: number;
  mapped: Record<string, string>;
  errors: Record<string, string>;
  isDuplicate: boolean;
}

export interface ImportWizardState {
  step: 0 | 1 | 2 | 3;
  headers: string[];
  rawRows: string[][];
  mapping: Record<string, string>;
  validated: ImportRowValidation[];
  filterMode: 'all' | 'errors';
  committedCount: number | null;
}

export interface ImportWizardEngine extends Store<ImportWizardState> {
  readonly schema: ImportTargetField[];
  loadDelimited(text: string): void;
  setMapping(targetKey: string, sourceHeader: string): void;
  setStep(step: 0 | 1 | 2 | 3): void;
  setFilterMode(mode: 'all' | 'errors'): void;
  fixCell(rowIndex: number, targetKey: string, value: string): void;
  autoCleanAll(): number;
  getSummary(): { total: number; valid: number; errors: number; duplicates: number };
  commitValidRows(): Array<Record<string, string>>;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^1[3-9]\d{9}$|^\+?\d{7,15}$/;

/** 零依赖 RFC 4180 CSV / TSV 解析器（支持带引号逗号、双引号转义 `""` 与 CRLF/LF）。 */
export function parseDelimitedText(input: string): { headers: string[]; rows: string[][] } {
  const clean = input.replace(/^\uFEFF/, '').trim();
  if (!clean) return { headers: [], rows: [] };
  const firstLine = clean.split(/\r?\n/)[0] ?? '';
  const delimiter =
    (firstLine.match(/\t/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? '\t' : ',';

  const matrix: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    const next = clean[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell);
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell);
      matrix.push(row);
      row = [];
      cell = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell);
      matrix.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  row.push(cell);
  matrix.push(row);

  const [headers = [], ...rows] = matrix.filter((r) => r.some((c) => c.trim() !== ''));
  return {
    headers: headers.map((h) => h.trim()),
    rows,
  };
}

function autoMap(headers: string[], schema: ImportTargetField[]): Record<string, string> {
  const mapping: Record<string, string> = {};
  for (const field of schema) {
    const candidates = [field.key, field.label, ...(field.aliases ?? [])].map((x) =>
      x.toLowerCase(),
    );
    const hit = headers.find((h) => {
      const hl = h.toLowerCase();
      return candidates.some((c) => hl === c || hl.includes(c) || c.includes(hl));
    });
    if (hit) mapping[field.key] = hit;
  }
  return mapping;
}

function validateRows(
  headers: string[],
  rawRows: string[][],
  mapping: Record<string, string>,
  schema: ImportTargetField[],
): ImportRowValidation[] {
  const headerIdx = new Map(headers.map((h, i) => [h, i]));
  const seenUnique = new Map<string, Set<string>>();
  for (const f of schema) {
    if (f.unique) seenUnique.set(f.key, new Set());
  }

  return rawRows.map((raw, rowIndex) => {
    const mapped: Record<string, string> = {};
    const errors: Record<string, string> = {};
    let isDuplicate = false;

    for (const f of schema) {
      const srcHeader = mapping[f.key];
      const idx = srcHeader ? headerIdx.get(srcHeader) : undefined;
      const val = idx !== undefined ? (raw[idx] ?? '') : '';
      mapped[f.key] = val;

      const trimmed = val.trim();
      if (f.required && !trimmed) {
        errors[f.key] = `${f.label}不能为空`;
        continue;
      }
      if (trimmed) {
        if (f.type === 'number' && !Number.isFinite(Number(trimmed))) {
          errors[f.key] = '需为有效数字';
        } else if (f.type === 'email' && !EMAIL_RE.test(trimmed)) {
          errors[f.key] = '邮箱格式错误';
        } else if (f.type === 'phone' && !PHONE_RE.test(trimmed)) {
          errors[f.key] = '手机号格式错误';
        }
        const uSet = seenUnique.get(f.key);
        if (uSet) {
          const norm = trimmed.toLowerCase();
          if (uSet.has(norm)) {
            isDuplicate = true;
            errors[f.key] = `重复${f.label}`;
          } else {
            uSet.add(norm);
          }
        }
      }
    }

    return { rowIndex, mapped, errors, isDuplicate };
  });
}

/**
 * 纯自研企业 4 步批量 CSV/TSV 清洗导入向导引擎：
 * RFC 4180 解析 → 智能列头自动映射 → 逐行校验/判重/行内修复/一键自动清洗 → 干跑汇总与批量入库。
 */
export function createImportWizardEngine(
  schema: ImportTargetField[],
  initialCsv = '',
): ImportWizardEngine {
  const parsed = initialCsv ? parseDelimitedText(initialCsv) : { headers: [], rows: [] };
  const initialMap = autoMap(parsed.headers, schema);
  const initialValidated = validateRows(parsed.headers, parsed.rows, initialMap, schema);

  const store = createStore<ImportWizardState>({
    step: initialCsv ? 1 : 0,
    headers: parsed.headers,
    rawRows: parsed.rows,
    mapping: initialMap,
    validated: initialValidated,
    filterMode: 'all',
    committedCount: null,
  });

  const revalidate = (headers: string[], rawRows: string[][], mapping: Record<string, string>) =>
    validateRows(headers, rawRows, mapping, schema);

  return {
    schema,
    getState: store.getState,
    subscribe: store.subscribe,
    loadDelimited(text) {
      const p = parseDelimitedText(text);
      const mapping = autoMap(p.headers, schema);
      store.setState({
        step: p.headers.length > 0 ? 1 : 0,
        headers: p.headers,
        rawRows: p.rows,
        mapping,
        validated: revalidate(p.headers, p.rows, mapping),
        filterMode: 'all',
        committedCount: null,
      });
    },
    setMapping(targetKey, sourceHeader) {
      store.setState((s) => {
        const mapping = { ...s.mapping, [targetKey]: sourceHeader };
        return { ...s, mapping, validated: revalidate(s.headers, s.rawRows, mapping) };
      });
    },
    setStep(step) {
      store.setState((s) => ({ ...s, step }));
    },
    setFilterMode(mode) {
      store.setState((s) => ({ ...s, filterMode: mode }));
    },
    fixCell(rowIndex, targetKey, value) {
      store.setState((s) => {
        const srcHeader = s.mapping[targetKey];
        const colIdx = srcHeader ? s.headers.indexOf(srcHeader) : -1;
        if (colIdx < 0) return s;
        const rawRows = s.rawRows.map((r, i) => {
          if (i !== rowIndex) return r;
          const copy = [...r];
          copy[colIdx] = value;
          return copy;
        });
        return { ...s, rawRows, validated: revalidate(s.headers, rawRows, s.mapping) };
      });
    },
    autoCleanAll() {
      const s = store.getState();
      let fixed = 0;
      const rawRows = s.rawRows.map((r) => [...r]);
      for (const f of schema) {
        const srcHeader = s.mapping[f.key];
        const colIdx = srcHeader ? s.headers.indexOf(srcHeader) : -1;
        if (colIdx < 0) continue;
        for (const row of rawRows) {
          const orig = row[colIdx] ?? '';
          let next = orig.trim();
          if (f.type === 'email') next = next.replace(/\s+/g, '').toLowerCase();
          if (f.type === 'phone') next = next.replace(/[\s-()]/g, '');
          if (f.type === 'number') next = next.replace(/[¥$,\s]/g, '');
          if (next !== orig) {
            row[colIdx] = next;
            fixed += 1;
          }
        }
      }
      store.setState((cur) => ({
        ...cur,
        rawRows,
        validated: revalidate(cur.headers, rawRows, cur.mapping),
      }));
      return fixed;
    },
    getSummary() {
      const rows = store.getState().validated;
      const errors = rows.filter((r) => Object.keys(r.errors).length > 0).length;
      const duplicates = rows.filter((r) => r.isDuplicate).length;
      return { total: rows.length, valid: rows.length - errors, errors, duplicates };
    },
    commitValidRows() {
      const valid = store
        .getState()
        .validated.filter((r) => Object.keys(r.errors).length === 0)
        .map((r) => r.mapped);
      store.setState((s) => ({ ...s, step: 3, committedCount: valid.length }));
      return valid;
    },
  };
}

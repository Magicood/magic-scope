/**
 * JsonInspector 纯自研结构化 JSON 树审查、JSONPath 检索与不可变路径编辑引擎。
 */

export type JsonValueType = 'object' | 'array' | 'string' | 'number' | 'boolean' | 'null';

export interface FlatJsonRow {
  readonly path: string;
  readonly keyName: string;
  readonly depth: number;
  readonly type: JsonValueType;
  readonly value: unknown;
  readonly childCount: number;
  readonly expandable: boolean;
  readonly matched: boolean;
}

export function detectJsonType(value: unknown): JsonValueType {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  const t = typeof value;
  if (t === 'string' || t === 'number' || t === 'boolean') return t;
  return 'object';
}

function childPath(parent: string, key: string | number, isArray: boolean): string {
  if (isArray) return `${parent}[${key}]`;
  return /^[a-zA-Z_$][\w$]*$/.test(String(key))
    ? `${parent}.${key}`
    : `${parent}[${JSON.stringify(key)}]`;
}

/** 递归展开 JSON 树为扁平渲染行；支持按关键字同时检索键名与值，并自动展开命中节点的祖先链。 */
export function flattenJsonTree(
  root: unknown,
  expandedPaths: ReadonlySet<string>,
  query = '',
): { rows: FlatJsonRow[]; matchCount: number } {
  const q = query.trim().toLowerCase();
  const matchedAncestors = new Set<string>();
  const matchedSelf = new Set<string>();

  if (q) {
    const mark = (val: unknown, path: string, keyName: string): boolean => {
      const type = detectJsonType(val);
      const valStr = type === 'object' || type === 'array' ? '' : String(val);
      const selfHit = keyName.toLowerCase().includes(q) || valStr.toLowerCase().includes(q);
      if (selfHit) matchedSelf.add(path);
      let childHit = false;
      if (type === 'array') {
        (val as unknown[]).forEach((item, idx) => {
          if (mark(item, childPath(path, idx, true), String(idx))) childHit = true;
        });
      } else if (type === 'object') {
        for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
          if (mark(v, childPath(path, k, false), k)) childHit = true;
        }
      }
      if (childHit) matchedAncestors.add(path);
      return selfHit || childHit;
    };
    mark(root, '$', '$');
  }

  const rows: FlatJsonRow[] = [];
  const walk = (val: unknown, path: string, keyName: string, depth: number) => {
    const type = detectJsonType(val);
    const isArr = type === 'array';
    const isObj = type === 'object';
    const entries = isArr
      ? (val as unknown[]).map((v, i) => [String(i), v] as const)
      : isObj
        ? Object.entries(val as Record<string, unknown>)
        : [];
    const expandable = (isArr || isObj) && entries.length > 0;
    const isExpanded = expandedPaths.has(path) || (q.length > 0 && matchedAncestors.has(path));

    rows.push({
      path,
      keyName,
      depth,
      type,
      value: val,
      childCount: entries.length,
      expandable,
      matched: matchedSelf.has(path),
    });

    if (expandable && isExpanded) {
      for (const [k, v] of entries) {
        walk(v, childPath(path, isArr ? Number(k) : k, isArr), k, depth + 1);
      }
    }
  };

  walk(root, '$', '$', 0);
  return { rows, matchCount: matchedSelf.size };
}

/** 按 JSONPath（如 `$.theme.primary` 或 `$.items[1].name`）不可变更新节点值。 */
export function setJsonAtPath(root: unknown, path: string, nextValue: unknown): unknown {
  if (path === '$') return nextValue;
  const tokens: Array<string | number> = [];
  const re = /\.([a-zA-Z_$][\w$]*)|\[(\d+)\]|\[("[^"]*")\]/g;
  for (const m of path.slice(1).matchAll(re)) {
    if (m[1] !== undefined) tokens.push(m[1]);
    else if (m[2] !== undefined) tokens.push(Number(m[2]));
    else if (m[3] !== undefined) tokens.push(JSON.parse(m[3]) as string);
  }
  const apply = (cur: unknown, idx: number): unknown => {
    if (idx >= tokens.length) return nextValue;
    const seg = tokens[idx];
    if (Array.isArray(cur) && typeof seg === 'number') {
      const copy = [...cur];
      copy[seg] = apply(copy[seg], idx + 1);
      return copy;
    }
    if (cur && typeof cur === 'object' && seg !== undefined) {
      const obj = cur as Record<string, unknown>;
      return { ...obj, [String(seg)]: apply(obj[String(seg)], idx + 1) };
    }
    return cur;
  };
  return apply(root, 0);
}

/** 将编辑输入框的字符串按目标值自动推导类型（数字/布尔/null/字符串）。 */
export function parseSmartJsonScalar(raw: string): unknown {
  const t = raw.trim();
  if (t === 'true') return true;
  if (t === 'false') return false;
  if (t === 'null') return null;
  if (t !== '' && !Number.isNaN(Number(t))) return Number(t);
  return raw;
}

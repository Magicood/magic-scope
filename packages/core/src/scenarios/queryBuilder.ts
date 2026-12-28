/**
 * QueryBuilder 纯自研多层级逻辑规则构建器引擎：
 * 任意深度 AND / OR 嵌套条件树 + SQL WHERE 实时编译 + 内存记录即时求值。
 */

export type QueryFieldType = 'string' | 'number' | 'enum' | 'boolean';

export type QueryOperator =
  | 'equals'
  | 'notEquals'
  | 'contains'
  | 'startsWith'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'isEmpty';

export interface QueryFieldDef {
  readonly key: string;
  readonly label: string;
  readonly type: QueryFieldType;
  readonly options?: ReadonlyArray<string> | undefined;
}

export interface QueryRuleLeaf {
  readonly kind: 'rule';
  readonly id: string;
  readonly field: string;
  readonly operator: QueryOperator;
  readonly value: string;
}

export interface QueryRuleGroup {
  readonly kind: 'group';
  readonly id: string;
  readonly combinator: 'AND' | 'OR';
  readonly children: ReadonlyArray<QueryNode>;
}

export type QueryNode = QueryRuleLeaf | QueryRuleGroup;

export function getOperatorsForField(
  type: QueryFieldType,
): Array<{ value: QueryOperator; label: string }> {
  if (type === 'number') {
    return [
      { value: 'equals', label: '等于 (=)' },
      { value: 'notEquals', label: '不等于 (!=)' },
      { value: 'gt', label: '大于 (>)' },
      { value: 'gte', label: '大于等于 (>=)' },
      { value: 'lt', label: '小于 (<)' },
      { value: 'lte', label: '小于等于 (<=)' },
    ];
  }
  if (type === 'boolean' || type === 'enum') {
    return [
      { value: 'equals', label: '等于' },
      { value: 'notEquals', label: '不等于' },
    ];
  }
  return [
    { value: 'contains', label: '包含' },
    { value: 'equals', label: '等于' },
    { value: 'notEquals', label: '不等于' },
    { value: 'startsWith', label: '前缀匹配' },
    { value: 'isEmpty', label: '为空' },
  ];
}

export function updateQueryTree(
  group: QueryRuleGroup,
  targetId: string,
  updater: (node: QueryNode) => QueryNode | null,
): QueryRuleGroup {
  if (group.id === targetId) {
    const res = updater(group);
    return res && res.kind === 'group' ? res : group;
  }
  const nextChildren: QueryNode[] = [];
  for (const child of group.children) {
    if (child.id === targetId) {
      const updated = updater(child);
      if (updated) nextChildren.push(updated);
    } else if (child.kind === 'group') {
      nextChildren.push(updateQueryTree(child, targetId, updater));
    } else {
      nextChildren.push(child);
    }
  }
  return { ...group, children: nextChildren };
}

function sqlLiteral(val: string, type: QueryFieldType): string {
  if (type === 'number') {
    const n = Number(val);
    return Number.isFinite(n) ? String(n) : '0';
  }
  if (type === 'boolean') return val === 'true' ? 'TRUE' : 'FALSE';
  return `'${val.replace(/'/g, "''")}'`;
}

/** 将多层级条件树编译为标准 SQL WHERE 表达式。 */
export function compileGroupToSql(
  group: QueryRuleGroup,
  fields: ReadonlyArray<QueryFieldDef>,
): string {
  const fieldMap = new Map(fields.map((f) => [f.key, f]));
  const parts: string[] = [];

  for (const child of group.children) {
    if (child.kind === 'group') {
      const sub = compileGroupToSql(child, fields);
      if (sub) parts.push(`(${sub})`);
      continue;
    }
    const f = fieldMap.get(child.field);
    const type: QueryFieldType = f?.type ?? 'string';
    const col = child.field;
    switch (child.operator) {
      case 'equals':
        parts.push(`${col} = ${sqlLiteral(child.value, type)}`);
        break;
      case 'notEquals':
        parts.push(`${col} != ${sqlLiteral(child.value, type)}`);
        break;
      case 'contains':
        parts.push(`${col} LIKE ${sqlLiteral(`%${child.value}%`, 'string')}`);
        break;
      case 'startsWith':
        parts.push(`${col} LIKE ${sqlLiteral(`${child.value}%`, 'string')}`);
        break;
      case 'gt':
        parts.push(`${col} > ${sqlLiteral(child.value, type)}`);
        break;
      case 'gte':
        parts.push(`${col} >= ${sqlLiteral(child.value, type)}`);
        break;
      case 'lt':
        parts.push(`${col} < ${sqlLiteral(child.value, type)}`);
        break;
      case 'lte':
        parts.push(`${col} <= ${sqlLiteral(child.value, type)}`);
        break;
      case 'isEmpty':
        parts.push(`(${col} IS NULL OR ${col} = '')`);
        break;
    }
  }

  return parts.join(` ${group.combinator} `);
}

/** 对内存中的任意数据记录即时求值，实时验证可视化查询条件。 */
export function evaluateQueryGroup(
  group: QueryRuleGroup,
  record: Record<string, unknown>,
): boolean {
  if (group.children.length === 0) return true;
  const results = group.children.map((child) => {
    if (child.kind === 'group') return evaluateQueryGroup(child, record);
    const raw = record[child.field];
    const str = raw == null ? '' : String(raw);
    const low = str.toLowerCase();
    const targetLow = child.value.toLowerCase();
    switch (child.operator) {
      case 'equals':
        return low === targetLow;
      case 'notEquals':
        return low !== targetLow;
      case 'contains':
        return low.includes(targetLow);
      case 'startsWith':
        return low.startsWith(targetLow);
      case 'gt':
        return Number(raw) > Number(child.value);
      case 'gte':
        return Number(raw) >= Number(child.value);
      case 'lt':
        return Number(raw) < Number(child.value);
      case 'lte':
        return Number(raw) <= Number(child.value);
      case 'isEmpty':
        return str.trim() === '';
      default:
        return false;
    }
  });
  return group.combinator === 'AND' ? results.every(Boolean) : results.some(Boolean);
}

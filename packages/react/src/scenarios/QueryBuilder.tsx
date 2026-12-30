import {
  compileGroupToSql,
  evaluateQueryGroup,
  getOperatorsForField,
  type QueryFieldDef,
  type QueryOperator,
  type QueryRuleGroup,
  updateQueryTree,
} from '@magic-scope/core';
import { useMemo, useState } from 'react';
import { Select } from '../components/Select';

export interface QueryBuilderProps {
  fields: ReadonlyArray<QueryFieldDef>;
  initialGroup: QueryRuleGroup;
  sampleRecords?: ReadonlyArray<Record<string, unknown>>;
  recordLabelKey?: string;
  onChange?: (group: QueryRuleGroup, sql: string) => void;
  className?: string;
}

export function QueryBuilder({
  fields,
  initialGroup,
  sampleRecords = [],
  recordLabelKey = 'name',
  onChange,
  className,
}: QueryBuilderProps) {
  const [root, setRoot] = useState<QueryRuleGroup>(initialGroup);

  const sql = useMemo(() => compileGroupToSql(root, fields), [root, fields]);
  const matchedRecords = useMemo(
    () => sampleRecords.filter((rec) => evaluateQueryGroup(root, rec)),
    [root, sampleRecords],
  );

  const commit = (next: QueryRuleGroup) => {
    setRoot(next);
    onChange?.(next, compileGroupToSql(next, fields));
  };

  const renderGroup = (group: QueryRuleGroup, isRoot: boolean) => (
    <div
      key={group.id}
      className={['ms-query__group', group.combinator === 'OR' && 'ms-query__group--or']
        .filter(Boolean)
        .join(' ')}
    >
      <div className="ms-query__group-head">
        <button
          type="button"
          className="ms-query__comb"
          onClick={() =>
            commit(
              updateQueryTree(root, group.id, (n) =>
                n.kind === 'group'
                  ? { ...n, combinator: n.combinator === 'AND' ? 'OR' : 'AND' }
                  : n,
              ),
            )
          }
        >
          {group.combinator}（点击切换）
        </button>

        <div className="ms-query__actions">
          <button
            type="button"
            className="ms-query__btn"
            onClick={() => {
              const first = fields[0];
              if (!first) return;
              const ops = getOperatorsForField(first.type);
              commit(
                updateQueryTree(root, group.id, (n) =>
                  n.kind === 'group'
                    ? {
                        ...n,
                        children: [
                          ...n.children,
                          {
                            kind: 'rule',
                            id: `r-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                            field: first.key,
                            operator: ops[0]?.value ?? 'equals',
                            value: first.options?.[0] ?? '',
                          },
                        ],
                      }
                    : n,
                ),
              );
            }}
          >
            + 条件
          </button>
          <button
            type="button"
            className="ms-query__btn"
            onClick={() =>
              commit(
                updateQueryTree(root, group.id, (n) =>
                  n.kind === 'group'
                    ? {
                        ...n,
                        children: [
                          ...n.children,
                          {
                            kind: 'group',
                            id: `g-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                            combinator: group.combinator === 'AND' ? 'OR' : 'AND',
                            children: [],
                          },
                        ],
                      }
                    : n,
                ),
              )
            }
          >
            + 嵌套条件组
          </button>
          {!isRoot && (
            <button
              type="button"
              className="ms-query__btn"
              onClick={() => commit(updateQueryTree(root, group.id, () => null))}
            >
              移除组
            </button>
          )}
        </div>
      </div>

      {group.children.map((child) => {
        if (child.kind === 'group') return renderGroup(child, false);
        const fDef = fields.find((f) => f.key === child.field) ?? fields[0];
        const ops = getOperatorsForField(fDef?.type ?? 'string');
        return (
          <div key={child.id} className="ms-query__rule">
            <Select
              size="sm"
              className="ms-query__select"
              aria-label="选择字段"
              value={child.field}
              options={fields.map((f) => ({ value: f.key, label: f.label }))}
              onChange={(nextVal) => {
                const nextField = String(nextVal);
                const nf = fields.find((f) => f.key === nextField);
                const nextOps = getOperatorsForField(nf?.type ?? 'string');
                commit(
                  updateQueryTree(root, child.id, (n) =>
                    n.kind === 'rule'
                      ? {
                          ...n,
                          field: nextField,
                          operator: nextOps[0]?.value ?? 'equals',
                          value: nf?.options?.[0] ?? '',
                        }
                      : n,
                  ),
                );
              }}
            />

            <Select
              size="sm"
              className="ms-query__select"
              aria-label="选择操作符"
              value={child.operator}
              options={ops.map((o) => ({ value: o.value, label: o.label }))}
              onChange={(nextVal) =>
                commit(
                  updateQueryTree(root, child.id, (n) =>
                    n.kind === 'rule' ? { ...n, operator: String(nextVal) as QueryOperator } : n,
                  ),
                )
              }
            />

            {child.operator === 'isEmpty' ? (
              <span className="ms-browser-sub">无需填写右值</span>
            ) : fDef?.options ? (
              <Select
                size="sm"
                className="ms-query__select"
                aria-label="选择条件值"
                value={child.value}
                options={fDef.options.map((opt) => ({ value: opt, label: opt }))}
                onChange={(nextVal) =>
                  commit(
                    updateQueryTree(root, child.id, (n) =>
                      n.kind === 'rule' ? { ...n, value: String(nextVal) } : n,
                    ),
                  )
                }
              />
            ) : (
              <input
                type={fDef?.type === 'number' ? 'number' : 'text'}
                className="ms-query__input"
                aria-label="输入条件值"
                value={child.value}
                placeholder="输入匹配值…"
                onChange={(e) =>
                  commit(
                    updateQueryTree(root, child.id, (n) =>
                      n.kind === 'rule' ? { ...n, value: e.target.value } : n,
                    ),
                  )
                }
              />
            )}

            <button
              type="button"
              className="ms-query__btn"
              aria-label="删除此条件"
              onClick={() => commit(updateQueryTree(root, child.id, () => null))}
            >
              ×
            </button>
          </div>
        );
      })}
    </div>
  );

  return (
    <section className={['ms-query', className].filter(Boolean).join(' ')}>
      {renderGroup(root, true)}

      <pre className="ms-query__sql">
        <code>SELECT * FROM services WHERE {sql || '1 = 1'};</code>
      </pre>

      {sampleRecords.length > 0 && (
        <div>
          <p className="ms-browser-sub">
            实时样本求值命中：{matchedRecords.length} / {sampleRecords.length} 条
          </p>
          <div className="ms-query__matches">
            {matchedRecords.map((rec) => {
              const label = String(rec[recordLabelKey] ?? JSON.stringify(rec));
              return (
                <span key={label} className="ms-query__match-chip">
                  ✓ {label}
                </span>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

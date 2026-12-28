import { flattenJsonTree, parseSmartJsonScalar, setJsonAtPath } from '@magic-scope/core';
import { useMemo, useState } from 'react';

export interface JsonInspectorProps {
  initialValue: unknown;
  editable?: boolean;
  onChange?: (next: unknown) => void;
  className?: string;
}

export function JsonInspector({
  initialValue,
  editable = true,
  onChange,
  className,
}: JsonInspectorProps) {
  const [data, setData] = useState<unknown>(initialValue);
  const [query, setQuery] = useState('');
  const [view, setView] = useState<'tree' | 'raw'>('tree');
  const [expanded, setExpanded] = useState<Set<string>>(
    () => new Set(['$', '$.theme', '$.packages']),
  );
  const [editing, setEditing] = useState<{ path: string; draft: string } | null>(null);
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  const { rows, matchCount } = useMemo(
    () => flattenJsonTree(data, expanded, query),
    [data, expanded, query],
  );

  const toggle = (path: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  const commitEdit = () => {
    if (!editing) return;
    const next = setJsonAtPath(data, editing.path, parseSmartJsonScalar(editing.draft));
    setData(next);
    onChange?.(next);
    setEditing(null);
  };

  const copyPath = async (path: string) => {
    try {
      await navigator.clipboard.writeText(path);
      setCopiedPath(path);
      setTimeout(() => setCopiedPath(null), 1000);
    } catch {
      // 忽略剪贴板权限拒绝
    }
  };

  return (
    <section className={['ms-json', className].filter(Boolean).join(' ')}>
      <div className="ms-json__bar">
        <input
          type="search"
          className="ms-json__search"
          value={query}
          aria-label="搜索 JSON 键名或值"
          placeholder="检索键名或值（自动展开命中分支）…"
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="ms-json__tools">
          {query && <span className="ms-datagrid__meta">命中 {matchCount} 项</span>}
          <button
            type="button"
            className="ms-json__btn"
            onClick={() => setExpanded(new Set(['$']))}
          >
            全部折叠
          </button>
          <button
            type="button"
            className="ms-json__btn"
            data-active={view === 'tree' ? '' : undefined}
            onClick={() => setView('tree')}
          >
            结构树
          </button>
          <button
            type="button"
            className="ms-json__btn"
            data-active={view === 'raw' ? '' : undefined}
            onClick={() => setView('raw')}
          >
            原始 JSON
          </button>
        </div>
      </div>

      {view === 'raw' ? (
        <pre className="ms-json__raw">
          <code>{JSON.stringify(data, null, 2)}</code>
        </pre>
      ) : (
        <div className="ms-json__tree">
          {rows.map((row) => {
            const isLeaf = !row.expandable && row.type !== 'object' && row.type !== 'array';
            const isEditingRow = editing?.path === row.path;
            return (
              <div
                key={row.path}
                className="ms-json__row"
                data-matched={row.matched ? '' : undefined}
                style={{ paddingInlineStart: `${0.7 + row.depth * 1.15}rem` }}
              >
                <div className="ms-json__main">
                  {row.expandable ? (
                    <button
                      type="button"
                      className="ms-json__toggle"
                      aria-label={`展开或折叠 ${row.path}`}
                      onClick={() => toggle(row.path)}
                    >
                      {expanded.has(row.path) || query ? '▾' : '▸'}
                    </button>
                  ) : (
                    <span className="ms-json__toggle" aria-hidden="true">
                      ·
                    </span>
                  )}

                  <span className="ms-json__key">{row.keyName}:</span>

                  {row.type === 'object' ? (
                    <span className="ms-json__summary">{`{ ${row.childCount} keys }`}</span>
                  ) : row.type === 'array' ? (
                    <span className="ms-json__summary">{`[ ${row.childCount} items ]`}</span>
                  ) : isEditingRow ? (
                    <input
                      type="text"
                      className="ms-json__edit"
                      value={editing.draft}
                      onChange={(e) =>
                        setEditing((prev) => (prev ? { ...prev, draft: e.target.value } : null))
                      }
                      onBlur={commitEdit}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitEdit();
                        if (e.key === 'Escape') setEditing(null);
                      }}
                    />
                  ) : (
                    <button
                      type="button"
                      className={['ms-datagrid__sort-btn', `ms-json__val--${row.type}`].join(' ')}
                      onClick={() => {
                        if (editable && isLeaf) {
                          setEditing({ path: row.path, draft: String(row.value) });
                        }
                      }}
                      title={editable ? '点击行内编辑' : undefined}
                    >
                      {row.type === 'string' ? JSON.stringify(row.value) : String(row.value)}
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  className="ms-json__path-btn"
                  onClick={() => void copyPath(row.path)}
                  title={`复制路径 ${row.path}`}
                >
                  {copiedPath === row.path ? '已复制 ✓' : row.path}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

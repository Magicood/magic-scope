import { Input, Switch } from '@magic-scope/react';
import { useMemo, useState } from 'react';

export interface OptionTreeNode {
  /** 节点名（如 `xAxis`、`axisLabel`、`formatter`）。 */
  readonly key: string;
  /** 完整配置路径（如 `xAxis.axisLabel.formatter`）。 */
  readonly path: string;
  /** 精确 TypeScript 类型签名。 */
  readonly type: string;
  /** 默认值。 */
  readonly defaultVal?: string;
  /** 是否支持直接传入 JavaScript 函数回调（渲染 `ƒ 支持函数` 徽标）。 */
  readonly supportsFn?: boolean;
  /** 详细配置行为说明。 */
  readonly desc: string;
  /** 实操写法短示例（可选）。 */
  readonly example?: string;
  /** 子配置项节点树。 */
  readonly children?: ReadonlyArray<OptionTreeNode>;
}

function collectAllPaths(nodes: ReadonlyArray<OptionTreeNode>): string[] {
  const out: string[] = [];
  const walk = (list: ReadonlyArray<OptionTreeNode>) => {
    for (const n of list) {
      if (n.children && n.children.length > 0) {
        out.push(n.path);
        walk(n.children);
      }
    }
  };
  walk(nodes);
  return out;
}

function filterTree(
  nodes: ReadonlyArray<OptionTreeNode>,
  query: string,
  fnOnly: boolean,
): OptionTreeNode[] {
  const q = query.trim().toLowerCase();
  const out: OptionTreeNode[] = [];
  for (const n of nodes) {
    const filteredChildren = n.children ? filterTree(n.children, q, fnOnly) : [];
    const textHit =
      !q ||
      n.path.toLowerCase().includes(q) ||
      n.type.toLowerCase().includes(q) ||
      n.desc.toLowerCase().includes(q) ||
      (n.example?.toLowerCase().includes(q) ?? false);
    const fnHit = !fnOnly || Boolean(n.supportsFn);
    if ((textHit && fnHit) || filteredChildren.length > 0) {
      out.push({
        ...n,
        ...(n.children ? { children: filteredChildren } : {}),
      });
    }
  }
  return out;
}

function countAllNodes(nodes: ReadonlyArray<OptionTreeNode>): { total: number; fnCount: number } {
  let total = 0;
  let fnCount = 0;
  const walk = (list: ReadonlyArray<OptionTreeNode>) => {
    for (const n of list) {
      total += 1;
      if (n.supportsFn) fnCount += 1;
      if (n.children) walk(n.children);
    }
  };
  walk(nodes);
  return { total, fnCount };
}

/**
 * ECharts 风格可搜索、可逐级展开的树形配置项手册（支持 `ƒ 函数回调` 高亮与叶节点写法示例）。
 */
export function OptionTreePanel({
  title,
  subtitle,
  nodes,
}: {
  title: string;
  subtitle?: string;
  nodes: ReadonlyArray<OptionTreeNode>;
}) {
  const allParentPaths = useMemo(() => collectAllPaths(nodes), [nodes]);
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(allParentPaths));
  const [query, setQuery] = useState('');
  const [fnOnly, setFnOnly] = useState(false);

  // 切换组件时自动展开全部顶层与二级配置节点，让每个子属性一目了然
  const [prevKey, setPrevKey] = useState(title);
  if (prevKey !== title) {
    setPrevKey(title);
    setExpanded(new Set(allParentPaths));
    setQuery('');
    setFnOnly(false);
  }

  const visible = useMemo(() => filterTree(nodes, query, fnOnly), [nodes, query, fnOnly]);
  const stats = useMemo(() => countAllNodes(nodes), [nodes]);

  const toggleNode = (path: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  const renderRows = (list: ReadonlyArray<OptionTreeNode>, depth: number): React.ReactNode =>
    list.map((node) => {
      const hasKids = Boolean(node.children && node.children.length > 0);
      const isOpen = Boolean(query.trim()) || fnOnly || expanded.has(node.path);
      return (
        <div key={node.path} className="sc-opttree__branch">
          <div
            className="sc-opttree__row"
            data-depth={depth}
            data-has-children={hasKids ? 'true' : undefined}
            style={{ paddingInlineStart: `${0.75 + depth * 1.25}rem` }}
          >
            <div className="sc-opttree__name-col">
              {hasKids ? (
                <button
                  type="button"
                  className="sc-opttree__toggle"
                  aria-expanded={isOpen}
                  onClick={() => toggleNode(node.path)}
                >
                  <span aria-hidden="true">{isOpen ? '▾' : '▸'}</span>
                  <code className="sc-opttree__key">{node.key}</code>
                </button>
              ) : (
                <span className="sc-opttree__leaf">
                  <span className="sc-opttree__dot" aria-hidden="true">
                    └
                  </span>
                  <code className="sc-opttree__key">{node.key}</code>
                </span>
              )}
              <span className="sc-opttree__path">{node.path}</span>
              {node.supportsFn ? <span className="sc-opttree__fn-badge">ƒ 支持函数</span> : null}
            </div>

            <div className="sc-opttree__meta-col">
              <div className="sc-opttree__sigs">
                <code className="sc-opttree__type">{node.type}</code>
                {node.defaultVal ? (
                  <span className="sc-opttree__def">
                    默认：<code>{node.defaultVal}</code>
                  </span>
                ) : null}
              </div>
              <p className="sc-opttree__desc">{node.desc}</p>
              {node.example ? (
                <pre className="sc-opttree__example">
                  <code>{node.example}</code>
                </pre>
              ) : null}
            </div>
          </div>

          {hasKids && isOpen && node.children ? renderRows(node.children, depth + 1) : null}
        </div>
      );
    });

  return (
    <section className="ms-biz-card sc-opttree" aria-label={title}>
      <div className="ms-biz-head">
        <div>
          <h3 className="ms-biz-title">{title}</h3>
          <p className="ms-biz-muted">
            {subtitle ??
              `共 ${stats.total} 项细粒度配置（其中 ${stats.fnCount} 项支持直接传入回调函数），参考 ECharts 树形手册逐层展开。`}
          </p>
        </div>
        <div className="sc-opttree__tools">
          <button
            type="button"
            className="sc-codebtn"
            onClick={() => setExpanded(new Set(allParentPaths))}
          >
            全部展开
          </button>
          <button type="button" className="sc-codebtn" onClick={() => setExpanded(new Set())}>
            全部折叠
          </button>
        </div>
      </div>

      <div className="sc-opttree__filter">
        <div style={{ flex: '1 1 14rem', maxInlineSize: '24rem' }}>
          <Input
            size="sm"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索配置项路径或说明（如 formatter / yAxis / markLine / render）…"
            aria-label="筛选配置项"
          />
        </div>
        <Switch size="sm" checked={fnOnly} onChange={(e) => setFnOnly(e.target.checked)}>
          仅看支持函数回调（ƒ {stats.fnCount}）
        </Switch>
      </div>

      <div className="sc-opttree__list">
        {visible.length > 0 ? (
          renderRows(visible, 0)
        ) : (
          <p className="ms-biz-muted" style={{ padding: '1rem', textAlign: 'center' }}>
            未找到匹配 “{query}” 的配置项
          </p>
        )}
      </div>
    </section>
  );
}

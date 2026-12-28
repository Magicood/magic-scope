import { CATALOG, CATEGORIES } from './core/catalog';

export interface SidebarProps {
  activeId: string;
  query: string;
}

/** 左侧分类导航:置顶核心实验室入口 + 94 个核心组件分类目录(去冗余徽章,仅保留分类计数)。 */
export function Sidebar({ activeId, query }: SidebarProps) {
  const q = query.trim().toLowerCase();
  const match = (text: string) => text.toLowerCase().includes(q);

  const visible = q
    ? CATALOG.filter((e) => match(e.name) || match(e.id) || match(e.summary))
    : CATALOG;

  return (
    <nav className="sc-sidebar" aria-label="组件导航">
      {!q && (
        <div className="sc-sidebar__overview">
          <a
            href="#/~ai"
            className="sc-navlink sc-navlink--studio sc-navlink--ai"
            aria-current={activeId === '~ai' ? 'page' : undefined}
            data-active={activeId === '~ai' ? '' : undefined}
          >
            <span>✦ AI 智能编排台</span>
          </a>
          <a
            href="#/~studio"
            className="sc-navlink sc-navlink--studio"
            aria-current={activeId === '~studio' ? 'page' : undefined}
            data-active={activeId === '~studio' ? '' : undefined}
          >
            <span>◇ 多框架工作台</span>
          </a>
          <a
            href="#/~browser"
            className="sc-navlink sc-navlink--studio"
            aria-current={activeId === '~browser' ? 'page' : undefined}
            data-active={activeId === '~browser' ? '' : undefined}
          >
            <span>◈ 浏览器前沿能力</span>
            <span className="sc-navgroup__count">28</span>
          </a>
          <a
            href="#/~scenarios"
            className="sc-navlink sc-navlink--studio"
            aria-current={activeId === '~scenarios' ? 'page' : undefined}
            data-active={activeId === '~scenarios' ? '' : undefined}
          >
            <span>⬡ 复杂场景引擎</span>
            <span className="sc-navgroup__count">22</span>
          </a>
          <a
            href="#/~motion"
            className="sc-navlink sc-navlink--studio"
            aria-current={activeId === '~motion' ? 'page' : undefined}
            data-active={activeId === '~motion' ? '' : undefined}
          >
            <span>✧ 动效与物理交互</span>
            <span className="sc-navgroup__count">20</span>
          </a>
          <a
            href="#/~fullstack"
            className="sc-navlink sc-navlink--studio"
            aria-current={activeId === '~fullstack' ? 'page' : undefined}
            data-active={activeId === '~fullstack' ? '' : undefined}
          >
            <span>⚡ 全栈后端 & MCP</span>
          </a>
          <a
            href="#/~theme"
            className="sc-navlink sc-navlink--studio"
            aria-current={activeId === '~theme' ? 'page' : undefined}
            data-active={activeId === '~theme' ? '' : undefined}
          >
            <span>◐ 主题与自定义</span>
            <span className="sc-navgroup__count">28</span>
          </a>
          <a
            href="#/~events"
            className="sc-navlink sc-navlink--studio"
            aria-current={activeId === '~events' ? 'page' : undefined}
            data-active={activeId === '~events' ? '' : undefined}
          >
            <span>◎ 通用事件速查</span>
          </a>
        </div>
      )}
      {CATEGORIES.map((cat) => {
        const items = visible.filter((e) => e.category === cat.id);
        if (items.length === 0) return null;
        return (
          <section key={cat.id} className="sc-navgroup">
            <h3 className="sc-navgroup__title">
              {cat.label}
              <span className="sc-navgroup__count">{items.length}</span>
            </h3>
            <ul className="sc-navlist">
              {items.map((e) => (
                <li key={e.id}>
                  <a
                    href={`#/${e.id}`}
                    className="sc-navlink"
                    aria-current={e.id === activeId ? 'page' : undefined}
                    data-active={e.id === activeId ? '' : undefined}
                  >
                    <span>{e.name}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {visible.length === 0 && <p className="sc-empty">没有匹配「{query}」的组件</p>}
    </nav>
  );
}

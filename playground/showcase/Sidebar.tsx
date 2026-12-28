import { CATALOG, CATEGORIES } from './core/catalog';
import { hasMultiFramework } from './core/multiFramework';

export interface SidebarProps {
  activeId: string;
  query: string;
}

/** 左侧分类导航;置顶三大核心实验室入口，并标注 React / Vue 3 / Web Components 三框架对齐徽标。 */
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
            <span className="sc-fw-pill">AI</span>
          </a>
          <a
            href="#/~studio"
            className="sc-navlink sc-navlink--studio"
            aria-current={activeId === '~studio' ? 'page' : undefined}
            data-active={activeId === '~studio' ? '' : undefined}
          >
            <span>◇ 多框架工作台</span>
            <span className="sc-fw-pill">3F</span>
          </a>
          <a
            href="#/~browser"
            className="sc-navlink sc-navlink--studio"
            aria-current={activeId === '~browser' ? 'page' : undefined}
            data-active={activeId === '~browser' ? '' : undefined}
          >
            <span>◈ 浏览器前沿能力</span>
            <span className="sc-fw-pill">28</span>
          </a>
          <a
            href="#/~scenarios"
            className="sc-navlink sc-navlink--studio"
            aria-current={activeId === '~scenarios' ? 'page' : undefined}
            data-active={activeId === '~scenarios' ? '' : undefined}
          >
            <span>⬡ 复杂场景引擎</span>
            <span className="sc-fw-pill">14</span>
          </a>
          <a
            href="#/~fullstack"
            className="sc-navlink sc-navlink--studio"
            aria-current={activeId === '~fullstack' ? 'page' : undefined}
            data-active={activeId === '~fullstack' ? '' : undefined}
          >
            <span>⚡ 全栈后端 & MCP</span>
            <span className="sc-fw-pill">SRV</span>
          </a>
          <a
            href="#/~theme"
            className="sc-navlink sc-navlink--studio"
            aria-current={activeId === '~theme' ? 'page' : undefined}
            data-active={activeId === '~theme' ? '' : undefined}
          >
            <span>◐ 主题画廊</span>
            <span className="sc-fw-pill">12</span>
          </a>
          <a
            href="#/~events"
            className="sc-navlink sc-navlink--studio"
            aria-current={activeId === '~events' ? 'page' : undefined}
            data-active={activeId === '~events' ? '' : undefined}
          >
            <span>◎ 通用事件速查</span>
            <span className="sc-fw-pill">3F</span>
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
              {items.map((e) => {
                const multi = hasMultiFramework(e.id);
                return (
                  <li key={e.id}>
                    <a
                      href={`#/${e.id}`}
                      className="sc-navlink"
                      aria-current={e.id === activeId ? 'page' : undefined}
                      data-active={e.id === activeId ? '' : undefined}
                    >
                      <span>{e.name}</span>
                      {multi && (
                        <span className="sc-fw-pill" title="支持 React / Vue 3 / Web Components">
                          3F
                        </span>
                      )}
                    </a>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      {visible.length === 0 && <p className="sc-empty">没有匹配「{query}」的组件</p>}
    </nav>
  );
}

import { useEffect, useRef } from 'react';
import { CATALOG, CATEGORIES } from './core/catalog';

export interface SidebarProps {
  activeId: string;
  query: string;
  onQuery: (q: string) => void;
  open: boolean;
  onClose: () => void;
}

const ECOSYSTEM_ITEMS = [
  {
    id: '~scenarios',
    label: '⬡ 复杂场景与手势',
    count: '22',
    keywords: 'scenarios 下拉刷新 上拉加载 滑动操作 瀑布流 通知中心 对话流 筛选 组织架构 看板 表格',
  },
  {
    id: '~browser',
    label: '◈ 浏览器前沿能力',
    count: '34',
    keywords:
      'browser webgpu webauthn opfs eyedropper pip 录屏 语音 吸色 浏览器 手机 陀螺仪 震动 haptics 软键盘 相机',
  },
  {
    id: '~motion',
    label: '✧ 动效与物理交互',
    count: '20',
    keywords: 'motion reveal 动效 倾斜 聚光灯 水波纹 扫光 物理 编排',
  },
  {
    id: '~fullstack',
    label: '⚡ 全栈后端 & MCP',
    count: undefined,
    keywords: 'fullstack server mcp sse upload 分片 后端',
  },
  {
    id: '~events',
    label: '◎ 通用事件速查',
    count: undefined,
    keywords: 'events 事件 onClick onChange',
  },
] as const;

/** 左侧导航：桌面端常驻侧栏，移动端（≤900px）自动转为左滑抽屉，内置组件筛选并点选后自动收起。 */
export function Sidebar({ activeId, query, onQuery, open, onClose }: SidebarProps) {
  const navRef = useRef<HTMLElement | null>(null);
  const q = query.trim().toLowerCase();
  const match = (text: string) => text.toLowerCase().includes(q);

  useEffect(() => {
    const el = navRef.current;
    if (!el) return;
    const onClick = (e: MouseEvent) => {
      if ((e.target as HTMLElement | null)?.closest('a.sc-navlink')) {
        onClose();
      }
    };
    el.addEventListener('click', onClick);
    return () => el.removeEventListener('click', onClick);
  }, [onClose]);

  const visible = q
    ? CATALOG.filter((e) => match(e.name) || match(e.id) || match(e.summary))
    : CATALOG;

  const visibleEco = q
    ? ECOSYSTEM_ITEMS.filter((e) => match(e.label) || match(e.keywords))
    : ECOSYSTEM_ITEMS;

  return (
    <nav
      ref={navRef}
      className="sc-sidebar"
      aria-label="组件导航"
      data-open={open ? '' : undefined}
    >
      <div className="sc-sidebar__mobile-head">
        <div className="sc-sidebar__mobile-row">
          <span className="sc-sidebar__mobile-title">✦ 全部组件与实验室</span>
          <button
            type="button"
            className="sc-sidebar__close"
            aria-label="关闭导航抽屉"
            onClick={onClose}
          >
            ✕
          </button>
        </div>
        <div className="sc-sidebar__search">
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
            <circle cx="7" cy="7" r="5" fill="none" stroke="currentColor" strokeWidth="1.6" />
            <path
              d="M11 11l3.5 3.5"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
          <input
            type="search"
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            placeholder="筛 94 个组件或实验室…"
            aria-label="在导航抽屉中搜索组件"
          />
        </div>
      </div>

      {!q && (
        <div className="sc-sidebar__overview">
          <a
            href="#/~studio"
            className="sc-navlink sc-navlink--studio"
            aria-current={activeId === '~studio' ? 'page' : undefined}
            data-active={activeId === '~studio' ? '' : undefined}
          >
            <span>◇ 多框架工作台</span>
          </a>
          <a
            href="#/~ai"
            className="sc-navlink sc-navlink--studio sc-navlink--ai"
            aria-current={activeId === '~ai' ? 'page' : undefined}
            data-active={activeId === '~ai' ? '' : undefined}
          >
            <span>✦ AI 智能编排台</span>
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

      {visibleEco.length > 0 && (
        <section className="sc-navgroup">
          <h3 className="sc-navgroup__title">
            进阶与生态 Ecosystem
            <span className="sc-navgroup__count">{visibleEco.length}</span>
          </h3>
          <ul className="sc-navlist">
            {visibleEco.map((item) => (
              <li key={item.id}>
                <a
                  href={`#/${item.id}`}
                  className="sc-navlink"
                  aria-current={activeId === item.id ? 'page' : undefined}
                  data-active={activeId === item.id ? '' : undefined}
                >
                  <span>{item.label}</span>
                  {item.count ? <span className="sc-navgroup__count">{item.count}</span> : null}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      {visible.length === 0 && visibleEco.length === 0 && (
        <p className="sc-empty">没有匹配「{query}」的组件</p>
      )}
    </nav>
  );
}

import { listLocalePacks } from '@magic-scope/core';
import { GlobeIcon, SearchIcon } from '@magic-scope/icons/react';
import { Input, Select } from '@magic-scope/react';
import { useEffect, useRef } from 'react';
import { CATALOG, CATEGORIES } from './core/catalog';
import { useShowcaseTranslator } from './core/localeCatalog';
import { getShowcaseText } from './core/showcaseI18n';
import { setPrefs, useThemePrefs } from './core/themeState';

export interface SidebarProps {
  activeId: string;
  query: string;
  onQuery: (q: string) => void;
  open: boolean;
  onClose: () => void;
}

/** 左侧导航：桌面端常驻侧栏，移动端（≤900px）自动转为滑出抽屉（兼容 RTL），内置组件筛选与语言快切。 */
export function Sidebar({ activeId, query, onQuery, open, onClose }: SidebarProps) {
  const navRef = useRef<HTMLElement | null>(null);
  const prefs = useThemePrefs();
  const txt = getShowcaseText(prefs.locale);
  const tr = useShowcaseTranslator(prefs.locale);
  const locales = listLocalePacks();
  const q = query.trim().toLowerCase();
  const match = (text: string) => text.toLowerCase().includes(q);

  const ecosystemItems = [
    {
      id: '~charts',
      label: tr('◈ 表格与图表'),
      count: '13',
      keywords:
        'charts table datagrid 表格 图表 折线 柱状 饼图 环形 玫瑰 雷达 散点 气泡 漏斗 仪表盘 热力 K线 sparkline echarts 可视化',
    },
    {
      id: '~composites',
      label: tr('❖ 常用复合组件'),
      count: '10',
      keywords:
        'composites 复合组件 购物车 cart 商品放大镜 zoom 收银台 checkout 定价 pricing 登录 auth 评价 comments 地址 address 灯箱 lightbox 对比卷帘 kpi',
    },
    {
      id: '~scenarios',
      label: txt.sidebar.scenarios,
      count: '28',
      keywords:
        'scenarios 企业表单 多步表单 联动 子表 多级表头 树形表格 审批流 rbac 权限矩阵 csv 导入 审计 回滚 下拉刷新 上拉加载 滑动操作 瀑布流 通知中心 对话流 筛选 组织架构 看板 表格',
    },
    {
      id: '~browser',
      label: txt.sidebar.browser,
      count: '34',
      keywords:
        'browser webgpu webauthn opfs eyedropper pip 录屏 语音 吸色 浏览器 手机 陀螺仪 震动 haptics 软键盘 相机',
    },
    {
      id: '~motion',
      label: txt.sidebar.motion,
      count: '20',
      keywords: 'motion reveal 动效 倾斜 聚光灯 水波纹 扫光 物理 编排',
    },
    {
      id: '~icons',
      label: tr('◇ 自研图标库'),
      count: '152',
      keywords:
        'icons 图标 svg duotone outline solid 实心 空心 sprite 几何 图标库 金融 支付 支付宝 微信 银联 钱包 银行 货币',
    },
    {
      id: '~fullstack',
      label: txt.sidebar.fullstack,
      count: undefined,
      keywords: 'fullstack server mcp sse upload 分片 后端',
    },
    {
      id: '~events',
      label: txt.sidebar.events,
      count: undefined,
      keywords: 'events 事件 onClick onChange',
    },
  ] as const;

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
    ? ecosystemItems.filter((e) => match(e.label) || match(e.keywords))
    : ecosystemItems;

  return (
    <nav
      ref={navRef}
      className="sc-sidebar"
      aria-label="Component navigation"
      data-open={open ? '' : undefined}
    >
      <div className="sc-sidebar__mobile-head">
        <div className="sc-sidebar__mobile-row">
          <span className="sc-sidebar__mobile-title">{txt.sidebar.drawerTitle}</span>
          <button
            type="button"
            className="sc-sidebar__close"
            aria-label={txt.topbar.closeMenu}
            onClick={onClose}
          >
            ✕
          </button>
        </div>
        <div className="sc-sidebar__search">
          <Input
            size="sm"
            type="search"
            clearable
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            onClear={() => onQuery('')}
            placeholder={txt.sidebar.drawerSearch}
            aria-label={txt.sidebar.drawerSearch}
            prefix={<SearchIcon size={14} />}
          />
        </div>
        <div className="sc-sidebar__locale">
          <span id="sc-sidebar-locale-label" className="sc-sidebar__locale-lbl">
            <GlobeIcon size={14} /> {txt.topbar.language}
          </span>
          <Select
            size="sm"
            aria-labelledby="sc-sidebar-locale-label"
            value={prefs.locale}
            options={locales.map((pack) => ({
              value: pack.locale,
              label: `${pack.label} (${pack.locale}${pack.dir === 'rtl' && !pack.label.includes('RTL') ? ' · RTL' : ''})`,
            }))}
            onChange={(val) => setPrefs({ locale: String(val) })}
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
            <span>{txt.sidebar.studio}</span>
          </a>
          <a
            href="#/~ai"
            className="sc-navlink sc-navlink--studio sc-navlink--ai"
            aria-current={activeId === '~ai' ? 'page' : undefined}
            data-active={activeId === '~ai' ? '' : undefined}
          >
            <span>{txt.sidebar.ai}</span>
          </a>
          <a
            href="#/~theme"
            className="sc-navlink sc-navlink--studio"
            aria-current={activeId === '~theme' ? 'page' : undefined}
            data-active={activeId === '~theme' ? '' : undefined}
          >
            <span>{txt.sidebar.theme}</span>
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
              {txt.sidebar.categories[cat.id] ?? cat.label}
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
            {txt.sidebar.ecosystem}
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
        <p className="sc-empty">
          {txt.sidebar.noMatch}: 「{query}」
        </p>
      )}
    </nav>
  );
}

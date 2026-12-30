import { applyDocumentLocale, type CommandWorkbenchItem, listLocalePacks } from '@magic-scope/core';
import { Badge, Button, ConfigProvider, Drawer, Empty, Toaster, toast } from '@magic-scope/react';
import { CommandWorkbench, NotificationCenter } from '@magic-scope/react/scenarios';
import { setTheme, withViewTransition } from '@magic-scope/tokens';
import { presetFamilies } from '@magic-scope/tokens/themes';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ProductArt } from './components/ProductArt';
import { CheckoutView } from './pages/CheckoutView';
import { CreativeStudioView } from './pages/CreativeStudioView';
import { MerchantAdminView } from './pages/MerchantAdminView';
import { StorefrontView } from './pages/StorefrontView';
import { LuminaStoreProvider, useLuminaStore } from './store/luminaStore';

function readHash(): string {
  const raw = window.location.hash.replace(/^#/, '');
  return raw.startsWith('/') ? raw : '/';
}

function LuminaAppInner() {
  const store = useLuminaStore();
  const [route, setRoute] = useState<string>(readHash);
  const [family, setFamily] = useState<string>('solar');
  const [scheme, setScheme] = useState<'light' | 'dark'>('light');
  const [locale, setLocale] = useState<string>('zh-CN');
  const [cartOpen, setCartOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);

  useEffect(() => {
    const onHash = () => {
      setRoute(readHash());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const switchTheme = useCallback(
    (nextFamily: string, nextScheme: 'light' | 'dark', origin?: { x: number; y: number }) => {
      setFamily(nextFamily);
      setScheme(nextScheme);
      withViewTransition(() => setTheme(nextFamily, nextScheme), origin);
    },
    [],
  );

  const totalCount = store.cart.reduce((s, item) => s + item.qty, 0);
  const totalPrice = store.cart.reduce((s, item) => s + item.product.price * item.qty, 0);

  const commandItems = useMemo<CommandWorkbenchItem[]>(() => {
    const go = (hash: string) => {
      window.location.hash = hash;
    };
    return [
      {
        id: 'go-store',
        label: '买家精选造物馆',
        group: '站点页面',
        description: 'ProFilterBar + Masonry 瀑布流 + 下拉刷新 + AI 导购',
        onSelect: () => go('#/'),
      },
      {
        id: 'go-studio',
        label: '浏览器创意定制工坊',
        group: '站点页面',
        description: '键帽图案裁剪绑定购物袋、WebP 离屏转码、Web Audio 试听',
        onSelect: () => go('#/studio'),
      },
      {
        id: 'go-checkout',
        label: '极速结算与跨页物流追踪',
        group: '站点页面',
        description: '真实扣减库存并同步写入商家后台与履约看板',
        onSelect: () => go('#/checkout'),
      },
      {
        id: 'go-admin',
        label: '商家运营与履约中台 (/admin)',
        group: '站点页面',
        description: '5,000+ 订单规则联动网格、履约看板、组织树与通知中心',
        onSelect: () => go('#/admin'),
      },
      {
        id: 'toggle-scheme',
        label: scheme === 'dark' ? '切换为亮色画廊模式' : '切换为暗色沉浸模式',
        group: '主题外观',
        onSelect: () => switchTheme(family, scheme === 'dark' ? 'light' : 'dark'),
      },
      {
        id: 'switch-locale',
        label: '切换界面语言 (9 种全球语言 / RTL)…',
        group: '主题外观',
        children: listLocalePacks().map((pack) => ({
          id: `shop-loc-${pack.locale}`,
          label: `${pack.label} (${pack.locale}${pack.dir === 'rtl' ? ' · RTL' : ''})`,
          group: '语言包',
          onSelect: () => {
            setLocale(pack.locale);
            applyDocumentLocale(pack.locale);
          },
        })),
      },
      {
        id: 'switch-family',
        label: '切换 OKLCH 主题配色家族（14 家族）…',
        group: '主题外观',
        children: presetFamilies.map((f) => ({
          id: `shop-fam-${f.name}`,
          label: `${f.label} (${f.name})`,
          group: '主题家族',
          onSelect: () => switchTheme(f.name, scheme),
        })),
      },
    ];
  }, [family, scheme, switchTheme]);

  return (
    <ConfigProvider locale={locale} className="lm-shell">
      <header className="lm-header">
        <a className="lm-brand" href="#/">
          <span className="lm-brand__dot" aria-hidden="true">
            ◐
          </span>
          <span>
            Lumina<span className="lm-brand__sub"> Studio</span>
          </span>
        </a>

        <nav className="lm-nav" aria-label="商城导航">
          <a className="lm-nav__link" href="#/" data-active={route === '/' ? '' : undefined}>
            精选造物
          </a>
          <a
            className="lm-nav__link"
            href="#/studio"
            data-active={route.startsWith('/studio') ? '' : undefined}
          >
            创意工坊
          </a>
          <a
            className="lm-nav__link"
            href="#/checkout"
            data-active={route.startsWith('/checkout') ? '' : undefined}
          >
            结算追踪
          </a>
          <a
            className="lm-nav__link"
            href="#/admin"
            data-active={route.startsWith('/admin') ? '' : undefined}
          >
            商家中台
          </a>
        </nav>

        <div className="lm-header__right">
          <button type="button" className="lm-pill-btn" onClick={() => setCmdOpen(true)}>
            <span>⌘K</span>
          </button>

          <button type="button" className="lm-pill-btn" onClick={() => setNotifOpen(true)}>
            <span>消息</span>
            {store.unreadNotifCount > 0 ? (
              <Badge size="sm" tone="danger" variant="solid">
                {store.unreadNotifCount}
              </Badge>
            ) : null}
          </button>

          <button
            type="button"
            className="lm-icon-btn"
            aria-label={scheme === 'dark' ? '切换亮色模式' : '切换暗色模式'}
            onClick={(e) =>
              switchTheme(family, scheme === 'dark' ? 'light' : 'dark', {
                x: e.clientX,
                y: e.clientY,
              })
            }
          >
            {scheme === 'dark' ? '☀' : '☾'}
          </button>

          <button type="button" className="lm-pill-btn" onClick={() => setCartOpen(true)}>
            <span>购物袋</span>
            <Badge size="sm" tone="primary">
              {totalCount}
            </Badge>
          </button>
        </div>
      </header>

      <nav className="lm-mobile-nav" aria-label="移动端商城导航">
        <a className="lm-mobile-nav__item" href="#/" data-active={route === '/' ? '' : undefined}>
          精选造物
        </a>
        <a
          className="lm-mobile-nav__item"
          href="#/studio"
          data-active={route.startsWith('/studio') ? '' : undefined}
        >
          创意工坊
        </a>
        <a
          className="lm-mobile-nav__item"
          href="#/checkout"
          data-active={route.startsWith('/checkout') ? '' : undefined}
        >
          结算追踪
        </a>
        <a
          className="lm-mobile-nav__item"
          href="#/admin"
          data-active={route.startsWith('/admin') ? '' : undefined}
        >
          商家中台
        </a>
      </nav>

      {route.startsWith('/studio') ? (
        <CreativeStudioView />
      ) : route.startsWith('/checkout') ? (
        <CheckoutView />
      ) : route.startsWith('/admin') ? (
        <MerchantAdminView />
      ) : (
        <StorefrontView
          family={family}
          scheme={scheme}
          onSelectFamily={(name) => setFamily(name)}
        />
      )}

      <footer className="lm-footer">
        <span>
          Lumina Studio · 由 @magic-scope 全套多框架组件与浏览器前沿引擎驱动（Apache-2.0）
        </span>
        <div className="lm-row">
          <a className="lm-nav__link" href="../">
            主展示站
          </a>
          <a className="lm-nav__link" href="../docs/">
            文档站
          </a>
          <a className="lm-nav__link" href="../vela/">
            Aether Ops 运维指挥台
          </a>
        </div>
      </footer>

      <Drawer open={cartOpen} onClose={() => setCartOpen(false)} title="我的购物袋" side="end">
        <div className="lm-cart-list">
          {store.cart.length === 0 ? (
            <Empty description="购物袋还是空的，去挑选一件心仪造物吧。" />
          ) : (
            <>
              {store.cart.map((item) => (
                <div key={item.product.id} className="lm-cart-row">
                  <div className="lm-cart-thumb">
                    {item.customArtUrl ? (
                      <img
                        src={item.customArtUrl}
                        alt="定制裁剪预览"
                        style={{ inlineSize: '100%', blockSize: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      <ProductArt variant={item.product.artVariant} />
                    )}
                  </div>
                  <div>
                    <strong style={{ fontSize: '0.86rem' }}>{item.product.name}</strong>
                    <div className="lm-muted">
                      ¥{item.product.price.toLocaleString()} × {item.qty}
                      {item.customArtUrl ? ' · 已绑定定制裁剪图' : ''}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    tone="danger"
                    onClick={() => {
                      store.removeFromCart(item.product.id);
                      toast.info(`已移出 ${item.product.name}`);
                    }}
                  >
                    移除
                  </Button>
                </div>
              ))}
              <div
                className="lm-row"
                style={{ justifyContent: 'space-between', paddingTop: '0.5rem' }}
              >
                <span className="lm-muted">合计（满 ¥399 包邮）</span>
                <span className="lm-price">¥{totalPrice.toLocaleString()}</span>
              </div>
              <Button
                variant="solid"
                tone="primary"
                fullWidth
                onClick={() => {
                  setCartOpen(false);
                  window.location.hash = '#/checkout';
                }}
              >
                去结算（真扣库存 + 写入商家后台）→
              </Button>
            </>
          )}
        </div>
      </Drawer>

      <Drawer
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        title="商家与订单消息中心"
        side="end"
      >
        <NotificationCenter
          items={store.notifications}
          onMarkRead={store.markNotifRead}
          onMarkAllRead={store.markAllNotifRead}
          onDelete={store.deleteNotif}
          onAction={() => {
            setNotifOpen(false);
            window.location.hash = '#/admin';
          }}
        />
      </Drawer>

      <CommandWorkbench open={cmdOpen} onOpenChange={setCmdOpen} items={commandItems} />
      <Toaster position="bottom-end" max={4} />
    </ConfigProvider>
  );
}

export function App() {
  return (
    <LuminaStoreProvider>
      <LuminaAppInner />
    </LuminaStoreProvider>
  );
}

import type { CommandWorkbenchItem } from '@magic-scope/core';
import { Badge, Button, Drawer, Empty, Toaster, toast } from '@magic-scope/react';
import { CommandWorkbench } from '@magic-scope/react/scenarios';
import { setTheme, withViewTransition } from '@magic-scope/tokens';
import { presetFamilies } from '@magic-scope/tokens/themes';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ProductArt } from './components/ProductArt';
import { STUDIO_PRODUCTS, type StudioProduct } from './data/luminaData';
import { type CartEntry, CheckoutView } from './pages/CheckoutView';
import { CreativeStudioView } from './pages/CreativeStudioView';
import { MerchantAdminView } from './pages/MerchantAdminView';
import { StorefrontView } from './pages/StorefrontView';

function readHash(): string {
  const raw = window.location.hash.replace(/^#/, '');
  return raw.startsWith('/') ? raw : '/';
}

export function App() {
  const [route, setRoute] = useState<string>(readHash);
  const [family, setFamily] = useState<string>('solar');
  const [scheme, setScheme] = useState<'light' | 'dark'>('light');
  const [cartOpen, setCartOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cart, setCart] = useState<CartEntry[]>([
    { product: STUDIO_PRODUCTS[0] as StudioProduct, qty: 1 },
  ]);

  useEffect(() => {
    const onHash = () => {
      setRoute(readHash());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const switchTheme = useCallback((nextFamily: string, nextScheme: 'light' | 'dark') => {
    setFamily(nextFamily);
    setScheme(nextScheme);
    withViewTransition(() => setTheme(`${nextFamily}-${nextScheme}`));
  }, []);

  const handleAddToCart = (product: StudioProduct) => {
    setCart((prev) => {
      const hit = prev.find((item) => item.product.id === product.id);
      if (hit) {
        return prev.map((item) =>
          item.product.id === product.id ? { ...item, qty: item.qty + 1 } : item,
        );
      }
      return [...prev, { product, qty: 1 }];
    });
    toast.success(`已将「${product.name}」加入购物袋`);
  };

  const totalCount = cart.reduce((s, item) => s + item.qty, 0);
  const totalPrice = cart.reduce((s, item) => s + item.product.price * item.qty, 0);

  const commandItems = useMemo<CommandWorkbenchItem[]>(() => {
    const go = (hash: string) => {
      window.location.hash = hash;
    };
    return [
      {
        id: 'go-store',
        label: '买家精选造物馆',
        group: '站点页面',
        description: '浏览声学、外设与数字资产商品，吸色定制配色',
        onSelect: () => go('#/'),
      },
      {
        id: 'go-studio',
        label: '浏览器创意定制工坊',
        group: '站点页面',
        description: '键帽图案裁剪、WebP 离屏转码、Web Audio 试听、OPFS 草稿盘',
        onSelect: () => go('#/studio'),
      },
      {
        id: 'go-checkout',
        label: '极速结算与履约追踪',
        group: '站点页面',
        description: 'Passkey 无密支付演示、PinInput 与物流 Timeline',
        onSelect: () => go('#/checkout'),
      },
      {
        id: 'go-admin',
        label: '商家运营与履约中台 (/admin)',
        group: '站点页面',
        description: '5,000 笔订单 DataGrid、履约 Kanban、发售排期与大促规则 Diff',
        onSelect: () => go('#/admin'),
      },
      {
        id: 'toggle-scheme',
        label: scheme === 'dark' ? '切换为亮色画廊模式' : '切换为暗色沉浸模式',
        group: '主题外观',
        onSelect: () => switchTheme(family, scheme === 'dark' ? 'light' : 'dark'),
      },
      {
        id: 'switch-family',
        label: '切换 OKLCH 主题配色家族…',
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
    <div className="lm-shell">
      <header className="lm-header">
        <a className="lm-brand" href="#/">
          <span className="lm-brand__dot" aria-hidden="true">
            ◐
          </span>
          <span>Lumina Studio</span>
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

          <button
            type="button"
            className="lm-icon-btn"
            aria-label={scheme === 'dark' ? '切换亮色模式' : '切换暗色模式'}
            onClick={() => switchTheme(family, scheme === 'dark' ? 'light' : 'dark')}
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

      {route.startsWith('/studio') ? (
        <CreativeStudioView />
      ) : route.startsWith('/checkout') ? (
        <CheckoutView cart={cart} onClearCart={() => setCart([])} />
      ) : route.startsWith('/admin') ? (
        <MerchantAdminView />
      ) : (
        <StorefrontView scheme={scheme} onAddToCart={handleAddToCart} />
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
          {cart.length === 0 ? (
            <Empty description="购物袋还是空的，去挑选一件心仪造物吧。" />
          ) : (
            <>
              {cart.map((item) => (
                <div key={item.product.id} className="lm-cart-row">
                  <div className="lm-cart-thumb">
                    <ProductArt variant={item.product.artVariant} />
                  </div>
                  <div>
                    <strong style={{ fontSize: '0.86rem' }}>{item.product.name}</strong>
                    <div className="lm-muted">
                      ¥{item.product.price.toLocaleString()} × {item.qty}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    tone="danger"
                    onClick={() =>
                      setCart((prev) => prev.filter((x) => x.product.id !== item.product.id))
                    }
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
                去结算（支持 Passkey 演示）→
              </Button>
            </>
          )}
        </div>
      </Drawer>

      <CommandWorkbench open={cmdOpen} onOpenChange={setCmdOpen} items={commandItems} />
      <Toaster position="bottom-end" max={4} />
    </div>
  );
}

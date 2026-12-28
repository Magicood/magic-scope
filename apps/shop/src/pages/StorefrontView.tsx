import type { FilterFieldDef, FilterValues, SavedFilterView } from '@magic-scope/core';
import {
  Badge,
  Button,
  Card,
  Descriptions,
  Dialog,
  Empty,
  Marquee,
  Rate,
  Reveal,
  Segmented,
  Tabs,
  toast,
} from '@magic-scope/react';
import { NativeShareButton, VoiceInput } from '@magic-scope/react/browser';
import {
  ChatThread,
  InfiniteScroll,
  Masonry,
  ProFilterBar,
  PullToRefresh,
  SwipeAction,
} from '@magic-scope/react/scenarios';
import { getTheme, presetFamilies, setTheme, withViewTransition } from '@magic-scope/tokens';
import { useMemo, useState } from 'react';
import { ProductArt } from '../components/ProductArt';
import type { StudioProduct } from '../data/luminaData';
import { useLuminaStore } from '../store/luminaStore';

const FILTER_FIELDS: FilterFieldDef[] = [
  {
    key: 'category',
    label: '品类',
    type: 'select',
    options: [
      { value: 'all', label: '全部品类' },
      { value: 'audio', label: '声学设备' },
      { value: 'hardware', label: '外设硬件' },
      { value: 'desk', label: '桌面器物' },
      { value: 'digital', label: '数字资产' },
    ],
  },
  {
    key: 'budget',
    label: '预算区间',
    type: 'select',
    options: [
      { value: 'all', label: '不限价格' },
      { value: 'under500', label: '¥500 以内' },
      { value: 'mid', label: '¥500 - ¥1,200' },
      { value: 'flagship', label: '¥1,200 以上旗舰' },
    ],
  },
  {
    key: 'favOnly',
    label: '收藏过滤',
    type: 'select',
    advanced: true,
    options: [
      { value: 'all', label: '全部商品' },
      { value: 'yes', label: '仅看已收藏' },
    ],
  },
];

export interface StorefrontViewProps {
  family: string;
  scheme: 'dark' | 'light';
  onSelectFamily: (name: string) => void;
}

export function StorefrontView({ family, scheme, onSelectFamily }: StorefrontViewProps) {
  const store = useLuminaStore();
  const [keyword, setKeyword] = useState('');
  const [filterValues, setFilterValues] = useState<FilterValues>({});
  const [savedViews, setSavedViews] = useState<SavedFilterView[]>([
    { id: 'sv-1', name: '¥500 内桌面好物', keyword: '', values: { budget: 'under500' } },
    { id: 'sv-2', name: '声学旗舰精选', keyword: '', values: { category: 'audio' } },
  ]);
  const [layoutMode, setLayoutMode] = useState<'grid' | 'masonry' | 'swipe'>('grid');
  const [visibleCount, setVisibleCount] = useState(8);
  const [loadingMore, setLoadingMore] = useState(false);
  const [activeProduct, setActiveProduct] = useState<StudioProduct | null>(null);

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return store.products.filter((p) => {
      if (
        filterValues.category &&
        filterValues.category !== 'all' &&
        p.category !== filterValues.category
      ) {
        return false;
      }
      if (filterValues.budget === 'under500' && p.price > 500) return false;
      if (filterValues.budget === 'mid' && (p.price < 500 || p.price > 1200)) return false;
      if (filterValues.budget === 'flagship' && p.price <= 1200) return false;
      if (filterValues.favOnly === 'yes' && !store.favorites.has(p.id)) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q)
      );
    });
  }, [filterValues, keyword, store.favorites, store.products]);

  const displayed = filtered.slice(0, visibleCount);

  const renderProductCard = (product: StudioProduct) => {
    const isFav = store.favorites.has(product.id);
    return (
      <Card key={product.id} variant="elevated" interactive spotlight className="lm-eq-card">
        <div className="lm-card-body">
          <div className="lm-art-frame">
            <ProductArt variant={product.artVariant} />
          </div>
          <div className="lm-card-meta">
            <Badge tone="primary" variant="soft" size="sm">
              {product.badge}
            </Badge>
            <Rate value={product.rating} size="sm" allowHalf readOnly />
          </div>
          <h3 className="lm-title-sm">{product.name}</h3>
          <p className="lm-muted">
            {product.subtitle} · 剩余库存 <strong>{product.stock}</strong>
          </p>
          <div className="lm-card-foot">
            <span className="lm-price">¥{product.price.toLocaleString()}</span>
            <div className="lm-card-ops">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  store.toggleFavorite(product.id);
                  toast.info(isFav ? `已取消收藏 ${product.name}` : `已收藏 ${product.name}`);
                }}
              >
                {isFav ? '♥' : '♡'}
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setActiveProduct(product)}>
                详情
              </Button>
              <Button
                variant="solid"
                tone="primary"
                size="sm"
                disabled={product.stock === 0}
                onClick={() => {
                  store.addToCart(product);
                  toast.success(`已将「${product.name}」加入购物袋`);
                }}
              >
                加入袋
              </Button>
            </div>
          </div>
        </div>
      </Card>
    );
  };

  return (
    <main className="lm-main">
      <Reveal variant="up" trigger="mount">
        <section className="lm-hero">
          <div className="lm-hero__copy">
            <Badge tone="primary" variant="soft">
              ✦ Lumina Studio · 买家选购 ⇄ 端侧定制 ⇄ 商家履约全链路样板
            </Badge>
            <h1 className="lm-hero__title">
              桌面器物、声学与数字资产，
              <span className="lm-hero__accent">全链路真库存、真定制、真同步</span>
            </h1>
            <p className="lm-hero__desc">
              在这里用 <strong>ProFilterBar</strong> 保存专属筛选视图、切换{' '}
              <strong>Masonry 瀑布流</strong> 与 <strong>下拉刷新 / 上拉加载 / 滑动加购</strong>
              ；在 <strong>创意工坊</strong>{' '}
              裁剪图案会真实附着到购物袋商品；提交订单将实时扣减库存、写入{' '}
              <strong>商家中台 (#/admin)</strong> 5,000+ 订单网格并同步物流追踪！
            </p>
            <div className="lm-row">
              <Button
                variant="solid"
                tone="primary"
                size="lg"
                shine
                onClick={() => {
                  window.location.hash = '#/studio';
                }}
              >
                去定制键帽图案 / 试听 →
              </Button>
              <Button
                variant="soft"
                tone="accent"
                size="lg"
                onClick={() => {
                  window.location.hash = '#/admin';
                }}
              >
                进入商家履约中台 ({store.orders.length.toLocaleString()} 单)
              </Button>
            </div>
          </div>

          <Card variant="outline" className="lm-eq-card">
            <div className="lm-card-body lm-card-body--compact">
              <div className="lm-card-meta">
                <strong>14 套极光氛围一键换肤</strong>
                <Badge tone="accent" size="sm">
                  圆形波纹过渡
                </Badge>
              </div>
              <p className="lm-muted">点击任意色块，整座造物馆与商品光影从鼠标处扩散变色。</p>
              <div className="lm-theme-strip">
                {presetFamilies.map((f) => {
                  const t = getTheme(f.name, scheme);
                  return (
                    <button
                      key={f.name}
                      type="button"
                      className="lm-theme-chip"
                      data-active={family === f.name ? '' : undefined}
                      onClick={(e) =>
                        withViewTransition(
                          () => {
                            setTheme(f.name, scheme);
                            onSelectFamily(f.name);
                          },
                          { x: e.clientX, y: e.clientY },
                        )
                      }
                    >
                      <span
                        className="lm-theme-chip__dot"
                        style={{ background: t?.color.primary ?? 'var(--ms-color-primary)' }}
                      />
                      <span>{f.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </Card>
        </section>
      </Reveal>

      <Marquee pauseOnHover speed={32}>
        {[
          '✦ 下拉刷新每日精选 · 上拉无限加载目录',
          '🖼️ 创意工坊裁剪图真实绑定至购物袋与商家定制单',
          '🛒 真实下单扣减库存并即时推送至商家通知中心与履约看板',
          '🎨 14 大 OKLCH 主题家族（28 预设）圆形波纹实时切换',
          '🔐 WebAuthn Passkey 指纹结算演示 + 跨页同步物流时间轴',
        ].map((t) => (
          <Badge key={t} variant="soft" tone="neutral" style={{ marginInlineEnd: '0.75rem' }}>
            {t}
          </Badge>
        ))}
      </Marquee>

      <section style={{ display: 'grid', gap: '1rem' }}>
        <div className="lm-section-head">
          <div>
            <h2 className="lm-section-title">精选造物目录（实时库存 {filtered.length} 件）</h2>
            <p className="lm-muted">
              支持多维筛选与视图保存、网格 / 瀑布流 / 滑动快购视图切换，外加下拉刷新与上拉分页加载。
            </p>
          </div>
          <Segmented
            value={layoutMode}
            onChange={(val) => setLayoutMode(val as 'grid' | 'masonry' | 'swipe')}
            options={[
              { value: 'grid', label: '标准网格' },
              { value: 'masonry', label: '瀑布流 Masonry' },
              { value: 'swipe', label: '滑动快购列表' },
            ]}
          />
        </div>

        <ProFilterBar
          fields={FILTER_FIELDS}
          keyword={keyword}
          values={filterValues}
          resultCount={filtered.length}
          savedViews={savedViews}
          searchPlaceholder="输入品名 / 特性关键词（如：合成器、键帽、WebHID）…"
          onKeywordChange={setKeyword}
          onValuesChange={setFilterValues}
          onSaveView={(name) => {
            setSavedViews((prev) => [
              ...prev,
              { id: `sv-${Date.now()}`, name, keyword, values: filterValues },
            ]);
            toast.success(`已保存筛选视图「${name}」`);
          }}
          onApplyView={(v) => {
            setKeyword(v.keyword);
            setFilterValues(v.values);
          }}
        />

        <PullToRefresh
          hint="在商品区向下拖拽刷新今日精选排序（或点击右侧立即刷新）"
          onRefresh={async () => {
            const msg = await store.refreshDrops();
            toast.info(msg);
          }}
        >
          {filtered.length === 0 ? (
            <Empty description="当前筛选条件下暂无匹配造物，试试点击上方重置筛选。" />
          ) : (
            <InfiniteScroll
              hasMore={visibleCount < filtered.length}
              loading={loadingMore}
              itemCount={displayed.length}
              totalCount={filtered.length}
              onLoadMore={async () => {
                setLoadingMore(true);
                await new Promise((r) => setTimeout(r, 320));
                setVisibleCount((c) => Math.min(filtered.length, c + 4));
                setLoadingMore(false);
              }}
            >
              {layoutMode === 'grid' && (
                <div className="lm-grid">{displayed.map(renderProductCard)}</div>
              )}

              {layoutMode === 'masonry' && (
                <Masonry
                  items={displayed}
                  minColumnWidth={260}
                  maxColumns={4}
                  gap={16}
                  estimateHeight={(item, idx) => 280 + (idx % 3) * 45 + item.subtitle.length}
                  renderItem={(product) => renderProductCard(product)}
                />
              )}

              {layoutMode === 'swipe' && (
                <div style={{ display: 'grid', gap: '0.65rem' }}>
                  {displayed.map((product) => {
                    const isFav = store.favorites.has(product.id);
                    return (
                      <SwipeAction
                        key={product.id}
                        leftActions={[
                          {
                            key: 'fav',
                            label: isFav ? '取消收藏' : '收藏',
                            tone: 'warning',
                          },
                        ]}
                        rightActions={[
                          { key: 'detail', label: '详情', tone: 'neutral' },
                          { key: 'cart', label: '加购', tone: 'primary' },
                        ]}
                        onAction={(key) => {
                          if (key === 'fav') {
                            store.toggleFavorite(product.id);
                            toast.info(isFav ? '已取消收藏' : `已收藏 ${product.name}`);
                          } else if (key === 'cart') {
                            store.addToCart(product);
                            toast.success(`已快速加入购物袋：${product.name}`);
                          } else if (key === 'detail') {
                            setActiveProduct(product);
                          }
                        }}
                      >
                        <div className="lm-swipe-prod">
                          <div>
                            <strong>
                              {isFav ? '♥ ' : ''}
                              {product.name}
                            </strong>
                            <p className="lm-muted">
                              {product.subtitle} · 库存 {product.stock}
                            </p>
                          </div>
                          <div className="lm-row">
                            <span className="lm-price">¥{product.price.toLocaleString()}</span>
                            <span className="lm-muted">← 滑动快购 →</span>
                          </div>
                        </div>
                      </SwipeAction>
                    );
                  })}
                </div>
              )}
            </InfiniteScroll>
          )}
        </PullToRefresh>
      </section>

      {/* —— 均衡双栏：AI 桌搭导购对话流 + 语音搜品与原生分享 —— */}
      <section className="lm-balanced-2">
        <ChatThread
          title="Lumina AI 桌搭造物顾问"
          subtitle="实时读取商品库存与价格，点击消息内按钮即可一键加购"
          messages={store.advisorMessages}
          quickPrompts={['推荐一套声学入门装备', '¥1000 以内有什么桌面好物？']}
          onSend={store.sendAdvisorPrompt}
          onActionClick={(_msg, act) => {
            store.executeAdvisorAction(act.id);
            toast.success('已通过导购助手加入购物袋！');
          }}
        />

        <div style={{ display: 'grid', gap: '1rem', alignContent: 'start' }}>
          <VoiceInput
            defaultValue="试着语音说出“合成器”或“键帽”，自动填充上方筛选关键词"
            onChange={(text) => {
              if (text.trim()) setKeyword(text.trim());
            }}
          />
          <Card variant="elevated">
            <div className="lm-card-body lm-card-body--compact">
              <Badge tone="accent" variant="soft">
                跨页定制与原生分享
              </Badge>
              <h3 className="lm-title-sm">裁剪个性键帽图，或一键分享造物馆</h3>
              <p className="lm-muted">
                在创意工坊裁剪的图案将直接附着于购物袋与商家履约单；也可通过{' '}
                <code>NativeShareButton</code> 调起系统原生分享。
              </p>
              <div className="lm-row">
                <NativeShareButton
                  title="Lumina Studio · 极光数字造物馆"
                  text="来体验 @magic-scope 打造的瀑布流、AI 导购与全链路履约样板"
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    window.location.hash = '#/studio';
                  }}
                >
                  去定制图案 →
                </Button>
              </div>
            </div>
          </Card>
        </div>
      </section>

      <Dialog open={Boolean(activeProduct)} onClose={() => setActiveProduct(null)} size="lg">
        {activeProduct && (
          <>
            <Dialog.Header>
              <Dialog.Title>{activeProduct.name}</Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>
              <div style={{ display: 'grid', gap: '1rem' }}>
                <div className="lm-art-frame" style={{ maxBlockSize: '220px' }}>
                  <ProductArt variant={activeProduct.artVariant} />
                </div>
                <Tabs
                  items={[
                    {
                      value: 'overview',
                      label: '设计故事',
                      content: <p className="lm-muted">{activeProduct.description}</p>,
                    },
                    {
                      value: 'specs',
                      label: '硬件与工艺参数',
                      content: (
                        <Descriptions
                          bordered
                          columns={1}
                          items={activeProduct.specs.map((s) => ({
                            label: s.label,
                            value: s.value,
                          }))}
                        />
                      ),
                    },
                  ]}
                />
                <div className="lm-row" style={{ justifyContent: 'space-between' }}>
                  <span className="lm-price">
                    ¥{activeProduct.price.toLocaleString()} · 实时库存 {activeProduct.stock}
                  </span>
                  <div className="lm-row">
                    <Button variant="outline" onClick={() => setActiveProduct(null)}>
                      关闭
                    </Button>
                    <Button
                      variant="solid"
                      tone="primary"
                      onClick={() => {
                        store.addToCart(activeProduct);
                        toast.success(`已加入购物袋：${activeProduct.name}`);
                        setActiveProduct(null);
                      }}
                    >
                      加入购物袋
                    </Button>
                  </div>
                </div>
              </div>
            </Dialog.Body>
          </>
        )}
      </Dialog>
    </main>
  );
}

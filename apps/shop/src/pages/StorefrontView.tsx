import {
  Badge,
  Button,
  Card,
  Descriptions,
  Dialog,
  Empty,
  Input,
  Marquee,
  Rate,
  Reveal,
  RevealGroup,
  Segmented,
  Slider,
  Tabs,
  toast,
} from '@magic-scope/react';
import { EyeDropper, NativeShareButton, VoiceInput } from '@magic-scope/react/browser';
import { applyTheme, deriveTheme } from '@magic-scope/tokens';
import { useMemo, useState } from 'react';
import { ProductArt } from '../components/ProductArt';
import { type ProductCategory, STUDIO_PRODUCTS, type StudioProduct } from '../data/luminaData';

export interface StorefrontViewProps {
  scheme: 'dark' | 'light';
  onAddToCart: (product: StudioProduct) => void;
}

export function StorefrontView({ scheme, onAddToCart }: StorefrontViewProps) {
  const [category, setCategory] = useState<ProductCategory>('all');
  const [keyword, setKeyword] = useState('');
  const [maxPrice, setMaxPrice] = useState(2500);
  const [activeProduct, setActiveProduct] = useState<StudioProduct | null>(null);

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return STUDIO_PRODUCTS.filter((p) => {
      if (category !== 'all' && p.category !== category) return false;
      if (p.price > maxPrice) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q)
      );
    });
  }, [category, keyword, maxPrice]);

  return (
    <main className="lm-main">
      <Reveal variant="up" trigger="mount">
        <section className="lm-hero">
          <div className="lm-hero__copy">
            <Badge tone="primary" variant="soft">
              ✦ Lumina Studio · 基于 @magic-scope v0.3 的双面造物馆样板
            </Badge>
            <h1 className="lm-hero__title">
              桌面器物、声学设备与数字资产，
              <span className="lm-hero__accent">全部可在浏览器里先试后买</span>
            </h1>
            <p className="lm-hero__desc">
              不止静态电商卡片：在这里可以直接用 <strong>EyeDropper 屏幕吸色</strong>{' '}
              实时定制整站与商品配色、用 <strong>Web Audio 实时试听合成器频谱</strong>、用{' '}
              <strong>ImageCropper + OffscreenCanvas</strong> 裁剪定制键帽图案，还能一键切换{' '}
              <strong>商家中台（#/admin）</strong> 体验 5,000 笔订单虚拟网格与履约看板。
            </p>
            <div className="lm-row">
              <Button
                variant="solid"
                tone="primary"
                size="lg"
                onClick={() => {
                  window.location.hash = '#/studio';
                }}
              >
                进入浏览器创意工坊 →
              </Button>
              <Button
                variant="soft"
                tone="accent"
                size="lg"
                onClick={() => {
                  window.location.hash = '#/admin';
                }}
              >
                切换商家履约中台
              </Button>
            </div>
          </div>

          <EyeDropper
            defaultColor="#D97706"
            applyLabel="吸取灵感色 · 重染商品与商城"
            onApplyColor={(c) => {
              applyTheme(
                deriveTheme({
                  name: 'lumina-live',
                  scheme,
                  primary: c.hex,
                  neutral: '#64748B',
                }),
              );
              toast.success(`商城与商品视觉已同步派生为主色 ${c.hex.toUpperCase()}`);
            }}
          />
        </section>
      </Reveal>

      <Marquee pauseOnHover speed={30}>
        {[
          '✦ 满 ¥399 顺丰航空包邮',
          '🎧 支持 Web Audio 浏览器端侧实时试听',
          '🎨 支持 EyeDropper 吸色定制主题',
          '🖼️ 支持 Canvas 键帽图案裁剪与 WebP 离屏转码',
          '🔐 支持 WebAuthn Passkey 指纹极速结算演示',
        ].map((t) => (
          <Badge key={t} variant="soft" tone="neutral" style={{ marginInlineEnd: '0.75rem' }}>
            {t}
          </Badge>
        ))}
      </Marquee>

      <section style={{ display: 'grid', gap: '1rem' }}>
        <div className="lm-section-head">
          <div>
            <h2 className="lm-section-title">精选造物目录（{filtered.length} 件）</h2>
            <p className="lm-muted">支持关键词筛选、价格滑块过滤，或直接用下方语音输入搜索商品。</p>
          </div>
          <Segmented
            value={category}
            onChange={(val) => setCategory(val as ProductCategory)}
            options={[
              { value: 'all', label: '全部' },
              { value: 'audio', label: '声学' },
              { value: 'hardware', label: '硬件' },
              { value: 'desk', label: '桌面' },
              { value: 'digital', label: '数字包' },
            ]}
          />
        </div>

        <div className="lm-filter-bar">
          <div style={{ flex: '1 1 220px', maxInlineSize: '340px' }}>
            <Input
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="搜索合成器 / 键帽 / 台灯 / WebGPU…"
              clearable
            />
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              flex: '1 1 240px',
              maxInlineSize: '340px',
            }}
          >
            <span className="lm-muted" style={{ whiteSpace: 'nowrap' }}>
              价格上限 ¥{maxPrice}
            </span>
            <Slider
              min={200}
              max={2500}
              step={50}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <Empty description="当前筛选条件下暂无匹配造物，试着放宽价格上限或清空关键词。" />
        ) : (
          <RevealGroup variant="up" trigger="mount" stagger={45} className="lm-grid">
            {filtered.map((product) => (
              <Card key={product.id} variant="elevated" interactive>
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
                  <p className="lm-muted">{product.subtitle}</p>
                  <div className="lm-card-foot">
                    <span className="lm-price">¥{product.price.toLocaleString()}</span>
                    <div className="lm-card-ops">
                      <Button variant="ghost" size="sm" onClick={() => setActiveProduct(product)}>
                        详情
                      </Button>
                      <Button
                        variant="solid"
                        tone="primary"
                        size="sm"
                        onClick={() => onAddToCart(product)}
                      >
                        加入购物袋
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </RevealGroup>
        )}
      </section>

      <section className="lm-split-2">
        <VoiceInput
          defaultValue="试着语音说出“合成器”或“键帽”，或点击朗读商品简介"
          onChange={(text) => {
            if (text.trim()) {
              setKeyword(text.trim());
            }
          }}
        />
        <Card variant="elevated">
          <div className="lm-card-body">
            <Badge tone="accent" variant="soft">
              原生浏览器扩展能力
            </Badge>
            <h3 className="lm-title-sm">把产品灵感直接分享给好友或团队</h3>
            <p className="lm-muted">
              使用 <code>NativeShareButton</code>{' '}
              调起系统原生分享面板（桌面端不支持时自动优雅降级为复制链接并弹出提示），搭配「创意工坊」完成声音试听与图案裁剪。
            </p>
            <div className="lm-row">
              <NativeShareButton
                title="Lumina Studio · 极光数字造物馆"
                text="来体验 @magic-scope 打造的端侧吸色、音频试听与键帽定制商城"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  window.location.hash = '#/studio';
                }}
              >
                去定制图案 / 试听音色 →
              </Button>
            </div>
          </div>
        </Card>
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
                    ¥{activeProduct.price.toLocaleString()} · 库存 {activeProduct.stock}
                  </span>
                  <div className="lm-row">
                    <Button variant="outline" onClick={() => setActiveProduct(null)}>
                      关闭
                    </Button>
                    <Button
                      variant="solid"
                      tone="primary"
                      onClick={() => {
                        onAddToCart(activeProduct);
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

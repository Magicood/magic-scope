import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '../components/Button';
import { Checkbox } from '../components/Checkbox';
import { Input } from '../components/Input';
import { Select } from '../components/Select';
import { Switch } from '../components/Switch';
import { Sparkline } from './ChartModules';

/** 生成零外链内置矢量示例图 Data URI（离线/纯自研 100% 可加载）。 */
function makeProductSvg(title: string, sub: string, c1: string, c2: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/></linearGradient>
      <pattern id="g" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="1"/></pattern>
    </defs>
    <rect width="800" height="600" fill="url(#bg)"/>
    <rect width="800" height="600" fill="url(#g)"/>
    <circle cx="400" cy="270" r="148" fill="rgba(255,255,255,0.16)" stroke="rgba(255,255,255,0.55)" stroke-width="3"/>
    <rect x="295" y="190" width="210" height="160" rx="28" fill="rgba(255,255,255,0.22)" stroke="#fff" stroke-width="4"/>
    <circle cx="400" cy="270" r="46" fill="none" stroke="#fff" stroke-width="5"/>
    <circle cx="400" cy="270" r="16" fill="#fff"/>
    <text x="400" y="472" text-anchor="middle" fill="#fff" font-family="system-ui,sans-serif" font-size="34" font-weight="700">${title}</text>
    <text x="400" y="514" text-anchor="middle" fill="rgba(255,255,255,0.85)" font-family="monospace" font-size="18">${sub}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/* =========================== 1. ProductZoomGallery 商品放大镜画廊 =========================== */
export interface ProductImageItem {
  readonly id: string;
  readonly src: string;
  readonly alt: string;
  readonly sku?: string | undefined;
}

export interface ProductZoomGalleryProps {
  readonly title?: string | undefined;
  readonly price?: number | undefined;
  readonly images?: ReadonlyArray<ProductImageItem> | undefined;
  readonly skus?: ReadonlyArray<string> | undefined;
  readonly zoomScale?: number | undefined;
  readonly onAddToCart?: ((payload: { sku: string; image: ProductImageItem }) => void) | undefined;
}

const DEFAULT_PRODUCT_IMAGES: ReadonlyArray<ProductImageItem> = [
  {
    id: 'aurora',
    src: makeProductSvg('Aurora Watch Pro', 'OKLCH TITANIUM · 46MM', '#4f46e5', '#06b6d4'),
    alt: '极光钛金属版',
    sku: '极光紫钛',
  },
  {
    id: 'obsidian',
    src: makeProductSvg('Aurora Watch Pro', 'OBSIDIAN CERAMIC · 46MM', '#18181b', '#6366f1'),
    alt: '曜石陶瓷版',
    sku: '曜石黑陶',
  },
  {
    id: 'sakura',
    src: makeProductSvg('Aurora Watch Pro', 'SAKURA ROSE · 42MM', '#e11d48', '#fb7185'),
    alt: '樱绯玫瑰金版',
    sku: '樱绯玫瑰',
  },
];

export function ProductZoomGallery({
  title = 'Aurora Watch Pro · 钛金属智能腕表',
  price = 2699,
  images = DEFAULT_PRODUCT_IMAGES,
  skus = ['极光紫钛', '曜石黑陶', '樱绯玫瑰'],
  zoomScale = 2.4,
  onAddToCart,
}: ProductZoomGalleryProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [activeSku, setActiveSku] = useState(skus[0] ?? '');
  const [zooming, setZooming] = useState(false);
  const [pos, setPos] = useState({ x: 50, y: 50 });
  const [addedMsg, setAddedMsg] = useState('');
  const activeImg = images[activeIdx] ?? images[0];

  const handleMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(12, Math.min(88, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(12, Math.min(88, ((e.clientY - rect.top) / rect.height) * 100));
    setPos({ x, y });
  };

  return (
    <section className="ms-biz-card">
      <div className="ms-pzoom">
        <div className="ms-pzoom__stage-wrap">
          <button
            type="button"
            className="ms-pzoom__viewport"
            style={{ padding: 0, inlineSize: '100%', display: 'block' }}
            aria-label={zooming ? '关闭商品放大镜' : '开启商品局部放大镜'}
            onMouseEnter={() => setZooming(true)}
            onMouseLeave={() => setZooming(false)}
            onMouseMove={handleMove}
            onClick={() => setZooming((z) => !z)}
          >
            {activeImg ? (
              <img className="ms-pzoom__img" src={activeImg.src} alt={activeImg.alt} />
            ) : null}
            {zooming ? (
              <span className="ms-pzoom__lens" style={{ left: `${pos.x}%`, top: `${pos.y}%` }} />
            ) : null}
          </button>
          <div className="ms-pzoom__thumbs">
            {images.map((img, i) => (
              <button
                key={img.id}
                type="button"
                className="ms-pzoom__thumb"
                data-active={i === activeIdx ? 'true' : undefined}
                aria-label={img.alt}
                onClick={() => {
                  setActiveIdx(i);
                  if (img.sku) setActiveSku(img.sku);
                }}
              >
                <img src={img.src} alt={img.alt} />
              </button>
            ))}
          </div>
        </div>

        <div className="ms-pzoom__info">
          {zooming && activeImg ? (
            <div
              role="img"
              className="ms-pzoom__magnifier"
              aria-label="商品局部高清放大视窗"
              style={{
                backgroundImage: `url("${activeImg.src}")`,
                backgroundSize: `${zoomScale * 100}%`,
                backgroundPosition: `${pos.x}% ${pos.y}%`,
              }}
            />
          ) : (
            <>
              <h3 className="ms-biz-title">{title}</h3>
              <div className="ms-pzoom__price">¥{price.toLocaleString()}</div>
              <p className="ms-biz-muted">
                {`鼠标悬停（或点击）左侧主图即可实时触发 ${zoomScale}× 高清局部放大镜，切换下方 SKU 同步联动商品视角。`}
              </p>
              <div className="ms-pzoom__chips">
                {skus.map((sku, idx) => (
                  <button
                    key={sku}
                    type="button"
                    className="ms-pzoom__chip"
                    data-active={activeSku === sku ? 'true' : undefined}
                    onClick={() => {
                      setActiveSku(sku);
                      if (images[idx]) setActiveIdx(idx);
                    }}
                  >
                    {sku}
                  </button>
                ))}
              </div>
              <div
                style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}
              >
                <Button
                  size="sm"
                  onClick={() => {
                    if (activeImg) onAddToCart?.({ sku: activeSku, image: activeImg });
                    setAddedMsg(`已加入购物车：${activeSku}`);
                  }}
                >
                  加入购物车
                </Button>
                {addedMsg ? <span className="ms-biz-muted">{addedMsg}</span> : null}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

/* =========================== 2. ShoppingCart 购物车 =========================== */
export interface CartItem {
  readonly id: string;
  readonly name: string;
  readonly sku: string;
  readonly price: number;
  readonly qty: number;
  readonly checked: boolean;
  readonly color?: string | undefined;
}

export interface ShoppingCartProps {
  readonly initialItems?: ReadonlyArray<CartItem> | undefined;
  readonly freeShippingThreshold?: number | undefined;
  readonly couponCode?: string | undefined;
  readonly couponDiscount?: number | undefined;
  readonly onCheckout?:
    | ((payload: { total: number; count: number; items: CartItem[] }) => void)
    | undefined;
}

const DEFAULT_CART: CartItem[] = [
  {
    id: 'c1',
    name: 'Aurora Watch Pro 钛金属表',
    sku: '极光紫钛 · 46mm',
    price: 2699,
    qty: 1,
    checked: true,
    color: '#7c3aed',
  },
  {
    id: 'c2',
    name: '磁吸快充编织底座',
    sku: '星际灰 · USB-C',
    price: 199,
    qty: 2,
    checked: true,
    color: '#0ea5e9',
  },
  {
    id: 'c3',
    name: '氟橡胶运动表带',
    sku: '森林绿 · M/L',
    price: 149,
    qty: 1,
    checked: false,
    color: '#10b981',
  },
];

export function ShoppingCart({
  initialItems = DEFAULT_CART,
  freeShippingThreshold = 3000,
  couponCode = 'AURORA20',
  couponDiscount = 0.2,
  onCheckout,
}: ShoppingCartProps) {
  const [items, setItems] = useState<CartItem[]>([...initialItems]);
  const [couponInput, setCouponInput] = useState('');
  const [discountRate, setDiscountRate] = useState(0);
  const [tip, setTip] = useState('');

  const selected = items.filter((i) => i.checked);
  const subtotal = selected.reduce((s, i) => s + i.price * i.qty, 0);
  const discount = Math.round(subtotal * discountRate);
  const total = Math.max(0, subtotal - discount);
  const allChecked = items.length > 0 && items.every((i) => i.checked);
  const shipRatio = Math.min(100, (total / Math.max(1, freeShippingThreshold)) * 100);
  const remain = Math.max(0, freeShippingThreshold - total);

  const updateQty = (id: string, delta: number) =>
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, qty: Math.max(1, i.qty + delta) } : i)),
    );

  return (
    <section className="ms-biz-card">
      <div className="ms-biz-head">
        <h3 className="ms-biz-title">{`购物车清单（${items.length} 件商品）`}</h3>
        <Checkbox
          size="sm"
          checked={allChecked}
          onChange={(e) =>
            setItems((prev) => prev.map((i) => ({ ...i, checked: e.target.checked })))
          }
        >
          全选
        </Checkbox>
      </div>

      <div className="ms-cart__ship-bar">
        <span>
          {remain === 0
            ? '已满足免邮门槛，享顺丰次日达包邮！'
            : `再凑 ¥${remain.toLocaleString()} 即可享顺丰包邮（满 ¥${freeShippingThreshold}）`}
        </span>
        <div className="ms-cart__progress">
          <span style={{ inlineSize: `${shipRatio}%` }} />
        </div>
      </div>

      <div className="ms-cart__list">
        {items.map((item) => (
          <div key={item.id} className="ms-cart__item">
            <Checkbox
              size="sm"
              aria-label={`选择 ${item.name}`}
              checked={item.checked}
              onChange={(e) =>
                setItems((prev) =>
                  prev.map((x) => (x.id === item.id ? { ...x, checked: e.target.checked } : x)),
                )
              }
            />
            <div
              className="ms-cart__thumb"
              style={{ background: item.color ?? 'var(--ms-color-primary)' }}
            >
              {item.name.slice(0, 1)}
            </div>
            <div style={{ minInlineSize: 0 }}>
              <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{item.name}</div>
              <div className="ms-biz-muted">
                {item.sku} · ¥{item.price.toLocaleString()}
              </div>
            </div>
            <div className="ms-cart__stepper">
              <button type="button" aria-label="减少数量" onClick={() => updateQty(item.id, -1)}>
                -
              </button>
              <span
                style={{
                  minInlineSize: '1.4rem',
                  textAlign: 'center',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {item.qty}
              </span>
              <button type="button" aria-label="增加数量" onClick={() => updateQty(item.id, 1)}>
                +
              </button>
              <Button
                size="sm"
                variant="ghost"
                tone="danger"
                onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}
              >
                删除
              </Button>
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ flex: '1 1 11rem' }}>
          <Input
            size="sm"
            value={couponInput}
            onChange={(e) => setCouponInput(e.target.value)}
            placeholder="输入优惠码 AURORA20 享 8 折"
            aria-label="优惠码"
          />
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            if (couponInput.trim().toUpperCase() === couponCode.toUpperCase()) {
              setDiscountRate(couponDiscount);
              setTip(`已核销 ${Math.round((1 - couponDiscount) * 10)} 折优惠券 ${couponCode}`);
            } else {
              setDiscountRate(0);
              setTip(`演示优惠码请输入 ${couponCode}`);
            }
          }}
        >
          核销优惠券
        </Button>
        {tip ? <span className="ms-biz-muted">{tip}</span> : null}
      </div>

      <div className="ms-cart__summary">
        <div>
          <span className="ms-biz-muted">
            {`已选 ${selected.reduce((s, i) => s + i.qty, 0)} 件${discount > 0 ? ` · 已省 ¥${discount}` : ''} · 实付：`}
          </span>
          <strong style={{ fontSize: '1.25rem', color: 'var(--ms-color-primary)' }}>
            ¥{total.toLocaleString()}
          </strong>
        </div>
        <Button
          size="sm"
          disabled={selected.length === 0}
          onClick={() => {
            onCheckout?.({ total, count: selected.length, items: selected });
            setTip(`已发起结算：共 ${selected.length} 项，实付 ¥${total.toLocaleString()}`);
          }}
        >
          去结算
        </Button>
      </div>
    </section>
  );
}

/* =========================== 3. CheckoutCashier 多渠道收银台 =========================== */
export interface CheckoutCashierProps {
  readonly title?: string | undefined;
  readonly amount?: number | undefined;
  readonly orderNo?: string | undefined;
  readonly defaultChannel?: 'alipay' | 'wechat' | 'unionpay' | 'installment' | undefined;
  readonly onPay?:
    | ((payload: {
        channel: string;
        installments: number;
        needInvoice: boolean;
        amount: number;
      }) => void)
    | undefined;
}

const PAY_CHANNELS = [
  { id: 'alipay', label: '支付宝支付', badge: '立减 ¥10' },
  { id: 'wechat', label: '微信支付', badge: '极速免密' },
  { id: 'unionpay', label: '银联云闪付', badge: '银行卡直连' },
  { id: 'installment', label: '免息分期付', badge: '至高 12 期' },
] as const;

export function CheckoutCashier({
  title = '多渠道统一收银台',
  amount = 3097,
  orderNo = 'ORD-20261230-8842',
  defaultChannel = 'alipay',
  onPay,
}: CheckoutCashierProps) {
  const [channel, setChannel] = useState<string>(defaultChannel);
  const [installments, setInstallments] = useState<number>(3);
  const [needInvoice, setNeedInvoice] = useState(true);
  const [receipt, setReceipt] = useState('');

  const finalAmount = channel === 'alipay' ? Math.max(0, amount - 10) : amount;

  return (
    <section className="ms-biz-card">
      <div className="ms-biz-head">
        <div>
          <h3 className="ms-biz-title">{title}</h3>
          <p className="ms-biz-muted">订单号：{orderNo}</p>
        </div>
        <strong style={{ fontSize: '1.35rem', color: 'var(--ms-color-primary)' }}>
          ¥{finalAmount.toLocaleString()}
        </strong>
      </div>

      <div className="ms-cashier__methods">
        {PAY_CHANNELS.map((ch) => (
          <button
            key={ch.id}
            type="button"
            className="ms-cashier__method"
            data-active={channel === ch.id ? 'true' : undefined}
            onClick={() => setChannel(ch.id)}
          >
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 600 }}>{ch.label}</div>
              <div className="ms-biz-muted">{ch.badge}</div>
            </div>
          </button>
        ))}
      </div>

      {channel === 'installment' ? (
        <div className="ms-pzoom__chips">
          {[3, 6, 12].map((n) => (
            <button
              key={n}
              type="button"
              className="ms-pzoom__chip"
              data-active={installments === n ? 'true' : undefined}
              onClick={() => setInstallments(n)}
            >
              {n} 期免息 · ¥{(finalAmount / n).toFixed(2)}/期
            </button>
          ))}
        </div>
      ) : null}

      <div className="ms-biz-head">
        <Switch size="sm" checked={needInvoice} onChange={(e) => setNeedInvoice(e.target.checked)}>
          开具电子增值税普通发票
        </Switch>
        <Button
          size="sm"
          onClick={() => {
            onPay?.({ channel, installments, needInvoice, amount: finalAmount });
            setReceipt(`支付指令已提交（渠道：${channel} · 实付 ¥${finalAmount}）`);
          }}
        >
          {`确认支付 ¥${finalAmount.toLocaleString()}`}
        </Button>
      </div>
      {receipt ? <p className="ms-biz-muted">{receipt}</p> : null}
    </section>
  );
}

/* =========================== 4. PricingTable SaaS 定价对比表 =========================== */
export interface PricingTier {
  readonly id: string;
  readonly name: string;
  readonly desc: string;
  readonly monthly: number;
  readonly yearly: number;
  readonly featured?: boolean | undefined;
  readonly features: ReadonlyArray<string>;
}

export interface PricingTableProps {
  readonly title?: string | undefined;
  readonly tiers?: ReadonlyArray<PricingTier> | undefined;
  readonly defaultYearly?: boolean | undefined;
  readonly currency?: string | undefined;
  readonly onSelectTier?: ((tier: PricingTier, billing: 'monthly' | 'yearly') => void) | undefined;
}

const DEFAULT_TIERS: PricingTier[] = [
  {
    id: 'free',
    name: '开源基础版',
    desc: '个人项目与小型站点',
    monthly: 0,
    yearly: 0,
    features: ['全量 152 自研图标', '94 基础多框架组件', 'Apache-2.0 商用免费'],
  },
  {
    id: 'pro',
    name: '极光专业版',
    desc: '成长型研发团队主力',
    monthly: 299,
    yearly: 239,
    featured: true,
    features: [
      '20 大业务复合组件 + 10 大图表',
      '企业重度表单/表格/审批流',
      '优先问题响应与设计令牌定制',
    ],
  },
  {
    id: 'ent',
    name: '企业私有版',
    desc: '金融与政企合规部署',
    monthly: 999,
    yearly: 799,
    features: ['私有化白标主题与源码托管', '专属安全审计与等保合规', '7×24 架构师 SLA 护航'],
  },
];

export function PricingTable({
  title = 'SaaS 订阅方案对比',
  tiers = DEFAULT_TIERS,
  defaultYearly = true,
  currency = '¥',
  onSelectTier,
}: PricingTableProps) {
  const [yearly, setYearly] = useState(defaultYearly);
  const [picked, setPicked] = useState('');

  return (
    <section className="ms-biz-card">
      <div className="ms-biz-head">
        <h3 className="ms-biz-title">{title}</h3>
        <Switch size="sm" checked={yearly} onChange={(e) => setYearly(e.target.checked)}>
          按年计费（立省 20%）
        </Switch>
      </div>
      <div className="ms-pricing__grid">
        {tiers.map((t) => {
          const price = yearly ? t.yearly : t.monthly;
          return (
            <div
              key={t.id}
              className="ms-pricing__tier"
              data-featured={t.featured ? 'true' : undefined}
            >
              <div className="ms-biz-head">
                <strong>{t.name}</strong>
                {t.featured ? (
                  <span
                    style={{
                      fontSize: '0.72rem',
                      color: 'var(--ms-color-primary)',
                      fontWeight: 700,
                    }}
                  >
                    最受欢迎
                  </span>
                ) : null}
              </div>
              <p className="ms-biz-muted">{t.desc}</p>
              <div className="ms-pricing__price">
                {currency}
                {price}
                <span
                  style={{ fontSize: '0.8rem', fontWeight: 400, color: 'var(--ms-color-fg-muted)' }}
                >
                  /月
                </span>
              </div>
              <ul className="ms-pricing__features">
                {t.features.map((f) => (
                  <li key={f}>✓ {f}</li>
                ))}
              </ul>
              <Button
                size="sm"
                variant={t.featured ? 'solid' : 'outline'}
                onClick={() => {
                  onSelectTier?.(t, yearly ? 'yearly' : 'monthly');
                  setPicked(`已选定：${t.name}（${yearly ? '年付' : '月付'} ¥${price}/月）`);
                }}
              >
                选择 {t.name}
              </Button>
            </div>
          );
        })}
      </div>
      {picked ? <p className="ms-biz-muted">{picked}</p> : null}
    </section>
  );
}

/* =========================== 5. AuthCard 登录注册 OTP 认证卡 =========================== */
export interface AuthCardProps {
  readonly defaultMode?: 'login' | 'register' | 'otp' | undefined;
  readonly defaultAccount?: string | undefined;
  readonly otpSeconds?: number | undefined;
  readonly onSubmitAuth?:
    | ((payload: { mode: 'login' | 'register' | 'otp'; account: string }) => void)
    | undefined;
}

export function AuthCard({
  defaultMode = 'login',
  defaultAccount = 'dev@magic-scope.dev',
  otpSeconds = 60,
  onSubmitAuth,
}: AuthCardProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'otp'>(defaultMode);
  const [account, setAccount] = useState(defaultAccount);
  const [password, setPassword] = useState('Aurora#2026');
  const [otp, setOtp] = useState('');
  const [countdown, setCountdown] = useState(0);
  const [status, setStatus] = useState('');

  useEffect(() => {
    if (countdown <= 0) return;
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  const strength = useMemo(() => {
    let score = 0;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    return score;
  }, [password]);

  return (
    <section className="ms-biz-card ms-auth">
      <div className="ms-auth__tabs" role="tablist">
        {(
          [
            ['login', '密码登录'],
            ['otp', '验证码登录'],
            ['register', '快速注册'],
          ] as const
        ).map(([k, lbl]) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={mode === k}
            className="ms-auth__tab"
            data-active={mode === k ? 'true' : undefined}
            onClick={() => setMode(k)}
          >
            {lbl}
          </button>
        ))}
      </div>

      <Input
        size="sm"
        value={account}
        onChange={(e) => setAccount(e.target.value)}
        placeholder="邮箱或手机号"
        aria-label="账号"
      />

      {mode === 'otp' ? (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <div style={{ flex: 1 }}>
            <Input
              size="sm"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="6 位短信验证码"
              aria-label="验证码"
            />
          </div>
          <Button
            size="sm"
            variant="outline"
            disabled={countdown > 0}
            onClick={() => setCountdown(otpSeconds)}
          >
            {countdown > 0 ? `${countdown}s 后重发` : '发送验证码'}
          </Button>
        </div>
      ) : (
        <>
          <Input
            size="sm"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="请输入密码"
            aria-label="密码"
          />
          {mode === 'register' ? (
            <output className="ms-auth__strength" aria-label={`密码强度 ${strength}/4`}>
              {[1, 2, 3, 4].map((lv) => (
                <span
                  key={lv}
                  style={{
                    background:
                      lv <= strength
                        ? strength >= 3
                          ? 'var(--ms-color-success)'
                          : 'var(--ms-color-warning)'
                        : undefined,
                  }}
                />
              ))}
            </output>
          ) : null}
        </>
      )}

      <Button
        size="sm"
        onClick={() => {
          onSubmitAuth?.({ mode, account });
          setStatus(`认证请求已提交（${mode} · ${account}）`);
        }}
      >
        {mode === 'login' ? '立即登录' : mode === 'otp' ? '验证码登录' : '创建账号'}
      </Button>
      {status ? <p className="ms-biz-muted">{status}</p> : null}
    </section>
  );
}

/* =========================== 6. CommentReviews 评价与楼中楼 =========================== */
export interface ReviewItem {
  readonly id: string;
  readonly author: string;
  readonly rating: number;
  readonly verified: boolean;
  readonly content: string;
  readonly likes: number;
  readonly replies: ReadonlyArray<{ id: string; author: string; content: string }>;
}

const DEFAULT_REVIEWS: ReviewItem[] = [
  {
    id: 'r1',
    author: '林知夏',
    rating: 5,
    verified: true,
    content: '钛金属机身非常轻，放大镜细节与实物质感完全一致，续航 7 天无压力。',
    likes: 28,
    replies: [{ id: 'rp1', author: '官方客服', content: '感谢认可，祝您佩戴愉快！' }],
  },
  {
    id: 'r2',
    author: '陈星河',
    rating: 4,
    verified: true,
    content: '主题与表盘过渡很顺滑，希望后续增加更多金融行情小组件。',
    likes: 11,
    replies: [],
  },
];

export interface CommentReviewsProps {
  readonly initialReviews?: ReadonlyArray<ReviewItem> | undefined;
  readonly allowPost?: boolean | undefined;
  readonly onSubmitReview?: ((review: ReviewItem) => void) | undefined;
  readonly onLike?: ((reviewId: string, nextLikes: number) => void) | undefined;
}

export function CommentReviews({
  initialReviews = DEFAULT_REVIEWS,
  allowPost = true,
  onSubmitReview,
  onLike,
}: CommentReviewsProps) {
  const [reviews, setReviews] = useState<ReviewItem[]>([...initialReviews]);
  const [filterMin, setFilterMin] = useState(0);
  const [draft, setDraft] = useState('');

  const avg = useMemo(() => {
    if (reviews.length === 0) return 0;
    return Number((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1));
  }, [reviews]);

  const visible = reviews.filter((r) => r.rating >= filterMin);

  return (
    <section className="ms-biz-card">
      <div className="ms-reviews__overview">
        <div>
          <div className="ms-reviews__score">{avg}</div>
          <div className="ms-biz-muted">{`共 ${reviews.length} 条已购评价`}</div>
        </div>
        <div className="ms-reviews__bars">
          {[5, 4, 3].map((star) => {
            const cnt = reviews.filter((r) => r.rating === star).length;
            const pct = reviews.length ? Math.round((cnt / reviews.length) * 100) : 0;
            return (
              <div key={star} className="ms-reviews__bar-row">
                <span>{`${star} 星`}</span>
                <div className="ms-cart__progress">
                  <span style={{ inlineSize: `${pct}%` }} />
                </div>
                <span>{pct}%</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="ms-pzoom__chips">
        {(
          [
            [0, '全部评价'],
            [5, '仅看 5 星好评'],
          ] as const
        ).map(([min, lbl]) => (
          <button
            key={min}
            type="button"
            className="ms-pzoom__chip"
            data-active={filterMin === min ? 'true' : undefined}
            onClick={() => setFilterMin(min)}
          >
            {lbl}
          </button>
        ))}
      </div>

      {allowPost ? (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <div style={{ flex: 1 }}>
            <Input
              size="sm"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="写一条真实体验评价…"
              aria-label="评论内容"
            />
          </div>
          <Button
            size="sm"
            onClick={() => {
              if (!draft.trim()) return;
              const next: ReviewItem = {
                id: `r-${Date.now()}`,
                author: '当前访客',
                rating: 5,
                verified: true,
                content: draft.trim(),
                likes: 0,
                replies: [],
              };
              setReviews((prev) => [next, ...prev]);
              onSubmitReview?.(next);
              setDraft('');
            }}
          >
            发布评价
          </Button>
        </div>
      ) : null}

      {visible.map((r) => (
        <article key={r.id} className="ms-reviews__item">
          <div className="ms-biz-head">
            <strong>
              {r.author} · {'★'.repeat(r.rating)}
            </strong>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                onLike?.(r.id, r.likes + 1);
                setReviews((prev) =>
                  prev.map((x) => (x.id === r.id ? { ...x, likes: x.likes + 1 } : x)),
                );
              }}
            >
              👍 {r.likes}
            </Button>
          </div>
          <p style={{ margin: 0, fontSize: '0.86rem' }}>{r.content}</p>
          {r.replies.length > 0 ? (
            <div className="ms-reviews__replies">
              {r.replies.map((rp) => (
                <div key={rp.id}>
                  <strong>{rp.author}：</strong>
                  {rp.content}
                </div>
              ))}
            </div>
          ) : null}
        </article>
      ))}
    </section>
  );
}

/* =========================== 7. AddressPicker 地址簿 + 三级联动 =========================== */
const REGION_TREE: Record<string, Record<string, string[]>> = {
  广东省: { 深圳市: ['南山区', '福田区', '宝安区'], 广州市: ['天河区', '海珠区'] },
  浙江省: { 杭州市: ['西湖区', '余杭区', '滨江区'], 宁波市: ['鄞州区', '海曙区'] },
  上海市: { 上海市: ['浦东新区', '徐汇区', '静安区'] },
};

export interface AddressBookItem {
  readonly id: string;
  readonly recipient: string;
  readonly phone: string;
  readonly region: string;
  readonly detail: string;
  readonly isDefault?: boolean | undefined;
}

export interface AddressPickerProps {
  readonly title?: string | undefined;
  readonly initialAddresses?: ReadonlyArray<AddressBookItem> | undefined;
  readonly defaultSelectedId?: string | undefined;
  readonly regions?: Record<string, Record<string, string[]>> | undefined;
  readonly onSelectAddress?: ((item: AddressBookItem) => void) | undefined;
  readonly onAddAddress?: ((item: AddressBookItem) => void) | undefined;
}

const DEFAULT_ADDRESSES: AddressBookItem[] = [
  {
    id: 'a1',
    recipient: '周明远',
    phone: '138****8821',
    region: '广东省 深圳市 南山区',
    detail: '科技园科兴科学园 B 栋 18F',
    isDefault: true,
  },
  {
    id: 'a2',
    recipient: '周明远',
    phone: '138****8821',
    region: '浙江省 杭州市 西湖区',
    detail: '文三路互联网创新大厦 902',
  },
];

export function AddressPicker({
  title = '收货地址簿与省市区三级联动',
  initialAddresses = DEFAULT_ADDRESSES,
  defaultSelectedId,
  regions = REGION_TREE,
  onSelectAddress,
  onAddAddress,
}: AddressPickerProps = {}) {
  const [list, setList] = useState<AddressBookItem[]>([...initialAddresses]);
  const [selectedId, setSelectedId] = useState(
    defaultSelectedId ?? initialAddresses[0]?.id ?? 'a1',
  );
  const firstProv = Object.keys(regions)[0] ?? '广东省';
  const firstCity = Object.keys(regions[firstProv] ?? {})[0] ?? '深圳市';
  const firstDist = regions[firstProv]?.[firstCity]?.[0] ?? '南山区';
  const [prov, setProv] = useState(firstProv);
  const [city, setCity] = useState(firstCity);
  const [dist, setDist] = useState(firstDist);
  const [recipient, setRecipient] = useState('');
  const [detail, setDetail] = useState('');

  const cities = Object.keys(regions[prov] ?? {});
  const districts = regions[prov]?.[city] ?? [];

  return (
    <section className="ms-biz-card">
      <h3 className="ms-biz-title">{title}</h3>
      <div className="ms-addr__grid">
        {list.map((a) => (
          <button
            key={a.id}
            type="button"
            className="ms-addr__card"
            data-active={selectedId === a.id ? 'true' : undefined}
            onClick={() => {
              setSelectedId(a.id);
              onSelectAddress?.(a);
            }}
          >
            <div className="ms-biz-head">
              <strong>
                {a.recipient} · {a.phone}
              </strong>
              {a.isDefault ? (
                <span style={{ fontSize: '0.72rem', color: 'var(--ms-color-primary)' }}>默认</span>
              ) : null}
            </div>
            <span className="ms-biz-muted">{a.region}</span>
            <span style={{ fontSize: '0.82rem' }}>{a.detail}</span>
          </button>
        ))}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(9rem, 1fr))',
          gap: '0.5rem',
        }}
      >
        <Select
          size="sm"
          aria-label="省份"
          value={prov}
          options={Object.keys(regions).map((p) => ({ value: p, label: p }))}
          onChange={(v) => {
            const np = String(v);
            const nc = Object.keys(regions[np] ?? {})[0] ?? '';
            const nd = regions[np]?.[nc]?.[0] ?? '';
            setProv(np);
            setCity(nc);
            setDist(nd);
          }}
        />
        <Select
          size="sm"
          aria-label="城市"
          value={city}
          options={cities.map((c) => ({ value: c, label: c }))}
          onChange={(v) => {
            const nc = String(v);
            setCity(nc);
            setDist(regions[prov]?.[nc]?.[0] ?? '');
          }}
        />
        <Select
          size="sm"
          aria-label="区县"
          value={dist}
          options={districts.map((d) => ({ value: d, label: d }))}
          onChange={(v) => setDist(String(v))}
        />
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        <div style={{ flex: '1 1 8rem' }}>
          <Input
            size="sm"
            value={recipient}
            onChange={(e) => setRecipient(e.target.value)}
            placeholder="收件人姓名"
            aria-label="收件人"
          />
        </div>
        <div style={{ flex: '2 1 14rem' }}>
          <Input
            size="sm"
            value={detail}
            onChange={(e) => setDetail(e.target.value)}
            placeholder="街道门牌号详情"
            aria-label="详细地址"
          />
        </div>
        <Button
          size="sm"
          onClick={() => {
            if (!recipient.trim() || !detail.trim()) return;
            const item: AddressBookItem = {
              id: `a-${Date.now()}`,
              recipient: recipient.trim(),
              phone: '139****0000',
              region: `${prov} ${city} ${dist}`,
              detail: detail.trim(),
            };
            setList((prev) => [...prev, item]);
            setSelectedId(item.id);
            onAddAddress?.(item);
            setRecipient('');
            setDetail('');
          }}
        >
          新增地址
        </Button>
      </div>
    </section>
  );
}

/* =========================== 8. MediaLightbox 灯箱画廊 =========================== */
export interface MediaLightboxProps {
  readonly title?: string | undefined;
  readonly images?: ReadonlyArray<ProductImageItem> | undefined;
  readonly defaultScale?: number | undefined;
}

export function MediaLightbox({
  title = '媒体灯箱画廊（点击任意图放大 / 旋转）',
  images = DEFAULT_PRODUCT_IMAGES,
  defaultScale = 1,
}: MediaLightboxProps) {
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  const [scale, setScale] = useState(defaultScale);
  const [rotate, setRotate] = useState(0);

  const cur = openIdx !== null ? images[openIdx] : undefined;

  return (
    <section className="ms-biz-card">
      <div className="ms-biz-head">
        <h3 className="ms-biz-title">{title}</h3>
        <span className="ms-biz-muted">{`${images.length} 张高分素材`}</span>
      </div>
      <div className="ms-lightbox__grid">
        {images.map((img, i) => (
          <button
            key={img.id}
            type="button"
            className="ms-lightbox__tile"
            onClick={() => {
              setOpenIdx(i);
              setScale(defaultScale);
              setRotate(0);
            }}
          >
            <img src={img.src} alt={img.alt} />
          </button>
        ))}
      </div>

      {cur && openIdx !== null ? (
        <div className="ms-lightbox__overlay" role="dialog" aria-modal="true" aria-label={cur.alt}>
          <div className="ms-lightbox__frame">
            <img
              src={cur.src}
              alt={cur.alt}
              style={{ transform: `scale(${scale}) rotate(${rotate}deg)` }}
            />
          </div>
          <div className="ms-lightbox__bar">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setOpenIdx((openIdx - 1 + images.length) % images.length)}
            >
              上一张
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setScale((s) => Math.min(2.5, Number((s + 0.25).toFixed(2))))}
            >
              放大 +
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setScale((s) => Math.max(0.5, Number((s - 0.25).toFixed(2))))}
            >
              缩小 -
            </Button>
            <Button size="sm" variant="outline" onClick={() => setRotate((r) => (r + 90) % 360)}>
              旋转 90°
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setOpenIdx((openIdx + 1) % images.length)}
            >
              下一张
            </Button>
            <Button size="sm" onClick={() => setOpenIdx(null)}>
              关闭灯箱
            </Button>
          </div>
        </div>
      ) : null}
    </section>
  );
}

/* =========================== 9. BeforeAfterSlider 前后对比卷帘 =========================== */
export interface BeforeAfterSliderProps {
  readonly title?: string | undefined;
  readonly beforeLabel?: string | undefined;
  readonly afterLabel?: string | undefined;
  readonly initialPercent?: number | undefined;
  readonly onPercentChange?: ((percent: number) => void) | undefined;
}

export function BeforeAfterSlider({
  title = '图像 / 界面前后对比卷帘',
  beforeLabel = '优化前 · 原始视图',
  afterLabel = '优化后 · 极光材质',
  initialPercent = 52,
  onPercentChange,
}: BeforeAfterSliderProps) {
  const [pct, setPct] = useState(initialPercent);
  const boxRef = useRef<HTMLDivElement | null>(null);
  const dragging = useRef(false);

  const updatePct = (next: number) => {
    const clamped = Math.round(Math.max(5, Math.min(95, next)));
    setPct(clamped);
    onPercentChange?.(clamped);
  };

  const updateFromClientX = (clientX: number) => {
    const rect = boxRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    updatePct(((clientX - rect.left) / rect.width) * 100);
  };

  return (
    <section className="ms-biz-card">
      <div className="ms-biz-head">
        <h3 className="ms-biz-title">{title}</h3>
        <span className="ms-biz-muted">{`当前分割：${pct}%（支持拖拽与方向键）`}</span>
      </div>
      <div
        ref={boxRef}
        className="ms-compare"
        role="slider"
        tabIndex={0}
        aria-label="前后对比滑块"
        aria-valuemin={5}
        aria-valuemax={95}
        aria-valuenow={pct}
        onPointerDown={(e) => {
          dragging.current = true;
          e.currentTarget.setPointerCapture?.(e.pointerId);
          updateFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (dragging.current) updateFromClientX(e.clientX);
        }}
        onPointerUp={() => {
          dragging.current = false;
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') setPct((p) => Math.max(5, p - 5));
          if (e.key === 'ArrowRight') setPct((p) => Math.min(95, p + 5));
        }}
      >
        <div
          className="ms-compare__layer"
          style={{ background: 'linear-gradient(135deg, #0f172a, #1e293b)', color: '#e2e8f0' }}
        >
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '1.2rem', fontWeight: 700 }}>{afterLabel}</div>
            <div style={{ opacity: 0.75, fontSize: '0.82rem' }}>OKLCH 广色域 · 极光玻璃拟态</div>
          </div>
        </div>
        <div
          className="ms-compare__layer"
          style={{
            background: 'linear-gradient(135deg, #6366f1, #ec4899)',
            color: '#fff',
            clipPath: `inset(0 ${100 - pct}% 0 0)`,
          }}
        >
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '1.2rem', fontWeight: 700 }}>{beforeLabel}</div>
            <div style={{ opacity: 0.85, fontSize: '0.82rem' }}>高饱和原始渲染对照</div>
          </div>
        </div>
        <div className="ms-compare__handle" style={{ left: `${pct}%` }}>
          <div className="ms-compare__knob">⇄</div>
        </div>
      </div>
    </section>
  );
}

/* =========================== 10. KpiMetricGrid 驾驶舱 KPI 指标卡组 =========================== */
export interface KpiMetricItem {
  readonly label: string;
  readonly value: string;
  readonly delta: string;
  readonly positive: boolean;
  readonly trend: ReadonlyArray<number>;
}

const DEFAULT_KPIS: KpiMetricItem[] = [
  {
    label: '今日实时 GMV',
    value: '¥428,960',
    delta: '+18.4%',
    positive: true,
    trend: [32, 36, 35, 42, 48, 52, 61],
  },
  {
    label: '支付转化率',
    value: '4.82%',
    delta: '+0.64%',
    positive: true,
    trend: [3.8, 4.0, 4.1, 4.3, 4.5, 4.7, 4.82],
  },
  {
    label: '客单价 ARPU',
    value: '¥368',
    delta: '-1.2%',
    positive: false,
    trend: [380, 376, 379, 372, 370, 369, 368],
  },
  {
    label: '活跃付费商家',
    value: '12,480',
    delta: '+9.7%',
    positive: true,
    trend: [102, 108, 111, 115, 118, 121, 125],
  },
];

export interface KpiMetricGridProps {
  readonly items?: ReadonlyArray<KpiMetricItem> | undefined;
  readonly trendVariant?: 'area' | 'line' | 'bar' | undefined;
}

export function KpiMetricGrid({ items = DEFAULT_KPIS, trendVariant = 'area' }: KpiMetricGridProps) {
  return (
    <section className="ms-kpi-grid" aria-label="核心经营指标卡组">
      {items.map((item) => {
        const toneColor = item.positive
          ? 'var(--ms-color-success, #10b981)'
          : 'var(--ms-color-danger, #ef4444)';
        return (
          <div key={item.label} className="ms-kpi-card">
            <span className="ms-biz-muted">{item.label}</span>
            <div className="ms-kpi-card__val">{item.value}</div>
            <div className="ms-kpi-card__foot">
              <span style={{ fontSize: '0.78rem', fontWeight: 650, color: toneColor }}>
                {`${item.delta} 较上周`}
              </span>
              <Sparkline
                data={item.trend}
                width={88}
                height={26}
                color={toneColor}
                variant={trendVariant}
              />
            </div>
          </div>
        );
      })}
    </section>
  );
}

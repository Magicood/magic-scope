import {
  type ChatMessage,
  evaluateQueryGroup,
  type KanbanColumnData,
  type NotificationItem,
  type OrgNode,
  type QueryRuleGroup,
} from '@magic-scope/core';
import { createContext, type ReactNode, useCallback, useContext, useMemo, useState } from 'react';
import {
  buildMerchantOrders,
  FULFILLMENT_KANBAN,
  INITIAL_VIP_QUERY,
  type MerchantOrderRow,
  STUDIO_PRODUCTS,
  type StudioProduct,
} from '../data/luminaData';

export interface CartEntry {
  product: StudioProduct;
  qty: number;
  customArtUrl?: string | undefined;
}

const EXTRA_CATALOG: StudioProduct[] = [
  {
    id: 'lm-mic-09',
    name: 'Air-Condenser 桌面播客电容麦',
    subtitle: '心形指向降噪 · USB-C 24bit/96kHz 无驱直连',
    category: 'audio',
    categoryLabel: '声学设备',
    price: 899,
    rating: 4.8,
    stock: 22,
    badge: '创作者新品',
    artVariant: 'speaker',
    specs: [
      { label: '采样率', value: '24bit / 96kHz 无损直录' },
      { label: '拾音模式', value: '超心形指向 + 物理静音环' },
    ],
    description: '面向播客、代码录屏与远程协作的高清晰度人声麦克风。',
  },
  {
    id: 'lm-mat-10',
    name: 'Nebula 细面极光声学桌垫',
    subtitle: '4mm 吸震降噪层 · 防泼水微纹理织面',
    category: 'desk',
    categoryLabel: '桌面器物',
    price: 169,
    rating: 4.9,
    stock: 86,
    badge: '人气补货',
    artVariant: 'palette',
    specs: [
      { label: '尺寸', value: '900 × 400 × 4 mm' },
      { label: '锁边', value: '隐形下沉热压锁边' },
    ],
    description: '降低机械键盘共振噪音，同时提供顺滑精准的光学鼠标定位。',
  },
  {
    id: 'lm-knob-11',
    name: 'Dial-01 磁阻无级调色旋钮',
    subtitle: '支持 WebHID 浏览器直连 · 可编程宏按键',
    category: 'hardware',
    categoryLabel: '外设硬件',
    price: 629,
    rating: 4.9,
    stock: 19,
    badge: 'WebHID 联动',
    artVariant: 'dock',
    specs: [
      { label: '编码器', value: '高精度霍尔磁阻 360° 旋钮' },
      { label: '通信', value: '蓝牙 5.3 / USB-C / WebHID' },
    ],
    description: '在剪辑时间轴、OKLCH 色轮与合成器滤波之间精准微调。',
  },
  {
    id: 'lm-icons-12',
    name: 'Aurora 1200+ 极光矢量图标资产库',
    subtitle: '双色调 SVG + React/Vue/WC 组件源码授权',
    category: 'digital',
    categoryLabel: '数字资产',
    price: 199,
    rating: 5.0,
    stock: 999,
    badge: '数字直发',
    artVariant: 'shader',
    specs: [
      { label: '数量', value: '1,280 枚 24px 网格矢量图标' },
      { label: '授权', value: '团队商用永久授权' },
    ],
    description: '与 @magic-scope 光学圆角风格完全对齐的系统图标与插画组件包。',
  },
];

export const LUMINA_ORG_ROOT: OrgNode = {
  id: 'lm-ceo',
  name: '苏晚 · 造物主理人',
  title: 'Founder & Creative Director',
  department: 'Lumina Studio',
  status: 'online',
  badge: '履约 SLA 98.6%',
  children: [
    {
      id: 'lm-design',
      name: '顾南 · 工业设计与定制组',
      title: 'ID & Customization Lead',
      department: '热升华 / CNC 刻字',
      status: 'oncall',
      badge: '2h 出样',
    },
    {
      id: 'lm-qa',
      name: '陈序 · 声学品控与溯源组',
      title: 'Acoustic QA Lead',
      department: '频响检测 / 防伪码',
      status: 'online',
      badge: '100% 全检',
    },
    {
      id: 'lm-fulfill',
      name: '林知夏 · 极速空运履约组',
      title: 'Fulfillment Operations',
      department: '上海 / 东京 / 新加坡仓',
      status: 'busy',
      badge: '次日达',
    },
  ],
};

const ORDER_FLOW = ['待打包', '定制中', '运输中', '已签收'] as const;

export interface LuminaStoreValue {
  products: StudioProduct[];
  favorites: Set<string>;
  toggleFavorite: (id: string) => void;
  refreshDrops: () => Promise<string>;
  cart: CartEntry[];
  addToCart: (product: StudioProduct, customArtUrl?: string) => void;
  removeFromCart: (productId: string) => void;
  customArtUrl: string | null;
  setCustomArtUrl: (url: string) => void;
  attachCustomArtToKeycap: (dataUrl: string) => void;
  orders: MerchantOrderRow[];
  filteredOrders: MerchantOrderRow[];
  orderQueryGroup: QueryRuleGroup;
  orderQuerySql: string;
  orderQueryEnabled: boolean;
  setOrderQueryEnabled: (v: boolean) => void;
  updateOrderQuery: (g: QueryRuleGroup, sql: string) => void;
  editOrderNote: (orderId: string, note: string) => void;
  activeOrder: MerchantOrderRow | null;
  placeRealOrder: (recipient: string, city: string, address: string) => MerchantOrderRow;
  advanceOrderStatus: (orderId: string) => string | null;
  kanbanColumns: KanbanColumnData[];
  kanbanVersion: number;
  notifications: NotificationItem[];
  unreadNotifCount: number;
  markNotifRead: (id: string) => void;
  markAllNotifRead: () => void;
  deleteNotif: (id: string) => void;
  advisorMessages: ChatMessage[];
  sendAdvisorPrompt: (text: string) => void;
  executeAdvisorAction: (actionId: string) => void;
}

const LuminaContext = createContext<LuminaStoreValue | null>(null);

export function LuminaStoreProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<StudioProduct[]>(() => [
    ...STUDIO_PRODUCTS,
    ...EXTRA_CATALOG,
  ]);
  const [favorites, setFavorites] = useState<Set<string>>(() => new Set(['lm-synth-01']));
  const [customArtUrl, setCustomArtUrl] = useState<string | null>(null);
  const [cart, setCart] = useState<CartEntry[]>(() =>
    STUDIO_PRODUCTS[0] ? [{ product: STUDIO_PRODUCTS[0], qty: 1 }] : [],
  );
  const [orders, setOrders] = useState<MerchantOrderRow[]>(() => buildMerchantOrders(5000));
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);
  const [orderQueryGroup, setOrderQueryGroup] = useState<QueryRuleGroup>(INITIAL_VIP_QUERY);
  const [orderQuerySql, setOrderQuerySql] = useState(
    "(amount >= 1000) AND (channel = '官网直购' OR channel = '创作者联名')",
  );
  const [orderQueryEnabled, setOrderQueryEnabled] = useState(false);
  const [kanbanColumns, setKanbanColumns] = useState<KanbanColumnData[]>(FULFILLMENT_KANBAN);
  const [kanbanVersion, setKanbanVersion] = useState(1);
  const [notifications, setNotifications] = useState<NotificationItem[]>([
    {
      id: 'mn-1',
      title: 'VIP 联名大额订单提醒',
      message: 'ORD-20260006 实付 ¥2,180，已分配定制刻字通道。',
      category: 'alert',
      time: '8 分钟前',
      read: false,
      tone: 'info',
      actionLabel: '查看订单',
    },
    {
      id: 'mn-2',
      title: '声学库存安全预警',
      message: 'Pulse-Mini 近场音箱剩余库存 14 套，建议启动下周补产排期。',
      category: 'system',
      time: '25 分钟前',
      read: false,
      tone: 'warning',
    },
  ]);

  const [advisorMessages, setAdvisorMessages] = useState<ChatMessage[]>([
    {
      id: 'adv-0',
      role: 'assistant',
      author: 'Lumina 桌搭造物顾问',
      content:
        '欢迎来到 Lumina Studio！告诉我你的预算或桌搭风格（如“声学入门”、“¥1000 内外设定制”），我可以直接读取实时库存并为你一键加入购物袋。',
      time: '刚刚',
      actions: [
        { id: 'add-lm-keycap-02', label: '+ 加购 Aurora 极光键帽 (¥429)', tone: 'primary' },
        { id: 'add-lm-lamp-03', label: '+ 加购 Halo-Arc 氛围灯 (¥799)', tone: 'success' },
      ],
    },
  ]);

  const filteredOrders = useMemo(() => {
    if (!orderQueryEnabled) return orders;
    return orders.filter((row) => evaluateQueryGroup(orderQueryGroup, row));
  }, [orderQueryEnabled, orderQueryGroup, orders]);

  const activeOrder = useMemo(
    () => (activeOrderId ? (orders.find((o) => o.id === activeOrderId) ?? null) : null),
    [activeOrderId, orders],
  );

  const unreadNotifCount = useMemo(
    () => notifications.reduce((s, n) => s + (n.read ? 0 : 1), 0),
    [notifications],
  );

  const toggleFavorite = useCallback((id: string) => {
    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const addToCart = useCallback((product: StudioProduct, artUrl?: string) => {
    setCart((prev) => {
      const hit = prev.find((item) => item.product.id === product.id);
      if (hit) {
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, qty: item.qty + 1, customArtUrl: artUrl ?? item.customArtUrl }
            : item,
        );
      }
      return [...prev, { product, qty: 1, customArtUrl: artUrl }];
    });
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  }, []);

  const attachCustomArtToKeycap = useCallback(
    (dataUrl: string) => {
      setCustomArtUrl(dataUrl);
      const keycap = products.find((p) => p.id === 'lm-keycap-02') ?? products[1];
      if (keycap) {
        addToCart(keycap, dataUrl);
      }
    },
    [addToCart, products],
  );

  const refreshDrops = useCallback(async () => {
    await new Promise((r) => setTimeout(r, 380));
    setProducts((prev) => {
      const copy = [...prev];
      const last = copy.pop();
      if (last) copy.unshift(last);
      return copy;
    });
    return '已刷新今日精选造物排序与实时库存';
  }, []);

  const placeRealOrder = useCallback(
    (recipient: string, city: string, address: string): MerchantOrderRow => {
      const fallbackProduct = products[0] ?? STUDIO_PRODUCTS[0];
      const itemsToBuy =
        cart.length > 0 ? cart : fallbackProduct ? [{ product: fallbackProduct, qty: 1 }] : [];
      const total = itemsToBuy.reduce((s, e) => s + e.product.price * e.qty, 0);
      const hasCustom = itemsToBuy.some((e) => Boolean(e.customArtUrl));
      const orderId = `ORD-2026${String(Math.floor(5100 + Math.random() * 4800))}`;
      const firstName = itemsToBuy[0]?.product.name ?? 'Lumina 造物';
      const productSummary =
        itemsToBuy.length <= 1 ? firstName : `${firstName} 等 ${itemsToBuy.length} 件`;

      // 扣减实时商品库存
      const deductMap = new Map(itemsToBuy.map((e) => [e.product.id, e.qty]));
      setProducts((prev) =>
        prev.map((p) => {
          const d = deductMap.get(p.id);
          return d ? { ...p, stock: Math.max(0, p.stock - d) } : p;
        }),
      );

      const newOrder: MerchantOrderRow = {
        id: orderId,
        customer: recipient || '林知夏',
        product: productSummary,
        channel: '官网直购',
        status: hasCustom ? '定制中' : '待打包',
        amount: total,
        city: city || '上海',
        note: hasCustom ? `附创意工坊定制图 · ${address}` : `标准顺丰空运 · ${address}`,
      };

      setOrders((prev) => [newOrder, ...prev]);
      setActiveOrderId(orderId);
      setCart([]);

      // 同步写入商家履约看板
      setKanbanColumns((prev) =>
        prev.map((col, idx) =>
          idx === 0
            ? {
                ...col,
                cards: [
                  {
                    id: `live-${orderId}`,
                    title: `${orderId} · ${productSummary}`,
                    description: `买家 ${newOrder.customer} (${newOrder.city}) · 实付 ¥${total.toLocaleString()}`,
                    priority: 'urgent',
                    tags: hasCustom ? ['买家新单', '含定制图'] : ['买家新单'],
                  },
                  ...col.cards,
                ],
              }
            : col,
        ),
      );
      setKanbanVersion((v) => v + 1);

      // 推送商家通知中心未读告警
      setNotifications((prev) => [
        {
          id: `mn-${Date.now()}`,
          title: `收到买家实时新订单 ${orderId}`,
          message: `${newOrder.customer} 下单「${productSummary}」实付 ¥${total.toLocaleString()}，已写入订单表第 1 行与履约看板。`,
          category: 'alert',
          time: '刚刚',
          read: false,
          tone: 'success',
          actionLabel: '立即履约',
        },
        ...prev,
      ]);

      return newOrder;
    },
    [cart, products],
  );

  const advanceOrderStatus = useCallback((orderId: string): string | null => {
    let nextStatus: string | null = null;
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== orderId) return o;
        const idx = ORDER_FLOW.indexOf(o.status as (typeof ORDER_FLOW)[number]);
        const next = ORDER_FLOW[Math.min(ORDER_FLOW.length - 1, idx + 1)] ?? '已签收';
        nextStatus = next;
        return { ...o, status: next };
      }),
    );
    if (nextStatus) {
      setNotifications((prev) => [
        {
          id: `mn-adv-${Date.now()}`,
          title: `订单 ${orderId} 履约推进至「${nextStatus}」`,
          message: '买家端结算追踪页的时间轴节点已同步更新。',
          category: 'system',
          time: '刚刚',
          read: false,
          tone: 'info',
        },
        ...prev,
      ]);
    }
    return nextStatus;
  }, []);

  const executeAdvisorAction = useCallback(
    (actionId: string) => {
      if (actionId.startsWith('add-')) {
        const pid = actionId.slice(4);
        const found = products.find((p) => p.id === pid);
        if (found) {
          addToCart(found);
          setAdvisorMessages((prev) => [
            ...prev,
            {
              id: `adv-sys-${Date.now()}`,
              role: 'system',
              author: 'system',
              content: `✓ 已将「${found.name}」(¥${found.price}) 加入购物袋，当前剩余库存 ${found.stock} 件`,
              time: new Date().toLocaleTimeString(),
            },
          ]);
        }
      }
    },
    [addToCart, products],
  );

  const sendAdvisorPrompt = useCallback(
    (text: string) => {
      const now = new Date().toLocaleTimeString();
      const lower = text.toLowerCase();
      setAdvisorMessages((prev) => [
        ...prev,
        { id: `adv-u-${Date.now()}`, role: 'user', author: '买家', content: text, time: now },
      ]);

      const picks =
        lower.includes('声') || lower.includes('音')
          ? products.filter((p) => p.category === 'audio').slice(0, 2)
          : lower.includes('1000') || lower.includes('预算')
            ? products.filter((p) => p.price <= 800).slice(0, 2)
            : products.slice(0, 2);

      setAdvisorMessages((prev) => [
        ...prev,
        {
          id: `adv-a-${Date.now() + 1}`,
          role: 'assistant',
          author: 'Lumina 桌搭造物顾问',
          content: `根据你的偏好「${text}」，从实时库存为你精选以下 ${picks.length} 款组合：\n${picks
            .map((p) => `• ${p.name} — ¥${p.price}（库存 ${p.stock}，${p.badge}）`)
            .join('\n')}`,
          time: now,
          actions: picks.map((p) => ({
            id: `add-${p.id}`,
            label: `+ 一键加购 ${p.name.split(' ')[0]} (¥${p.price})`,
            tone: 'primary' as const,
          })),
        },
      ]);
    },
    [products],
  );

  const value: LuminaStoreValue = {
    products,
    favorites,
    toggleFavorite,
    refreshDrops,
    cart,
    addToCart,
    removeFromCart,
    customArtUrl,
    setCustomArtUrl,
    attachCustomArtToKeycap,
    orders,
    filteredOrders,
    orderQueryGroup,
    orderQuerySql,
    orderQueryEnabled,
    setOrderQueryEnabled,
    updateOrderQuery: (g, sql) => {
      setOrderQueryGroup(g);
      setOrderQuerySql(sql);
    },
    editOrderNote: (orderId, note) =>
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, note } : o))),
    activeOrder,
    placeRealOrder,
    advanceOrderStatus,
    kanbanColumns,
    kanbanVersion,
    notifications,
    unreadNotifCount,
    markNotifRead: (id) =>
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n))),
    markAllNotifRead: () => setNotifications((prev) => prev.map((n) => ({ ...n, read: true }))),
    deleteNotif: (id) => setNotifications((prev) => prev.filter((n) => n.id !== id)),
    advisorMessages,
    sendAdvisorPrompt,
    executeAdvisorAction,
  };

  return <LuminaContext.Provider value={value}>{children}</LuminaContext.Provider>;
}

export function useLuminaStore(): LuminaStoreValue {
  const ctx = useContext(LuminaContext);
  if (!ctx) throw new Error('useLuminaStore must be used inside LuminaStoreProvider');
  return ctx;
}

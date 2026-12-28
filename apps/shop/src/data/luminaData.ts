import type {
  GridColumnDef,
  KanbanColumnData,
  QueryFieldDef,
  QueryRuleGroup,
} from '@magic-scope/core';

export type ProductCategory = 'all' | 'hardware' | 'audio' | 'digital' | 'desk';

export interface StudioProduct {
  id: string;
  name: string;
  subtitle: string;
  category: Exclude<ProductCategory, 'all'>;
  categoryLabel: string;
  price: number;
  rating: number;
  stock: number;
  badge: string;
  artVariant: 'synth' | 'lamp' | 'keycap' | 'shader' | 'dock' | 'palette' | 'speaker' | 'stand';
  specs: Array<{ label: string; value: string }>;
  description: string;
}

export const STUDIO_PRODUCTS: StudioProduct[] = [
  {
    id: 'lm-synth-01',
    name: 'Prism-8 桌面微合成器',
    subtitle: '8 复音模拟建模 · 支持 Web Audio 浏览器直连试音',
    category: 'audio',
    categoryLabel: '声学设备',
    price: 1680,
    rating: 4.9,
    stock: 18,
    badge: '支持在线试听',
    artVariant: 'synth',
    specs: [
      { label: '发声架构', value: '8 复音波形合成 + 双模滤波' },
      { label: '外壳材质', value: 'CNC 阳极氧化铝合金' },
      { label: '接口', value: 'USB-C Audio/MIDI · 3.5mm TRS' },
    ],
    description:
      '专为桌面创作者设计的便携合成器，可在本站「创意工坊」直接开启 Web Audio 频谱体验同款音色波形。',
  },
  {
    id: 'lm-keycap-02',
    name: 'Aurora OKLCH 渐变 PBT 键帽',
    subtitle: '五面热升华工艺 · 支持端侧图案裁剪定制铭牌',
    category: 'hardware',
    categoryLabel: '外设硬件',
    price: 429,
    rating: 4.8,
    stock: 64,
    badge: '支持图案定制',
    artVariant: 'keycap',
    specs: [
      { label: '键帽高度', value: '原厂 Cherry 高度（142 键全配）' },
      { label: '配色算法', value: 'OKLCH 感知均匀色阶校准' },
      { label: '定制服务', value: '支持个性 ESC 键帽图裁剪上传' },
    ],
    description:
      '基于 magic-scope OKLCH 色阶表调校的柔和极光渐变配色，在「创意工坊」上传图片裁剪即可定制专属个性键帽。',
  },
  {
    id: 'lm-lamp-03',
    name: 'Halo-Arc 氛围光条台灯',
    subtitle: '显色指数 Ra98 · 支持屏幕吸色一键同步色温',
    category: 'desk',
    categoryLabel: '桌面器物',
    price: 799,
    rating: 4.9,
    stock: 27,
    badge: '吸色联动',
    artVariant: 'lamp',
    specs: [
      { label: '色温范围', value: '2700K – 6500K 无级连续调节' },
      { label: '材质', value: '喷砂航空铝 + 雾面柔光导管' },
      { label: '联动方式', value: '支持浏览器 EyeDropper 配色预设导出' },
    ],
    description: '低眩光光学桌面灯具，搭配本站吸色换肤器可实时预览不同色相环境下的桌面氛围。',
  },
  {
    id: 'lm-shader-04',
    name: 'Nebula WebGPU 极光材质包',
    subtitle: '48 套 60fps 实时着色器 + Figma/CSS 令牌源码',
    category: 'digital',
    categoryLabel: '数字资产',
    price: 259,
    rating: 5.0,
    stock: 999,
    badge: '即买即用',
    artVariant: 'shader',
    specs: [
      { label: '交付格式', value: 'WGSL Shader · CSS Tokens · SVG' },
      { label: '商用授权', value: 'Apache-2.0 / 个人与团队永久商用' },
      { label: '文件大小', value: '18.4 MB 压缩数字包' },
    ],
    description:
      '面向设计工程师的高性能流光玻璃与流体噪点材质集，开箱无缝衔接 @magic-scope/tokens。',
  },
  {
    id: 'lm-dock-05',
    name: 'Pulse-12 雷电 4 扩展坞',
    subtitle: '双 4K@60Hz 输出 · 100W 反向供电 · SD 4.0',
    category: 'hardware',
    categoryLabel: '外设硬件',
    price: 1199,
    rating: 4.7,
    stock: 32,
    badge: '创作者必备',
    artVariant: 'dock',
    specs: [
      { label: '上行速率', value: '40Gbps Thunderbolt 4' },
      { label: '供电功率', value: '100W PD 3.1 稳压输出' },
      { label: '散热结构', value: '被动鳍片全铝一体导热' },
    ],
    description: '一根线缆接管显示器、音频接口、高速读卡器与供电，让桌面彻底告别线材缠绕。',
  },
  {
    id: 'lm-palette-06',
    name: 'Chroma-Deck OKLCH 实体色卡',
    subtitle: '120 张高准度色彩参照卡 · 附电子版 JSON 令牌',
    category: 'desk',
    categoryLabel: '桌面器物',
    price: 189,
    rating: 4.9,
    stock: 112,
    badge: '设计规范',
    artVariant: 'palette',
    specs: [
      { label: '色彩空间', value: 'OKLCH / Display-P3 / sRGB 三标' },
      { label: '纸张工艺', value: '350g 哑粉防反光特种卡' },
      { label: '附赠资源', value: '含 12 套可直接导入的主题配置文件' },
    ],
    description: '把屏幕上的感知均匀色彩模型带到实体桌面，每张色卡均标注 WCAG AA 对比度配对建议。',
  },
  {
    id: 'lm-speaker-07',
    name: 'Pulse-Mini 近场监听音箱',
    subtitle: '铝镁振膜高音 · 低频下潜 48Hz · 桌面声学倾角',
    category: 'audio',
    categoryLabel: '声学设备',
    price: 2180,
    rating: 4.9,
    stock: 14,
    badge: '旗舰声学',
    artVariant: 'speaker',
    specs: [
      { label: '频响范围', value: '48Hz – 24kHz (±2dB)' },
      { label: '内置功放', value: '双路 D 类 60W RMS' },
      { label: '连接', value: '平衡 TRS · USB-C DAC · 蓝牙 5.3' },
    ],
    description: '紧凑桌面尺寸却具备录音棚级结像清晰度，支持在创意工坊通过音频频谱测试中高频响应。',
  },
  {
    id: 'lm-stand-08',
    name: 'Mono-Deck 极简铝合金增高架',
    subtitle: '隐藏式磁吸理线槽 · 承重 25kg · 三档高度',
    category: 'desk',
    categoryLabel: '桌面器物',
    price: 549,
    rating: 4.8,
    stock: 46,
    badge: '热销单品',
    artVariant: 'stand',
    specs: [
      { label: '尺寸', value: '620 × 230 × 92 mm' },
      { label: '材质', value: '4mm 折弯铝合金 + 硅胶静音垫' },
      { label: '兼容', value: '双屏支架 / 合成器 / Mac Studio' },
    ],
    description: '抬升视线保护颈椎，底部空间可优雅收纳扩展坞、键帽盒与迷你合成器。',
  },
];

export interface MerchantOrderRow extends Record<string, unknown> {
  id: string;
  customer: string;
  product: string;
  channel: string;
  status: string;
  amount: number;
  city: string;
  note: string;
}

const BUYERS = ['陈序', '周晚', '林知夏', '宋予安', '何青', '顾南', '苏禾', '陆明'];
const CHANNELS = ['官网直购', '创作者联名', '企业采购', '线下快闪'];
const ORDER_STATUSES = ['已签收', '已签收', '运输中', '定制中', '待打包'];
const CITIES = ['上海', '杭州', '北京', '深圳', '成都', '南京', '东京', '新加坡'];

export function buildMerchantOrders(count = 5000): MerchantOrderRow[] {
  return Array.from({ length: count }, (_, i) => {
    const prod = STUDIO_PRODUCTS[i % STUDIO_PRODUCTS.length] ?? STUDIO_PRODUCTS[0];
    return {
      id: `ORD-${String(20260001 + i)}`,
      customer: `${BUYERS[i % BUYERS.length]}-${(i % 97) + 1}`,
      product: prod?.name ?? 'Prism-8 桌面微合成器',
      channel: CHANNELS[i % CHANNELS.length] ?? '官网直购',
      status: ORDER_STATUSES[i % ORDER_STATUSES.length] ?? '已签收',
      amount: (prod?.price ?? 499) * ((i % 2) + 1),
      city: CITIES[i % CITIES.length] ?? '上海',
      note: i % 5 === 0 ? '需激光刻字' : '标准礼盒包装',
    };
  });
}

export const ORDER_COLUMNS: GridColumnDef<MerchantOrderRow>[] = [
  { key: 'id', title: '订单号', width: 132, pinned: 'left', sortable: true },
  { key: 'customer', title: '买家昵称', width: 120, sortable: true },
  { key: 'product', title: '商品名称', width: 205, sortable: true },
  { key: 'channel', title: '渠道', width: 108, sortable: true },
  { key: 'status', title: '履约状态', width: 96, sortable: true },
  { key: 'amount', title: '实付金额(¥)', width: 118, sortable: true },
  { key: 'city', title: '目的地', width: 96, sortable: true },
  { key: 'note', title: '履约备注（双击改）', width: 160, editable: true },
];

export const FULFILLMENT_KANBAN: KanbanColumnData[] = [
  {
    id: 'custom',
    title: '定制排产中',
    wipLimit: 4,
    cards: [
      {
        id: 'ful-1',
        title: 'ORD-20260015 · 极光键帽定制 ESC 铭牌',
        description: '客户已通过创意工坊裁剪上传 1:1 WebP 矢量图，待热升华印制',
        priority: 'high',
        tags: ['定制单', '键帽'],
      },
      {
        id: 'ful-2',
        title: 'ORD-20260022 · Prism-8 合成器刻字版',
        description: '激光镌刻编号 #088，附赠电子音色授权码',
        priority: 'medium',
        tags: ['声学', '礼盒'],
      },
    ],
  },
  {
    id: 'qa',
    title: '质检与装盒',
    wipLimit: 3,
    cards: [
      {
        id: 'ful-3',
        title: 'ORD-20260008 · Pulse-Mini 近场音箱',
        description: '频响曲线抽检通过，已贴防伪验真二维码',
        priority: 'urgent',
        tags: ['质检', '验真码'],
      },
    ],
  },
  {
    id: 'shipped',
    title: '已发空运',
    cards: [
      {
        id: 'ful-4',
        title: 'ORD-20260003 · Halo-Arc 氛围台灯',
        description: '顺丰航空件已揽收，预计次日 14:00 前送达',
        priority: 'low',
        tags: ['次日达'],
      },
    ],
  },
  {
    id: 'delivered',
    title: '已签收完结',
    cards: [
      {
        id: 'ful-5',
        title: 'ORD-20260001 · Nebula WebGPU 材质包',
        description: '数字资产自动发放完成，下载链接校验通过',
        priority: 'low',
        tags: ['数字发货'],
      },
    ],
  },
];

export const VIP_QUERY_FIELDS: QueryFieldDef[] = [
  { key: 'channel', label: '下单渠道', type: 'enum', options: CHANNELS },
  { key: 'city', label: '收货城市', type: 'enum', options: CITIES },
  { key: 'amount', label: '订单金额(¥)', type: 'number' },
  { key: 'status', label: '状态', type: 'enum', options: ['已签收', '运输中', '定制中', '待打包'] },
];

export const INITIAL_VIP_QUERY: QueryRuleGroup = {
  kind: 'group',
  id: 'vip-root',
  combinator: 'AND',
  children: [
    { kind: 'rule', id: 'vip-1', field: 'amount', operator: 'gte', value: '1000' },
    {
      kind: 'group',
      id: 'vip-sub',
      combinator: 'OR',
      children: [
        { kind: 'rule', id: 'vip-2', field: 'channel', operator: 'equals', value: '官网直购' },
        { kind: 'rule', id: 'vip-3', field: 'channel', operator: 'equals', value: '创作者联名' },
      ],
    },
  ],
};

export const VIP_SAMPLE_ORDERS = [
  {
    name: 'ORD-20260001 (官网直购 / 上海 / ¥1,680 / 已签收)',
    channel: '官网直购',
    city: '上海',
    amount: 1680,
    status: '已签收',
  },
  {
    name: 'ORD-20260006 (创作者联名 / 杭州 / ¥2,180 / 定制中)',
    channel: '创作者联名',
    city: '杭州',
    amount: 2180,
    status: '定制中',
  },
  {
    name: 'ORD-20260011 (线下快闪 / 北京 / ¥429 / 已签收)',
    channel: '线下快闪',
    city: '北京',
    amount: 429,
    status: '已签收',
  },
];

export const PROMO_RULE_OLD = `{
  "campaign": "winter-aurora-2026",
  "vipDiscountPct": 8,
  "freeShippingThreshold": 599,
  "passkeyInstantPay": false,
  "digitalAssetAutoDeliver": true
}`;

export const PROMO_RULE_NEW = `{
  "campaign": "winter-aurora-2026-v2",
  "vipDiscountPct": 12,
  "freeShippingThreshold": 399,
  "passkeyInstantPay": true,
  "customKeycapWebpMaxKb": 512,
  "digitalAssetAutoDeliver": true
}`;

export const WEBHOOK_SAMPLE_JSON = {
  event: 'order.paid.passkey',
  orderId: 'ORD-20268801',
  currency: 'CNY',
  amount: 2109,
  authMethod: 'WebAuthn-Platform-Passkey',
  items: [
    { sku: 'lm-synth-01', qty: 1, customEngraving: 'AURORA #01' },
    { sku: 'lm-keycap-02', qty: 1, customArtFormat: 'image/webp' },
  ],
  settlement: { status: 'verified', elapsedMs: 148 },
};

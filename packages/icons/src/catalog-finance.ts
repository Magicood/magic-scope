import type { IconDefinition, SvgPrimitiveNode } from './core';

const p = (d: string, opts?: { fillable?: boolean; cutout?: boolean }): SvgPrimitiveNode => ({
  tag: 'path',
  attrs: { d },
  ...opts,
});
const c = (
  cx: number,
  cy: number,
  r: number,
  opts?: { fillable?: boolean; cutout?: boolean },
): SvgPrimitiveNode => ({
  tag: 'circle',
  attrs: { cx, cy, r },
  ...opts,
});
const r = (
  x: number,
  y: number,
  width: number,
  height: number,
  rx = 2,
  opts?: { fillable?: boolean; cutout?: boolean },
): SvgPrimitiveNode => ({
  tag: 'rect',
  attrs: { x, y, width, height, rx },
  ...opts,
});
const l = (x1: number, y1: number, x2: number, y2: number, cutout?: boolean): SvgPrimitiveNode =>
  cutout
    ? { tag: 'line', attrs: { x1, y1, x2, y2 }, cutout }
    : { tag: 'line', attrs: { x1, y1, x2, y2 } };
const pl = (points: string, cutout?: boolean): SvgPrimitiveNode =>
  cutout ? { tag: 'polyline', attrs: { points }, cutout } : { tag: 'polyline', attrs: { points } };
const pg = (points: string, opts?: { fillable?: boolean; cutout?: boolean }): SvgPrimitiveNode => ({
  tag: 'polygon',
  attrs: { points },
  ...opts,
});

/**
 * 原创金融与支付专题图标集（24 枚：核心金融/账户/币种/行情 12 枚 + 支付方式/清结算/风控 12 枚）。
 * 100% 24×24 几何网格纯手工绘制，所有内部细节标注 `cutout: true`，空心 / 双色 / 实心三态均锐利通透。
 */
export const ICONS_FINANCE = [
  // ======================== 核心金融与资产 (12) ========================
  {
    name: 'wallet',
    label: '钱包账户',
    category: 'finance',
    keywords: ['wallet', 'balance', 'account', 'cash', '钱包', '账户', '余额'],
    nodes: [
      p(
        'M3.5 7.5A2 2 0 0 1 5.5 5.5H18.5A1.5 1.5 0 0 1 20 7V17.5A2 2 0 0 1 18 19.5H5.5A2 2 0 0 1 3.5 17.5Z',
        { fillable: true },
      ),
      p('M14.5 10H20.5V15H14.5A2.5 2.5 0 0 1 14.5 10Z', { cutout: true }),
      c(15.6, 12.5, 0.75, { cutout: true }),
    ],
  },
  {
    name: 'bank',
    label: '银行机构',
    category: 'finance',
    keywords: ['bank', 'institution', 'finance', 'landmark', '银行', '金融机构'],
    nodes: [
      pg('3.5 9.5 12 4 20.5 9.5', { fillable: true }),
      l(5.5, 10, 5.5, 17.2),
      l(9.8, 10, 9.8, 17.2),
      l(14.2, 10, 14.2, 17.2),
      l(18.5, 10, 18.5, 17.2),
      r(3.5, 17.5, 17, 2.5, 0.8, { fillable: true }),
    ],
  },
  {
    name: 'vault',
    label: '资金金库',
    category: 'finance',
    keywords: ['vault', 'safe', 'treasury', 'custody', '金库', '资金池', '保险箱'],
    nodes: [
      r(3.5, 4, 17, 15.5, 2.4, { fillable: true }),
      c(12, 11.75, 3.8, { cutout: true }),
      l(12, 7.95, 12, 10.2, true),
      l(12, 13.3, 12, 15.55, true),
      l(8.2, 11.75, 10.4, 11.75, true),
      l(13.6, 11.75, 15.8, 11.75, true),
      l(6.5, 19.5, 6.5, 21),
      l(17.5, 19.5, 17.5, 21),
    ],
  },
  {
    name: 'coins',
    label: '多币资产',
    category: 'finance',
    keywords: ['coins', 'money', 'asset', 'funds', '硬币', '资金', '资产'],
    nodes: [
      c(9.2, 9.2, 5.2, { fillable: true }),
      l(9.2, 6.8, 9.2, 11.6, true),
      p('M15.4 9.6A5.2 5.2 0 1 1 9.6 15.4', { fillable: true }),
      p('M9.2 14.4A5.2 5.2 0 0 0 14.4 9.2', { cutout: true }),
    ],
  },
  {
    name: 'banknote',
    label: '纸币现钞',
    category: 'finance',
    keywords: ['banknote', 'cash', 'bill', 'money', '纸币', '现金', '钞票'],
    nodes: [
      r(3, 6, 18, 12, 2, { fillable: true }),
      c(12, 12, 2.8, { cutout: true }),
      l(6.2, 9.5, 6.2, 14.5, true),
      l(17.8, 9.5, 17.8, 14.5, true),
    ],
  },
  {
    name: 'currency-cny',
    label: '人民币 ¥',
    category: 'finance',
    keywords: ['cny', 'rmb', 'yuan', 'currency', '人民币', '元', '货币'],
    nodes: [
      c(12, 12, 9, { fillable: true }),
      pl('8.5 7.5 12 11.5 15.5 7.5', true),
      l(12, 11.5, 12, 17.2, true),
      l(8.5, 12.6, 15.5, 12.6, true),
      l(8.5, 15.2, 15.5, 15.2, true),
    ],
  },
  {
    name: 'currency-usd',
    label: '美元 $',
    category: 'finance',
    keywords: ['usd', 'dollar', 'currency', 'forex', '美元', '美金', '外汇'],
    nodes: [
      c(12, 12, 9, { fillable: true }),
      p(
        'M14.8 9.2C14.8 8 13.6 7.4 12 7.4C10.3 7.4 9.2 8.2 9.2 9.4C9.2 10.8 10.5 11.3 12.2 11.7C13.9 12.1 15 12.8 15 14.3C15 15.7 13.7 16.5 11.9 16.5C10.2 16.5 9.1 15.8 9 14.6',
        { cutout: true },
      ),
      l(12, 6, 12, 18, true),
    ],
  },
  {
    name: 'currency-eur',
    label: '欧元 €',
    category: 'finance',
    keywords: ['eur', 'euro', 'currency', 'forex', '欧元', '跨境'],
    nodes: [
      c(12, 12, 9, { fillable: true }),
      p('M15.4 8.6A4.5 4.5 0 1 0 15.4 15.4', { cutout: true }),
      l(7.5, 10.7, 13.5, 10.7, true),
      l(7.5, 13.3, 13.5, 13.3, true),
    ],
  },
  {
    name: 'candlestick-chart',
    label: 'K 线行情图',
    category: 'finance',
    keywords: ['kline', 'stock', 'trading', 'candlestick', 'K线', '股票', '交易', '行情'],
    nodes: [
      l(6, 4.5, 6, 8),
      r(4.4, 8, 3.2, 6.5, 0.8, { fillable: true }),
      l(6, 14.5, 6, 18.5),
      l(12, 3.5, 12, 6),
      r(10.4, 6, 3.2, 9.5, 0.8, { fillable: true }),
      l(12, 15.5, 12, 20),
      l(18, 6.5, 18, 9.5),
      r(16.4, 9.5, 3.2, 6, 0.8, { fillable: true }),
      l(18, 15.5, 18, 19.5),
    ],
  },
  {
    name: 'percent-circle',
    label: '利率费率 %',
    category: 'finance',
    keywords: ['percent', 'rate', 'interest', 'apr', 'fee', '利率', '费率', '折扣'],
    nodes: [
      c(12, 12, 9, { fillable: true }),
      l(8.5, 15.5, 15.5, 8.5, true),
      c(9.2, 9.2, 1.1, { cutout: true }),
      c(14.8, 14.8, 1.1, { cutout: true }),
    ],
  },
  {
    name: 'calculator',
    label: '财务核算器',
    category: 'finance',
    keywords: ['calculator', 'tax', 'accounting', 'ledger', '计算器', '算账', '财务'],
    nodes: [
      r(4.5, 3.2, 15, 17.6, 2.2, { fillable: true }),
      r(7.5, 6, 9, 3.2, 0.8, { cutout: true }),
      c(8.3, 12.6, 0.8, { cutout: true }),
      c(12, 12.6, 0.8, { cutout: true }),
      c(15.7, 12.6, 0.8, { cutout: true }),
      c(8.3, 16.4, 0.8, { cutout: true }),
      c(12, 16.4, 0.8, { cutout: true }),
      c(15.7, 16.4, 0.8, { cutout: true }),
    ],
  },
  {
    name: 'savings',
    label: '储蓄存款',
    category: 'finance',
    keywords: ['savings', 'deposit', 'piggy', 'yield', '储蓄', '理财', '存款'],
    nodes: [
      p(
        'M18.5 11.8C18.5 8.5 15.4 6.2 11.5 6.2C7.6 6.2 4.5 8.6 4.5 12C4.5 14.1 5.6 15.9 7.2 16.9V19.5H10V17.8H13.5V19.5H16.2V16.7C17.4 15.9 18.2 14.8 18.5 13.6H20.2V11.8Z',
        { fillable: true },
      ),
      l(9.6, 9.2, 13.4, 9.2, true),
      c(15.5, 11.2, 0.8, { cutout: true }),
    ],
  },

  // ======================== 支付方式与清结算 (12) ========================
  {
    name: 'pay-alipay',
    label: '支付宝支付',
    category: 'finance',
    keywords: ['alipay', 'pay', 'payment', 'zhifubao', '支付宝', '支付方式'],
    nodes: [
      r(3.2, 3.2, 17.6, 17.6, 4, { fillable: true }),
      l(7.2, 8.2, 16.8, 8.2, true),
      l(12, 6, 12, 11.5, true),
      p('M7.8 11.5H15.6C14.8 14.8 11.5 17 7.6 17.2', { cutout: true }),
      p('M9.4 12.6C11.4 14.8 14.4 16.4 17.4 17.2', { cutout: true }),
    ],
  },
  {
    name: 'pay-wechat',
    label: '微信支付',
    category: 'finance',
    keywords: ['wechat', 'wxpay', 'pay', 'payment', '微信支付', '支付方式'],
    nodes: [
      p(
        'M11.8 4.2C7.1 4.2 3.5 7.2 3.5 11.1C3.5 13.3 4.8 15.3 6.8 16.6L5.8 19.6L9.1 17.9C10 18.1 10.9 18.2 11.8 18.2C16.5 18.2 20.3 15.1 20.3 11.1C20.3 7.2 16.5 4.2 11.8 4.2Z',
        { fillable: true },
      ),
      pl('8.2 11.4 10.8 13.8 16 8.8', true),
    ],
  },
  {
    name: 'pay-unionpay',
    label: '银联云闪付',
    category: 'finance',
    keywords: ['unionpay', 'bank-card', 'quickpass', 'pay', '银联', '云闪付', '支付方式'],
    nodes: [
      r(3, 5.2, 18, 13.6, 2.4, { fillable: true }),
      l(9.5, 5.4, 7.2, 18.6, true),
      l(15.2, 5.4, 12.9, 18.6, true),
      l(15.8, 14.8, 18.4, 14.8, true),
    ],
  },
  {
    name: 'pay-card-chip',
    label: '芯片信用卡',
    category: 'finance',
    keywords: ['card', 'visa', 'mastercard', 'chip', 'credit', '信用卡', '芯片卡', '支付方式'],
    nodes: [
      r(3, 5.2, 18, 13.6, 2.4, { fillable: true }),
      r(6, 9, 4.4, 3.6, 0.8, { cutout: true }),
      l(6, 15.4, 11, 15.4, true),
      l(14.5, 15.4, 18, 15.4, true),
    ],
  },
  {
    name: 'pay-qr',
    label: '扫码支付',
    category: 'finance',
    keywords: ['qr', 'scan-pay', 'qrcode', 'payment', '扫码付', '收款码', '支付方式'],
    nodes: [
      pl('4 8.5 4 4.5 8 4.5'),
      pl('16 4.5 20 4.5 20 8.5'),
      pl('20 15.5 20 19.5 16 19.5'),
      pl('8 19.5 4 19.5 4 15.5'),
      r(7.2, 7.2, 3.8, 3.8, 0.7, { fillable: true }),
      r(13, 7.2, 3.8, 3.8, 0.7, { fillable: true }),
      r(7.2, 13, 3.8, 3.8, 0.7, { fillable: true }),
      l(13.5, 14.9, 16.8, 14.9),
      l(15.2, 13.2, 15.2, 16.8),
    ],
  },
  {
    name: 'pay-nfc',
    label: 'NFC 碰一碰闪付',
    category: 'finance',
    keywords: ['nfc', 'contactless', 'apple-pay', 'tap', '闪付', '碰一碰', '非接支付'],
    nodes: [
      r(3.2, 6, 11.5, 12, 2, { fillable: true }),
      l(6, 14.2, 10.5, 14.2, true),
      p('M17 9.4A3.8 3.8 0 0 1 17 14.6'),
      p('M19.3 7.2A6.8 6.8 0 0 1 19.3 16.8'),
    ],
  },
  {
    name: 'pay-pos',
    label: 'POS 刷卡终端',
    category: 'finance',
    keywords: ['pos', 'terminal', 'checkout', 'merchant', 'POS机', '收银台', '刷卡'],
    nodes: [
      r(5.2, 6.2, 13.6, 14.6, 2.2, { fillable: true }),
      p('M8 6.2V3.5H16V6.2'),
      r(8, 8.8, 8, 3.4, 0.8, { cutout: true }),
      c(8.8, 15.2, 0.8, { cutout: true }),
      c(12, 15.2, 0.8, { cutout: true }),
      c(15.2, 15.2, 0.8, { cutout: true }),
      l(9, 18.2, 15, 18.2, true),
    ],
  },
  {
    name: 'pay-transfer',
    label: '对公转账汇款',
    category: 'finance',
    keywords: ['transfer', 'wire', 'remit', 'settlement', '转账', '汇款', '划拨', '结算'],
    nodes: [
      l(4.5, 8.5, 19.5, 8.5),
      pl('15.5 5 19.5 8.5 15.5 12'),
      l(19.5, 15.5, 4.5, 15.5),
      pl('8.5 12 4.5 15.5 8.5 19'),
    ],
  },
  {
    name: 'pay-refund',
    label: '原路退款冲正',
    category: 'finance',
    keywords: ['refund', 'chargeback', 'reverse', 'return', '退款', '冲正', '退回'],
    nodes: [
      p('M4.8 11.5A7.5 7.5 0 1 1 7.2 17.4'),
      pl('4.2 6.8 4.6 11.2 9 10.6'),
      c(12.2, 12, 3.6, { fillable: true }),
      l(12.2, 10.4, 12.2, 13.6, true),
    ],
  },
  {
    name: 'pay-installment',
    label: '分期付款计划',
    category: 'finance',
    keywords: ['installment', 'bnpl', 'monthly', 'split-pay', '分期', '按期付款'],
    nodes: [
      r(3.5, 5, 17, 14, 2.2, { fillable: true }),
      l(9.2, 5.2, 9.2, 18.8, true),
      l(14.8, 5.2, 14.8, 18.8, true),
      l(3.8, 10, 20.2, 10, true),
    ],
  },
  {
    name: 'pay-escrow',
    label: '资金担保托管',
    category: 'finance',
    keywords: ['escrow', 'guarantee', 'protection', 'trust', '担保', '托管', '资金保障'],
    nodes: [
      p('M12 3.2L19.5 6.2V11.6C19.5 16.4 16.2 19.6 12 21C7.8 19.6 4.5 16.4 4.5 11.6V6.2Z', {
        fillable: true,
      }),
      r(9.2, 11.2, 5.6, 4.4, 1, { cutout: true }),
      p('M10.4 11.2V9.8A1.6 1.6 0 0 1 13.6 9.8V11.2', { cutout: true }),
    ],
  },
  {
    name: 'pay-invoice',
    label: '电子税务发票',
    category: 'finance',
    keywords: ['invoice', 'tax', 'fapiao', 'voucher', '发票', '税务', '凭证'],
    nodes: [
      p('M5.5 3.5H18.5V20.5L16 18.8L13.5 20.5L11 18.8L8.5 20.5L5.5 18.8Z', { fillable: true }),
      pl('9 7.2 12 9.8 15 7.2', true),
      l(12, 9.8, 12, 13.4, true),
      l(9.2, 10.6, 14.8, 10.6, true),
      l(8.8, 15.6, 15.2, 15.6, true),
    ],
  },
] as const satisfies ReadonlyArray<IconDefinition>;

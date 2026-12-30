import type { IconDefinition, SvgPrimitiveNode } from './core';

const p = (d: string, fillable?: boolean, cutout?: boolean): SvgPrimitiveNode => ({
  tag: 'path',
  attrs: { d },
  ...(fillable !== undefined ? { fillable } : {}),
  ...(cutout ? { cutout } : {}),
});
const c = (
  cx: number,
  cy: number,
  r: number,
  fillable?: boolean,
  cutout?: boolean,
): SvgPrimitiveNode => ({
  tag: 'circle',
  attrs: { cx, cy, r },
  ...(fillable !== undefined ? { fillable } : {}),
  ...(cutout ? { cutout } : {}),
});
const r = (
  x: number,
  y: number,
  width: number,
  height: number,
  rx = 2,
  fillable?: boolean,
  cutout?: boolean,
): SvgPrimitiveNode => ({
  tag: 'rect',
  attrs: { x, y, width, height, rx },
  ...(fillable !== undefined ? { fillable } : {}),
  ...(cutout ? { cutout } : {}),
});
const l = (x1: number, y1: number, x2: number, y2: number, cutout?: boolean): SvgPrimitiveNode =>
  cutout
    ? { tag: 'line', attrs: { x1, y1, x2, y2 }, cutout }
    : { tag: 'line', attrs: { x1, y1, x2, y2 } };
const pl = (points: string, cutout?: boolean): SvgPrimitiveNode =>
  cutout ? { tag: 'polyline', attrs: { points }, cutout } : { tag: 'polyline', attrs: { points } };
const pg = (points: string, fillable?: boolean, cutout?: boolean): SvgPrimitiveNode => ({
  tag: 'polygon',
  attrs: { points },
  ...(fillable !== undefined ? { fillable } : {}),
  ...(cutout ? { cutout } : {}),
});

/**
 * 原创极光几何图标集 Part B（6~10 类：文件与研发 14 / 通信与商业 12 / 媒体与硬件 12 / 主题与动效 12 / 企业与治理 8，共 58 枚）。
 * 与 Finance(24) + Part A(70) 合计 152 枚纯手工 24×24 几何图标。
 */
export const ICONS_PART_B = [
  // ======================== 6. Files & Dev (14) ========================
  {
    name: 'file',
    label: '文件',
    category: 'dev',
    keywords: ['file', 'doc', 'page', '文件', '文档'],
    nodes: [
      p(
        'M6 3.5H14L18.5 8V19.5A1.5 1.5 0 0 1 17 21H7A1.5 1.5 0 0 1 5.5 19.5V5A1.5 1.5 0 0 1 7 3.5Z',
        true,
      ),
      pl('14 3.5 14 8.5 18.5 8.5', true),
    ],
  },
  {
    name: 'file-text',
    label: '文本文档',
    category: 'dev',
    keywords: ['file', 'document', 'markdown', 'notes', '文档', '说明'],
    nodes: [
      p(
        'M6 3.5H14L18.5 8V19.5A1.5 1.5 0 0 1 17 21H7A1.5 1.5 0 0 1 5.5 19.5V5A1.5 1.5 0 0 1 7 3.5Z',
        true,
      ),
      pl('14 3.5 14 8.5 18.5 8.5', true),
      l(9, 12.5, 15, 12.5, true),
      l(9, 16, 15, 16, true),
    ],
  },
  {
    name: 'file-code',
    label: '源码文件',
    category: 'dev',
    keywords: ['file', 'code', 'source', 'ts', '源码', '代码文件'],
    nodes: [
      p(
        'M6 3.5H14L18.5 8V19.5A1.5 1.5 0 0 1 17 21H7A1.5 1.5 0 0 1 5.5 19.5V5A1.5 1.5 0 0 1 7 3.5Z',
        true,
      ),
      pl('10.2 12.5 8.2 14.5 10.2 16.5', true),
      pl('13.8 12.5 15.8 14.5 13.8 16.5', true),
    ],
  },
  {
    name: 'folder',
    label: '文件夹',
    category: 'dev',
    keywords: ['folder', 'directory', 'opfs', '目录', '文件夹'],
    nodes: [
      p(
        'M3.5 7A1.5 1.5 0 0 1 5 5.5H9.5L11.5 8H19A1.5 1.5 0 0 1 20.5 9.5V18A1.5 1.5 0 0 1 19 19.5H5A1.5 1.5 0 0 1 3.5 18Z',
        true,
      ),
    ],
  },
  {
    name: 'folder-open',
    label: '打开目录',
    category: 'dev',
    keywords: ['folder', 'open', 'workspace', '打开目录', '工作区'],
    nodes: [
      p('M3.5 7A1.5 1.5 0 0 1 5 5.5H9.5L11.5 8H18.5A1.5 1.5 0 0 1 20 9.5V11'),
      p('M3.5 11H20.5L18.8 19.5H5.2Z', true),
    ],
  },
  {
    name: 'code',
    label: '代码片段',
    category: 'dev',
    keywords: ['code', 'jsx', 'html', 'dev', '代码', '开发'],
    nodes: [pl('8.5 7 3.5 12 8.5 17'), pl('15.5 7 20.5 12 15.5 17'), l(13.5, 5.5, 10.5, 18.5)],
  },
  {
    name: 'terminal',
    label: '命令行终端',
    category: 'dev',
    keywords: ['terminal', 'cli', 'shell', 'mcp', '终端', '命令行'],
    nodes: [
      r(3, 4.5, 18, 15, 2.2, true),
      pl('7.5 10 10.5 12.5 7.5 15', true),
      l(12.5, 15, 16.5, 15, true),
    ],
  },
  {
    name: 'git-branch',
    label: '代码分支',
    category: 'dev',
    keywords: ['git', 'branch', 'version', '分支', '版本'],
    nodes: [
      c(7, 6.5, 2.2, true),
      c(7, 17.5, 2.2, true),
      c(17, 8.5, 2.2, true),
      l(7, 8.7, 7, 15.3),
      p('M17 10.7C17 14 13.5 15.5 9.2 17'),
    ],
  },
  {
    name: 'git-commit',
    label: '提交记录',
    category: 'dev',
    keywords: ['git', 'commit', 'diff', '提交', '记录'],
    nodes: [c(12, 12, 3.2, true), l(3.5, 12, 8.8, 12), l(15.2, 12, 20.5, 12)],
  },
  {
    name: 'git-merge',
    label: '合并请求',
    category: 'dev',
    keywords: ['git', 'merge', 'pr', '合并', '评审'],
    nodes: [
      c(7, 6.5, 2.2, true),
      c(7, 17.5, 2.2, true),
      c(17, 15.5, 2.2, true),
      l(7, 8.7, 7, 15.3),
      p('M7 8.7C7 12.5 10.5 14.8 14.8 15.4'),
    ],
  },
  {
    name: 'database',
    label: '数据库存储',
    category: 'dev',
    keywords: ['database', 'sql', 'storage', 'data', '数据库', '存储'],
    nodes: [
      p(
        'M5 6.8C5 5.2 8.1 4 12 4C15.9 4 19 5.2 19 6.8V17.2C19 18.8 15.9 20 12 20C8.1 20 5 18.8 5 17.2Z',
        true,
      ),
      p('M5 6.8C5 8.4 8.1 9.6 12 9.6C15.9 9.6 19 8.4 19 6.8', false, true),
      p('M5 12C5 13.6 8.1 14.8 12 14.8C15.9 14.8 19 13.6 19 12', false, true),
    ],
  },
  {
    name: 'cpu',
    label: '算力芯片',
    category: 'dev',
    keywords: ['cpu', 'gpu', 'compute', 'webgpu', '芯片', '算力'],
    nodes: [
      r(7, 7, 10, 10, 2, true),
      r(10, 10, 4, 4, 0.8, false, true),
      l(9.5, 3.5, 9.5, 7),
      l(14.5, 3.5, 14.5, 7),
      l(9.5, 17, 9.5, 20.5),
      l(14.5, 17, 14.5, 20.5),
      l(3.5, 9.5, 7, 9.5),
      l(3.5, 14.5, 7, 14.5),
      l(17, 9.5, 20.5, 9.5),
      l(17, 14.5, 20.5, 14.5),
    ],
  },
  {
    name: 'server',
    label: '服务器节点',
    category: 'dev',
    keywords: ['server', 'backend', 'node', 'cluster', '服务器', '后端'],
    nodes: [
      r(4, 4.5, 16, 6.2, 1.8, true),
      r(4, 13.3, 16, 6.2, 1.8, true),
      c(7.5, 7.6, 0.7, false, true),
      c(7.5, 16.4, 0.7, false, true),
      l(11, 7.6, 16.5, 7.6, true),
      l(11, 16.4, 16.5, 16.4, true),
    ],
  },
  {
    name: 'braces',
    label: 'JSON 结构',
    category: 'dev',
    keywords: ['json', 'braces', 'schema', 'object', '结构', '配置'],
    nodes: [
      p(
        'M8.5 4.5C6.8 4.5 6 5.5 6 7V9.8C6 11 5.2 12 4 12C5.2 12 6 13 6 14.2V17C6 18.5 6.8 19.5 8.5 19.5',
      ),
      p(
        'M15.5 4.5C17.2 4.5 18 5.5 18 7V9.8C18 11 18.8 12 20 12C18.8 12 18 13 18 14.2V17C18 18.5 17.2 19.5 15.5 19.5',
      ),
    ],
  },

  // ======================== 7. Communication & Commerce (12) ========================
  {
    name: 'mail',
    label: '电子邮件',
    category: 'communication',
    keywords: ['mail', 'email', 'inbox', '邮件', '邮箱'],
    nodes: [r(3.5, 5.5, 17, 13, 2, true), pl('4.2 6.8 12 12.6 19.8 6.8', true)],
  },
  {
    name: 'message-square',
    label: '即时对话',
    category: 'communication',
    keywords: ['chat', 'message', 'comment', '对话', '评论', '消息'],
    nodes: [
      p(
        'M4.5 5.5A1.5 1.5 0 0 1 6 4H18A1.5 1.5 0 0 1 19.5 5.5V15A1.5 1.5 0 0 1 18 16.5H9L4.5 20Z',
        true,
      ),
    ],
  },
  {
    name: 'send',
    label: '发送提交',
    category: 'communication',
    keywords: ['send', 'submit', 'paper-plane', '发送', '投递'],
    nodes: [pg('20.5 4 14 20.2 11 13 3.8 10', true), l(20.5, 4, 11, 13, true)],
  },
  {
    name: 'phone',
    label: '电话联系',
    category: 'communication',
    keywords: ['phone', 'call', 'support', '电话', '通话'],
    nodes: [
      p(
        'M6.5 4.5H9.5L10.8 8.2L8.8 9.8C9.8 11.9 11.6 13.7 13.7 14.7L15.3 12.7L19 14V17A2 2 0 0 1 17 19C10.4 18.6 5.4 13.6 5 7A2 2 0 0 1 6.5 4.5Z',
        true,
      ),
    ],
  },
  {
    name: 'globe',
    label: '国际化语言',
    category: 'communication',
    keywords: ['globe', 'i18n', 'locale', 'language', 'world', '全球', '语言', '国际化'],
    nodes: [
      c(12, 12, 8.8, true),
      l(3.4, 12, 20.6, 12, true),
      p(
        'M12 3.2C14.6 5.8 15.8 8.8 15.8 12C15.8 15.2 14.6 18.2 12 20.8C9.4 18.2 8.2 15.2 8.2 12C8.2 8.8 9.4 5.8 12 3.2Z',
        false,
        true,
      ),
    ],
  },
  {
    name: 'calendar',
    label: '日程排期',
    category: 'communication',
    keywords: ['calendar', 'date', 'schedule', '日历', '日期', '排期'],
    nodes: [
      r(4, 5.5, 16, 14.5, 2, true),
      l(4, 10, 20, 10, true),
      l(8.5, 3.5, 8.5, 6.8),
      l(15.5, 3.5, 15.5, 6.8),
    ],
  },
  {
    name: 'clock',
    label: '时间与 SLA',
    category: 'communication',
    keywords: ['clock', 'time', 'sla', 'timeout', '时间', '时限'],
    nodes: [c(12, 12, 8.8, true), pl('12 7.2 12 12 15.5 14', true)],
  },
  {
    name: 'tag',
    label: '标签分类',
    category: 'communication',
    keywords: ['tag', 'label', 'price', '标签', '分类'],
    nodes: [
      p('M4 11.5V5.5A1.5 1.5 0 0 1 5.5 4H11.5L20 12.5L12.5 20Z', true),
      c(8.3, 8.3, 1.1, false, true),
    ],
  },
  {
    name: 'bookmark',
    label: '收藏书签',
    category: 'communication',
    keywords: ['bookmark', 'favorite', 'save', '收藏', '书签'],
    nodes: [p('M6.5 4.5A1.5 1.5 0 0 1 8 3H16A1.5 1.5 0 0 1 17.5 4.5V20.5L12 16.5L6.5 20.5Z', true)],
  },
  {
    name: 'shopping-bag',
    label: '商品购物袋',
    category: 'communication',
    keywords: ['shop', 'bag', 'cart', 'commerce', '商城', '购物'],
    nodes: [
      p('M5.5 8.5H18.5L19.5 19.2A1.5 1.5 0 0 1 18 20.8H6A1.5 1.5 0 0 1 4.5 19.2Z', true),
      p('M9 8.5V6.8A3 3 0 0 1 15 6.8V8.5'),
    ],
  },
  {
    name: 'credit-card',
    label: '支付结算卡',
    category: 'communication',
    keywords: ['payment', 'card', 'billing', '支付', '账单'],
    nodes: [r(3, 5.5, 18, 13, 2.2, true), l(3, 10, 21, 10, true), l(7, 14.8, 11.5, 14.8, true)],
  },
  {
    name: 'receipt',
    label: '采购订单票据',
    category: 'communication',
    keywords: ['receipt', 'invoice', 'order', '订单', '发票', '采购'],
    nodes: [
      p('M6 3.5H18V20.5L15.5 18.8L13.2 20.5L10.8 18.8L8.5 20.5L6 18.8Z', true),
      l(9, 8.5, 15, 8.5, true),
      l(9, 12.2, 15, 12.2, true),
      l(9, 15.5, 12.5, 15.5, true),
    ],
  },

  // ======================== 8. Media & Devices (12) ========================
  {
    name: 'play',
    label: '播放运行',
    category: 'media',
    keywords: ['play', 'run', 'start', 'video', '播放', '运行'],
    nodes: [pg('7 5 19 12 7 19', true)],
  },
  {
    name: 'pause',
    label: '暂停',
    category: 'media',
    keywords: ['pause', 'hold', 'stop', '暂停'],
    nodes: [r(6.5, 5, 3.8, 14, 1, true), r(13.7, 5, 3.8, 14, 1, true)],
  },
  {
    name: 'volume',
    label: '音量朗读',
    category: 'media',
    keywords: ['volume', 'audio', 'sound', 'speech', '音量', '语音'],
    nodes: [
      pg('4 9.5 8.5 9.5 13.5 5.5 13.5 18.5 8.5 14.5 4 14.5', true),
      p('M16.5 9.2A4.2 4.2 0 0 1 16.5 14.8'),
      p('M18.8 6.8A7.5 7.5 0 0 1 18.8 17.2'),
    ],
  },
  {
    name: 'volume-mute',
    label: '静音',
    category: 'media',
    keywords: ['mute', 'silent', 'audio', '静音'],
    nodes: [
      pg('4 9.5 8.5 9.5 13.5 5.5 13.5 18.5 8.5 14.5 4 14.5', true),
      l(16.5, 9.5, 20.5, 14.5),
      l(20.5, 9.5, 16.5, 14.5),
    ],
  },
  {
    name: 'camera',
    label: '相机拍摄',
    category: 'media',
    keywords: ['camera', 'photo', 'capture', '相机', '拍照'],
    nodes: [
      p(
        'M4 8A1.8 1.8 0 0 1 5.8 6.2H8.2L9.6 4.2H14.4L15.8 6.2H18.2A1.8 1.8 0 0 1 20 8V17.5A1.8 1.8 0 0 1 18.2 19.3H5.8A1.8 1.8 0 0 1 4 17.5Z',
        true,
      ),
      c(12, 12.6, 3.2, false, true),
    ],
  },
  {
    name: 'image',
    label: '图像画廊',
    category: 'media',
    keywords: ['image', 'picture', 'crop', '图片', '图像'],
    nodes: [
      r(3.5, 4.5, 17, 15, 2.2, true),
      c(8.5, 9.2, 1.4, false, true),
      pl('4.5 17.2 9.5 12.2 13.2 15.8 16 13 20 17', true),
    ],
  },
  {
    name: 'video',
    label: '视频录屏',
    category: 'media',
    keywords: ['video', 'record', 'pip', '录屏', '视频'],
    nodes: [r(3.5, 6.2, 12.5, 11.6, 2, true), pg('16 10 20.5 7.2 20.5 16.8 16 14', true)],
  },
  {
    name: 'mic',
    label: '语音麦克风',
    category: 'media',
    keywords: ['mic', 'voice', 'speech', '麦克风', '语音'],
    nodes: [
      r(9, 3.5, 6, 10.2, 3, true),
      p('M6 11.5A6 6 0 0 0 18 11.5'),
      l(12, 17.5, 12, 20.5),
      l(8.8, 20.5, 15.2, 20.5),
    ],
  },
  {
    name: 'monitor',
    label: '桌面显示器',
    category: 'media',
    keywords: ['monitor', 'desktop', 'screen', '桌面', '电脑'],
    nodes: [r(3, 4.2, 18, 12.2, 2, true), l(8.5, 20, 15.5, 20), l(12, 16.4, 12, 20)],
  },
  {
    name: 'smartphone',
    label: '移动手机端',
    category: 'media',
    keywords: ['mobile', 'phone', 'responsive', '手机', '移动端'],
    nodes: [r(6.5, 3, 11, 18, 2.2, true), l(10.5, 17.6, 13.5, 17.6, true)],
  },
  {
    name: 'wifi',
    label: '无线网络状态',
    category: 'media',
    keywords: ['wifi', 'network', 'online', '网络', '信号'],
    nodes: [
      p('M3.8 9.2A12.5 12.5 0 0 1 20.2 9.2'),
      p('M6.8 12.6A8.2 8.2 0 0 1 17.2 12.6'),
      p('M9.8 16A4 4 0 0 1 14.2 16'),
      c(12, 19, 0.9, false),
    ],
  },
  {
    name: 'bluetooth',
    label: '蓝牙硬件桥',
    category: 'media',
    keywords: ['bluetooth', 'hardware', 'iot', '蓝牙', '外设'],
    nodes: [pl('7.5 7.5 16.5 16 12 20 12 4 16.5 8 7.5 16.5')],
  },

  // ======================== 9. Theme, Color & Motion (12) ========================
  {
    name: 'sun',
    label: '亮色模式',
    category: 'theme',
    keywords: ['sun', 'light', 'day', '亮色', '白天', '太阳'],
    nodes: [
      c(12, 12, 4.2, true),
      l(12, 3, 12, 5.2),
      l(12, 18.8, 12, 21),
      l(3, 12, 5.2, 12),
      l(18.8, 12, 21, 12),
      l(5.6, 5.6, 7.2, 7.2),
      l(16.8, 16.8, 18.4, 18.4),
      l(18.4, 5.6, 16.8, 7.2),
      l(7.2, 16.8, 5.6, 18.4),
    ],
  },
  {
    name: 'moon',
    label: '深色极光模式',
    category: 'theme',
    keywords: ['moon', 'dark', 'night', '深色', '暗黑', '月亮'],
    nodes: [p('M19.2 14.4A7.6 7.6 0 0 1 9.6 4.8A8 8 0 1 0 19.2 14.4Z', true)],
  },
  {
    name: 'palette',
    label: 'OKLCH 调色盘',
    category: 'theme',
    keywords: ['palette', 'theme', 'color', 'oklch', '主题', '调色盘'],
    nodes: [
      p(
        'M12 3.2A8.8 8.8 0 1 0 12 20.8C13.6 20.8 14.2 19.6 13.8 18.5C13.5 17.7 14.1 16.8 15 16.8H17A3.8 3.8 0 0 0 20.8 13C20.8 7.5 16.8 3.2 12 3.2Z',
        true,
      ),
      c(8, 10, 0.9, false, true),
      c(11.5, 7.6, 0.9, false, true),
      c(15.5, 9.5, 0.9, false, true),
    ],
  },
  {
    name: 'pipette',
    label: '屏幕吸管取色',
    category: 'theme',
    keywords: ['eyedropper', 'pipette', 'color-picker', '吸色', '取色器'],
    nodes: [
      p('M15.8 4.4A2.2 2.2 0 0 1 19 7.6L16.5 10.1L13.9 7.5Z', true),
      l(12.2, 5.8, 18.2, 11.8),
      p('M14.2 9.8L7.6 16.4L5 19L5.8 16.2L12.4 9.6'),
    ],
  },
  {
    name: 'droplet',
    label: '材质玻璃拟态',
    category: 'theme',
    keywords: ['droplet', 'glass', 'surface', 'opacity', '材质', '水滴'],
    nodes: [p('M12 3.5C12 3.5 6 10 6 14.2A6 6 0 1 0 18 14.2C18 10 12 3.5 12 3.5Z', true)],
  },
  {
    name: 'contrast',
    label: '对比度校准',
    category: 'theme',
    keywords: ['contrast', 'wcag', 'a11y', '对比度', '无障碍'],
    nodes: [c(12, 12, 8.8, false), p('M12 3.2A8.8 8.8 0 0 1 12 20.8Z', true)],
  },
  {
    name: 'wand',
    label: '智能魔杖',
    category: 'theme',
    keywords: ['wand', 'magic', 'auto', 'clean', '魔杖', '一键优化'],
    nodes: [
      l(4.5, 19.5, 16, 8),
      l(14.5, 6.5, 17.5, 9.5),
      l(15, 3.5, 15, 5.2),
      l(19.5, 5, 18.2, 6.2),
      l(20.5, 9, 18.8, 9),
    ],
  },
  {
    name: 'zap',
    label: '极速性能',
    category: 'theme',
    keywords: ['zap', 'fast', 'performance', 'instant', '闪电', '性能'],
    nodes: [pg('13 3 5.5 13 11.5 13 10.5 21 18.5 11 12.5 11', true)],
  },
  {
    name: 'activity',
    label: '实时遥测脉冲',
    category: 'theme',
    keywords: ['activity', 'telemetry', 'pulse', 'monitor', '遥测', '监控'],
    nodes: [pl('3 12 7 12 9.5 5.5 14 18.5 16.8 12 21 12')],
  },
  {
    name: 'gauge',
    label: '性能仪表盘',
    category: 'theme',
    keywords: ['gauge', 'speed', 'fps', 'benchmark', '仪表盘', '性能'],
    nodes: [
      p('M4.5 17.5A8.5 8.5 0 1 1 19.5 17.5', true),
      l(12, 14, 16, 9.5, true),
      c(12, 14, 1.4, false, true),
    ],
  },
  {
    name: 'rocket',
    label: '发布部署',
    category: 'theme',
    keywords: ['rocket', 'deploy', 'launch', 'release', '发布', '上线'],
    nodes: [
      p(
        'M14.5 4.2C17.5 4 19.5 4.5 19.8 4.8C20 5.2 20.5 7.2 20.3 10.2C19.8 12.5 17.2 15.2 14.5 16.8L7.2 9.5C8.8 6.8 11.5 4.4 14.5 4.2Z',
        true,
      ),
      p('M7.2 9.5L4.5 10.5L6.5 13.5'),
      p('M14.5 16.8L13.5 19.5L10.5 17.5'),
      c(15.2, 8.8, 1.3, false, true),
      p('M5 19C5.5 17 6.8 15.8 8.5 15.5'),
    ],
  },
  {
    name: 'box',
    label: '组件包与图标',
    category: 'theme',
    keywords: ['box', 'package', 'npm', 'cube', '组件', '安装包'],
    nodes: [
      pg('12 3.2 20 7.6 20 16.4 12 20.8 4 16.4 4 7.6', true),
      pl('4 7.6 12 12 20 7.6', true),
      l(12, 12, 12, 20.8, true),
    ],
  },

  // ======================== 10. Enterprise Workflow & Governance (8) ========================
  {
    name: 'workflow',
    label: '多分支审批流',
    category: 'enterprise',
    keywords: ['workflow', 'approval', 'dag', 'flow', '审批流', '工作流'],
    nodes: [
      r(3.5, 4, 5.5, 5.5, 1.3, true),
      r(15, 4, 5.5, 5.5, 1.3, true),
      r(15, 14.5, 5.5, 5.5, 1.3, true),
      l(9, 6.8, 15, 6.8),
      p('M6.2 9.5V17.2H15'),
    ],
  },
  {
    name: 'history',
    label: '审计快照回滚',
    category: 'enterprise',
    keywords: ['history', 'audit', 'rollback', 'snapshot', '历史', '审计', '回滚'],
    nodes: [
      p('M4.5 12A7.5 7.5 0 1 0 6.8 6.6'),
      pl('4 4.5 4.2 8.2 7.8 8'),
      pl('12 8 12 12.2 15 13.8'),
    ],
  },
  {
    name: 'stamp',
    label: '合规签章',
    category: 'enterprise',
    keywords: ['stamp', 'approve', 'sign', '签章', '审批通过'],
    nodes: [
      p('M9.5 12V8.8A2.5 2.5 0 1 1 14.5 8.8V12'),
      r(4.5, 12, 15, 4.5, 1.5, true),
      l(5, 19.5, 19, 19.5),
    ],
  },
  {
    name: 'scale',
    label: '规则策略均衡',
    category: 'enterprise',
    keywords: ['scale', 'governance', 'policy', 'rbac', '治理', '策略', '规则'],
    nodes: [
      l(12, 4, 12, 19.5),
      l(7.5, 19.5, 16.5, 19.5),
      l(5, 7.5, 19, 7.5),
      p('M3.8 13.5L6.5 7.5L9.2 13.5A2.8 2.8 0 0 1 3.8 13.5Z', true),
      p('M14.8 13.5L17.5 7.5L20.2 13.5A2.8 2.8 0 0 1 14.8 13.5Z', true),
    ],
  },
  {
    name: 'file-spreadsheet',
    label: 'CSV 报表导入',
    category: 'enterprise',
    keywords: ['csv', 'excel', 'spreadsheet', 'import', '报表', '导入'],
    nodes: [
      p(
        'M6 3.5H14L18.5 8V19.5A1.5 1.5 0 0 1 17 21H7A1.5 1.5 0 0 1 5.5 19.5V5A1.5 1.5 0 0 1 7 3.5Z',
        true,
      ),
      l(8.5, 12, 15.5, 12, true),
      l(8.5, 15.5, 15.5, 15.5, true),
      l(12, 10.2, 12, 17.5, true),
    ],
  },
  {
    name: 'scan',
    label: '扫码识别',
    category: 'enterprise',
    keywords: ['scan', 'barcode', 'detect', '扫码', '识别'],
    nodes: [
      pl('4 8.5 4 4.5 8 4.5'),
      pl('16 4.5 20 4.5 20 8.5'),
      pl('20 15.5 20 19.5 16 19.5'),
      pl('8 19.5 4 19.5 4 15.5'),
      l(6.5, 12, 17.5, 12),
    ],
  },
  {
    name: 'qr-code',
    label: '二维码',
    category: 'enterprise',
    keywords: ['qr', 'code', 'mobile', '二维码'],
    nodes: [
      r(4, 4, 6, 6, 1, true),
      r(14, 4, 6, 6, 1, true),
      r(4, 14, 6, 6, 1, true),
      l(14.5, 14.5, 14.5, 16.5),
      l(14.5, 19.5, 19.5, 19.5),
      l(19.5, 14.5, 19.5, 17),
    ],
  },
  {
    name: 'webhook',
    label: '事件钩子 MCP',
    category: 'enterprise',
    keywords: ['webhook', 'mcp', 'event', 'api', '钩子', '协议'],
    nodes: [
      c(12, 6.2, 2.6, true),
      c(6.5, 16.8, 2.6, true),
      c(17.5, 16.8, 2.6, true),
      l(10.6, 8.5, 7.8, 14.4),
      l(13.4, 8.5, 16.2, 14.4),
      l(9.2, 16.8, 14.8, 16.8),
    ],
  },
] as const satisfies ReadonlyArray<IconDefinition>;

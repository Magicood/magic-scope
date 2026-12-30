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
 * 原创极光几何图标集 Part A（1~5 类：导航与方向 16 / 操作与编辑 18 / 状态与反馈 12 / 用户与安全 12 / 布局与数据 12，共 70 枚）。
 * 所有坐标均手算于 24×24 光学网格（2..22 安全区）。
 */
export const ICONS_PART_A = [
  // ======================== 1. Navigation (16) ========================
  {
    name: 'arrow-up',
    label: '向上箭头',
    category: 'navigation',
    keywords: ['arrow', 'up', 'top', '北', '上', '箭头'],
    nodes: [l(12, 19, 12, 5), pl('6 11 12 5 18 11')],
  },
  {
    name: 'arrow-down',
    label: '向下箭头',
    category: 'navigation',
    keywords: ['arrow', 'down', 'bottom', '南', '下', '箭头'],
    nodes: [l(12, 5, 12, 19), pl('6 13 12 19 18 13')],
  },
  {
    name: 'arrow-left',
    label: '向左箭头',
    category: 'navigation',
    keywords: ['arrow', 'left', 'back', '返回', '左', '箭头'],
    nodes: [l(19, 12, 5, 12), pl('11 6 5 12 11 18')],
  },
  {
    name: 'arrow-right',
    label: '向右箭头',
    category: 'navigation',
    keywords: ['arrow', 'right', 'next', 'forward', '前进', '右', '箭头'],
    nodes: [l(5, 12, 19, 12), pl('13 6 19 12 13 18')],
  },
  {
    name: 'arrow-up-right',
    label: '右上跳转',
    category: 'navigation',
    keywords: ['arrow', 'diagonal', 'link', '跳转', '外链'],
    nodes: [l(7, 17, 17, 7), pl('9 7 17 7 17 15')],
  },
  {
    name: 'chevron-up',
    label: '向上折叠',
    category: 'navigation',
    keywords: ['chevron', 'up', 'collapse', '收起', '上'],
    nodes: [pl('6 15 12 9 18 15')],
  },
  {
    name: 'chevron-down',
    label: '向下展开',
    category: 'navigation',
    keywords: ['chevron', 'down', 'expand', 'dropdown', '下拉', '展开'],
    nodes: [pl('6 9 12 15 18 9')],
  },
  {
    name: 'chevron-left',
    label: '向左翻页',
    category: 'navigation',
    keywords: ['chevron', 'left', 'prev', '上一页', '左'],
    nodes: [pl('15 6 9 12 15 18')],
  },
  {
    name: 'chevron-right',
    label: '向右翻页',
    category: 'navigation',
    keywords: ['chevron', 'right', 'next', '下一页', '右'],
    nodes: [pl('9 6 15 12 9 18')],
  },
  {
    name: 'chevrons-left',
    label: '双左快退',
    category: 'navigation',
    keywords: ['chevrons', 'first', 'rewind', '首页', '双左'],
    nodes: [pl('11 7 6 12 11 17'), pl('17 7 12 12 17 17')],
  },
  {
    name: 'chevrons-right',
    label: '双右快进',
    category: 'navigation',
    keywords: ['chevrons', 'last', 'fast', '末页', '双右'],
    nodes: [pl('7 7 12 12 7 17'), pl('13 7 18 12 13 17')],
  },
  {
    name: 'home',
    label: '首页',
    category: 'navigation',
    keywords: ['home', 'house', 'dashboard', '首页', '工作台'],
    nodes: [
      p('M4 10.5L12 4L20 10.5V19.5A1.5 1.5 0 0 1 18.5 21H5.5A1.5 1.5 0 0 1 4 19.5Z', true),
      p('M9.5 21V14.5H14.5V21', false, true),
    ],
  },
  {
    name: 'menu',
    label: '菜单',
    category: 'navigation',
    keywords: ['menu', 'hamburger', 'drawer', '导航', '菜单'],
    nodes: [l(4, 6.5, 20, 6.5), l(4, 12, 20, 12), l(4, 17.5, 20, 17.5)],
  },
  {
    name: 'sidebar',
    label: '侧边栏',
    category: 'navigation',
    keywords: ['sidebar', 'panel', 'drawer', '侧栏', '面板'],
    nodes: [r(3, 4, 18, 16, 2.5, true), l(9.5, 4, 9.5, 20, true)],
  },
  {
    name: 'external-link',
    label: '外部链接',
    category: 'navigation',
    keywords: ['external', 'open', 'new-tab', '外链', '新窗口'],
    nodes: [
      p('M14 4H20V10'),
      l(11, 13, 20, 4),
      p('M18 14V18.5A1.5 1.5 0 0 1 16.5 20H5.5A1.5 1.5 0 0 1 4 18.5V7.5A1.5 1.5 0 0 1 5.5 6H10'),
    ],
  },
  {
    name: 'compass',
    label: '探索指南',
    category: 'navigation',
    keywords: ['compass', 'explore', 'discover', '指南针', '发现'],
    nodes: [c(12, 12, 9, true), pg('15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5', false, true)],
  },

  // ======================== 2. Actions (18) ========================
  {
    name: 'plus',
    label: '新增',
    category: 'actions',
    keywords: ['plus', 'add', 'create', 'new', '新增', '添加'],
    nodes: [l(12, 5, 12, 19), l(5, 12, 19, 12)],
  },
  {
    name: 'minus',
    label: '减少',
    category: 'actions',
    keywords: ['minus', 'subtract', 'remove', '减少', '横杠'],
    nodes: [l(5, 12, 19, 12)],
  },
  {
    name: 'close',
    label: '关闭',
    category: 'actions',
    keywords: ['close', 'x', 'cancel', 'dismiss', '关闭', '取消'],
    nodes: [l(6, 6, 18, 18), l(18, 6, 6, 18)],
  },
  {
    name: 'check',
    label: '勾选确认',
    category: 'actions',
    keywords: ['check', 'done', 'ok', 'confirm', '勾选', '完成'],
    nodes: [pl('5 12.5 9.8 17.3 19.2 7')],
  },
  {
    name: 'search',
    label: '搜索',
    category: 'actions',
    keywords: ['search', 'find', 'query', '搜索', '查找', '筛选'],
    nodes: [c(10.8, 10.8, 6.8, true), l(16, 16, 20.5, 20.5)],
  },
  {
    name: 'filter',
    label: '筛选漏斗',
    category: 'actions',
    keywords: ['filter', 'funnel', 'refine', '筛选', '过滤'],
    nodes: [pg('3.5 5 20.5 5 14 12.5 14 19 10 17 10 12.5', true)],
  },
  {
    name: 'sliders',
    label: '参数调节',
    category: 'actions',
    keywords: ['sliders', 'tune', 'settings', '调节', '配置'],
    nodes: [
      l(4, 7, 20, 7),
      l(4, 12, 20, 12),
      l(4, 17, 20, 17),
      c(9, 7, 2, true),
      c(15, 12, 2, true),
      c(10, 17, 2, true),
    ],
  },
  {
    name: 'edit',
    label: '编辑',
    category: 'actions',
    keywords: ['edit', 'pencil', 'write', 'modify', '编辑', '修改'],
    nodes: [p('M15.5 4.5L19.5 8.5L9 19H5V15Z', true), l(13, 7, 17, 11, true)],
  },
  {
    name: 'trash',
    label: '删除',
    category: 'actions',
    keywords: ['trash', 'delete', 'remove', 'bin', '删除', '清空'],
    nodes: [
      l(4, 6.5, 20, 6.5),
      p('M9 6.5V4.5A1 1 0 0 1 10 3.5H14A1 1 0 0 1 15 4.5V6.5'),
      p('M6.5 6.5L7.5 19.2A1.5 1.5 0 0 0 9 20.5H15A1.5 1.5 0 0 0 16.5 19.2L17.5 6.5Z', true),
      l(10, 10.5, 10, 16.5, true),
      l(14, 10.5, 14, 16.5, true),
    ],
  },
  {
    name: 'copy',
    label: '复制',
    category: 'actions',
    keywords: ['copy', 'duplicate', 'clone', '复制', '克隆'],
    nodes: [
      r(9, 9, 11, 11, 2, true),
      p('M6 15H5A1.5 1.5 0 0 1 3.5 13.5V5A1.5 1.5 0 0 1 5 3.5H13.5A1.5 1.5 0 0 1 15 5V6'),
    ],
  },
  {
    name: 'clipboard-check',
    label: '已复制剪贴板',
    category: 'actions',
    keywords: ['clipboard', 'copied', 'paste', '剪贴板', '已复制'],
    nodes: [
      r(8.5, 3, 7, 3.5, 1.2),
      p(
        'M8.5 4.8H6A1.5 1.5 0 0 0 4.5 6.3V19.5A1.5 1.5 0 0 0 6 21H18A1.5 1.5 0 0 0 19.5 19.5V6.3A1.5 1.5 0 0 0 18 4.8H15.5',
        true,
      ),
      pl('9 13.2 11.2 15.4 15.4 11', true),
    ],
  },
  {
    name: 'download',
    label: '下载导出',
    category: 'actions',
    keywords: ['download', 'export', 'save', '下载', '导出'],
    nodes: [
      l(12, 4, 12, 15),
      pl('7.5 11 12 15.5 16.5 11'),
      p('M4.5 16.5V18.5A1.5 1.5 0 0 0 6 20H18A1.5 1.5 0 0 0 19.5 18.5V16.5'),
    ],
  },
  {
    name: 'upload',
    label: '上传导入',
    category: 'actions',
    keywords: ['upload', 'import', 'cloud', '上传', '导入'],
    nodes: [
      l(12, 15.5, 12, 4.5),
      pl('7.5 9 12 4.5 16.5 9'),
      p('M4.5 16.5V18.5A1.5 1.5 0 0 0 6 20H18A1.5 1.5 0 0 0 19.5 18.5V16.5'),
    ],
  },
  {
    name: 'share',
    label: '分享协作',
    category: 'actions',
    keywords: ['share', 'network', 'forward', '分享', '转发'],
    nodes: [
      c(17.5, 5.5, 2.5, true),
      c(6.5, 12, 2.5, true),
      c(17.5, 18.5, 2.5, true),
      l(8.7, 10.7, 15.3, 6.8),
      l(8.7, 13.3, 15.3, 17.2),
    ],
  },
  {
    name: 'refresh',
    label: '刷新同步',
    category: 'actions',
    keywords: ['refresh', 'sync', 'reload', '刷新', '同步'],
    nodes: [p('M19.5 12A7.5 7.5 0 1 1 17.2 6.6'), pl('19.5 4.2 19.5 8.5 15.2 8.5')],
  },
  {
    name: 'undo',
    label: '撤销',
    category: 'actions',
    keywords: ['undo', 'revert', 'back', '撤销', '回退'],
    nodes: [pl('8 6 4 10 8 14'), p('M4 10H14A5.5 5.5 0 0 1 14 21H10')],
  },
  {
    name: 'redo',
    label: '重做',
    category: 'actions',
    keywords: ['redo', 'repeat', 'forward', '重做', '恢复'],
    nodes: [pl('16 6 20 10 16 14'), p('M20 10H10A5.5 5.5 0 0 0 10 21H14')],
  },
  {
    name: 'save',
    label: '保存',
    category: 'actions',
    keywords: ['save', 'floppy', 'draft', '保存', '暂存'],
    nodes: [
      p(
        'M5 4H16.5L20 7.5V19A1.5 1.5 0 0 1 18.5 20.5H5.5A1.5 1.5 0 0 1 4 19V5.5A1.5 1.5 0 0 1 5.5 4Z',
        true,
      ),
      r(8, 13.5, 8, 7, 1, false, true),
      p('M8 4V9H15V4', false, true),
    ],
  },

  // ======================== 3. Status (12) ========================
  {
    name: 'info',
    label: '信息提示',
    category: 'status',
    keywords: ['info', 'about', 'tip', '信息', '提示'],
    nodes: [c(12, 12, 9, true), l(12, 11, 12, 16, true), c(12, 8, 0.7, false, true)],
  },
  {
    name: 'check-circle',
    label: '成功通过',
    category: 'status',
    keywords: ['success', 'check', 'verified', 'pass', '成功', '通过'],
    nodes: [c(12, 12, 9, true), pl('8.2 12.4 10.8 15 15.8 9.4', true)],
  },
  {
    name: 'alert-triangle',
    label: '风险告警',
    category: 'status',
    keywords: ['warning', 'alert', 'caution', '警告', '告警'],
    nodes: [
      p('M12 3.8L20.8 19.2A1.2 1.2 0 0 1 19.7 21H4.3A1.2 1.2 0 0 1 3.2 19.2Z', true),
      l(12, 9.5, 12, 14, true),
      c(12, 17.2, 0.7, false, true),
    ],
  },
  {
    name: 'alert-circle',
    label: '错误异常',
    category: 'status',
    keywords: ['error', 'danger', 'issue', '错误', '异常'],
    nodes: [c(12, 12, 9, true), l(12, 8, 12, 13, true), c(12, 16.3, 0.7, false, true)],
  },
  {
    name: 'help-circle',
    label: '帮助文档',
    category: 'status',
    keywords: ['help', 'question', 'faq', '帮助', '说明'],
    nodes: [
      c(12, 12, 9, true),
      p('M9.4 9.5A2.8 2.8 0 0 1 14.8 10.4C14.8 12.2 12 12.7 12 14.3', false, true),
      c(12, 17, 0.7, false, true),
    ],
  },
  {
    name: 'bell',
    label: '消息通知',
    category: 'status',
    keywords: ['bell', 'notification', 'alarm', '通知', '铃铛'],
    nodes: [
      p('M6 15.5V10.5A6 6 0 1 1 18 10.5V15.5L20 18H4Z', true),
      p('M9.8 18A2.2 2.2 0 0 0 14.2 18'),
    ],
  },
  {
    name: 'bell-off',
    label: '免打扰',
    category: 'status',
    keywords: ['bell', 'mute', 'dnd', 'silent', '免打扰', '静音'],
    nodes: [
      p('M6.5 11A5.5 5.5 0 0 1 17.5 10.5V13.5'),
      p('M5 17.5H16.5'),
      p('M9.8 17.5A2.2 2.2 0 0 0 14.2 17.5'),
      l(4, 4, 20, 20),
    ],
  },
  {
    name: 'loader',
    label: '加载中',
    category: 'status',
    keywords: ['loader', 'spinner', 'loading', '加载', '等待'],
    nodes: [
      l(12, 3, 12, 6.5),
      l(12, 17.5, 12, 21),
      l(3, 12, 6.5, 12),
      l(17.5, 12, 21, 12),
      l(5.6, 5.6, 8.1, 8.1),
      l(15.9, 15.9, 18.4, 18.4),
      l(18.4, 5.6, 15.9, 8.1),
      l(8.1, 15.9, 5.6, 18.4),
    ],
  },
  {
    name: 'sparkles',
    label: 'AI 极光星芒',
    category: 'status',
    keywords: ['ai', 'sparkles', 'magic', 'aurora', '智能', '极光', '魔法'],
    nodes: [
      p('M12 3L14.2 9.2L20.5 11.4L14.2 13.6L12 19.8L9.8 13.6L3.5 11.4L9.8 9.2Z', true),
      p('M18.5 3.5L19.3 5.7L21.5 6.5L19.3 7.3L18.5 9.5L17.7 7.3L15.5 6.5L17.7 5.7Z', true),
    ],
  },
  {
    name: 'flame',
    label: '热门高优',
    category: 'status',
    keywords: ['flame', 'hot', 'fire', 'trending', '热门', '紧急'],
    nodes: [
      p(
        'M12.5 3.2C14.5 6.2 18.5 8.8 18.5 13.5A6.5 6.5 0 1 1 5.5 13.5C5.5 10.7 7.2 8.4 8.6 7C8.4 9 9.5 10.2 10.8 10.2C10.5 7.4 11.3 5 12.5 3.2Z',
        true,
      ),
    ],
  },
  {
    name: 'ban',
    label: '禁止禁用',
    category: 'status',
    keywords: ['ban', 'block', 'forbidden', 'disable', '禁止', '拦截'],
    nodes: [c(12, 12, 9, true), l(6.2, 6.2, 17.8, 17.8, true)],
  },
  {
    name: 'shield-check',
    label: '安全合规认证',
    category: 'status',
    keywords: ['shield', 'security', 'compliance', 'verified', '安全', '合规'],
    nodes: [
      p('M12 3.2L19.5 6.2V11.6C19.5 16.4 16.2 19.6 12 21C7.8 19.6 4.5 16.4 4.5 11.6V6.2Z', true),
      pl('8.8 12.2 11 14.4 15.6 9.8', true),
    ],
  },

  // ======================== 4. Users & Security (12) ========================
  {
    name: 'user',
    label: '用户',
    category: 'security',
    keywords: ['user', 'profile', 'account', '用户', '个人'],
    nodes: [
      c(12, 8, 3.8, true),
      p('M5 20C5.6 16.2 8.4 14.5 12 14.5C15.6 14.5 18.4 16.2 19 20', true),
    ],
  },
  {
    name: 'users',
    label: '团队成员',
    category: 'security',
    keywords: ['users', 'team', 'group', 'role', '团队', '成员', '角色'],
    nodes: [
      c(9.2, 8.5, 3.3, true),
      p('M3.5 19.5C4 16.2 6.3 14.8 9.2 14.8C12.1 14.8 14.4 16.2 14.9 19.5', true),
      c(16.5, 9.5, 2.5, true),
      p('M16.5 15.2C18.6 15.4 20.1 16.7 20.6 19.5'),
    ],
  },
  {
    name: 'user-plus',
    label: '邀请成员',
    category: 'security',
    keywords: ['user', 'invite', 'add', '邀请', '添加成员'],
    nodes: [
      c(9.5, 8.2, 3.5, true),
      p('M3.5 19.5C4.1 16 6.5 14.5 9.5 14.5C12.5 14.5 14.9 16 15.5 19.5', true),
      l(18.5, 8.5, 18.5, 13.5),
      l(16, 11, 21, 11),
    ],
  },
  {
    name: 'lock',
    label: '加密锁定',
    category: 'security',
    keywords: ['lock', 'private', 'encrypt', '安全', '锁定', '加密'],
    nodes: [
      r(5, 10.5, 14, 9.5, 2.2, true),
      p('M8 10.5V7.5A4 4 0 0 1 16 7.5V10.5'),
      c(12, 15.2, 1, false, true),
    ],
  },
  {
    name: 'unlock',
    label: '解锁开放',
    category: 'security',
    keywords: ['unlock', 'open', 'access', '解锁', '开放'],
    nodes: [
      r(5, 10.5, 14, 9.5, 2.2, true),
      p('M8 10.5V7.5A4 4 0 0 1 15.6 5.8'),
      c(12, 15.2, 1, false, true),
    ],
  },
  {
    name: 'key',
    label: 'API 密钥',
    category: 'security',
    keywords: ['key', 'token', 'secret', 'api', '密钥', '令牌'],
    nodes: [c(8, 12, 4.2, true), l(12.2, 12, 20.5, 12), l(17, 12, 17, 15.2), l(20, 12, 20, 14.5)],
  },
  {
    name: 'shield',
    label: '安全防护',
    category: 'security',
    keywords: ['shield', 'guard', 'waf', '防护', '护盾'],
    nodes: [
      p('M12 3.2L19.5 6.2V11.6C19.5 16.4 16.2 19.6 12 21C7.8 19.6 4.5 16.4 4.5 11.6V6.2Z', true),
    ],
  },
  {
    name: 'eye',
    label: '查看明文',
    category: 'security',
    keywords: ['eye', 'view', 'show', 'preview', '查看', '预览', '显示'],
    nodes: [
      p(
        'M2.8 12C4.8 7.8 8.1 5.8 12 5.8C15.9 5.8 19.2 7.8 21.2 12C19.2 16.2 15.9 18.2 12 18.2C8.1 18.2 4.8 16.2 2.8 12Z',
        true,
      ),
      c(12, 12, 2.8, false, true),
    ],
  },
  {
    name: 'eye-off',
    label: '脱敏隐藏',
    category: 'security',
    keywords: ['eye', 'hide', 'mask', 'secret', '隐藏', '脱敏'],
    nodes: [
      p('M4.5 8.5C3.8 9.5 3.2 10.7 2.8 12C4.8 16.2 8.1 18.2 12 18.2C13.7 18.2 15.2 17.8 16.6 17'),
      p('M9.2 6.2C10.1 5.9 11 5.8 12 5.8C15.9 5.8 19.2 7.8 21.2 12C20.5 13.4 19.6 14.6 18.6 15.5'),
      l(4, 4, 20, 20),
    ],
  },
  {
    name: 'fingerprint',
    label: '通行密钥生物识别',
    category: 'security',
    keywords: ['fingerprint', 'passkey', 'webauthn', 'biometric', '指纹', '生物认证'],
    nodes: [
      p('M7 11A5 5 0 0 1 17 11V14'),
      p('M10 11A2 2 0 0 1 14 11V16.5'),
      p('M4.5 13.5V11A7.5 7.5 0 0 1 19.5 11V15.5'),
      p('M12 11.5V19.5'),
      p('M7.5 16C7.5 18 8.3 19.4 9.5 20.4'),
    ],
  },
  {
    name: 'badge-check',
    label: '权威认证徽章',
    category: 'security',
    keywords: ['badge', 'verified', 'official', '认证', '徽章'],
    nodes: [
      p(
        'M12 3L14.5 4.8L17.6 4.9L18.7 7.8L21 9.8L20.1 12.8L21 15.8L18.7 17.8L17.6 20.7L14.5 20.8L12 22.5L9.5 20.8L6.4 20.7L5.3 17.8L3 15.8L3.9 12.8L3 9.8L5.3 7.8L6.4 4.9L9.5 4.8Z',
        true,
      ),
      pl('8.8 12.6 11 14.8 15.4 10.2', true),
    ],
  },
  {
    name: 'crown',
    label: '管理员权限',
    category: 'security',
    keywords: ['crown', 'admin', 'vip', 'pro', '管理员', '皇冠'],
    nodes: [
      pg('3.5 18 5 7.5 9.5 11.5 12 5.5 14.5 11.5 19 7.5 20.5 18', true),
      l(4.5, 20.5, 19.5, 20.5),
    ],
  },

  // ======================== 5. Layout & Data (12) ========================
  {
    name: 'grid',
    label: '网格视图',
    category: 'layout',
    keywords: ['grid', 'cards', 'gallery', '网格', '宫格'],
    nodes: [
      r(3.5, 3.5, 7, 7, 1.5, true),
      r(13.5, 3.5, 7, 7, 1.5, true),
      r(3.5, 13.5, 7, 7, 1.5, true),
      r(13.5, 13.5, 7, 7, 1.5, true),
    ],
  },
  {
    name: 'list',
    label: '列表视图',
    category: 'layout',
    keywords: ['list', 'rows', 'items', '列表', '条目'],
    nodes: [
      c(5, 7, 1, false),
      l(9, 7, 20, 7),
      c(5, 12, 1, false),
      l(9, 12, 20, 12),
      c(5, 17, 1, false),
      l(9, 17, 20, 17),
    ],
  },
  {
    name: 'table',
    label: '数据表格',
    category: 'layout',
    keywords: ['table', 'datagrid', 'sheet', '表格', '矩阵'],
    nodes: [
      r(3.5, 4.5, 17, 15, 2, true),
      l(3.5, 9.5, 20.5, 9.5, true),
      l(3.5, 14.5, 20.5, 14.5, true),
      l(9.5, 9.5, 9.5, 19.5, true),
    ],
  },
  {
    name: 'columns',
    label: '分栏布局',
    category: 'layout',
    keywords: ['columns', 'split', 'workbench', '分栏', '分屏'],
    nodes: [r(3.5, 4.5, 17, 15, 2, true), l(12, 4.5, 12, 19.5, true)],
  },
  {
    name: 'kanban',
    label: '敏捷看板',
    category: 'layout',
    keywords: ['kanban', 'board', 'sprint', '看板', '泳道'],
    nodes: [
      r(3.5, 4, 4.5, 14, 1.2, true),
      r(9.75, 4, 4.5, 9.5, 1.2, true),
      r(16, 4, 4.5, 16, 1.2, true),
    ],
  },
  {
    name: 'layers',
    label: '层级堆叠',
    category: 'layout',
    keywords: ['layers', 'stack', 'tokens', '层级', '图层'],
    nodes: [
      pg('12 3.5 21 8 12 12.5 3 8', true),
      pl('3 12.5 12 17 21 12.5'),
      pl('3 16.5 12 21 21 16.5'),
    ],
  },
  {
    name: 'layout',
    label: '工作区布局',
    category: 'layout',
    keywords: ['layout', 'dashboard', 'workspace', '布局', '工作区'],
    nodes: [r(3.5, 4, 17, 16, 2, true), l(3.5, 9.5, 20.5, 9.5, true), l(9.5, 9.5, 9.5, 20, true)],
  },
  {
    name: 'maximize',
    label: '全屏放大',
    category: 'layout',
    keywords: ['maximize', 'fullscreen', 'expand', '全屏', '最大化'],
    nodes: [pl('15 4 20 4 20 9'), pl('9 20 4 20 4 15'), l(20, 4, 14, 10), l(4, 20, 10, 14)],
  },
  {
    name: 'minimize',
    label: '还原缩小',
    category: 'layout',
    keywords: ['minimize', 'shrink', 'collapse', '缩小', '还原'],
    nodes: [pl('14 10 14 5 19 10'), pl('10 14 10 19 5 14'), l(14, 10, 20, 4), l(10, 14, 4, 20)],
  },
  {
    name: 'bar-chart',
    label: '柱状统计图',
    category: 'layout',
    keywords: ['chart', 'bar', 'analytics', 'metrics', '柱状图', '统计'],
    nodes: [
      l(3.5, 20, 20.5, 20),
      r(5.5, 12, 3.2, 8, 0.8, true),
      r(10.4, 7, 3.2, 13, 0.8, true),
      r(15.3, 4.5, 3.2, 15.5, 0.8, true),
    ],
  },
  {
    name: 'pie-chart',
    label: '占比饼图',
    category: 'layout',
    keywords: ['pie', 'chart', 'ratio', 'quota', '饼图', '占比'],
    nodes: [
      p('M12 12V3.2A8.8 8.8 0 1 0 20.8 12Z', true),
      p('M14.5 3.6A8.8 8.8 0 0 1 20.4 9.5H14.5Z', true),
    ],
  },
  {
    name: 'trending-up',
    label: '趋势增长',
    category: 'layout',
    keywords: ['trend', 'growth', 'kpi', 'up', '趋势', '增长'],
    nodes: [pl('3.5 17 9.5 11 13.5 15 20.5 7.5'), pl('15.5 7.5 20.5 7.5 20.5 12.5')],
  },
] as const satisfies ReadonlyArray<IconDefinition>;

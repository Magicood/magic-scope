/**
 * `@magic-scope/icons` —— 100% 纯自研极光几何图标内核类型与纯 SVG / Sprite 渲染引擎。
 * 统一采用 24×24 光学网格（安全区 2..22，线端 round，默认 1.75px 极光光学线宽），
 * 原生支持 outline / duotone / solid 三种风格、语义色调与业务自定义图标注册。
 */

export type IconCategory =
  | 'navigation'
  | 'actions'
  | 'status'
  | 'security'
  | 'layout'
  | 'dev'
  | 'communication'
  | 'media'
  | 'theme'
  | 'enterprise';

export type IconVariant = 'outline' | 'duotone' | 'solid';

export type IconTone =
  | 'inherit'
  | 'primary'
  | 'accent'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'muted';

export type IconFlip = 'none' | 'horizontal' | 'vertical' | 'both';

export interface IconCategoryMeta {
  readonly id: IconCategory;
  readonly label: string;
  readonly enLabel: string;
}

export const ICON_CATEGORIES: ReadonlyArray<IconCategoryMeta> = [
  { id: 'navigation', label: '导航与方向', enLabel: 'Navigation' },
  { id: 'actions', label: '操作与编辑', enLabel: 'Actions' },
  { id: 'status', label: '状态与反馈', enLabel: 'Status' },
  { id: 'security', label: '用户与安全', enLabel: 'Security' },
  { id: 'layout', label: '布局与数据', enLabel: 'Layout & Data' },
  { id: 'dev', label: '文件与研发', enLabel: 'Files & Dev' },
  { id: 'communication', label: '通信与商业', enLabel: 'Communication' },
  { id: 'media', label: '媒体与硬件', enLabel: 'Media & Devices' },
  { id: 'theme', label: '主题与动效', enLabel: 'Theme & Motion' },
  { id: 'enterprise', label: '企业与治理', enLabel: 'Enterprise' },
];

export type SvgPrimitiveTag = 'path' | 'circle' | 'rect' | 'line' | 'polyline' | 'polygon';

export interface SvgPrimitiveNode {
  readonly tag: SvgPrimitiveTag;
  readonly attrs: Readonly<Record<string, string | number>>;
  /**
   * 标记该几何体在 `duotone` / `solid` 风格下作为可着色面域。
   * 未标记的纯线段在三种风格下均保持清晰描边。
   */
  readonly fillable?: boolean;
}

export interface IconDefinition {
  readonly name: string;
  readonly label: string;
  readonly category: IconCategory;
  readonly keywords: ReadonlyArray<string>;
  readonly viewBox?: string;
  readonly nodes: ReadonlyArray<SvgPrimitiveNode>;
}

export interface IconRenderOptions {
  /** 像素尺寸或 CSS 长度，默认 20。 */
  size?: number | string | undefined;
  /** 视觉变体：outline（线条）/ duotone（双色通透底）/ solid（实心强调）。默认 outline。 */
  variant?: IconVariant | undefined;
  /** 描边宽度（24 视图坐标系），默认 1.75。 */
  strokeWidth?: number | undefined;
  /** 保持物理描边恒定（按 24/size 补偿缩放，适合大号展示图标）。 */
  absoluteStrokeWidth?: boolean | undefined;
  /** 语义色调，默认 inherit 跟随 currentColor。 */
  tone?: IconTone | undefined;
  /** 自定义颜色（覆盖 tone）。 */
  color?: string | undefined;
  /** duotone 填充层透明度，默认 0.16。 */
  duotoneOpacity?: number | undefined;
  /** 顺时针旋转角度（度）。 */
  rotate?: number | undefined;
  /** 镜像翻转。 */
  flip?: IconFlip | undefined;
  /** 持续旋转动画（适合加载/刷新图标）。 */
  spin?: boolean | undefined;
  /** 无障碍语义标签；传入时自动切换为 role="img"，否则 aria-hidden="true"。 */
  label?: string | undefined;
  /** 附加 CSS 类名。 */
  className?: string | undefined;
}

const TONE_COLOR_MAP: Record<IconTone, string | undefined> = {
  inherit: undefined,
  primary: 'var(--ms-color-primary, #7c3aed)',
  accent: 'var(--ms-color-accent, #06b6d4)',
  success: 'var(--ms-color-success, #10b981)',
  warning: 'var(--ms-color-warning, #f59e0b)',
  danger: 'var(--ms-color-danger, #ef4444)',
  info: 'var(--ms-color-info, #3b82f6)',
  muted: 'var(--ms-color-fg-muted, #64748b)',
};

/** 节点按风格展开为可直接渲染的纯 SVG 属性列表（供 React / Vue 3 / WC / SSR 字符串四端共享）。 */
export interface ResolvedSvgElement {
  readonly tag: SvgPrimitiveTag;
  readonly attrs: Record<string, string | number>;
}

export function resolveIconColor(tone?: IconTone, color?: string): string | undefined {
  if (color) return color;
  if (!tone || tone === 'inherit') return undefined;
  return TONE_COLOR_MAP[tone];
}

export function resolveStrokeWidth(
  strokeWidth = 1.75,
  size: number | string = 20,
  absoluteStrokeWidth = false,
): number {
  if (!absoluteStrokeWidth) return strokeWidth;
  const numeric = typeof size === 'number' ? size : Number.parseFloat(size);
  if (!Number.isFinite(numeric) || numeric <= 0) return strokeWidth;
  return Number(((strokeWidth * 24) / numeric).toFixed(2));
}

export function resolveTransform(rotate?: number, flip?: IconFlip): string | undefined {
  const parts: string[] = [];
  if (flip === 'horizontal') parts.push('scaleX(-1)');
  else if (flip === 'vertical') parts.push('scaleY(-1)');
  else if (flip === 'both') parts.push('scale(-1, -1)');
  if (rotate && rotate !== 0) parts.push(`rotate(${rotate}deg)`);
  return parts.length > 0 ? parts.join(' ') : undefined;
}

/** 判定节点是否为可填色封闭几何体。 */
function isClosedShape(node: SvgPrimitiveNode): boolean {
  if (node.fillable === true) return true;
  if (node.fillable === false) return false;
  if (node.tag === 'circle' || node.tag === 'rect' || node.tag === 'polygon') return true;
  if (node.tag === 'path') {
    const d = String(node.attrs.d ?? '');
    return /[zZ]\s*$/.test(d.trim());
  }
  return false;
}

/** 将声明式图标原语编译为指定风格（outline / duotone / solid）的 SVG 节点集合。 */
export function resolveIconElements(
  def: IconDefinition,
  variant: IconVariant = 'outline',
  duotoneOpacity = 0.16,
): ResolvedSvgElement[] {
  const out: ResolvedSvgElement[] = [];
  if (variant === 'duotone') {
    for (const node of def.nodes) {
      if (isClosedShape(node)) {
        out.push({
          tag: node.tag,
          attrs: {
            ...node.attrs,
            fill: 'currentColor',
            'fill-opacity': duotoneOpacity,
            stroke: 'none',
          },
        });
      }
    }
    for (const node of def.nodes) {
      out.push({ tag: node.tag, attrs: { ...node.attrs } });
    }
    return out;
  }

  if (variant === 'solid') {
    for (const node of def.nodes) {
      if (isClosedShape(node)) {
        out.push({
          tag: node.tag,
          attrs: {
            ...node.attrs,
            fill: 'currentColor',
            'fill-opacity': 0.28,
          },
        });
      } else {
        out.push({ tag: node.tag, attrs: { ...node.attrs } });
      }
    }
    return out;
  }

  for (const node of def.nodes) {
    out.push({ tag: node.tag, attrs: { ...node.attrs } });
  }
  return out;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function serializeAttrs(attrs: Record<string, string | number | undefined>): string {
  return Object.entries(attrs)
    .filter(([, v]) => v !== undefined && v !== '')
    .map(([k, v]) => `${k}="${escapeXml(String(v))}"`)
    .join(' ');
}

/** 转为标准 SVG 字符串（适用于 SSR、邮件模板、下载导出或展示站一键复制）。 */
export function renderIconDefinitionToSvg(
  def: IconDefinition,
  options: IconRenderOptions = {},
): string {
  const size = options.size ?? 20;
  const variant = options.variant ?? 'outline';
  const sw = resolveStrokeWidth(options.strokeWidth ?? 1.75, size, options.absoluteStrokeWidth);
  const color = resolveIconColor(options.tone, options.color);
  const transform = resolveTransform(options.rotate, options.flip);
  const styleParts: string[] = [];
  if (color) styleParts.push(`color:${color}`);
  if (transform) styleParts.push(`transform:${transform}`);
  if (options.spin) styleParts.push('animation:ms-icon-spin 1s linear infinite');

  const rootAttrs = serializeAttrs({
    xmlns: 'http://www.w3.org/2000/svg',
    width: size,
    height: size,
    viewBox: def.viewBox ?? '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': sw,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    class: options.className ? `ms-icon ${options.className}` : 'ms-icon',
    style: styleParts.length > 0 ? styleParts.join(';') : undefined,
    role: options.label ? 'img' : undefined,
    'aria-label': options.label,
    'aria-hidden': options.label ? undefined : 'true',
  });

  const body = resolveIconElements(def, variant, options.duotoneOpacity ?? 0.16)
    .map((el) => `<${el.tag} ${serializeAttrs(el.attrs)} />`)
    .join('');

  const titleXml = options.label ? `<title>${escapeXml(options.label)}</title>` : '';
  return `<svg ${rootAttrs}>${titleXml}${body}</svg>`;
}

/** 将 kebab-case 图标名转换为 PascalCase 组件名（如 `shield-check` → `ShieldCheckIcon`）。 */
export function toIconComponentName(name: string): string {
  const pascal = name
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => (part[0] ? part[0].toUpperCase() + part.slice(1) : ''))
    .join('');
  return `${pascal}Icon`;
}

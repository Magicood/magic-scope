/**
 * `@magic-scope/icons` —— 100% 纯自研极光几何图标内核类型与纯 SVG / Sprite 渲染引擎。
 * 统一采用 24×24 光学网格（安全区 2..22，线端 round，默认 1.75px 极光光学线宽），
 * 原生支持：
 * - `outline`（空心线条）：纯净描边，零填充
 * - `duotone`（双色通透）：半透明色块底 + 锐利描边
 * - `solid`（真正实心填充）：主体 100% 实心着色 + SVG `<mask>` 内部细节镂空（深浅背景通吃）+ 纯线条图标自动加粗平衡
 */

export type IconCategory =
  | 'navigation'
  | 'actions'
  | 'status'
  | 'security'
  | 'layout'
  | 'dev'
  | 'communication'
  | 'finance'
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
  { id: 'finance', label: '金融与支付', enLabel: 'Finance & Pay' },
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
   * 标记该几何体在 `duotone` / `solid` 风格下作为可着色主体面域。
   */
  readonly fillable?: boolean;
  /**
   * 标记该几何体位于实心主体内部（如对勾、锁孔、磁条、表针、货币符号）：
   * 在 `solid` 实心模式下通过 SVG `<mask>` 精准镂空，确保深浅主题与渐变底上均锐利可读。
   */
  readonly cutout?: boolean;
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
  /** 视觉变体：outline（空心线条）/ duotone（双色通透）/ solid（实心填充）。默认 outline。 */
  variant?: IconVariant | undefined;
  /** 描边宽度（24 视图坐标系），默认 1.75。 */
  strokeWidth?: number | undefined;
  /** 保持物理描边恒定（按 24/size 补偿缩放，适合大号展示图标）。 */
  absoluteStrokeWidth?: boolean | undefined;
  /** 语义色调，默认 inherit 跟随 currentColor。 */
  tone?: IconTone | undefined;
  /** 自定义颜色（覆盖 tone）。 */
  color?: string | undefined;
  /** duotone 填充层透明度，默认 0.18。 */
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
  /** 可选确定性 mask ID（供 SSR / 多实例隔离）。 */
  maskId?: string | undefined;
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

export interface ResolvedSvgElement {
  readonly tag: SvgPrimitiveTag;
  readonly attrs: Record<string, string | number>;
}

/** 结构化渲染计划：供 React / Vue 3 / Web Components / SSR 字符串四端共享。 */
export interface IconRenderPlan {
  /** 需要放进 `<mask>` 内的黑色镂空图元（仅 solid 模式且存在内部细节时非空）。 */
  readonly maskCutouts: ReadonlyArray<ResolvedSvgElement>;
  /** 挂载 `mask="url(#id)"` 的实心主体图元（仅 solid 模式使用）。 */
  readonly maskedBodies: ReadonlyArray<ResolvedSvgElement>;
  /** 直接渲染的常规图元（outline / duotone 全部图元，或 solid 模式的外延线条与无实体纯线图标）。 */
  readonly elements: ReadonlyArray<ResolvedSvgElement>;
  /** 经过风格校准后的有效描边宽度（纯线图标在 solid 模式下自动加粗以保持视觉重量一致）。 */
  readonly effectiveStrokeWidth: number;
}

let maskSeq = 0;
export function nextMaskId(prefix = 'ms-im'): string {
  maskSeq = (maskSeq + 1) % 1_000_000;
  return `${prefix}-${maskSeq}`;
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

/** 判定节点是否为可填色封闭主体。 */
function isClosedBody(node: SvgPrimitiveNode): boolean {
  if (node.cutout === true) return false;
  if (node.fillable === true) return true;
  if (node.fillable === false) return false;
  if (node.tag === 'circle' || node.tag === 'rect' || node.tag === 'polygon') return true;
  if (node.tag === 'path') {
    const d = String(node.attrs.d ?? '');
    return /[zZ]\s*$/.test(d.trim());
  }
  return false;
}

/** 将图标定义编译为指定风格的完整渲染计划（含 solid 真填充 + `<mask>` 镂空）。 */
export function resolveIconPlan(
  def: IconDefinition,
  variant: IconVariant = 'outline',
  strokeWidth = 1.75,
  duotoneOpacity = 0.18,
): IconRenderPlan {
  if (variant === 'duotone') {
    const elements: ResolvedSvgElement[] = [];
    for (const node of def.nodes) {
      if (isClosedBody(node)) {
        elements.push({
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
      elements.push({ tag: node.tag, attrs: { ...node.attrs } });
    }
    return {
      maskCutouts: [],
      maskedBodies: [],
      elements,
      effectiveStrokeWidth: strokeWidth,
    };
  }

  if (variant === 'solid') {
    const bodies: ResolvedSvgElement[] = [];
    const cutouts: ResolvedSvgElement[] = [];
    const exterior: ResolvedSvgElement[] = [];

    for (const node of def.nodes) {
      if (isClosedBody(node)) {
        bodies.push({
          tag: node.tag,
          attrs: {
            ...node.attrs,
            fill: 'currentColor',
            stroke: 'currentColor',
            'stroke-width': Math.max(1.2, Number((strokeWidth * 0.85).toFixed(2))),
          },
        });
      } else if (node.cutout) {
        const isSmallDot = node.tag === 'circle' && Number(node.attrs.r ?? 0) <= 1.5;
        cutouts.push({
          tag: node.tag,
          attrs: {
            ...node.attrs,
            fill: isSmallDot ? 'black' : 'none',
            stroke: 'black',
            'stroke-width': isSmallDot
              ? Math.max(0.75, Number((strokeWidth * 0.45).toFixed(2)))
              : Number((strokeWidth + 0.35).toFixed(2)),
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round',
          },
        });
      } else {
        exterior.push({
          tag: node.tag,
          attrs: { ...node.attrs },
        });
      }
    }

    // 纯开放线条图标（无封闭主体，如箭头、关闭、菜单）：自动加粗 1.35× 匹配实心图标的视觉重量
    if (bodies.length === 0) {
      return {
        maskCutouts: [],
        maskedBodies: [],
        elements: exterior,
        effectiveStrokeWidth: Number(Math.min(3.1, strokeWidth * 1.35).toFixed(2)),
      };
    }

    // 有封闭主体：若存在内部 cutout，则给主体套上 SVG <mask> 实现背景穿透式镂空；外延线条照常绘制
    if (cutouts.length > 0) {
      return {
        maskCutouts: cutouts,
        maskedBodies: bodies,
        elements: exterior,
        effectiveStrokeWidth: Number(Math.min(2.8, strokeWidth * 1.12).toFixed(2)),
      };
    }

    return {
      maskCutouts: [],
      maskedBodies: [],
      elements: [...bodies, ...exterior],
      effectiveStrokeWidth: Number(Math.min(2.8, strokeWidth * 1.12).toFixed(2)),
    };
  }

  // outline 空心线条模式
  return {
    maskCutouts: [],
    maskedBodies: [],
    elements: def.nodes.map((node) => ({ tag: node.tag, attrs: { ...node.attrs } })),
    effectiveStrokeWidth: strokeWidth,
  };
}

/** 向后兼容：扁平返回节点集合（适合无 mask 简化场景）。 */
export function resolveIconElements(
  def: IconDefinition,
  variant: IconVariant = 'outline',
  duotoneOpacity = 0.18,
): ResolvedSvgElement[] {
  const plan = resolveIconPlan(def, variant, 1.75, duotoneOpacity);
  return [...plan.maskedBodies, ...plan.elements];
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

function serializeNodes(nodes: ReadonlyArray<ResolvedSvgElement>): string {
  return nodes.map((el) => `<${el.tag} ${serializeAttrs(el.attrs)} />`).join('');
}

/** 转为标准 SVG 字符串（完整支持 outline / duotone / solid 真填充镂空，适用于 SSR、下载或一键复制）。 */
export function renderIconDefinitionToSvg(
  def: IconDefinition,
  options: IconRenderOptions = {},
): string {
  const size = options.size ?? 20;
  const variant = options.variant ?? 'outline';
  const baseSw = resolveStrokeWidth(options.strokeWidth ?? 1.75, size, options.absoluteStrokeWidth);
  const plan = resolveIconPlan(def, variant, baseSw, options.duotoneOpacity ?? 0.18);
  const color = resolveIconColor(options.tone, options.color);
  const transform = resolveTransform(options.rotate, options.flip);
  const styleParts: string[] = [];
  if (color) styleParts.push(`color:${color}`);
  if (transform) styleParts.push(`transform:${transform}`);

  const rootAttrs = serializeAttrs({
    xmlns: 'http://www.w3.org/2000/svg',
    width: size,
    height: size,
    viewBox: def.viewBox ?? '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': plan.effectiveStrokeWidth,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    class: ['ms-icon', `ms-icon--${variant}`, options.spin && 'ms-icon--spin', options.className]
      .filter(Boolean)
      .join(' '),
    style: styleParts.length > 0 ? styleParts.join(';') : undefined,
    role: options.label ? 'img' : undefined,
    'aria-label': options.label,
    'aria-hidden': options.label ? undefined : 'true',
  });

  const titleXml = options.label ? `<title>${escapeXml(options.label)}</title>` : '';
  let bodyXml = '';
  if (plan.maskCutouts.length > 0 && plan.maskedBodies.length > 0) {
    const maskId = options.maskId ?? nextMaskId(`ms-im-${def.name}`);
    bodyXml += `<defs><mask id="${escapeXml(maskId)}"><rect x="0" y="0" width="24" height="24" fill="white" stroke="none" />${serializeNodes(plan.maskCutouts)}</mask></defs>`;
    bodyXml += `<g mask="url(#${escapeXml(maskId)})">${serializeNodes(plan.maskedBodies)}</g>`;
  }
  bodyXml += serializeNodes(plan.elements);

  return `<svg ${rootAttrs}>${titleXml}${bodyXml}</svg>`;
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

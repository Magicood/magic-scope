import { ICONS_PART_A } from './catalog-a';
import { ICONS_PART_B } from './catalog-b';
import { ICONS_FINANCE } from './catalog-finance';
import {
  ICON_CATEGORIES,
  type IconCategory,
  type IconDefinition,
  type IconRenderOptions,
  nextMaskId,
  renderIconDefinitionToSvg,
  resolveIconPlan,
} from './core';

export { ICONS_PART_A } from './catalog-a';
export { ICONS_PART_B } from './catalog-b';
export { ICONS_FINANCE } from './catalog-finance';
export {
  ICON_CATEGORIES,
  type IconCategory,
  type IconCategoryMeta,
  type IconDefinition,
  type IconFlip,
  type IconRenderOptions,
  type IconRenderPlan,
  type IconTone,
  type IconVariant,
  nextMaskId,
  type ResolvedSvgElement,
  renderIconDefinitionToSvg,
  resolveIconColor,
  resolveIconElements,
  resolveIconPlan,
  resolveStrokeWidth,
  resolveTransform,
  type SvgPrimitiveNode,
  type SvgPrimitiveTag,
  toIconComponentName,
} from './core';

export const BUILTIN_ICONS = [...ICONS_FINANCE, ...ICONS_PART_A, ...ICONS_PART_B] as const;

export type BuiltinIconName = (typeof BUILTIN_ICONS)[number]['name'];
export type IconName = BuiltinIconName | (string & {});

const registryMap = new Map<string, IconDefinition>();
for (const def of BUILTIN_ICONS) {
  registryMap.set(def.name, def);
}

/** 获取全部已注册图标（含内置 152 枚 + 业务自定义扩展图标）。 */
export function listIcons(): IconDefinition[] {
  return Array.from(registryMap.values());
}

/** 所有内置图标名称列表。 */
export const ICON_NAMES: ReadonlyArray<BuiltinIconName> = BUILTIN_ICONS.map((i) => i.name);

/** 按名称查找图标定义。 */
export function getIcon(name: string): IconDefinition | undefined {
  return registryMap.get(name);
}

/**
 * 注册自定义业务/品牌图标（供企业白标二开复用同一套 `<MsIcon>` / `<ms-icon>` / SVG Sprite 管线）。
 */
export function registerIcons(icons: ReadonlyArray<IconDefinition>): void {
  for (const def of icons) {
    registryMap.set(def.name, def);
  }
}

/** 注销自定义图标（内置图标不可覆盖删除，仅移除用户新增项）。 */
export function unregisterCustomIcon(name: string): boolean {
  if (BUILTIN_ICONS.some((b) => b.name === name)) return false;
  return registryMap.delete(name);
}

/** 按中英文名称、关键词与分类检索图标。 */
export function searchIcons(query = '', category?: IconCategory | 'all'): IconDefinition[] {
  const q = query.trim().toLowerCase();
  return listIcons().filter((def) => {
    if (category && category !== 'all' && def.category !== category) return false;
    if (!q) return true;
    return (
      def.name.toLowerCase().includes(q) ||
      def.label.toLowerCase().includes(q) ||
      def.keywords.some((k) => k.toLowerCase().includes(q))
    );
  });
}

/** 渲染单个图标为标准 SVG 字符串（SSR / 下载 / 邮件 / 复制代码，完整支持空心 / 双色 / 实心镂空）。 */
export function renderIconSvg(name: IconName, options?: IconRenderOptions): string {
  const def = getIcon(name);
  if (!def) return '';
  return renderIconDefinitionToSvg(def, options);
}

/** 将指定（或全部）图标编译为单个内联 SVG `<symbol>` 雪碧图（适合纯 HTML / 零 JS 场景）。 */
export function createIconSprite(
  names?: ReadonlyArray<string>,
  prefix = 'ms-icon-',
  variant: 'outline' | 'duotone' | 'solid' = 'outline',
): string {
  const list = names
    ? names.map((n) => getIcon(n)).filter((x): x is IconDefinition => Boolean(x))
    : listIcons();
  const defsParts: string[] = [];
  const symbols = list
    .map((def) => {
      const plan = resolveIconPlan(def, variant, 1.75);
      const ser = (nodes: ReadonlyArray<{ tag: string; attrs: Record<string, string | number> }>) =>
        nodes
          .map((el) => {
            const attrs = Object.entries(el.attrs)
              .map(([k, v]) => `${k}="${String(v)}"`)
              .join(' ');
            return `<${el.tag} ${attrs} />`;
          })
          .join('');

      let inner = '';
      if (plan.maskCutouts.length > 0 && plan.maskedBodies.length > 0) {
        const mid = nextMaskId(`ms-sp-${def.name}`);
        defsParts.push(
          `<mask id="${mid}"><rect x="0" y="0" width="24" height="24" fill="white" stroke="none" />${ser(plan.maskCutouts)}</mask>`,
        );
        inner += `<g mask="url(#${mid})">${ser(plan.maskedBodies)}</g>`;
      }
      inner += ser(plan.elements);
      return `<symbol id="${prefix}${def.name}" viewBox="${def.viewBox ?? '0 0 24 24'}">${inner}</symbol>`;
    })
    .join('');
  const defsXml = defsParts.length > 0 ? `<defs>${defsParts.join('')}</defs>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true">${defsXml}${symbols}</svg>`;
}

export { ICON_CATEGORIES as ICON_CATEGORY_LIST };

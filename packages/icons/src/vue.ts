import { defineComponent, h, type PropType } from 'vue';
import {
  getIcon,
  type IconDefinition,
  type IconFlip,
  type IconName,
  type IconTone,
  type IconVariant,
  resolveIconColor,
  resolveIconElements,
  resolveStrokeWidth,
  resolveTransform,
} from './index';

/** Vue 3 通用自研图标组件：支持 128 枚内置与自定义图标、三风格与语义色调。 */
export const MsIcon = defineComponent({
  name: 'MsIcon',
  props: {
    name: { type: String as PropType<IconName>, required: true },
    size: { type: [Number, String] as PropType<number | string>, default: 20 },
    variant: { type: String as PropType<IconVariant>, default: 'outline' },
    strokeWidth: { type: Number, default: 1.75 },
    absoluteStrokeWidth: { type: Boolean, default: false },
    tone: { type: String as PropType<IconTone>, default: 'inherit' },
    color: { type: String, default: undefined },
    duotoneOpacity: { type: Number, default: 0.16 },
    rotate: { type: Number, default: undefined },
    flip: { type: String as PropType<IconFlip>, default: 'none' },
    spin: { type: Boolean, default: false },
    label: { type: String, default: undefined },
  },
  setup(props, { attrs }) {
    return () => {
      const def = getIcon(props.name);
      if (!def) return null;

      const resolvedSw = resolveStrokeWidth(
        props.strokeWidth,
        props.size,
        props.absoluteStrokeWidth,
      );
      const resolvedColor = resolveIconColor(props.tone, props.color);
      const transform = resolveTransform(props.rotate, props.flip);
      const style: Record<string, string> = {
        display: 'inline-block',
        flexShrink: '0',
        verticalAlign: 'middle',
      };
      if (resolvedColor) style.color = resolvedColor;
      if (transform) style.transform = transform;
      if (props.spin) style.animation = 'ms-icon-spin 1s linear infinite';

      const children = [
        props.label ? h('title', props.label) : null,
        ...resolveIconElements(def, props.variant, props.duotoneOpacity).map((el, idx) =>
          h(el.tag, { key: `${def.name}-${idx}`, ...el.attrs }),
        ),
      ];

      return h(
        'svg',
        {
          ...attrs,
          xmlns: 'http://www.w3.org/2000/svg',
          width: props.size,
          height: props.size,
          viewBox: def.viewBox ?? '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          'stroke-width': resolvedSw,
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
          class: [
            'ms-icon',
            `ms-icon--${props.variant}`,
            props.spin && 'ms-icon--spin',
            attrs.class,
          ],
          style,
          role: props.label ? 'img' : undefined,
          'aria-label': props.label,
          'aria-hidden': props.label ? undefined : 'true',
          focusable: 'false',
        },
        children,
      );
    };
  },
});

/** 工厂函数：派生具名 Vue 3 图标组件。 */
export function createVueIcon(nameOrDef: IconName | IconDefinition) {
  const iconName = typeof nameOrDef === 'string' ? nameOrDef : nameOrDef.name;
  return defineComponent({
    name: `MsIcon_${iconName}`,
    setup(_, { attrs }) {
      return () => h(MsIcon, { name: iconName, ...attrs });
    },
  });
}

export const SearchIcon = createVueIcon('search');
export const CloseIcon = createVueIcon('close');
export const CheckIcon = createVueIcon('check');
export const PlusIcon = createVueIcon('plus');
export const SparklesIcon = createVueIcon('sparkles');
export const GlobeIcon = createVueIcon('globe');
export const SunIcon = createVueIcon('sun');
export const MoonIcon = createVueIcon('moon');
export const PaletteIcon = createVueIcon('palette');
export const CopyIcon = createVueIcon('copy');
export const ShieldCheckIcon = createVueIcon('shield-check');
export const WorkflowIcon = createVueIcon('workflow');
export const HistoryIcon = createVueIcon('history');
export const CodeIcon = createVueIcon('code');
export const TerminalIcon = createVueIcon('terminal');
export const BoxIcon = createVueIcon('box');
export const RocketIcon = createVueIcon('rocket');
export const BellIcon = createVueIcon('bell');
export const LockIcon = createVueIcon('lock');
export const UsersIcon = createVueIcon('users');

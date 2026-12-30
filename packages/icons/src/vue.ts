import { defineComponent, h, type PropType } from 'vue';
import {
  getIcon,
  type IconDefinition,
  type IconFlip,
  type IconName,
  type IconTone,
  type IconVariant,
  nextMaskId,
  resolveIconColor,
  resolveIconPlan,
  resolveStrokeWidth,
  resolveTransform,
} from './index';

/** Vue 3 通用自研图标组件：支持 152 枚内置与自定义图标、空心/双色/实心真填充三风格与语义色调。 */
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
    duotoneOpacity: { type: Number, default: 0.18 },
    rotate: { type: Number, default: undefined },
    flip: { type: String as PropType<IconFlip>, default: 'none' },
    spin: { type: Boolean, default: false },
    label: { type: String, default: undefined },
  },
  setup(props, { attrs }) {
    const maskId = nextMaskId('ms-vim');
    return () => {
      const def = getIcon(props.name);
      if (!def) return null;

      const resolvedSw = resolveStrokeWidth(
        props.strokeWidth,
        props.size,
        props.absoluteStrokeWidth,
      );
      const plan = resolveIconPlan(def, props.variant, resolvedSw, props.duotoneOpacity);
      const resolvedColor = resolveIconColor(props.tone, props.color);
      const transform = resolveTransform(props.rotate, props.flip);
      const style: Record<string, string> = {
        display: 'inline-block',
        flexShrink: '0',
        verticalAlign: 'middle',
      };
      if (resolvedColor) style.color = resolvedColor;
      if (transform) style.transform = transform;

      const hasMask = plan.maskCutouts.length > 0 && plan.maskedBodies.length > 0;
      const children = [
        props.label ? h('title', props.label) : null,
        ...(hasMask
          ? [
              h('defs', [
                h('mask', { id: maskId }, [
                  h('rect', { x: 0, y: 0, width: 24, height: 24, fill: 'white', stroke: 'none' }),
                  ...plan.maskCutouts.map((el, idx) =>
                    h(el.tag, { key: `${def.name}-mc-${idx}`, ...el.attrs }),
                  ),
                ]),
              ]),
              h(
                'g',
                { mask: `url(#${maskId})` },
                plan.maskedBodies.map((el, idx) =>
                  h(el.tag, { key: `${def.name}-mb-${idx}`, ...el.attrs }),
                ),
              ),
            ]
          : []),
        ...plan.elements.map((el, idx) => h(el.tag, { key: `${def.name}-${idx}`, ...el.attrs })),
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
          'stroke-width': plan.effectiveStrokeWidth,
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

// 金融与支付专题具名导出（24 枚）
export const WalletIcon = createVueIcon('wallet');
export const BankIcon = createVueIcon('bank');
export const VaultIcon = createVueIcon('vault');
export const CoinsIcon = createVueIcon('coins');
export const BanknoteIcon = createVueIcon('banknote');
export const CurrencyCnyIcon = createVueIcon('currency-cny');
export const CurrencyUsdIcon = createVueIcon('currency-usd');
export const CurrencyEurIcon = createVueIcon('currency-eur');
export const CandlestickChartIcon = createVueIcon('candlestick-chart');
export const PercentCircleIcon = createVueIcon('percent-circle');
export const CalculatorIcon = createVueIcon('calculator');
export const SavingsIcon = createVueIcon('savings');
export const PayAlipayIcon = createVueIcon('pay-alipay');
export const PayWechatIcon = createVueIcon('pay-wechat');
export const PayUnionpayIcon = createVueIcon('pay-unionpay');
export const PayCardChipIcon = createVueIcon('pay-card-chip');
export const PayQrIcon = createVueIcon('pay-qr');
export const PayNfcIcon = createVueIcon('pay-nfc');
export const PayPosIcon = createVueIcon('pay-pos');
export const PayTransferIcon = createVueIcon('pay-transfer');
export const PayRefundIcon = createVueIcon('pay-refund');
export const PayInstallmentIcon = createVueIcon('pay-installment');
export const PayEscrowIcon = createVueIcon('pay-escrow');
export const PayInvoiceIcon = createVueIcon('pay-invoice');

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

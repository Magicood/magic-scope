import type { CSSProperties, ReactNode, SVGProps } from 'react';
import { createContext, createElement, forwardRef, useContext, useId } from 'react';
import {
  getIcon,
  type IconDefinition,
  type IconFlip,
  type IconName,
  type IconTone,
  type IconVariant,
  type ResolvedSvgElement,
  resolveIconColor,
  resolveIconPlan,
  resolveStrokeWidth,
  resolveTransform,
} from './index';

export interface IconContextValue {
  size?: number | string | undefined;
  variant?: IconVariant | undefined;
  strokeWidth?: number | undefined;
  absoluteStrokeWidth?: boolean | undefined;
  tone?: IconTone | undefined;
  duotoneOpacity?: number | undefined;
}

const IconContext = createContext<IconContextValue>({});

const SVG_ATTR_TO_REACT: Record<string, string> = {
  'fill-opacity': 'fillOpacity',
  'stroke-width': 'strokeWidth',
  'stroke-linecap': 'strokeLinecap',
  'stroke-linejoin': 'strokeLinejoin',
  'stroke-opacity': 'strokeOpacity',
};

function renderSvgPrimitive(el: ResolvedSvgElement, key: string) {
  const reactAttrs: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(el.attrs)) {
    reactAttrs[SVG_ATTR_TO_REACT[k] ?? k] = v;
  }
  return createElement(el.tag, { key, ...reactAttrs });
}

/** 为局部或全站子树统一设定图标默认尺寸、线宽、风格（outline/duotone/solid）与色调。 */
export function IconProvider({
  children,
  ...defaults
}: IconContextValue & { children?: ReactNode }) {
  const parent = useContext(IconContext);
  return <IconContext.Provider value={{ ...parent, ...defaults }}>{children}</IconContext.Provider>;
}

export interface MsIconProps
  extends Omit<SVGProps<SVGSVGElement>, 'name' | 'color' | 'strokeWidth' | 'rotate'> {
  /** 图标名称（支持内置 152 枚及 `registerIcons()` 自定义注册图标）。 */
  name: IconName;
  /** 图标尺寸（数字为 px，或 CSS 长度），默认 20。 */
  size?: number | string | undefined;
  /** 视觉风格：outline（空心线条）/ duotone（双色通透底）/ solid（实心填充 + 内部镂空）。 */
  variant?: IconVariant | undefined;
  /** 24×24 网格下的描边宽度，默认 1.75。 */
  strokeWidth?: number | undefined;
  /** 保持物理描边恒定（放大时不显得笨重）。 */
  absoluteStrokeWidth?: boolean | undefined;
  /** 语义色调（自动读 --ms-color-* 令牌）。 */
  tone?: IconTone | undefined;
  /** 自定义颜色（覆盖 tone）。 */
  color?: string | undefined;
  /** duotone 填充底透明度，默认 0.18。 */
  duotoneOpacity?: number | undefined;
  /** 顺时针旋转角度（度）。 */
  rotate?: number | undefined;
  /** 镜像翻转。 */
  flip?: IconFlip | undefined;
  /** 持续旋转动画（适合加载态）。 */
  spin?: boolean | undefined;
  /** 无障碍可读标签；不传则默认装饰图标 aria-hidden="true"。 */
  label?: string | undefined;
}

/** React 通用自研图标组件：支持名称寻址、空心/双色/实心真填充三风格、语义色调、Context 继承与完整无障碍。 */
export const MsIcon = forwardRef<SVGSVGElement, MsIconProps>((props, ref) => {
  const ctx = useContext(IconContext);
  const reactId = useId();
  const {
    name,
    size = ctx.size ?? 20,
    variant = ctx.variant ?? 'outline',
    strokeWidth = ctx.strokeWidth ?? 1.75,
    absoluteStrokeWidth = ctx.absoluteStrokeWidth ?? false,
    tone = ctx.tone ?? 'inherit',
    color,
    duotoneOpacity = ctx.duotoneOpacity ?? 0.18,
    rotate,
    flip,
    spin = false,
    label,
    className,
    style,
    ...rest
  } = props;

  const def = getIcon(name);
  if (!def) return null;

  const resolvedSw = resolveStrokeWidth(strokeWidth, size, absoluteStrokeWidth);
  const plan = resolveIconPlan(def, variant, resolvedSw, duotoneOpacity);
  const resolvedColor = resolveIconColor(tone, color);
  const transform = resolveTransform(rotate, flip);
  const mergedStyle: CSSProperties = {
    display: 'inline-block',
    flexShrink: 0,
    verticalAlign: 'middle',
    ...(resolvedColor ? { color: resolvedColor } : {}),
    ...(transform ? { transform } : {}),
    ...style,
  };

  const hasMask = plan.maskCutouts.length > 0 && plan.maskedBodies.length > 0;
  const maskId = hasMask ? `ms-rim-${reactId.replace(/[^a-zA-Z0-9_-]/g, '')}` : undefined;

  return (
    <svg
      ref={ref}
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox={def.viewBox ?? '0 0 24 24'}
      fill="none"
      stroke="currentColor"
      strokeWidth={plan.effectiveStrokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={['ms-icon', `ms-icon--${variant}`, spin && 'ms-icon--spin', className]
        .filter(Boolean)
        .join(' ')}
      style={mergedStyle}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      {...rest}
    >
      {label ? <title>{label}</title> : null}
      {hasMask && maskId ? (
        <>
          <defs>
            <mask id={maskId}>
              <rect x="0" y="0" width="24" height="24" fill="white" stroke="none" />
              {plan.maskCutouts.map((el, idx) => renderSvgPrimitive(el, `${def.name}-mc-${idx}`))}
            </mask>
          </defs>
          <g mask={`url(#${maskId})`}>
            {plan.maskedBodies.map((el, idx) => renderSvgPrimitive(el, `${def.name}-mb-${idx}`))}
          </g>
        </>
      ) : null}
      {plan.elements.map((el, idx) => renderSvgPrimitive(el, `${def.name}-${idx}`))}
    </svg>
  );
});
MsIcon.displayName = 'MsIcon';

export type NamedIconProps = Omit<MsIconProps, 'name'>;

/** 工厂函数：按图标名或自定义 IconDefinition 派生具名 React 图标组件（支持 Tree-shaking）。 */
export function createReactIcon(nameOrDef: IconName | IconDefinition) {
  const iconName = typeof nameOrDef === 'string' ? nameOrDef : nameOrDef.name;
  const Comp = forwardRef<SVGSVGElement, NamedIconProps>((props, ref) => (
    <MsIcon ref={ref} name={iconName} {...props} />
  ));
  Comp.displayName = `MsIcon(${iconName})`;
  return Comp;
}

// 金融与支付专题具名导出（24 枚）
export const WalletIcon = createReactIcon('wallet');
export const BankIcon = createReactIcon('bank');
export const VaultIcon = createReactIcon('vault');
export const CoinsIcon = createReactIcon('coins');
export const BanknoteIcon = createReactIcon('banknote');
export const CurrencyCnyIcon = createReactIcon('currency-cny');
export const CurrencyUsdIcon = createReactIcon('currency-usd');
export const CurrencyEurIcon = createReactIcon('currency-eur');
export const CandlestickChartIcon = createReactIcon('candlestick-chart');
export const PercentCircleIcon = createReactIcon('percent-circle');
export const CalculatorIcon = createReactIcon('calculator');
export const SavingsIcon = createReactIcon('savings');
export const PayAlipayIcon = createReactIcon('pay-alipay');
export const PayWechatIcon = createReactIcon('pay-wechat');
export const PayUnionpayIcon = createReactIcon('pay-unionpay');
export const PayCardChipIcon = createReactIcon('pay-card-chip');
export const PayQrIcon = createReactIcon('pay-qr');
export const PayNfcIcon = createReactIcon('pay-nfc');
export const PayPosIcon = createReactIcon('pay-pos');
export const PayTransferIcon = createReactIcon('pay-transfer');
export const PayRefundIcon = createReactIcon('pay-refund');
export const PayInstallmentIcon = createReactIcon('pay-installment');
export const PayEscrowIcon = createReactIcon('pay-escrow');
export const PayInvoiceIcon = createReactIcon('pay-invoice');

// 常用高频具名图标快捷导出（全部 152 枚均可经 <MsIcon name="..." /> 或 createReactIcon() 直接使用）
export const ArrowUpIcon = createReactIcon('arrow-up');
export const ArrowDownIcon = createReactIcon('arrow-down');
export const ArrowLeftIcon = createReactIcon('arrow-left');
export const ArrowRightIcon = createReactIcon('arrow-right');
export const ArrowUpRightIcon = createReactIcon('arrow-up-right');
export const ChevronUpIcon = createReactIcon('chevron-up');
export const ChevronDownIcon = createReactIcon('chevron-down');
export const ChevronLeftIcon = createReactIcon('chevron-left');
export const ChevronRightIcon = createReactIcon('chevron-right');
export const HomeIcon = createReactIcon('home');
export const MenuIcon = createReactIcon('menu');
export const SidebarIcon = createReactIcon('sidebar');
export const ExternalLinkIcon = createReactIcon('external-link');
export const CompassIcon = createReactIcon('compass');
export const PlusIcon = createReactIcon('plus');
export const MinusIcon = createReactIcon('minus');
export const CloseIcon = createReactIcon('close');
export const CheckIcon = createReactIcon('check');
export const SearchIcon = createReactIcon('search');
export const FilterIcon = createReactIcon('filter');
export const SlidersIcon = createReactIcon('sliders');
export const EditIcon = createReactIcon('edit');
export const TrashIcon = createReactIcon('trash');
export const CopyIcon = createReactIcon('copy');
export const ClipboardCheckIcon = createReactIcon('clipboard-check');
export const DownloadIcon = createReactIcon('download');
export const UploadIcon = createReactIcon('upload');
export const ShareIcon = createReactIcon('share');
export const RefreshIcon = createReactIcon('refresh');
export const UndoIcon = createReactIcon('undo');
export const RedoIcon = createReactIcon('redo');
export const SaveIcon = createReactIcon('save');
export const InfoIcon = createReactIcon('info');
export const CheckCircleIcon = createReactIcon('check-circle');
export const AlertTriangleIcon = createReactIcon('alert-triangle');
export const AlertCircleIcon = createReactIcon('alert-circle');
export const HelpCircleIcon = createReactIcon('help-circle');
export const BellIcon = createReactIcon('bell');
export const LoaderIcon = createReactIcon('loader');
export const SparklesIcon = createReactIcon('sparkles');
export const ShieldCheckIcon = createReactIcon('shield-check');
export const UserIcon = createReactIcon('user');
export const UsersIcon = createReactIcon('users');
export const LockIcon = createReactIcon('lock');
export const UnlockIcon = createReactIcon('unlock');
export const KeyIcon = createReactIcon('key');
export const EyeIcon = createReactIcon('eye');
export const EyeOffIcon = createReactIcon('eye-off');
export const CrownIcon = createReactIcon('crown');
export const GridIcon = createReactIcon('grid');
export const ListIcon = createReactIcon('list');
export const TableIcon = createReactIcon('table');
export const KanbanIcon = createReactIcon('kanban');
export const LayersIcon = createReactIcon('layers');
export const CodeIcon = createReactIcon('code');
export const TerminalIcon = createReactIcon('terminal');
export const DatabaseIcon = createReactIcon('database');
export const ServerIcon = createReactIcon('server');
export const GlobeIcon = createReactIcon('globe');
export const CalendarIcon = createReactIcon('calendar');
export const ClockIcon = createReactIcon('clock');
export const SunIcon = createReactIcon('sun');
export const MoonIcon = createReactIcon('moon');
export const PaletteIcon = createReactIcon('palette');
export const PipetteIcon = createReactIcon('pipette');
export const WandIcon = createReactIcon('wand');
export const ZapIcon = createReactIcon('zap');
export const RocketIcon = createReactIcon('rocket');
export const BoxIcon = createReactIcon('box');
export const WorkflowIcon = createReactIcon('workflow');
export const HistoryIcon = createReactIcon('history');
export const WebhookIcon = createReactIcon('webhook');

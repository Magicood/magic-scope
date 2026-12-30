import {
  type CoreToastPosition,
  type CoreToastRecord,
  type CoreToastVariant,
  clamp,
  coreToast,
  coreToastStore,
  createToastTimer,
  cx,
  lockBodyScroll,
  nextId,
  syncNativeDialog,
  type ToastTimer,
} from '@magic-scope/core';
import {
  defineComponent,
  h,
  onBeforeUnmount,
  onMounted,
  type PropType,
  ref,
  Teleport,
  watch,
} from 'vue';
import { useCoreStore } from '../composables/useCoreStore';
import { useMessages } from '../i18n';

export type FeedbackTone = 'primary' | 'accent' | 'success' | 'warning' | 'danger' | 'info';

/** Alert —— 行内语义提示条（支持标题、描述、自定义操作区与关闭钮）。 */
export const Alert = defineComponent({
  name: 'MsAlert',
  props: {
    tone: { type: String as PropType<FeedbackTone>, default: 'info' },
    title: { type: String, default: undefined },
    closable: { type: Boolean, default: false },
  },
  emits: ['close'],
  setup(props, { slots, emit, attrs }) {
    const t = useMessages();
    const icons: Record<FeedbackTone, string> = {
      primary: '✦',
      accent: '✦',
      info: 'ℹ',
      success: '✓',
      warning: '⚠',
      danger: '✕',
    };
    return () =>
      h(
        'div',
        {
          ...attrs,
          role: props.tone === 'danger' || props.tone === 'warning' ? 'alert' : 'status',
          class: [cx('ms-alert', `ms-tone-${props.tone}`), attrs.class],
        },
        [
          h(
            'span',
            { class: 'ms-alert__icon', 'aria-hidden': 'true' },
            slots.icon?.() ?? icons[props.tone],
          ),
          h('div', { class: 'ms-alert__body' }, [
            props.title ? h('p', { class: 'ms-alert__title' }, props.title) : null,
            slots.default ? h('div', { class: 'ms-alert__description' }, slots.default()) : null,
            slots.action ? h('div', { class: 'ms-alert__action' }, slots.action()) : null,
          ]),
          props.closable
            ? h(
                'button',
                {
                  type: 'button',
                  class: 'ms-alert__close',
                  'aria-label': t('alert.close'),
                  onClick: () => emit('close'),
                },
                '×',
              )
            : null,
        ],
      );
  },
});

/** Progress —— 线性 / 环形进度条（支持条纹动画、缓冲段与不确定态）。 */
export const Progress = defineComponent({
  name: 'MsProgress',
  props: {
    value: { type: Number, default: 0 },
    max: { type: Number, default: 100 },
    buffer: { type: Number, default: undefined },
    variant: { type: String as PropType<'linear' | 'circular'>, default: 'linear' },
    size: { type: String as PropType<'sm' | 'md' | 'lg'>, default: 'md' },
    tone: { type: String as PropType<FeedbackTone>, default: 'primary' },
    indeterminate: { type: Boolean, default: false },
    striped: { type: Boolean, default: false },
    animated: { type: Boolean, default: false },
    showLabel: { type: Boolean, default: false },
  },
  setup(props, { attrs }) {
    const t = useMessages();
    return () => {
      const pct = props.max > 0 ? clamp((props.value / props.max) * 100, 0, 100) : 0;
      const bufPct =
        props.buffer !== undefined && props.max > 0
          ? clamp((props.buffer / props.max) * 100, 0, 100)
          : undefined;
      const rootClass = cx(
        'ms-progress',
        `ms-progress--${props.variant}`,
        `ms-progress--${props.size}`,
        `ms-tone-${props.tone}`,
        props.indeterminate && 'ms-progress--indeterminate',
        props.striped && 'ms-progress--striped',
        props.animated && 'ms-progress--animated',
        props.showLabel && 'ms-progress--has-label',
      );
      const aria = {
        role: 'progressbar',
        'aria-label': t('progress.label'),
        'aria-valuemin': 0,
        'aria-valuemax': props.max,
        'aria-valuenow': props.indeterminate ? undefined : Math.round(pct),
      };

      if (props.variant === 'circular') {
        const r = 18;
        const circ = 2 * Math.PI * r;
        const offset = circ * (1 - pct / 100);
        return h(
          'div',
          {
            ...attrs,
            ...aria,
            class: [rootClass, attrs.class],
            style: { '--ms-progress-circ': String(circ) },
          },
          [
            h('svg', { class: 'ms-progress__svg', viewBox: '0 0 44 44' }, [
              h('circle', {
                class: 'ms-progress__track',
                cx: 22,
                cy: 22,
                r,
                fill: 'none',
                'stroke-width': 4,
              }),
              h('circle', {
                class: 'ms-progress__fill',
                cx: 22,
                cy: 22,
                r,
                fill: 'none',
                'stroke-width': 4,
                'stroke-linecap': 'round',
                'stroke-dasharray': circ,
                'stroke-dashoffset': offset,
              }),
            ]),
            props.showLabel && !props.indeterminate
              ? h(
                  'span',
                  { class: 'ms-progress__label ms-progress__label--center' },
                  `${Math.round(pct)}%`,
                )
              : null,
          ],
        );
      }

      return h('div', { ...attrs, ...aria, class: [rootClass, attrs.class] }, [
        h('div', { class: 'ms-progress__track' }, [
          bufPct !== undefined
            ? h('span', { class: 'ms-progress__buffer', style: { inlineSize: `${bufPct}%` } })
            : null,
          h('span', {
            class: 'ms-progress__fill',
            style: props.indeterminate ? undefined : { inlineSize: `${pct}%` },
          }),
        ]),
        props.showLabel && !props.indeterminate
          ? h('span', { class: 'ms-progress__label' }, `${Math.round(pct)}%`)
          : null,
      ]);
    };
  },
});

/** Spinner —— 加载指示器（ring / dots / bars 三变体）。 */
export const Spinner = defineComponent({
  name: 'MsSpinner',
  props: {
    size: { type: String as PropType<'sm' | 'md' | 'lg'>, default: 'md' },
    tone: { type: String as PropType<FeedbackTone>, default: 'primary' },
    variant: { type: String as PropType<'ring' | 'dots' | 'bars'>, default: 'ring' },
    label: { type: String, default: undefined },
  },
  setup(props, { attrs }) {
    const t = useMessages();
    return () => {
      const indicator =
        props.variant === 'dots'
          ? h('span', { class: 'ms-spinner__indicator', 'aria-hidden': 'true' }, [
              h('span', { class: 'ms-spinner__dot' }),
              h('span', { class: 'ms-spinner__dot' }),
              h('span', { class: 'ms-spinner__dot' }),
            ])
          : props.variant === 'bars'
            ? h('span', { class: 'ms-spinner__indicator', 'aria-hidden': 'true' }, [
                h('span', { class: 'ms-spinner__bar' }),
                h('span', { class: 'ms-spinner__bar' }),
                h('span', { class: 'ms-spinner__bar' }),
              ])
            : h('span', { class: 'ms-spinner__indicator', 'aria-hidden': 'true' });

      return h(
        'span',
        {
          ...attrs,
          role: 'status',
          'aria-label': props.label ?? t('spinner.label'),
          class: [
            cx(
              'ms-spinner',
              `ms-spinner--${props.size}`,
              `ms-spinner--${props.variant}`,
              `ms-tone-${props.tone}`,
            ),
            attrs.class,
          ],
        },
        [indicator, props.label ? h('span', { class: 'ms-spinner__label' }, props.label) : null],
      );
    };
  },
});

/** Skeleton —— 骨架屏占位。 */
export const Skeleton = defineComponent({
  name: 'MsSkeleton',
  props: {
    variant: { type: String as PropType<'text' | 'rect' | 'circle'>, default: 'text' },
    animation: {
      type: String as PropType<'shimmer' | 'pulse' | 'wave' | 'none'>,
      default: 'shimmer',
    },
    width: { type: String, default: undefined },
    height: { type: String, default: undefined },
    lines: { type: Number, default: 1 },
  },
  setup(props, { attrs }) {
    return () => {
      if (props.variant === 'text' && props.lines > 1) {
        return h(
          'div',
          {
            ...attrs,
            'aria-hidden': 'true',
            class: [
              cx('ms-skeleton', 'ms-skeleton--multiline', `ms-skeleton--anim-${props.animation}`),
              attrs.class,
            ],
          },
          Array.from({ length: props.lines }, (_, i) =>
            h('span', {
              key: i,
              class: 'ms-skeleton__line',
              style: i === props.lines - 1 ? { inlineSize: '68%' } : undefined,
            }),
          ),
        );
      }
      return h('span', {
        ...attrs,
        'aria-hidden': 'true',
        class: [
          cx(
            'ms-skeleton',
            `ms-skeleton--${props.variant}`,
            `ms-skeleton--anim-${props.animation}`,
          ),
          attrs.class,
        ],
        style: {
          ...(props.width ? { inlineSize: props.width } : {}),
          ...(props.height ? { blockSize: props.height } : {}),
        },
      });
    };
  },
});

// —— Toast / Toaster（由 @magic-scope/core 的 coreToastStore 驱动，跨框架共享） ——
export const toast = coreToast;

const TOAST_TONE: Record<CoreToastVariant, string> = {
  default: 'ms-tone-neutral',
  success: 'ms-tone-success',
  warning: 'ms-tone-warning',
  danger: 'ms-tone-danger',
  info: 'ms-tone-info',
  loading: 'ms-tone-info',
};

const ToastItemView = defineComponent({
  name: 'MsToastItemView',
  props: {
    record: { type: Object as PropType<CoreToastRecord<string>>, required: true },
  },
  setup(props) {
    const t = useMessages();
    let timer: ToastTimer | undefined;

    const start = () => {
      timer?.dispose();
      if (props.record.dismissing) return;
      timer = createToastTimer(props.record.duration, () =>
        coreToastStore.dismiss(props.record.id, 'auto'),
      );
    };

    onMounted(start);
    watch(() => [props.record.rev, props.record.dismissing], start);
    onBeforeUnmount(() => timer?.dispose());

    const iconMap: Record<CoreToastVariant, string | null> = {
      default: null,
      success: '✓',
      warning: '⚠',
      danger: '✕',
      info: 'ℹ',
      loading: null,
    };

    return () => {
      const r = props.record;
      const iconEl =
        r.variant === 'loading'
          ? h('span', { class: 'ms-toast__spinner', 'aria-hidden': 'true' })
          : iconMap[r.variant];
      return h(
        'li',
        {
          class: cx(
            'ms-toast',
            `ms-toast--${r.variant}`,
            TOAST_TONE[r.variant],
            r.dismissing && 'ms-toast--exiting',
          ),
          onMouseenter: () => timer?.pause(),
          onMouseleave: () => timer?.resume(),
          onFocusin: () => timer?.pause(),
          onFocusout: () => timer?.resume(),
        },
        [
          iconEl ? h('span', { class: 'ms-toast__icon', 'aria-hidden': 'true' }, iconEl) : null,
          h('div', { class: 'ms-toast__content' }, [
            h('p', { class: 'ms-toast__message' }, r.message),
            r.description ? h('p', { class: 'ms-toast__description' }, r.description) : null,
          ]),
          r.action
            ? h(
                'button',
                {
                  type: 'button',
                  class: 'ms-toast__action',
                  onClick: () => {
                    r.action?.onClick();
                    coreToastStore.dismiss(r.id, 'action');
                  },
                },
                r.action.label,
              )
            : null,
          h(
            'button',
            {
              type: 'button',
              class: 'ms-toast__close',
              'aria-label': t('toast.close'),
              onClick: () => coreToastStore.dismiss(r.id, 'manual'),
            },
            '×',
          ),
        ],
      );
    };
  },
});

/** Toaster —— Vue 3 通知容器，订阅 `@magic-scope/core` 全局 toastStore 并 Teleport 至 body。 */
export const Toaster = defineComponent({
  name: 'MsToaster',
  props: {
    position: { type: String as PropType<CoreToastPosition>, default: 'bottom-end' },
    max: { type: Number, default: 5 },
  },
  setup(props) {
    const t = useMessages();
    const state = useCoreStore(coreToastStore);
    const mounted = ref(false);

    onMounted(() => {
      coreToastStore.setConfig({ max: props.max });
      mounted.value = true;
    });

    return () => {
      if (!mounted.value || typeof document === 'undefined') return null;
      const live = state.value.announcement;
      return h(Teleport, { to: 'body' }, [
        h(
          'div',
          { class: 'ms-toaster-sr', 'aria-live': 'polite', 'aria-atomic': 'true' },
          live && !live.assertive ? live.text : '',
        ),
        h(
          'div',
          { class: 'ms-toaster-sr', 'aria-live': 'assertive', 'aria-atomic': 'true' },
          live?.assertive ? live.text : '',
        ),
        h(
          'ol',
          {
            class: cx('ms-toaster', `ms-toaster--${props.position}`),
            'aria-label': t('toaster.region'),
          },
          state.value.items.map((record) => h(ToastItemView, { key: record.id, record })),
        ),
      ]);
    };
  },
});

/** Dialog —— 原生 `<dialog>` 模态框（基于 `@magic-scope/core` syncNativeDialog + lockBodyScroll）。 */
export const Dialog = defineComponent({
  name: 'MsDialog',
  props: {
    open: { type: Boolean, default: false },
    title: { type: String, default: undefined },
    description: { type: String, default: undefined },
    size: { type: String as PropType<'sm' | 'md' | 'lg' | 'full'>, default: 'md' },
    placement: { type: String as PropType<'center' | 'top'>, default: 'center' },
    closable: { type: Boolean, default: true },
    closeOnBackdrop: { type: Boolean, default: true },
    backdrop: {
      type: String as PropType<'blur' | 'dim' | 'transparent' | 'none'>,
      default: 'blur',
    },
    backdropBlur: { type: Number, default: undefined },
    backdropOpacity: { type: Number, default: undefined },
  },
  emits: ['update:open', 'close'],
  setup(props, { slots, emit, attrs }) {
    const t = useMessages();
    const dialogRef = ref<HTMLDialogElement | null>(null);
    const titleId = nextId('ms-dialog-title');
    const descId = nextId('ms-dialog-desc');
    let unlockScroll: (() => void) | undefined;

    const close = () => {
      emit('update:open', false);
      emit('close');
    };

    const sync = (isOpen: boolean) => {
      syncNativeDialog(dialogRef.value, isOpen);
      unlockScroll?.();
      unlockScroll = isOpen ? lockBodyScroll() : undefined;
    };

    onMounted(() => sync(props.open));
    watch(() => props.open, sync);
    onBeforeUnmount(() => {
      unlockScroll?.();
      syncNativeDialog(dialogRef.value, false);
    });

    return () =>
      h(
        'dialog',
        {
          ...attrs,
          ref: dialogRef,
          'data-ms-backdrop': props.backdrop,
          style: [
            attrs.style,
            {
              ...(props.backdropBlur != null
                ? { '--ms-backdrop-blur': `${props.backdropBlur}px` }
                : {}),
              ...(props.backdropOpacity != null
                ? { '--ms-backdrop-opacity': String(props.backdropOpacity) }
                : {}),
            },
          ],
          'aria-labelledby': props.title ? titleId : undefined,
          'aria-describedby': props.description ? descId : undefined,
          class: [
            cx(
              'ms-dialog',
              `ms-dialog--${props.size}`,
              props.placement === 'top' && 'ms-dialog--top',
            ),
            attrs.class,
          ],
          onCancel: (e: Event) => {
            e.preventDefault();
            close();
          },
          onClick: (e: MouseEvent) => {
            if (props.closeOnBackdrop && e.target === dialogRef.value) close();
          },
        },
        [
          h('div', { class: 'ms-dialog__panel' }, [
            props.closable
              ? h(
                  'button',
                  {
                    type: 'button',
                    class: 'ms-dialog__close',
                    'aria-label': t('dialog.close'),
                    onClick: close,
                  },
                  '×',
                )
              : null,
            props.title || props.description || slots.header
              ? h('div', { class: 'ms-dialog__header' }, [
                  slots.header?.() ?? [
                    props.title
                      ? h('h2', { id: titleId, class: 'ms-dialog__title' }, props.title)
                      : null,
                    props.description
                      ? h('p', { id: descId, class: 'ms-dialog__description' }, props.description)
                      : null,
                  ],
                ])
              : null,
            h('div', { class: 'ms-dialog__body' }, slots.default?.()),
            slots.footer ? h('div', { class: 'ms-dialog__footer' }, slots.footer()) : null,
          ]),
        ],
      );
  },
});

/** Drawer —— 四向抽屉（基于原生 `<dialog>` + `@magic-scope/core`）。 */
export const Drawer = defineComponent({
  name: 'MsDrawer',
  props: {
    open: { type: Boolean, default: false },
    title: { type: String, default: undefined },
    placement: { type: String as PropType<'start' | 'end' | 'top' | 'bottom'>, default: 'end' },
    size: { type: String as PropType<'sm' | 'md' | 'lg'>, default: 'md' },
    closable: { type: Boolean, default: true },
    closeOnBackdrop: { type: Boolean, default: true },
    backdrop: {
      type: String as PropType<'blur' | 'dim' | 'transparent' | 'none'>,
      default: 'blur',
    },
    backdropBlur: { type: Number, default: undefined },
    backdropOpacity: { type: Number, default: undefined },
  },
  emits: ['update:open', 'close'],
  setup(props, { slots, emit, attrs }) {
    const t = useMessages();
    const dialogRef = ref<HTMLDialogElement | null>(null);
    const titleId = nextId('ms-drawer-title');
    let unlockScroll: (() => void) | undefined;

    const close = () => {
      emit('update:open', false);
      emit('close');
    };

    const sync = (isOpen: boolean) => {
      syncNativeDialog(dialogRef.value, isOpen);
      unlockScroll?.();
      unlockScroll = isOpen ? lockBodyScroll() : undefined;
    };

    onMounted(() => sync(props.open));
    watch(() => props.open, sync);
    onBeforeUnmount(() => {
      unlockScroll?.();
      syncNativeDialog(dialogRef.value, false);
    });

    return () =>
      h(
        'dialog',
        {
          ...attrs,
          ref: dialogRef,
          'data-ms-backdrop': props.backdrop,
          style: [
            attrs.style,
            {
              ...(props.backdropBlur != null
                ? { '--ms-backdrop-blur': `${props.backdropBlur}px` }
                : {}),
              ...(props.backdropOpacity != null
                ? { '--ms-backdrop-opacity': String(props.backdropOpacity) }
                : {}),
            },
          ],
          'aria-labelledby': props.title ? titleId : undefined,
          class: [
            cx('ms-drawer', `ms-drawer--${props.placement}`, `ms-drawer--${props.size}`),
            attrs.class,
          ],
          onCancel: (e: Event) => {
            e.preventDefault();
            close();
          },
          onClick: (e: MouseEvent) => {
            if (props.closeOnBackdrop && e.target === dialogRef.value) close();
          },
        },
        [
          h('div', { class: 'ms-drawer__panel' }, [
            props.title || slots.header
              ? h('div', { class: 'ms-drawer__header' }, [
                  slots.header
                    ? h('div', { class: 'ms-drawer__header-content' }, slots.header())
                    : h('h2', { id: titleId, class: 'ms-drawer__title' }, props.title),
                  props.closable
                    ? h(
                        'button',
                        {
                          type: 'button',
                          class: 'ms-drawer__close',
                          'aria-label': t('drawer.close'),
                          onClick: close,
                        },
                        '×',
                      )
                    : null,
                ])
              : props.closable
                ? h(
                    'button',
                    {
                      type: 'button',
                      class: 'ms-drawer__close ms-drawer__close--floating',
                      'aria-label': t('drawer.close'),
                      onClick: close,
                    },
                    '×',
                  )
                : null,
            h('div', { class: 'ms-drawer__body' }, slots.default?.()),
            slots.footer ? h('div', { class: 'ms-drawer__footer' }, slots.footer()) : null,
          ]),
        ],
      );
  },
});

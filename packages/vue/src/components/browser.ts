import {
  createScreenRecorder,
  createSpeechRecognizer,
  createTabSync,
  createWakeLock,
  detectBrowserEnvironment,
  formatDurationMs,
  isDocumentPipSupported,
  isEyeDropperSupported,
  isScreenCaptureSupported,
  isSpeechSynthesisSupported,
  openPipSession,
  type PipSession,
  parseHexColor,
  pickScreenColor,
  probeBrowserCapabilities,
  type RecorderState,
  type SampledColor,
  shareNative,
  speakText,
} from '@magic-scope/browser';
import { defineComponent, h, onBeforeUnmount, type PropType, ref, Teleport } from 'vue';

export const CapabilityMatrix = defineComponent({
  name: 'MsCapabilityMatrix',
  props: {
    title: { type: String, default: '当前浏览器前沿 Web API 探测矩阵' },
  },
  setup(props) {
    const reports = ref(probeBrowserCapabilities());
    const filter = ref<'all' | 'supported' | 'mobile-first' | 'desktop-only'>('all');
    const env = detectBrowserEnvironment();
    return () => {
      const supportedCount = reports.value.filter((r) => r.supported).length;
      const mobileTotal = reports.value.filter((r) => r.platformScope === 'mobile-first').length;
      const list =
        filter.value === 'supported'
          ? reports.value.filter((r) => r.supported)
          : filter.value === 'mobile-first' || filter.value === 'desktop-only'
            ? reports.value.filter((r) => r.platformScope === filter.value)
            : reports.value;
      const scopeLabel = (s: string) =>
        s === 'mobile-first' ? '移动优先' : s === 'desktop-only' ? '仅桌面' : '全端';
      return h('section', { class: 'ms-cap-matrix' }, [
        h('div', { class: 'ms-browser-head' }, [
          h('div', null, [
            h('h3', { class: 'ms-browser-title' }, props.title),
            h(
              'p',
              { class: 'ms-browser-sub' },
              'Vue 3 原生封装，自动区分全端 / 移动优先 / 仅桌面能力',
            ),
          ]),
          h('div', { class: 'ms-cap-matrix__stats' }, [
            h('span', null, `原生支持 ${supportedCount} / ${reports.value.length}`),
            h(
              'button',
              {
                type: 'button',
                class: 'ms-browser-btn',
                onClick: () => {
                  reports.value = probeBrowserCapabilities();
                },
              },
              '重新探测',
            ),
          ]),
        ]),
        h('div', { class: 'ms-cap-matrix__env' }, [
          h('div', { class: 'ms-cap-matrix__env-badges' }, [
            h('strong', null, `当前宿主：${env.label}`),
            h(
              'span',
              {
                class: 'ms-cap-matrix__scope',
                'data-scope': env.isMobile ? 'mobile-first' : 'all',
              },
              env.isWebView ? 'WebView 内嵌态' : env.isMobile ? '移动触控端' : '桌面端',
            ),
          ]),
          h(
            'div',
            { class: 'ms-cap-matrix__filters' },
            (
              [
                ['all', `全部 (${reports.value.length})`],
                ['supported', `原生可用 (${supportedCount})`],
                ['mobile-first', `移动优先 (${mobileTotal})`],
                ['desktop-only', '仅桌面'],
              ] as const
            ).map(([k, lab]) =>
              h(
                'button',
                {
                  key: k,
                  type: 'button',
                  class: ['ms-browser-btn', filter.value === k && 'ms-browser-btn--primary'],
                  onClick: () => {
                    filter.value = k;
                  },
                },
                lab,
              ),
            ),
          ),
        ]),
        h(
          'div',
          { class: 'ms-cap-matrix__grid' },
          list.map((item) =>
            h(
              'div',
              {
                key: item.id,
                class: 'ms-cap-matrix__card',
                'data-supported': item.supported ? '' : undefined,
              },
              [
                h('div', { class: 'ms-cap-matrix__row' }, [
                  h('span', { class: 'ms-cap-matrix__name' }, item.name),
                  h(
                    'span',
                    { class: 'ms-cap-matrix__scope', 'data-scope': item.platformScope },
                    scopeLabel(item.platformScope),
                  ),
                  h('span', { class: 'ms-cap-matrix__tag' }, item.supported ? '原生' : '降级'),
                ]),
                h(
                  'div',
                  { class: 'ms-cap-matrix__meta' },
                  item.supported ? item.api : `降级方案：${item.fallback}`,
                ),
              ],
            ),
          ),
        ),
      ]);
    };
  },
});

export const EyeDropper = defineComponent({
  name: 'MsEyeDropper',
  props: {
    defaultColor: { type: String, default: '#8B5CF6' },
    applyLabel: { type: String, default: '应用为主题主色' },
    showApply: { type: Boolean, default: false },
  },
  emits: ['change', 'apply'],
  setup(props, { emit }) {
    const color = ref<SampledColor>(parseHexColor(props.defaultColor));
    const history = ref<string[]>([color.value.hex]);
    const copied = ref<string | null>(null);
    const nativeSupported = isEyeDropperSupported();

    const commit = (next: SampledColor) => {
      color.value = next;
      history.value = [next.hex, ...history.value.filter((c) => c !== next.hex)].slice(0, 8);
      emit('change', next);
    };

    const pick = async () => {
      const res = await pickScreenColor();
      if (res) commit(res);
    };

    const copyVal = async (label: string, val: string) => {
      try {
        await navigator.clipboard.writeText(val);
        copied.value = label;
        setTimeout(() => {
          copied.value = null;
        }, 1000);
      } catch {
        // 忽略权限拒绝
      }
    };

    return () =>
      h('section', { class: 'ms-eyedropper' }, [
        h('div', { class: 'ms-browser-head' }, [
          h('div', null, [
            h('h3', { class: 'ms-browser-title' }, '屏幕取色器 · OKLCH 实时解析'),
            h(
              'p',
              { class: 'ms-browser-sub' },
              nativeSupported ? '调用原生 EyeDropper API' : '自动降级至系统拾色器 + 纯数学 OKLCH',
            ),
          ]),
        ]),
        h('div', { class: 'ms-eyedropper__top' }, [
          h('div', { class: 'ms-eyedropper__swatch', style: { background: color.value.hex } }),
          h('div', { class: 'ms-eyedropper__actions' }, [
            nativeSupported
              ? h(
                  'button',
                  {
                    type: 'button',
                    class: 'ms-browser-btn ms-browser-btn--primary',
                    onClick: pick,
                  },
                  '全屏吸管取色',
                )
              : null,
            ...['#8B5CF6', '#0EA5E9', '#10B981', '#F59E0B', '#F43F5E'].map((hex) =>
              h('button', {
                key: hex,
                type: 'button',
                class: 'ms-color-picker__preset',
                style: { background: hex },
                'aria-label': `选择颜色 ${hex}`,
                onClick: () => commit(parseHexColor(hex)),
              }),
            ),
            props.showApply
              ? h(
                  'button',
                  {
                    type: 'button',
                    class: 'ms-browser-btn',
                    onClick: () => emit('apply', color.value),
                  },
                  props.applyLabel,
                )
              : null,
          ]),
        ]),
        h(
          'div',
          { class: 'ms-eyedropper__spaces' },
          (
            [
              ['HEX', color.value.hex],
              ['RGB', color.value.rgbCss],
              ['HSL', color.value.hslCss],
              ['OKLCH', color.value.oklchCss],
            ] as const
          ).map(([lab, val]) =>
            h(
              'button',
              {
                key: lab,
                type: 'button',
                class: 'ms-eyedropper__code',
                onClick: () => copyVal(lab, val),
              },
              [h('span', null, val), h('strong', null, copied.value === lab ? '✓' : lab)],
            ),
          ),
        ),
        h(
          'div',
          { class: 'ms-eyedropper__history' },
          history.value.map((hex) =>
            h('button', {
              key: hex,
              type: 'button',
              class: 'ms-eyedropper__chip',
              style: { background: hex },
              'aria-label': `切换到 ${hex}`,
              onClick: () => commit(parseHexColor(hex)),
            }),
          ),
        ),
      ]);
  },
});

export const PipWindow = defineComponent({
  name: 'MsPipWindow',
  props: {
    title: { type: String, default: '独立画中画小窗' },
    width: { type: Number, default: 360 },
    height: { type: Number, default: 260 },
  },
  setup(props, { slots }) {
    const session = ref<PipSession | null>(null);
    const floating = ref(false);
    const supported = isDocumentPipSupported();

    const closeAll = () => {
      session.value?.close();
      session.value = null;
      floating.value = false;
    };

    onBeforeUnmount(closeAll);

    const toggle = async () => {
      if (session.value || floating.value) {
        closeAll();
        return;
      }
      const next = await openPipSession({
        width: props.width,
        height: props.height,
        onClose: () => {
          session.value = null;
        },
      });
      if (next.mode === 'native' && next.mountNode) session.value = next;
      else floating.value = true;
    };

    return () => {
      const open = Boolean(session.value) || floating.value;
      return h('section', { class: 'ms-pip' }, [
        h('div', { class: 'ms-browser-head' }, [
          h('div', null, [
            h('h3', { class: 'ms-browser-title' }, props.title),
            h(
              'p',
              { class: 'ms-browser-sub' },
              supported ? '原生 Document PiP 支持' : '自动降级至页内磨砂浮动小窗',
            ),
          ]),
          h(
            'button',
            {
              type: 'button',
              class: ['ms-browser-btn', !open && 'ms-browser-btn--primary'],
              onClick: toggle,
            },
            open ? '收回窗口' : supported ? '弹出桌面画中画' : '打开浮动小窗',
          ),
        ]),
        !open
          ? h('div', { class: 'ms-pip__inline' }, slots.default?.())
          : h('div', { class: 'ms-pip__inline' }, '内容已在独立小窗中运行'),
        session.value?.mountNode
          ? h(Teleport as never, { to: session.value.mountNode }, () => slots.default?.())
          : null,
        floating.value
          ? h('aside', { class: 'ms-pip__floating' }, [
              h('div', { class: 'ms-pip__floating-bar' }, [
                h('span', null, `${props.title}（页内兜底）`),
                h('button', { type: 'button', class: 'ms-browser-btn', onClick: closeAll }, '收回'),
              ]),
              h('div', { class: 'ms-pip__floating-body' }, slots.default?.()),
            ])
          : null,
      ]);
    };
  },
});

export const VoiceInput = defineComponent({
  name: 'MsVoiceInput',
  props: {
    modelValue: { type: String, default: '' },
    lang: { type: String, default: 'zh-CN' },
  },
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    const text = ref(props.modelValue);
    const interim = ref('');
    const listening = ref(false);
    let rec: ReturnType<typeof createSpeechRecognizer> | null = null;
    const canSpeak = isSpeechSynthesisSupported();

    onBeforeUnmount(() => rec?.dispose());

    const toggle = () => {
      if (listening.value) {
        rec?.stop();
        listening.value = false;
        return;
      }
      const base = text.value;
      rec = createSpeechRecognizer({
        lang: props.lang,
        onResult: ({ finalTranscript, interimTranscript }) => {
          interim.value = interimTranscript;
          if (finalTranscript) {
            text.value = `${base}${finalTranscript}`;
            emit('update:modelValue', text.value);
          }
        },
        onStateChange: (v) => {
          listening.value = v;
        },
      });
      rec.start();
    };

    return () =>
      h(
        'section',
        { class: 'ms-voice-input', 'data-listening': listening.value ? '' : undefined },
        [
          h('div', { class: 'ms-browser-head' }, [
            h('h3', { class: 'ms-browser-title' }, '语音听写与朗读工作台'),
          ]),
          h('div', { class: 'ms-voice-input__controls' }, [
            h(
              'button',
              {
                type: 'button',
                class: [
                  'ms-browser-btn',
                  listening.value ? 'ms-browser-btn--danger' : 'ms-browser-btn--primary',
                ],
                onClick: toggle,
              },
              listening.value ? '停止听写' : '开始语音听写',
            ),
            h(
              'div',
              { class: 'ms-voice-input__waves', 'aria-hidden': 'true' },
              [1, 2, 3, 4, 5].map((i) => h('span', { key: i, class: 'ms-voice-input__bar' })),
            ),
            h(
              'button',
              {
                type: 'button',
                class: 'ms-browser-btn',
                disabled: !canSpeak || !text.value.trim(),
                onClick: () => speakText(text.value, { lang: props.lang }),
              },
              '朗读文本',
            ),
          ]),
          interim.value ? h('div', { class: 'ms-voice-input__interim' }, interim.value) : null,
          h('textarea', {
            class: 'ms-voice-input__area',
            value: text.value,
            placeholder: '语音听写或直接编辑文本…',
            onInput: (e: Event) => {
              const v = (e.target as HTMLTextAreaElement).value;
              text.value = v;
              emit('update:modelValue', v);
            },
          }),
        ],
      );
  },
});

export const ScreenRecorder = defineComponent({
  name: 'MsScreenRecorder',
  setup() {
    const state = ref<RecorderState>('idle');
    const elapsedMs = ref(0);
    const url = ref<string | null>(null);
    const ext = ref<'mp4' | 'webm'>('webm');
    const supported = isScreenCaptureSupported();
    const ctrl = createScreenRecorder((s) => {
      state.value = s;
    });
    const canStart = supported || ctrl.canRecordCamera || ctrl.canRecordCanvas;
    let timer: number | undefined;

    onBeforeUnmount(() => {
      if (timer) window.clearInterval(timer);
      ctrl.dispose();
      if (url.value) URL.revokeObjectURL(url.value);
    });

    const start = async () => {
      elapsedMs.value = 0;
      const stream = await ctrl.start({ audio: true });
      if (stream) {
        timer = window.setInterval(() => {
          elapsedMs.value += 1000;
        }, 1000);
      }
    };

    const stop = async () => {
      if (timer) window.clearInterval(timer);
      const res = await ctrl.stop();
      if (res) {
        url.value = res.url;
        ext.value = res.extension;
      }
    };

    return () =>
      h('section', { class: 'ms-screen-recorder' }, [
        h('div', { class: 'ms-browser-head' }, [
          h('div', null, [
            h('h3', { class: 'ms-browser-title' }, '浏览器原生录屏器'),
            h(
              'p',
              { class: 'ms-browser-sub' },
              supported
                ? '桌面端支持 getDisplayMedia 录屏并自动协商 MP4/WebM'
                : '移动端自动切换为手机镜头 / 画布流录制（兼容 iOS MP4）',
            ),
          ]),
          h('span', { class: 'ms-screen-recorder__timer' }, [
            h('span', {
              class: 'ms-screen-recorder__rec',
              'data-recording': state.value === 'recording' ? '' : undefined,
            }),
            formatDurationMs(elapsedMs.value),
          ]),
        ]),
        h('div', { class: 'ms-screen-recorder__bar' }, [
          state.value === 'idle' || state.value === 'stopped'
            ? h(
                'button',
                {
                  type: 'button',
                  class: 'ms-browser-btn ms-browser-btn--primary',
                  disabled: !canStart,
                  onClick: start,
                },
                supported ? '开始录屏' : '移动镜头 / 画布录制',
              )
            : h(
                'button',
                {
                  type: 'button',
                  class: 'ms-browser-btn ms-browser-btn--danger',
                  onClick: stop,
                },
                '结束录制',
              ),
          url.value
            ? h(
                'a',
                {
                  class: 'ms-browser-btn',
                  href: url.value,
                  download: `recording.${ext.value}`,
                },
                `下载 ${ext.value.toUpperCase()}`,
              )
            : null,
        ]),
      ]);
  },
});

export const WakeLockSwitch = defineComponent({
  name: 'MsWakeLockSwitch',
  setup() {
    const active = ref(false);
    const lock = createWakeLock((v) => {
      active.value = v;
    });
    onBeforeUnmount(() => lock.dispose());
    return () =>
      h(
        'button',
        {
          type: 'button',
          class: 'ms-browser-pill',
          'data-active': active.value ? '' : undefined,
          onClick: () => (active.value ? lock.release() : lock.request()),
        },
        [
          h('span', { class: 'ms-browser-pill__dot', 'aria-hidden': 'true' }),
          `屏幕常亮：${active.value ? '已锁定' : '未开启'}`,
        ],
      );
  },
});

export const NativeShareButton = defineComponent({
  name: 'MsNativeShareButton',
  props: {
    title: { type: String, required: true },
    text: { type: String as PropType<string | undefined>, default: undefined },
    url: { type: String as PropType<string | undefined>, default: undefined },
    label: { type: String, default: '系统级分享' },
  },
  setup(props) {
    const feedback = ref<string | null>(null);
    const share = async () => {
      const res = await shareNative({
        title: props.title,
        text: props.text,
        url: props.url ?? (typeof window !== 'undefined' ? window.location.href : ''),
      });
      feedback.value = res.ok
        ? res.method === 'native'
          ? '已调起系统分享'
          : '已复制分享链接 ✓'
        : '分享取消';
      setTimeout(() => {
        feedback.value = null;
      }, 1500);
    };
    return () =>
      h(
        'button',
        {
          type: 'button',
          class: 'ms-browser-pill',
          'data-active': feedback.value ? '' : undefined,
          onClick: share,
        },
        [
          h('span', { class: 'ms-browser-pill__dot', 'aria-hidden': 'true' }),
          feedback.value ?? props.label,
        ],
      );
  },
});

export const TabSyncBadge = defineComponent({
  name: 'MsTabSyncBadge',
  props: {
    channel: { type: String, default: 'magic-scope-sync' },
  },
  setup(props) {
    const count = ref(0);
    const msg = ref('跨标签页实时通道就绪');
    const sync = createTabSync<{ seq: number }>(props.channel, {
      onMessage: (d) => {
        count.value += 1;
        msg.value = `收到同源同步 #${d.seq}`;
      },
    });
    onBeforeUnmount(() => sync.dispose());
    return () =>
      h(
        'button',
        {
          type: 'button',
          class: 'ms-browser-pill',
          'data-active': count.value > 0 ? '' : undefined,
          onClick: () => {
            count.value += 1;
            sync.broadcast({ seq: count.value });
            msg.value = `已广播 #${count.value}`;
          },
        },
        [h('span', { class: 'ms-browser-pill__dot', 'aria-hidden': 'true' }), msg.value],
      );
  },
});

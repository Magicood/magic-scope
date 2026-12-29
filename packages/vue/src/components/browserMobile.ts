import {
  captureVideoSnapshot,
  detectBrowserEnvironment,
  type HapticPatternPreset,
  isAppBadgeSupported,
  isHapticsSupported,
  isMobileCameraSupported,
  isMotionSensorSupported,
  isScreenOrientationSupported,
  lockScreenOrientation,
  type MotionSensorReading,
  needsMotionPermission,
  openMobileCamera,
  readScreenOrientation,
  readViewportMetrics,
  requestMotionPermission,
  type ScreenOrientationState,
  setAppBadgeCount,
  toggleCameraTorch,
  triggerHaptic,
  unlockScreenOrientation,
  type VisualViewportMetrics,
  watchMotionSensor,
  watchVisualViewport,
} from '@magic-scope/browser';
import { defineComponent, h, onBeforeUnmount, onMounted, ref } from 'vue';

const HAPTIC_PRESETS: Array<{ id: HapticPatternPreset; label: string; desc: string }> = [
  { id: 'light', label: '轻触 Light', desc: '12ms 勾选/开关' },
  { id: 'medium', label: '中震 Medium', desc: '28ms 按钮确认' },
  { id: 'heavy', label: '重击 Heavy', desc: '55ms 强交互反馈' },
  { id: 'success', label: '成功 Success', desc: '双短脉冲' },
  { id: 'warning', label: '警告 Warning', desc: '节律提醒' },
  { id: 'error', label: '错误 Error', desc: '三连震动' },
];

export const HapticPad = defineComponent({
  name: 'MsHapticPad',
  setup() {
    const env = detectBrowserEnvironment();
    const supported = isHapticsSupported();
    const pulseId = ref(0);
    const lastLabel = ref('点击任意触觉档位体验真机震动或视觉脉冲反馈');
    const lastMethod = ref(supported ? '就绪' : '视觉脉冲降级');

    const fire = (preset: HapticPatternPreset, label: string) => {
      const res = triggerHaptic(preset);
      pulseId.value += 1;
      lastMethod.value =
        res.method === 'vibrate'
          ? 'Android navigator.vibrate()'
          : res.method === 'ios-switch'
            ? 'iOS 18 Switch 触觉桥'
            : '桌面视觉脉冲降级';
      lastLabel.value = `已触发「${label}」· 波形 [${res.pattern.join(', ')}] ms`;
    };

    return () =>
      h('section', { class: 'ms-mobile-card' }, [
        h('div', { class: 'ms-browser-head' }, [
          h('div', null, [
            h('h3', { class: 'ms-browser-title' }, 'Haptics 触觉震动反馈引擎（Vue 3）'),
            h(
              'p',
              { class: 'ms-browser-sub' },
              `Android navigator.vibrate() + iOS 18 Switch 触觉桥（当前：${env.label}）`,
            ),
          ]),
          h('span', { class: 'ms-browser-pill', 'data-active': supported ? '' : undefined }, [
            h('span', { class: 'ms-browser-pill__dot', 'aria-hidden': 'true' }),
            lastMethod.value,
          ]),
        ]),
        h(
          'div',
          { class: 'ms-haptic-grid' },
          HAPTIC_PRESETS.map((p) =>
            h(
              'button',
              {
                key: p.id,
                type: 'button',
                class: 'ms-haptic-btn',
                onClick: () => fire(p.id, p.label),
              },
              [h('strong', null, p.label), h('span', null, p.desc)],
            ),
          ),
        ),
        h('div', { class: 'ms-haptic-stage' }, [
          h('span', { key: pulseId.value, class: 'ms-haptic-ring', 'aria-hidden': 'true' }),
          h('span', { class: 'ms-browser-sub' }, lastLabel.value),
        ]),
      ]);
  },
});

export const MotionSensorCard = defineComponent({
  name: 'MsMotionSensorCard',
  setup() {
    const supported = isMotionSensorSupported();
    const requiresPerm = needsMotionPermission();
    const live = ref(false);
    const status = ref(
      requiresPerm
        ? 'iOS 需点击授权开启陀螺仪，桌面端可拖动滑块模拟倾角'
        : '倾斜或摇动手机驱动 3D 视差卡片与电子水平仪',
    );
    const reading = ref<MotionSensorReading>({
      alpha: 0,
      beta: 35,
      gamma: 0,
      tiltX: 0,
      tiltY: 0,
      shakeCount: 0,
    });
    let stopWatch: (() => void) | null = null;

    const cleanup = () => {
      stopWatch?.();
      stopWatch = null;
      live.value = false;
    };
    onBeforeUnmount(cleanup);

    const toggle = async () => {
      if (live.value) {
        cleanup();
        status.value = '已暂停传感器监听';
        return;
      }
      const perm = await requestMotionPermission();
      if (perm === 'granted') {
        live.value = true;
        status.value = '实时陀螺仪已连接，请倾斜或轻摇手机';
        stopWatch = watchMotionSensor((r) => {
          reading.value = r;
        });
      } else {
        status.value =
          perm === 'denied' ? '已拒绝传感器权限，可继续滑块模拟' : '无硬件陀螺仪，使用模拟模式';
      }
    };

    return () => {
      const r = reading.value;
      const rx = Math.round(-r.tiltY * 14);
      const ry = Math.round(r.tiltX * 16);
      return h('section', { class: 'ms-mobile-card' }, [
        h('div', { class: 'ms-browser-head' }, [
          h('div', null, [
            h('h3', { class: 'ms-browser-title' }, '陀螺仪 3D 视差 · 电子水平仪 & 摇一摇（Vue 3）'),
            h('p', { class: 'ms-browser-sub' }, status.value),
          ]),
          h('div', { class: 'ms-eyedropper__actions' }, [
            h(
              'button',
              {
                type: 'button',
                class: ['ms-browser-btn', !live.value && 'ms-browser-btn--primary'],
                disabled: !supported,
                onClick: () => void toggle(),
              },
              live.value ? '停止传感' : requiresPerm ? '开启 iOS 授权' : '开启实时陀螺仪',
            ),
            h(
              'button',
              {
                type: 'button',
                class: 'ms-browser-btn',
                onClick: () => {
                  triggerHaptic('medium');
                  reading.value = { ...r, shakeCount: r.shakeCount + 1 };
                },
              },
              `模拟摇一摇 (${r.shakeCount})`,
            ),
          ]),
        ]),
        h('div', { class: 'ms-motion-sensor__split' }, [
          h('div', { class: 'ms-level-box' }, [
            h('div', { class: 'ms-level-cross', 'aria-hidden': 'true' }),
            h('div', {
              class: 'ms-level-bubble',
              style: { transform: `translate(${r.tiltX * 42}px, ${r.tiltY * 42}px)` },
            }),
            h('span', { class: 'ms-level-readout' }, `β ${r.beta}° · γ ${r.gamma}°`),
          ]),
          h(
            'div',
            {
              class: 'ms-gyro-preview',
              style: { transform: `perspective(680px) rotateX(${rx}deg) rotateY(${ry}deg)` },
            },
            [
              h('span', { class: 'ms-gyro-preview__tag' }, 'GYRO 3D PARALLAX'),
              h('strong', null, `X ${rx}° / Y ${ry}°`),
              h('span', null, `摇一摇计数：${r.shakeCount} 次`),
            ],
          ),
        ]),
        h('div', { class: 'ms-gyro-sliders' }, [
          h('label', { class: 'ms-gyro-slider' }, [
            h('span', null, `左右倾角 γ（模拟）：${r.gamma}°`),
            h('input', {
              type: 'range',
              min: -45,
              max: 45,
              value: r.gamma,
              onInput: (e: Event) => {
                const g = Number((e.target as HTMLInputElement).value);
                reading.value = { ...r, gamma: g, tiltX: Math.round((g / 45) * 100) / 100 };
              },
            }),
          ]),
          h('label', { class: 'ms-gyro-slider' }, [
            h('span', null, `前后俯仰 β（模拟）：${r.beta}°`),
            h('input', {
              type: 'range',
              min: -10,
              max: 80,
              value: r.beta,
              onInput: (e: Event) => {
                const b = Number((e.target as HTMLInputElement).value);
                reading.value = {
                  ...r,
                  beta: b,
                  tiltY: Math.round(((b - 35) / 45) * 100) / 100,
                };
              },
            }),
          ]),
        ]),
      ]);
    };
  },
});

export const KeyboardAvoidBar = defineComponent({
  name: 'MsKeyboardAvoidBar',
  setup() {
    const metrics = ref<VisualViewportMetrics>(readViewportMetrics());
    const simKb = ref(0);
    const draft = ref('');
    const messages = ref<string[]>([
      '聚焦下方输入框拉起手机软键盘，底部操作栏随 VisualViewport 精准避让。',
    ]);
    let stop: (() => void) | null = null;

    onMounted(() => {
      stop = watchVisualViewport((m) => {
        metrics.value = m;
      });
    });
    onBeforeUnmount(() => stop?.());

    const send = () => {
      const t = draft.value.trim();
      if (!t) return;
      messages.value = [...messages.value.slice(-3), t];
      draft.value = '';
    };

    return () => {
      const m = metrics.value;
      const effectiveKb = Math.max(m.keyboardHeight, simKb.value);
      const shift = Math.min(120, Math.round(effectiveKb * 0.42));
      return h('section', { class: 'ms-mobile-card' }, [
        h('div', { class: 'ms-browser-head' }, [
          h('div', null, [
            h('h3', { class: 'ms-browser-title' }, 'VisualViewport 软键盘避让（Vue 3）'),
            h('p', { class: 'ms-browser-sub' }, '实时追踪手机软键盘弹起高度与双指缩放'),
          ]),
          h('span', { class: 'ms-browser-pill', 'data-active': effectiveKb > 0 ? '' : undefined }, [
            h('span', { class: 'ms-browser-pill__dot', 'aria-hidden': 'true' }),
            effectiveKb > 0 ? `键盘抬起 ${effectiveKb}px` : '键盘未弹出',
          ]),
        ]),
        h('div', { class: 'ms-fullstack-hub__metrics' }, [
          h('div', { class: 'ms-fullstack-hub__metric' }, [
            h('span', { class: 'ms-fullstack-hub__label' }, '布局高度'),
            h('span', { class: 'ms-fullstack-hub__val' }, `${m.layoutHeight}px`),
          ]),
          h('div', { class: 'ms-fullstack-hub__metric' }, [
            h('span', { class: 'ms-fullstack-hub__label' }, '可视高度'),
            h('span', { class: 'ms-fullstack-hub__val' }, `${m.viewportHeight}px`),
          ]),
          h('div', { class: 'ms-fullstack-hub__metric' }, [
            h('span', { class: 'ms-fullstack-hub__label' }, '实测键盘高'),
            h('span', { class: 'ms-fullstack-hub__val' }, `${m.keyboardHeight}px`),
          ]),
          h('div', { class: 'ms-fullstack-hub__metric' }, [
            h('span', { class: 'ms-fullstack-hub__label' }, '双指缩放比'),
            h('span', { class: 'ms-fullstack-hub__val' }, `${m.scale}×`),
          ]),
        ]),
        h('div', { class: 'ms-vv-phone' }, [
          h(
            'div',
            { class: 'ms-vv-phone__feed' },
            messages.value.map((msg, idx) =>
              h('div', { key: idx, class: 'ms-vv-phone__bubble' }, msg),
            ),
          ),
          h('div', { class: 'ms-vv-phone__bar', style: { transform: `translateY(-${shift}px)` } }, [
            h('input', {
              type: 'text',
              class: 'ms-vv-phone__input',
              placeholder: '输入测试消息…',
              value: draft.value,
              onInput: (e: Event) => {
                draft.value = (e.target as HTMLInputElement).value;
              },
            }),
            h(
              'button',
              { type: 'button', class: 'ms-browser-btn ms-browser-btn--primary', onClick: send },
              '发送',
            ),
          ]),
          shift > 0
            ? h(
                'div',
                { class: 'ms-vv-phone__kb', style: { blockSize: `${shift}px` } },
                `软键盘占位 (${effectiveKb}px)`,
              )
            : null,
        ]),
        h('label', { class: 'ms-gyro-slider' }, [
          h('span', null, `模拟软键盘高度：${simKb.value}px`),
          h('input', {
            type: 'range',
            min: 0,
            max: 320,
            step: 10,
            value: simKb.value,
            onInput: (e: Event) => {
              simKb.value = Number((e.target as HTMLInputElement).value);
            },
          }),
        ]),
      ]);
    };
  },
});

export const MobileCameraCapture = defineComponent({
  name: 'MsMobileCameraCapture',
  emits: ['capture'],
  setup(_, { emit }) {
    const supported = isMobileCameraSupported();
    const facing = ref<'environment' | 'user'>('environment');
    const active = ref(false);
    const torchSupported = ref(false);
    const torchOn = ref(false);
    const photoUrl = ref<string | null>(null);
    const status = ref('支持前后镜头切换、闪光灯控制与系统相机 capture="environment" 直拍兜底');
    const videoEl = ref<HTMLVideoElement | null>(null);
    const fileEl = ref<HTMLInputElement | null>(null);
    let stream: MediaStream | null = null;

    const stop = () => {
      if (stream) {
        for (const t of stream.getTracks()) t.stop();
        stream = null;
      }
      active.value = false;
      torchOn.value = false;
      torchSupported.value = false;
    };
    onBeforeUnmount(stop);

    const start = async (next: 'environment' | 'user' = facing.value) => {
      stop();
      const res = await openMobileCamera(next);
      if (!res) {
        status.value = '未获得摄像头权限，可点击「系统相机直拍」';
        return;
      }
      stream = res.stream;
      facing.value = next;
      torchSupported.value = res.torchSupported;
      active.value = true;
      status.value = `${next === 'environment' ? '后置' : '前置'}镜头预览中`;
      window.setTimeout(() => {
        if (videoEl.value) {
          videoEl.value.srcObject = res.stream;
          void videoEl.value.play();
        }
      }, 30);
    };

    const snap = () => {
      if (!videoEl.value) return;
      const url = captureVideoSnapshot(videoEl.value);
      if (url) {
        triggerHaptic('light');
        photoUrl.value = url;
        emit('capture', url);
        status.value = '已完成抓拍';
      }
    };

    return () =>
      h('section', { class: 'ms-mobile-card' }, [
        h('div', { class: 'ms-browser-head' }, [
          h('div', null, [
            h('h3', { class: 'ms-browser-title' }, '移动相机工作台（Vue 3）'),
            h('p', { class: 'ms-browser-sub' }, status.value),
          ]),
          h('div', { class: 'ms-eyedropper__actions' }, [
            !active.value
              ? h(
                  'button',
                  {
                    type: 'button',
                    class: 'ms-browser-btn ms-browser-btn--primary',
                    disabled: !supported,
                    onClick: () => void start(facing.value),
                  },
                  '开启取景器',
                )
              : [
                  h(
                    'button',
                    {
                      type: 'button',
                      class: 'ms-browser-btn ms-browser-btn--primary',
                      onClick: snap,
                    },
                    '拍照',
                  ),
                  h(
                    'button',
                    {
                      type: 'button',
                      class: 'ms-browser-btn',
                      onClick: () =>
                        void start(facing.value === 'environment' ? 'user' : 'environment'),
                    },
                    `切${facing.value === 'environment' ? '前置' : '后置'}`,
                  ),
                  torchSupported.value
                    ? h(
                        'button',
                        {
                          type: 'button',
                          class: 'ms-browser-btn',
                          onClick: async () => {
                            if (!stream) return;
                            const next = !torchOn.value;
                            if (await toggleCameraTorch(stream, next)) torchOn.value = next;
                          },
                        },
                        `闪光灯：${torchOn.value ? '开' : '关'}`,
                      )
                    : null,
                  h(
                    'button',
                    {
                      type: 'button',
                      class: 'ms-browser-btn ms-browser-btn--danger',
                      onClick: stop,
                    },
                    '关闭',
                  ),
                ],
            h(
              'button',
              { type: 'button', class: 'ms-browser-btn', onClick: () => fileEl.value?.click() },
              '系统相机直拍',
            ),
            h('input', {
              ref: fileEl,
              type: 'file',
              accept: 'image/*',
              capture: 'environment',
              hidden: true,
              onChange: (e: Event) => {
                const file = (e.target as HTMLInputElement).files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                  if (typeof reader.result === 'string') {
                    photoUrl.value = reader.result;
                    emit('capture', reader.result);
                    status.value = `已导入：${file.name}`;
                  }
                };
                reader.readAsDataURL(file);
              },
            }),
          ]),
        ]),
        active.value
          ? h('video', {
              ref: videoEl,
              class: 'ms-mobile-camera__video',
              muted: true,
              playsinline: true,
              autoplay: true,
            })
          : null,
        photoUrl.value
          ? h('div', { class: 'ms-mobile-camera__result' }, [
              h('img', { src: photoUrl.value, alt: '抓拍预览', class: 'ms-mobile-camera__img' }),
              h(
                'a',
                {
                  class: 'ms-browser-btn',
                  href: photoUrl.value,
                  download: `magic-scope-photo-${Date.now()}.jpg`,
                },
                '保存照片 JPG',
              ),
            ])
          : null,
      ]);
  },
});

export const OrientationLockBar = defineComponent({
  name: 'MsOrientationLockBar',
  setup() {
    const orient = ref<ScreenOrientationState>(readScreenOrientation());
    const badgeCount = ref(0);
    const notice = ref('实时监测横竖屏与角度，支持方向锁及 PWA 主屏角标');
    const orientSupported = isScreenOrientationSupported();
    const badgeSupported = isAppBadgeSupported();

    const sync = () => {
      orient.value = readScreenOrientation();
    };
    onMounted(() => {
      window.addEventListener('resize', sync);
      screen.orientation?.addEventListener?.('change', sync);
    });
    onBeforeUnmount(() => {
      window.removeEventListener('resize', sync);
      screen.orientation?.removeEventListener?.('change', sync);
    });

    const lock = async (mode: 'portrait' | 'landscape') => {
      const res = await lockScreenOrientation(mode);
      notice.value = res.ok
        ? `已锁定为${mode === 'portrait' ? '竖屏' : '横屏'}`
        : (res.reason ?? '受限');
    };

    const setBadge = async (n: number) => {
      badgeCount.value = Math.max(0, n);
      const ok = await setAppBadgeCount(badgeCount.value);
      notice.value = ok
        ? `已同步系统角标：${badgeCount.value}`
        : `页内预览角标：${badgeCount.value}（安装 PWA 后写入主屏）`;
    };

    return () =>
      h('section', { class: 'ms-mobile-card' }, [
        h('div', { class: 'ms-browser-head' }, [
          h('div', null, [
            h('h3', { class: 'ms-browser-title' }, '屏幕方向锁 & PWA 主屏角标（Vue 3）'),
            h('p', { class: 'ms-browser-sub' }, notice.value),
          ]),
          h('div', { class: 'ms-eyedropper__actions' }, [
            h(
              'span',
              { class: 'ms-browser-pill', 'data-active': orientSupported ? '' : undefined },
              [
                h('span', { class: 'ms-browser-pill__dot', 'aria-hidden': 'true' }),
                `${orient.value.isLandscape ? '横屏' : '竖屏'} · ${orient.value.angle}°`,
              ],
            ),
            h(
              'span',
              { class: 'ms-browser-pill', 'data-active': badgeCount.value > 0 ? '' : undefined },
              [
                h('span', { class: 'ms-browser-pill__dot', 'aria-hidden': 'true' }),
                `主屏角标：${badgeCount.value} ${badgeSupported ? '(原生)' : '(预览)'}`,
              ],
            ),
          ]),
        ]),
        h('div', { class: 'ms-eyedropper__actions' }, [
          h(
            'button',
            { type: 'button', class: 'ms-browser-btn', onClick: () => void lock('portrait') },
            '锁定竖屏',
          ),
          h(
            'button',
            { type: 'button', class: 'ms-browser-btn', onClick: () => void lock('landscape') },
            '锁定横屏',
          ),
          h(
            'button',
            {
              type: 'button',
              class: 'ms-browser-btn',
              onClick: () => {
                notice.value = unlockScreenOrientation() ? '已解除锁定' : '当前无需解锁';
              },
            },
            '解除锁定',
          ),
          h(
            'button',
            {
              type: 'button',
              class: 'ms-browser-btn ms-browser-btn--primary',
              onClick: () => void setBadge(badgeCount.value + 1),
            },
            '角标 +1',
          ),
          h(
            'button',
            { type: 'button', class: 'ms-browser-btn', onClick: () => void setBadge(0) },
            '清空角标',
          ),
        ]),
      ]);
  },
});

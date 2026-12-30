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
  setAppBadgeCount,
  triggerHaptic,
  unlockScreenOrientation,
  watchMotionSensor,
  watchVisualViewport,
} from '@magic-scope/browser';
import { defineElement, hEl, MsElement } from '../base';

const HAPTICS: Array<[HapticPatternPreset, string, string]> = [
  ['light', '轻触 Light', '12ms 勾选'],
  ['medium', '中震 Medium', '28ms 确认'],
  ['heavy', '重击 Heavy', '55ms 强反馈'],
  ['success', '成功 Success', '双短脉冲'],
  ['warning', '警告 Warning', '节律提醒'],
  ['error', '错误 Error', '三连震动'],
];

export class MsHapticPadElement extends MsElement {
  private _msg = '点击任意触觉档位体验真机震动或视觉脉冲反馈';
  private _method = isHapticsSupported() ? '就绪' : '视觉脉冲降级';

  protected render(): void {
    const env = detectBrowserEnvironment();
    const grid = hEl(
      'div',
      { class: 'ms-haptic-grid' },
      HAPTICS.map(([id, label, desc]) => {
        const btn = hEl('button', { type: 'button', class: 'ms-haptic-btn' }, [
          hEl('strong', {}, label),
          hEl('span', {}, desc),
        ]);
        btn.addEventListener('click', () => {
          const res = triggerHaptic(id);
          this._method =
            res.method === 'vibrate'
              ? 'Android vibrate'
              : res.method === 'ios-switch'
                ? 'iOS 18 Switch'
                : '视觉脉冲降级';
          this._msg = `已触发「${label}」· [${res.pattern.join(', ')}] ms`;
          this.render();
        });
        return btn;
      }),
    );

    this.replaceChildren(
      hEl('section', { class: 'ms-mobile-card' }, [
        hEl('div', { class: 'ms-browser-head' }, [
          hEl('div', {}, [
            hEl('h3', { class: 'ms-browser-title' }, '原生 <ms-haptic-pad> 触觉震动引擎'),
            hEl(
              'p',
              { class: 'ms-browser-sub' },
              `Android vibrate + iOS 18 Switch 桥接（${env.label}）`,
            ),
          ]),
          hEl(
            'span',
            { class: 'ms-browser-pill', 'data-active': isHapticsSupported() ? '' : null },
            [hEl('span', { class: 'ms-browser-pill__dot' }), this._method],
          ),
        ]),
        grid,
        hEl('div', { class: 'ms-haptic-stage' }, [
          hEl('span', { class: 'ms-haptic-ring' }),
          hEl('span', { class: 'ms-browser-sub' }, this._msg),
        ]),
      ]),
    );
  }
}

export class MsMotionSensorCardElement extends MsElement {
  private _live = false;
  private _status = '支持 iOS 显式授权与桌面滑块模拟倾角';
  private _r: MotionSensorReading = {
    alpha: 0,
    beta: 35,
    gamma: 0,
    tiltX: 0,
    tiltY: 0,
    shakeCount: 0,
  };
  private _stop: (() => void) | null = null;

  override disconnectedCallback(): void {
    this._stop?.();
    this._stop = null;
    super.disconnectedCallback();
  }

  protected render(): void {
    const r = this._r;
    const rx = Math.round(-r.tiltY * 14);
    const ry = Math.round(r.tiltX * 16);

    const toggleBtn = hEl(
      'button',
      {
        type: 'button',
        class: this._live ? 'ms-browser-btn' : 'ms-browser-btn ms-browser-btn--primary',
        disabled: !isMotionSensorSupported(),
      },
      this._live ? '停止传感' : needsMotionPermission() ? '开启 iOS 授权' : '开启陀螺仪',
    );
    toggleBtn.addEventListener('click', async () => {
      if (this._live) {
        this._stop?.();
        this._stop = null;
        this._live = false;
        this._status = '已停止监听';
      } else {
        const perm = await requestMotionPermission();
        if (perm === 'granted') {
          this._live = true;
          this._status = '陀螺仪实时连接中';
          this._stop = watchMotionSensor((next) => {
            this._r = next;
            if (this.isConnected) this.render();
          });
        } else {
          this._status = '当前为模拟模式';
        }
      }
      this.render();
    });

    const shakeBtn = hEl(
      'button',
      { type: 'button', class: 'ms-browser-btn' },
      `模拟摇一摇 (${r.shakeCount})`,
    );
    shakeBtn.addEventListener('click', () => {
      triggerHaptic('medium');
      this._r = { ...this._r, shakeCount: this._r.shakeCount + 1 };
      this.render();
    });

    const gammaInput = hEl('ms-slider', {
      size: 'sm',
      min: '-45',
      max: '45',
      value: String(r.gamma),
    });
    gammaInput.addEventListener('ms-input', (e: Event) => {
      const g = (e as CustomEvent<{ value: number }>).detail.value;
      this._r = { ...this._r, gamma: g, tiltX: Math.round((g / 45) * 100) / 100 };
      this.render();
    });

    const bubble = hEl('div', { class: 'ms-level-bubble' });
    bubble.style.transform = `translate(${r.tiltX * 42}px, ${r.tiltY * 42}px)`;

    const preview = hEl('div', { class: 'ms-gyro-preview' }, [
      hEl('span', { class: 'ms-gyro-preview__tag' }, 'GYRO 3D PARALLAX'),
      hEl('strong', {}, `X ${rx}° / Y ${ry}°`),
      hEl('span', {}, `摇一摇：${r.shakeCount} 次`),
    ]);
    preview.style.transform = `perspective(680px) rotateX(${rx}deg) rotateY(${ry}deg)`;

    this.replaceChildren(
      hEl('section', { class: 'ms-mobile-card' }, [
        hEl('div', { class: 'ms-browser-head' }, [
          hEl('div', {}, [
            hEl('h3', { class: 'ms-browser-title' }, '原生 <ms-motion-sensor-card> 陀螺仪视差'),
            hEl('p', { class: 'ms-browser-sub' }, this._status),
          ]),
          hEl('div', { class: 'ms-eyedropper__actions' }, [toggleBtn, shakeBtn]),
        ]),
        hEl('div', { class: 'ms-motion-sensor__split' }, [
          hEl('div', { class: 'ms-level-box' }, [
            hEl('div', { class: 'ms-level-cross' }),
            bubble,
            hEl('span', { class: 'ms-level-readout' }, `β ${r.beta}° · γ ${r.gamma}°`),
          ]),
          preview,
        ]),
        hEl('div', { class: 'ms-gyro-slider' }, [
          hEl('span', {}, `左右倾角 γ（模拟）：${r.gamma}°`),
          gammaInput,
        ]),
      ]),
    );
  }
}

export class MsKeyboardAvoidBarElement extends MsElement {
  private _simKb = 0;
  private _stop: (() => void) | null = null;

  override connectedCallback(): void {
    super.connectedCallback();
    this._stop = watchVisualViewport(() => {
      if (this.isConnected) this.render();
    });
  }

  override disconnectedCallback(): void {
    this._stop?.();
    this._stop = null;
    super.disconnectedCallback();
  }

  protected render(): void {
    const m = readViewportMetrics();
    const eff = Math.max(m.keyboardHeight, this._simKb);
    const shift = Math.min(120, Math.round(eff * 0.42));

    const bar = hEl('div', { class: 'ms-vv-phone__bar' }, [
      hEl('input', {
        type: 'text',
        class: 'ms-vv-phone__input',
        placeholder: '输入消息体验键盘避让…',
      }),
      hEl('button', { type: 'button', class: 'ms-browser-btn ms-browser-btn--primary' }, '发送'),
    ]);
    bar.style.transform = `translateY(-${shift}px)`;

    const slider = hEl('ms-slider', {
      size: 'sm',
      min: '0',
      max: '320',
      step: '10',
      value: String(this._simKb),
    });
    slider.addEventListener('ms-input', (e: Event) => {
      this._simKb = (e as CustomEvent<{ value: number }>).detail.value;
      this.render();
    });

    const kbBox =
      shift > 0 ? hEl('div', { class: 'ms-vv-phone__kb' }, `软键盘占位 (${eff}px)`) : null;
    if (kbBox) kbBox.style.blockSize = `${shift}px`;

    this.replaceChildren(
      hEl('section', { class: 'ms-mobile-card' }, [
        hEl('div', { class: 'ms-browser-head' }, [
          hEl('div', {}, [
            hEl('h3', { class: 'ms-browser-title' }, '原生 <ms-keyboard-avoid-bar> 软键盘避让'),
            hEl(
              'p',
              { class: 'ms-browser-sub' },
              `布局 ${m.layoutHeight}px · 可视 ${m.viewportHeight}px · 缩放 ${m.scale}×`,
            ),
          ]),
          hEl('span', { class: 'ms-browser-pill', 'data-active': eff > 0 ? '' : null }, [
            hEl('span', { class: 'ms-browser-pill__dot' }),
            eff > 0 ? `键盘抬起 ${eff}px` : '键盘未弹出',
          ]),
        ]),
        hEl('div', { class: 'ms-vv-phone' }, [
          hEl('div', { class: 'ms-vv-phone__feed' }, [
            hEl(
              'div',
              { class: 'ms-vv-phone__bubble' },
              '基于 VisualViewport 精准计算移动端键盘抬起高度。',
            ),
          ]),
          bar,
          kbBox,
        ]),
        hEl('label', { class: 'ms-gyro-slider' }, [
          hEl('span', {}, `模拟软键盘高度：${this._simKb}px`),
          slider,
        ]),
      ]),
    );
  }
}

export class MsMobileCameraElement extends MsElement {
  private _facing: 'environment' | 'user' = 'environment';
  private _stream: MediaStream | null = null;
  private _photo: string | null = null;
  private _status = '支持前后镜头切换与 capture="environment" 系统相机直拍兜底';
  private _video: HTMLVideoElement | null = null;

  private _stop(): void {
    if (this._stream) {
      for (const t of this._stream.getTracks()) t.stop();
      this._stream = null;
    }
  }

  override disconnectedCallback(): void {
    this._stop();
    super.disconnectedCallback();
  }

  protected render(): void {
    const fileInput = hEl('input', {
      type: 'file',
      accept: 'image/*',
      capture: 'environment',
      hidden: true,
    }) as HTMLInputElement;
    fileInput.addEventListener('change', () => {
      const f = fileInput.files?.[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          this._photo = reader.result;
          this._status = `已导入：${f.name}`;
          this.render();
        }
      };
      reader.readAsDataURL(f);
    });

    const nativeBtn = hEl('button', { type: 'button', class: 'ms-browser-btn' }, '系统相机直拍');
    nativeBtn.addEventListener('click', () => fileInput.click());

    const actions: Array<HTMLElement | null> = [];
    if (!this._stream) {
      const openBtn = hEl(
        'button',
        {
          type: 'button',
          class: 'ms-browser-btn ms-browser-btn--primary',
          disabled: !isMobileCameraSupported(),
        },
        '开启取景器',
      );
      openBtn.addEventListener('click', async () => {
        const res = await openMobileCamera(this._facing);
        if (!res) {
          this._status = '未获得摄像头权限，可点击系统相机直拍';
        } else {
          this._stream = res.stream;
          this._status = `${this._facing === 'environment' ? '后置' : '前置'}镜头预览中`;
        }
        this.render();
      });
      actions.push(openBtn);
    } else {
      const snapBtn = hEl(
        'button',
        { type: 'button', class: 'ms-browser-btn ms-browser-btn--primary' },
        '拍照',
      );
      snapBtn.addEventListener('click', () => {
        if (!this._video) return;
        const url = captureVideoSnapshot(this._video);
        if (url) {
          this._photo = url;
          this._status = '已完成抓拍';
          this.render();
        }
      });
      const closeBtn = hEl(
        'button',
        { type: 'button', class: 'ms-browser-btn ms-browser-btn--danger' },
        '关闭',
      );
      closeBtn.addEventListener('click', () => {
        this._stop();
        this._status = '已关闭取景器';
        this.render();
      });
      actions.push(snapBtn, closeBtn);
    }
    actions.push(nativeBtn, fileInput);

    let videoEl: HTMLVideoElement | null = null;
    if (this._stream) {
      videoEl = hEl('video', {
        class: 'ms-mobile-camera__video',
        muted: true,
        playsinline: true,
        autoplay: true,
      }) as HTMLVideoElement;
      videoEl.srcObject = this._stream;
      void videoEl.play();
      this._video = videoEl;
    }

    this.replaceChildren(
      hEl('section', { class: 'ms-mobile-card' }, [
        hEl('div', { class: 'ms-browser-head' }, [
          hEl('div', {}, [
            hEl('h3', { class: 'ms-browser-title' }, '原生 <ms-mobile-camera> 移动相机'),
            hEl('p', { class: 'ms-browser-sub' }, this._status),
          ]),
          hEl('div', { class: 'ms-eyedropper__actions' }, actions),
        ]),
        videoEl,
        this._photo
          ? hEl('img', { src: this._photo, alt: '拍摄预览', class: 'ms-mobile-camera__img' })
          : null,
      ]),
    );
  }
}

export class MsOrientationLockBarElement extends MsElement {
  private _badge = 0;
  private _notice = '实时监测横竖屏与角度，支持方向锁及 PWA 主屏角标';

  protected render(): void {
    const o = readScreenOrientation();
    const lockP = hEl('button', { type: 'button', class: 'ms-browser-btn' }, '锁定竖屏');
    lockP.addEventListener('click', async () => {
      const res = await lockScreenOrientation('portrait');
      this._notice = res.ok ? '已锁定竖屏' : (res.reason ?? '受限');
      this.render();
    });
    const lockL = hEl('button', { type: 'button', class: 'ms-browser-btn' }, '锁定横屏');
    lockL.addEventListener('click', async () => {
      const res = await lockScreenOrientation('landscape');
      this._notice = res.ok ? '已锁定横屏' : (res.reason ?? '受限');
      this.render();
    });
    const unlockBtn = hEl('button', { type: 'button', class: 'ms-browser-btn' }, '解除锁定');
    unlockBtn.addEventListener('click', () => {
      this._notice = unlockScreenOrientation() ? '已解除锁定' : '当前无需解锁';
      this.render();
    });
    const addBadge = hEl(
      'button',
      { type: 'button', class: 'ms-browser-btn ms-browser-btn--primary' },
      '角标 +1',
    );
    addBadge.addEventListener('click', async () => {
      this._badge += 1;
      await setAppBadgeCount(this._badge);
      this._notice = `主屏角标：${this._badge}`;
      this.render();
    });

    this.replaceChildren(
      hEl('section', { class: 'ms-mobile-card' }, [
        hEl('div', { class: 'ms-browser-head' }, [
          hEl('div', {}, [
            hEl(
              'h3',
              { class: 'ms-browser-title' },
              '原生 <ms-orientation-lock-bar> 方向锁 & PWA 角标',
            ),
            hEl('p', { class: 'ms-browser-sub' }, this._notice),
          ]),
          hEl('div', { class: 'ms-eyedropper__actions' }, [
            hEl(
              'span',
              {
                class: 'ms-browser-pill',
                'data-active': isScreenOrientationSupported() ? '' : null,
              },
              [
                hEl('span', { class: 'ms-browser-pill__dot' }),
                `${o.isLandscape ? '横屏' : '竖屏'} · ${o.angle}°`,
              ],
            ),
            hEl('span', { class: 'ms-browser-pill', 'data-active': this._badge > 0 ? '' : null }, [
              hEl('span', { class: 'ms-browser-pill__dot' }),
              `角标 ${this._badge} ${isAppBadgeSupported() ? '(原生)' : '(预览)'}`,
            ]),
          ]),
        ]),
        hEl('div', { class: 'ms-eyedropper__actions' }, [lockP, lockL, unlockBtn, addBadge]),
      ]),
    );
  }
}

export function registerBrowserMobileElements(): void {
  defineElement('ms-haptic-pad', MsHapticPadElement);
  defineElement('ms-motion-sensor-card', MsMotionSensorCardElement);
  defineElement('ms-keyboard-avoid-bar', MsKeyboardAvoidBarElement);
  defineElement('ms-mobile-camera', MsMobileCameraElement);
  defineElement('ms-orientation-lock-bar', MsOrientationLockBarElement);
}

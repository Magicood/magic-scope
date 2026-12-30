import {
  createAudioVisualizer,
  createIdleMonitor,
  createPasskeyChallengePayload,
  createScreenRecorder,
  createSpeechRecognizer,
  createSyntheticSampleImageBlob,
  type DetectedBarcode,
  detectBarcodesFromFile,
  entriesFromFileList,
  formatDistance,
  formatDurationMs,
  type GeoCoord,
  haversineDistanceMeters,
  type IdleStatus,
  isBarcodeDetectorSupported,
  isDocumentPipSupported,
  isFileSystemAccessSupported,
  isGeolocationSupported,
  isScreenCaptureSupported,
  isSpeechSynthesisSupported,
  type LocalFsEntry,
  openLocalDirectory,
  openPipSession,
  type PasskeyReadiness,
  type PipSession,
  probeBrowserAiCapabilities,
  probePasskeyReadiness,
  probeWebGpuAdapter,
  type RecorderState,
  runVectorBench,
  saveLocalTextFile,
  speakText,
  summarizeWithBrowserAi,
  type TranscodeFormat,
  type TranscodeResult,
  transcodeImageBlob,
  type WebGpuProbeResult,
  watchGeoPosition,
} from '@magic-scope/browser';
import { defineElement, hEl, MsElement } from '../base';

export class MsBrowserAiProbeElement extends MsElement {
  private _input =
    'magic-scope 原生 Web Components 零依赖支持 21 项现代浏览器前沿 API 与 22 大复杂复合场景引擎。';
  private _summary = '';
  private _engine = '';
  private _busy = false;

  protected render(): void {
    const caps = probeBrowserAiCapabilities();
    const runBtn = hEl(
      'button',
      { type: 'button', class: 'ms-browser-btn ms-browser-btn--primary', disabled: this._busy },
      this._busy ? '推理中…' : '执行端侧摘要',
    );
    runBtn.addEventListener('click', async () => {
      this._busy = true;
      this.render();
      try {
        const res = await summarizeWithBrowserAi(this._input);
        this._summary = res.summary;
        this._engine = res.engine;
      } finally {
        this._busy = false;
        if (this.isConnected) this.render();
      }
    });

    const ta = hEl('textarea', {
      class: 'ms-opfs__textarea',
      'aria-label': '待摘要文本',
    }) as HTMLTextAreaElement;
    ta.value = this._input;
    ta.addEventListener('input', () => {
      this._input = ta.value;
    });

    this.replaceChildren(
      hEl('section', { class: 'ms-hw-bridge' }, [
        hEl('div', { class: 'ms-browser-head' }, [
          hEl('div', {}, [
            hEl('h3', { class: 'ms-browser-title' }, '原生 <ms-browser-ai-probe> 端侧 AI 探测'),
            hEl(
              'p',
              { class: 'ms-browser-sub' },
              '零依赖探测 Built-in AI 并自动降级本地抽取式摘要',
            ),
          ]),
          runBtn,
        ]),
        hEl(
          'div',
          { class: 'ms-hw-bridge__grid' },
          caps.map((cap) =>
            hEl('div', { class: 'ms-hw-bridge__card' }, [
              hEl('div', { class: 'ms-hw-bridge__name' }, cap.name),
              hEl('div', { class: 'ms-hw-bridge__api' }, cap.api),
              hEl(
                'span',
                { class: 'ms-browser-sub' },
                cap.supported ? '端侧已就绪 ✓' : '降级本地引擎',
              ),
            ]),
          ),
        ),
        ta,
        this._summary
          ? hEl('div', { class: 'ms-hw-bridge__device' }, [
              hEl('strong', {}, `摘要结果（${this._engine}）：`),
              hEl('span', {}, this._summary),
            ])
          : null,
      ]),
    );
  }
}

export class MsPasskeyGuardElement extends MsElement {
  private _info: PasskeyReadiness | null = null;
  private _challenge = '';

  override connectedCallback(): void {
    super.connectedCallback();
    void probePasskeyReadiness().then((r) => {
      this._info = r;
      if (this.isConnected) this.render();
    });
  }

  protected render(): void {
    const genBtn = hEl(
      'button',
      { type: 'button', class: 'ms-browser-btn ms-browser-btn--primary' },
      '生成 FIDO2 Challenge',
    );
    genBtn.addEventListener('click', () => {
      this._challenge = JSON.stringify(
        createPasskeyChallengePayload('magic-scope-wc', 'magic'),
        null,
        2,
      );
      this.render();
    });

    this.replaceChildren(
      hEl('section', { class: 'ms-hw-bridge' }, [
        hEl('div', { class: 'ms-browser-head' }, [
          hEl('div', {}, [
            hEl('h3', { class: 'ms-browser-title' }, '原生 <ms-passkey-guard> 生物识别守卫'),
            hEl(
              'p',
              { class: 'ms-browser-sub' },
              '探测 WebAuthn / Passkeys 平台生物识别器并生成 FIDO2 Challenge',
            ),
          ]),
          genBtn,
        ]),
        hEl('div', { class: 'ms-fullstack-hub__metrics' }, [
          hEl('div', { class: 'ms-fullstack-hub__metric' }, [
            hEl('span', { class: 'ms-fullstack-hub__label' }, 'WebAuthn API'),
            hEl(
              'span',
              { class: 'ms-fullstack-hub__val' },
              this._info?.supported ? '已支持 ✓' : '未开放',
            ),
          ]),
          hEl('div', { class: 'ms-fullstack-hub__metric' }, [
            hEl('span', { class: 'ms-fullstack-hub__label' }, '平台生物识别'),
            hEl(
              'span',
              { class: 'ms-fullstack-hub__val' },
              this._info?.platformAuthenticator ? '可用 ✓' : '未检出',
            ),
          ]),
          hEl('div', { class: 'ms-fullstack-hub__metric' }, [
            hEl('span', { class: 'ms-fullstack-hub__label' }, '安全上下文'),
            hEl(
              'span',
              { class: 'ms-fullstack-hub__val' },
              this._info?.secureContext ? 'HTTPS / Local' : '非安全',
            ),
          ]),
        ]),
        this._challenge ? hEl('pre', { class: 'ms-mcp-console__pre' }, this._challenge) : null,
      ]),
    );
  }
}

export class MsWebGpuBenchElement extends MsElement {
  private _gpu: WebGpuProbeResult | null = null;
  private _bench: { elements: number; elapsedMs: number; mflops: number; checksum: number } | null =
    null;

  override connectedCallback(): void {
    super.connectedCallback();
    void probeWebGpuAdapter().then((r) => {
      this._gpu = r;
      if (this.isConnected) this.render();
    });
  }

  protected render(): void {
    const runBtn = hEl(
      'button',
      { type: 'button', class: 'ms-browser-btn ms-browser-btn--primary' },
      '运行 50 万向量基准',
    );
    runBtn.addEventListener('click', () => {
      this._bench = runVectorBench(500_000);
      this.render();
    });

    this.replaceChildren(
      hEl('section', { class: 'ms-hw-bridge' }, [
        hEl('div', { class: 'ms-browser-head' }, [
          hEl('div', {}, [
            hEl('h3', { class: 'ms-browser-title' }, '原生 <ms-webgpu-bench> WebGPU 算力基准'),
            hEl('p', { class: 'ms-browser-sub' }, '探测物理 GPU 适配器并实测客户端向量吞吐'),
          ]),
          runBtn,
        ]),
        hEl('div', { class: 'ms-fullstack-hub__metrics' }, [
          hEl('div', { class: 'ms-fullstack-hub__metric' }, [
            hEl('span', { class: 'ms-fullstack-hub__label' }, 'WebGPU 状态'),
            hEl(
              'span',
              { class: 'ms-fullstack-hub__val' },
              this._gpu ? (this._gpu.adapterAvailable ? '硬件已就绪' : '降级运行') : '探测中…',
            ),
          ]),
          hEl('div', { class: 'ms-fullstack-hub__metric' }, [
            hEl('span', { class: 'ms-fullstack-hub__label' }, '显卡架构'),
            hEl('span', { class: 'ms-fullstack-hub__val' }, this._gpu?.architecture ?? '-'),
          ]),
          hEl('div', { class: 'ms-fullstack-hub__metric' }, [
            hEl('span', { class: 'ms-fullstack-hub__label' }, '算力吞吐'),
            hEl(
              'span',
              { class: 'ms-fullstack-hub__val' },
              this._bench ? `${this._bench.mflops} MFLOPS` : '待测试',
            ),
          ]),
        ]),
      ]),
    );
  }
}

export class MsImageTranscoderElement extends MsElement {
  private _format: TranscodeFormat = 'image/webp';
  private _quality = 0.8;
  private _busy = false;
  private _res: TranscodeResult | null = null;
  private _outUrl = '';

  override disconnectedCallback(): void {
    if (this._outUrl) URL.revokeObjectURL(this._outUrl);
    super.disconnectedCallback();
  }

  protected render(): void {
    const sel = hEl('ms-select', {
      size: 'sm',
      class: 'ms-transcoder__select',
      'aria-label': '目标格式',
      value: this._format,
      options: JSON.stringify([
        { value: 'image/webp', label: 'WebP' },
        { value: 'image/jpeg', label: 'JPEG' },
        { value: 'image/png', label: 'PNG' },
      ]),
    });
    sel.addEventListener('ms-change', (e: Event) => {
      this._format = (e as CustomEvent<{ value: string }>).detail.value as TranscodeFormat;
    });

    const btn = hEl(
      'button',
      { type: 'button', class: 'ms-browser-btn ms-browser-btn--primary', disabled: this._busy },
      this._busy ? '转码中…' : '生成测试图并转码',
    );
    btn.addEventListener('click', async () => {
      this._busy = true;
      this.render();
      try {
        const blob = await createSyntheticSampleImageBlob(1000, 600);
        const res = await transcodeImageBlob(blob, {
          format: this._format,
          quality: this._quality,
          maxWidth: 800,
        });
        if (this._outUrl) URL.revokeObjectURL(this._outUrl);
        this._outUrl = URL.createObjectURL(res.blob);
        this._res = res;
      } finally {
        this._busy = false;
        if (this.isConnected) this.render();
      }
    });

    this.replaceChildren(
      hEl('section', { class: 'ms-transcoder' }, [
        hEl('div', { class: 'ms-browser-head' }, [
          hEl('h3', { class: 'ms-browser-title' }, '原生 <ms-image-transcoder> 本地图片转码'),
          btn,
        ]),
        hEl('div', { class: 'ms-transcoder__controls' }, [sel]),
        this._res
          ? hEl('div', { class: 'ms-transcoder__preview-card' }, [
              this._outUrl
                ? hEl('img', { class: 'ms-transcoder__img', src: this._outUrl, alt: '转码预览' })
                : null,
              hEl('div', { class: 'ms-transcoder__stats' }, [
                hEl(
                  'span',
                  {},
                  `原 ${(this._res.originalBytes / 1024).toFixed(1)}KB → ${(this._res.outputBytes / 1024).toFixed(1)}KB`,
                ),
                hEl('span', { class: 'ms-transcoder__saving' }, `节省 ${this._res.savedPercent}%`),
              ]),
            ])
          : null,
      ]),
    );
  }
}

export class MsPipWindowElement extends MsElement {
  static observedAttributes = ['title'];
  private _session: PipSession | null = null;
  private _floating = false;

  override disconnectedCallback(): void {
    this._session?.close();
    this._session = null;
    super.disconnectedCallback();
  }

  protected render(): void {
    const title = this.str('title', '独立画中画小窗（<ms-pip-window>）');
    const supported = isDocumentPipSupported();
    const open = Boolean(this._session) || this._floating;
    const toggleBtn = hEl(
      'button',
      { type: 'button', class: `ms-browser-btn${!open ? ' ms-browser-btn--primary' : ''}` },
      open ? '收回窗口' : supported ? '弹出桌面画中画' : '打开浮动小窗',
    );
    toggleBtn.addEventListener('click', async () => {
      if (open) {
        this._session?.close();
        this._session = null;
        this._floating = false;
        this.render();
        return;
      }
      const next = await openPipSession({
        width: 340,
        height: 220,
        onClose: () => {
          this._session = null;
          if (this.isConnected) this.render();
        },
      });
      if (next.mode === 'native' && next.mountNode) {
        next.mountNode.innerHTML = `<div style="padding:16px"><strong>${title}</strong><p>正在系统置顶画中画中运行</p></div>`;
        this._session = next;
      } else {
        this._floating = true;
      }
      this.render();
    });

    const closeFloat = hEl('button', { type: 'button', class: 'ms-browser-btn' }, '收回');
    closeFloat.addEventListener('click', () => {
      this._floating = false;
      this.render();
    });

    this.replaceChildren(
      hEl('section', { class: 'ms-pip' }, [
        hEl('div', { class: 'ms-browser-head' }, [
          hEl('div', {}, [
            hEl('h3', { class: 'ms-browser-title' }, title),
            hEl(
              'p',
              { class: 'ms-browser-sub' },
              supported ? '原生 Document PiP 支持' : '自动降级至页内浮动小窗',
            ),
          ]),
          toggleBtn,
        ]),
        hEl(
          'div',
          { class: 'ms-pip__inline' },
          open ? '小窗已弹出，点击「收回窗口」还原。' : '支持原生桌面置顶或页内磨砂小窗。',
        ),
        this._floating
          ? hEl('aside', { class: 'ms-pip__floating' }, [
              hEl('div', { class: 'ms-pip__floating-bar' }, [hEl('span', {}, title), closeFloat]),
              hEl('div', { class: 'ms-pip__floating-body' }, '原生 Web Component 页内画中画运行中'),
            ])
          : null,
      ]),
    );
  }
}

export class MsWebAudioVisualizerElement extends MsElement {
  private _ctrl = createAudioVisualizer(256);
  private _running = false;
  private _raf = 0;

  override disconnectedCallback(): void {
    cancelAnimationFrame(this._raf);
    this._ctrl.stop();
    super.disconnectedCallback();
  }

  protected render(): void {
    const canvas = hEl('canvas', {
      class: 'ms-audio-viz__canvas',
      width: '480',
      height: '160',
    }) as HTMLCanvasElement;
    const statusEl = hEl(
      'div',
      { class: 'ms-audio-viz__metrics' },
      this._running ? '正在实时 FFT 采样…' : '待机中',
    );
    const btn = hEl(
      'button',
      {
        type: 'button',
        class: `ms-browser-btn ${this._running ? 'ms-browser-btn--danger' : 'ms-browser-btn--primary'}`,
        disabled: !this._ctrl.supported,
      },
      this._running ? '停止采样' : '启动极光合成源',
    );
    btn.addEventListener('click', async () => {
      if (this._running) {
        cancelAnimationFrame(this._raf);
        this._ctrl.stop();
        this._running = false;
        this.render();
        return;
      }
      if (await this._ctrl.startSynth()) {
        this._running = true;
        this.render();
      }
    });

    if (this._running) {
      const tick = () => {
        const m = this._ctrl.sample();
        const ctx = canvas.getContext('2d');
        if (m && ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          const bars = 32;
          const step = Math.max(1, Math.floor(m.frequencyData.length / bars));
          const bw = canvas.width / bars;
          for (let i = 0; i < bars; i++) {
            const v = (m.frequencyData[i * step] ?? 0) / 255;
            const bh = Math.max(4, v * (canvas.height - 10));
            ctx.fillStyle = `hsl(${210 + i * 4} 80% 58%)`;
            ctx.fillRect(i * bw + 2, canvas.height - bh, Math.max(2, bw - 4), bh);
          }
          statusEl.textContent = `峰值 ${m.peakDb} dB · 主频 ${m.dominantHz} Hz`;
        }
        if (this._running && this.isConnected) this._raf = requestAnimationFrame(tick);
      };
      this._raf = requestAnimationFrame(tick);
    }

    this.replaceChildren(
      hEl('section', { class: 'ms-audio-viz' }, [
        hEl('div', { class: 'ms-browser-head' }, [
          hEl('h3', { class: 'ms-browser-title' }, '原生 <ms-audio-visualizer> 音频频谱'),
          btn,
        ]),
        canvas,
        statusEl,
      ]),
    );
  }
}

export class MsBarcodeScannerElement extends MsElement {
  private _hits: DetectedBarcode[] = [];
  private _status = isBarcodeDetectorSupported()
    ? '上传含条码/二维码的图片即时识别'
    : '当前浏览器未开放 BarcodeDetector';

  protected render(): void {
    const input = hEl('input', {
      type: 'file',
      accept: 'image/*',
      capture: 'environment',
      class: 'ms-fs-explorer__hidden-input',
    }) as HTMLInputElement;
    input.addEventListener('change', async () => {
      const file = input.files?.[0];
      if (!file) return;
      this._status = '识别中…';
      this.render();
      this._hits = await detectBarcodesFromFile(file);
      this._status = this._hits.length
        ? `已识别 ${this._hits.length} 项码值`
        : isBarcodeDetectorSupported()
          ? '未检测到条码'
          : `已通过相机采集 ${file.name}（当前内核无原生解码器）`;
      if (this.isConnected) this.render();
    });

    this.replaceChildren(
      hEl('section', { class: 'ms-barcode' }, [
        hEl('div', { class: 'ms-browser-head' }, [
          hEl('div', {}, [
            hEl('h3', { class: 'ms-browser-title' }, '原生 <ms-barcode-scanner> 条码识别'),
            hEl('p', { class: 'ms-browser-sub' }, this._status),
          ]),
          hEl('label', { class: 'ms-browser-btn ms-browser-btn--primary' }, [
            '拍照 / 识别图片',
            input,
          ]),
        ]),
        this._hits.length > 0
          ? hEl(
              'div',
              { class: 'ms-barcode__results' },
              this._hits.map((hItem) =>
                hEl('div', { class: 'ms-barcode__hit' }, [
                  hEl('span', {}, hItem.rawValue),
                  hEl('strong', {}, hItem.format),
                ]),
              ),
            )
          : null,
      ]),
    );
  }
}

export class MsVoiceInputElement extends MsElement {
  private _text = '原生 Web Component 语音听写与朗读工作台。';
  private _listening = false;
  private _rec: ReturnType<typeof createSpeechRecognizer> | null = null;

  override disconnectedCallback(): void {
    this._rec?.dispose();
    super.disconnectedCallback();
  }

  protected render(): void {
    const toggleBtn = hEl(
      'button',
      {
        type: 'button',
        class: `ms-browser-btn ${this._listening ? 'ms-browser-btn--danger' : 'ms-browser-btn--primary'}`,
      },
      this._listening ? '停止听写' : '开始语音听写',
    );
    toggleBtn.addEventListener('click', () => {
      if (this._listening) {
        this._rec?.stop();
        this._listening = false;
        this.render();
        return;
      }
      const base = this._text;
      this._rec = createSpeechRecognizer({
        lang: 'zh-CN',
        onResult: ({ finalTranscript }) => {
          if (finalTranscript) {
            this._text = `${base}${finalTranscript}`;
            if (this.isConnected) this.render();
          }
        },
        onStateChange: (v) => {
          this._listening = v;
          if (this.isConnected) this.render();
        },
      });
      this._rec.start();
    });

    const speakBtn = hEl(
      'button',
      { type: 'button', class: 'ms-browser-btn', disabled: !isSpeechSynthesisSupported() },
      '朗读文本',
    );
    speakBtn.addEventListener('click', () => speakText(this._text, { lang: 'zh-CN' }));

    const ta = hEl('textarea', { class: 'ms-voice-input__area' }) as HTMLTextAreaElement;
    ta.value = this._text;
    ta.addEventListener('input', () => {
      this._text = ta.value;
    });

    this.replaceChildren(
      hEl('section', { class: 'ms-voice-input', 'data-listening': this._listening ? '' : null }, [
        hEl('div', { class: 'ms-browser-head' }, [
          hEl('h3', { class: 'ms-browser-title' }, '原生 <ms-voice-input> 语音听写与朗读'),
        ]),
        hEl('div', { class: 'ms-voice-input__controls' }, [toggleBtn, speakBtn]),
        ta,
      ]),
    );
  }
}

export class MsScreenRecorderElement extends MsElement {
  private _state: RecorderState = 'idle';
  private _elapsed = 0;
  private _url = '';
  private _ext: 'mp4' | 'webm' = 'webm';
  private _timer: number | undefined;
  private _ctrl = createScreenRecorder((s) => {
    this._state = s;
    if (this.isConnected) this.render();
  });

  override disconnectedCallback(): void {
    if (this._timer) clearInterval(this._timer);
    this._ctrl.dispose();
    if (this._url) URL.revokeObjectURL(this._url);
    super.disconnectedCallback();
  }

  protected render(): void {
    const supported = isScreenCaptureSupported();
    const canStart = supported || this._ctrl.canRecordCamera || this._ctrl.canRecordCanvas;
    const isIdle = this._state === 'idle' || this._state === 'stopped';
    const btn = hEl(
      'button',
      {
        type: 'button',
        class: `ms-browser-btn ${isIdle ? 'ms-browser-btn--primary' : 'ms-browser-btn--danger'}`,
        disabled: isIdle && !canStart,
      },
      isIdle ? (supported ? '开始录屏' : '镜头 / 画布录制') : '结束录制',
    );
    btn.addEventListener('click', async () => {
      if (isIdle) {
        this._elapsed = 0;
        const stream = await this._ctrl.start({ audio: true });
        if (stream) {
          this._timer = window.setInterval(() => {
            this._elapsed += 1000;
            if (this.isConnected) this.render();
          }, 1000);
        }
      } else {
        if (this._timer) clearInterval(this._timer);
        const res = await this._ctrl.stop();
        if (res) {
          if (this._url) URL.revokeObjectURL(this._url);
          this._url = res.url;
          this._ext = res.extension;
        }
        if (this.isConnected) this.render();
      }
    });

    this.replaceChildren(
      hEl('section', { class: 'ms-screen-recorder' }, [
        hEl('div', { class: 'ms-browser-head' }, [
          hEl('h3', { class: 'ms-browser-title' }, '原生 <ms-screen-recorder> 屏幕/移动录制器'),
          hEl('span', { class: 'ms-screen-recorder__timer' }, formatDurationMs(this._elapsed)),
        ]),
        hEl('div', { class: 'ms-screen-recorder__bar' }, [
          btn,
          this._url
            ? hEl(
                'a',
                { class: 'ms-browser-btn', href: this._url, download: `wc-record.${this._ext}` },
                `下载 ${this._ext.toUpperCase()}`,
              )
            : null,
        ]),
      ]),
    );
  }
}

export class MsGeolocationRadarElement extends MsElement {
  private _coord: GeoCoord | null = null;
  private _watching = false;
  private _err = '';
  private _stop: (() => void) | null = null;

  override disconnectedCallback(): void {
    this._stop?.();
    super.disconnectedCallback();
  }

  protected render(): void {
    const btn = hEl(
      'button',
      {
        type: 'button',
        class: `ms-browser-btn${!this._watching ? ' ms-browser-btn--primary' : ''}`,
        disabled: !isGeolocationSupported(),
      },
      this._watching ? '停止定位' : '启动定位采样',
    );
    btn.addEventListener('click', () => {
      if (this._watching) {
        this._stop?.();
        this._stop = null;
        this._watching = false;
        this.render();
        return;
      }
      this._err = '';
      this._watching = true;
      this.render();
      this._stop = watchGeoPosition({
        onPosition: (c) => {
          this._coord = c;
          if (this.isConnected) this.render();
        },
        onError: (m) => {
          this._err = m;
          this._watching = false;
          if (this.isConnected) this.render();
        },
      });
    });

    const anchor = { latitude: 31.2304, longitude: 121.4737 };
    this.replaceChildren(
      hEl('section', { class: 'ms-geo-radar' }, [
        hEl('div', { class: 'ms-browser-head' }, [
          hEl('div', {}, [
            hEl('h3', { class: 'ms-browser-title' }, '原生 <ms-geolocation-radar> 定位测距'),
            hEl('p', { class: 'ms-browser-sub' }, this._err || 'Haversine 球面测距'),
          ]),
          btn,
        ]),
        hEl('div', { class: 'ms-telemetry__grid' }, [
          hEl('div', { class: 'ms-telemetry__tile' }, [
            hEl('span', { class: 'ms-telemetry__label' }, '坐标'),
            hEl(
              'span',
              { class: 'ms-telemetry__value' },
              this._coord ? `${this._coord.latitude}, ${this._coord.longitude}` : '未采样',
            ),
          ]),
          hEl('div', { class: 'ms-telemetry__tile' }, [
            hEl('span', { class: 'ms-telemetry__label' }, '距参考地标'),
            hEl(
              'span',
              { class: 'ms-telemetry__value' },
              this._coord ? formatDistance(haversineDistanceMeters(this._coord, anchor)) : '-',
            ),
          ]),
        ]),
      ]),
    );
  }
}

export class MsIdlePresenceDetectorElement extends MsElement {
  private _status: IdleStatus = 'active';
  private _pct = 0;
  private _monitor = createIdleMonitor({
    thresholdMs: 10_000,
    onStatusChange: (s) => {
      this._status = s;
      if (this.isConnected) this.render();
    },
    onTick: (elapsed) => {
      this._pct = Math.min(100, Math.round((elapsed / 10_000) * 100));
      const fill = this.querySelector<HTMLElement>('.ms-idle-guard__fill');
      if (fill) fill.style.inlineSize = `${this._pct}%`;
    },
  });

  override connectedCallback(): void {
    this._monitor.start();
    super.connectedCallback();
  }

  override disconnectedCallback(): void {
    this._monitor.stop();
    super.disconnectedCallback();
  }

  protected render(): void {
    const resetBtn = hEl('button', { type: 'button', class: 'ms-browser-btn' }, '重置活跃态');
    resetBtn.addEventListener('click', () => {
      this._monitor.resetActivity();
      this._pct = 0;
      this.render();
    });

    this.replaceChildren(
      hEl('section', { class: 'ms-idle-guard', 'data-idle': this._status === 'idle' ? '' : null }, [
        hEl('div', { class: 'ms-browser-head' }, [
          hEl('div', {}, [
            hEl('h3', { class: 'ms-browser-title' }, '原生 <ms-idle-detector> 活跃守卫'),
            hEl(
              'p',
              { class: 'ms-browser-sub' },
              `当前状态：${this._status === 'active' ? '活跃 ✓' : '空闲告警'}`,
            ),
          ]),
          resetBtn,
        ]),
        hEl('div', { class: 'ms-idle-guard__meter' }, [
          hEl('div', { class: 'ms-idle-guard__fill', style: `inline-size:${this._pct}%` }),
        ]),
      ]),
    );
  }
}

export class MsFileSystemExplorerElement extends MsElement {
  private _entries: LocalFsEntry[] = [];
  private _active = '';
  private _content = '// 原生 <ms-filesystem-explorer> 文件编辑器';
  private _status = isFileSystemAccessSupported() ? '支持直连本地目录' : '自动降级至文件选择与导出';

  protected render(): void {
    const dirBtn = hEl(
      'button',
      { type: 'button', class: 'ms-browser-btn ms-browser-btn--primary' },
      '打开目录',
    );
    dirBtn.addEventListener('click', async () => {
      const res = await openLocalDirectory({ maxDepth: 2, maxEntries: 40 });
      if (!res) return;
      this._entries = res.entries;
      this._status = `已加载 ${res.rootName}（${res.entries.length} 项）`;
      this.render();
    });

    const fileInput = hEl('input', {
      type: 'file',
      multiple: true,
      class: 'ms-fs-explorer__hidden-input',
    }) as HTMLInputElement;
    fileInput.addEventListener('change', () => {
      if (!fileInput.files?.length) return;
      this._entries = entriesFromFileList(fileInput.files);
      this._status = `已载入 ${this._entries.length} 个文件`;
      this.render();
    });

    const saveBtn = hEl('button', { type: 'button', class: 'ms-browser-btn' }, '导出保存');
    saveBtn.addEventListener('click', async () => {
      await saveLocalTextFile(this._active || 'wc-note.txt', this._content);
    });

    const ta = hEl('textarea', { class: 'ms-fs-explorer__editor' }) as HTMLTextAreaElement;
    ta.value = this._content;
    ta.addEventListener('input', () => {
      this._content = ta.value;
    });

    const tree = hEl(
      'div',
      { class: 'ms-fs-explorer__tree' },
      this._entries.length === 0
        ? [hEl('p', { class: 'ms-browser-sub' }, '点击上方按钮载入本地目录或文件')]
        : this._entries.map((entry) => {
            const itemBtn = hEl(
              'button',
              {
                type: 'button',
                class: 'ms-fs-explorer__node',
                'data-active': this._active === entry.path ? '' : null,
              },
              `${entry.kind === 'directory' ? '📁' : '📄'} ${entry.name}`,
            );
            itemBtn.addEventListener('click', async () => {
              if (entry.kind !== 'file' || !entry.readText) return;
              this._active = entry.path;
              this._content = await entry.readText();
              if (this.isConnected) this.render();
            });
            return itemBtn;
          }),
    );

    this.replaceChildren(
      hEl('section', { class: 'ms-fs-explorer' }, [
        hEl('div', { class: 'ms-browser-head' }, [
          hEl('div', {}, [
            hEl('h3', { class: 'ms-browser-title' }, '原生 <ms-filesystem-explorer> 文件系统'),
            hEl('p', { class: 'ms-browser-sub' }, this._status),
          ]),
          hEl('div', { class: 'ms-screen-recorder__bar' }, [
            isFileSystemAccessSupported() ? dirBtn : null,
            hEl('label', { class: 'ms-browser-btn' }, ['选择文件', fileInput]),
            saveBtn,
          ]),
        ]),
        hEl('div', { class: 'ms-fs-explorer__split' }, [
          tree,
          hEl('div', { class: 'ms-fs-explorer__editor-wrap' }, [ta]),
        ]),
      ]),
    );
  }
}

export function registerBrowserParityElements(): void {
  defineElement('ms-browser-ai-probe', MsBrowserAiProbeElement);
  defineElement('ms-passkey-guard', MsPasskeyGuardElement);
  defineElement('ms-webgpu-bench', MsWebGpuBenchElement);
  defineElement('ms-image-transcoder', MsImageTranscoderElement);
  defineElement('ms-pip-window', MsPipWindowElement);
  defineElement('ms-audio-visualizer', MsWebAudioVisualizerElement);
  defineElement('ms-barcode-scanner', MsBarcodeScannerElement);
  defineElement('ms-voice-input', MsVoiceInputElement);
  defineElement('ms-screen-recorder', MsScreenRecorderElement);
  defineElement('ms-geolocation-radar', MsGeolocationRadarElement);
  defineElement('ms-idle-detector', MsIdlePresenceDetectorElement);
  defineElement('ms-filesystem-explorer', MsFileSystemExplorerElement);
}

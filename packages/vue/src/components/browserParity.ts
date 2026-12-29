import {
  type BrowserAiCapability,
  createAudioVisualizer,
  createPasskeyChallengePayload,
  createSyntheticSampleImageBlob,
  type DetectedBarcode,
  detectBarcodesFromFile,
  entriesFromFileList,
  formatDistance,
  type GeoCoord,
  getSupportedBarcodeFormats,
  haversineDistanceMeters,
  isBarcodeDetectorSupported,
  isFileSystemAccessSupported,
  isGeolocationSupported,
  type LocalFsEntry,
  openLocalDirectory,
  type PasskeyReadiness,
  probeBrowserAiCapabilities,
  probePasskeyReadiness,
  probeWebGpuAdapter,
  runVectorBench,
  saveLocalTextFile,
  summarizeWithBrowserAi,
  type TranscodeFormat,
  type TranscodeResult,
  transcodeImageBlob,
  type WebGpuProbeResult,
  watchGeoPosition,
} from '@magic-scope/browser';
import { defineComponent, h, onBeforeUnmount, onMounted, ref } from 'vue';

export const BrowserAiProbe = defineComponent({
  name: 'MsBrowserAiProbe',
  setup() {
    const caps = ref<BrowserAiCapability[]>(probeBrowserAiCapabilities());
    const input = ref(
      'magic-scope 现已实现 React、Vue 3 与 Web Components 全量组件对齐，底层由 OKLCH 极光令牌引擎、22 大纯自研复合场景与 21 项现代浏览器能力组件共同驱动。',
    );
    const summary = ref('');
    const engine = ref('');
    const busy = ref(false);

    const runSummarize = async () => {
      busy.value = true;
      try {
        const res = await summarizeWithBrowserAi(input.value);
        summary.value = res.summary;
        engine.value = res.engine;
      } finally {
        busy.value = false;
      }
    };

    return () =>
      h('section', { class: 'ms-hw-bridge' }, [
        h('div', { class: 'ms-browser-head' }, [
          h('div', null, [
            h('h3', { class: 'ms-browser-title' }, '浏览器端侧内置 AI 探测与摘要（Vue 3）'),
            h(
              'p',
              { class: 'ms-browser-sub' },
              '探测端侧 Prompt / Summarizer / Translator，未开启时零 Key 自动降级本地抽取式摘要',
            ),
          ]),
          h(
            'button',
            {
              type: 'button',
              class: 'ms-browser-btn ms-browser-btn--primary',
              disabled: busy.value,
              onClick: () => void runSummarize(),
            },
            busy.value ? '推理中…' : '执行端侧摘要',
          ),
        ]),
        h(
          'div',
          { class: 'ms-hw-bridge__grid' },
          caps.value.map((cap) =>
            h('div', { key: cap.id, class: 'ms-hw-bridge__card' }, [
              h('div', { class: 'ms-hw-bridge__name' }, cap.name),
              h('div', { class: 'ms-hw-bridge__api' }, cap.api),
              h(
                'span',
                { class: 'ms-browser-sub' },
                cap.supported ? '端侧已就绪 ✓' : '降级本地引擎',
              ),
            ]),
          ),
        ),
        h('textarea', {
          class: 'ms-opfs__textarea',
          'aria-label': '待摘要文本',
          value: input.value,
          onInput: (e: Event) => {
            input.value = (e.target as HTMLTextAreaElement).value;
          },
        }),
        summary.value
          ? h('div', { class: 'ms-hw-bridge__device' }, [
              h('strong', null, `摘要结果（${engine.value}）：`),
              h('span', null, summary.value),
            ])
          : null,
      ]);
  },
});

export const PasskeyGuard = defineComponent({
  name: 'MsPasskeyGuard',
  setup() {
    const info = ref<PasskeyReadiness | null>(null);
    const challengeJson = ref('');

    onMounted(() => {
      void probePasskeyReadiness().then((r) => {
        info.value = r;
      });
    });

    return () =>
      h('section', { class: 'ms-hw-bridge' }, [
        h('div', { class: 'ms-browser-head' }, [
          h('div', null, [
            h('h3', { class: 'ms-browser-title' }, 'WebAuthn / Passkeys 生物识别安全守卫（Vue 3）'),
            h(
              'p',
              { class: 'ms-browser-sub' },
              '探测本机平台认证器与自动填充就绪态，一键签发 FIDO2 Challenge',
            ),
          ]),
          h(
            'button',
            {
              type: 'button',
              class: 'ms-browser-btn ms-browser-btn--primary',
              onClick: () => {
                challengeJson.value = JSON.stringify(
                  createPasskeyChallengePayload('magic-scope-vue', 'magic'),
                  null,
                  2,
                );
              },
            },
            '生成 FIDO2 Challenge',
          ),
        ]),
        h('div', { class: 'ms-fullstack-hub__metrics' }, [
          h('div', { class: 'ms-fullstack-hub__metric' }, [
            h('span', { class: 'ms-fullstack-hub__label' }, 'WebAuthn API'),
            h(
              'span',
              { class: 'ms-fullstack-hub__val' },
              info.value?.supported ? '已支持 ✓' : '未开放',
            ),
          ]),
          h('div', { class: 'ms-fullstack-hub__metric' }, [
            h('span', { class: 'ms-fullstack-hub__label' }, '本机生物识别器'),
            h(
              'span',
              { class: 'ms-fullstack-hub__val' },
              info.value?.platformAuthenticator ? '可用 ✓' : '未检出',
            ),
          ]),
          h('div', { class: 'ms-fullstack-hub__metric' }, [
            h('span', { class: 'ms-fullstack-hub__label' }, '无感自动填充'),
            h(
              'span',
              { class: 'ms-fullstack-hub__val' },
              info.value?.conditionalMediation ? '支持 ✓' : '不支持',
            ),
          ]),
          h('div', { class: 'ms-fullstack-hub__metric' }, [
            h('span', { class: 'ms-fullstack-hub__label' }, '安全上下文'),
            h(
              'span',
              { class: 'ms-fullstack-hub__val' },
              info.value?.secureContext ? 'HTTPS / Local' : '非安全',
            ),
          ]),
        ]),
        challengeJson.value
          ? h('pre', { class: 'ms-mcp-console__pre' }, challengeJson.value)
          : null,
      ]);
  },
});

export const WebGpuBench = defineComponent({
  name: 'MsWebGpuBench',
  setup() {
    const gpu = ref<WebGpuProbeResult | null>(null);
    const bench = ref<{
      elements: number;
      elapsedMs: number;
      mflops: number;
      checksum: number;
    } | null>(null);

    onMounted(() => {
      void probeWebGpuAdapter().then((r) => {
        gpu.value = r;
      });
    });

    return () =>
      h('section', { class: 'ms-hw-bridge' }, [
        h('div', { class: 'ms-browser-head' }, [
          h('div', null, [
            h('h3', { class: 'ms-browser-title' }, 'WebGPU 显卡适配器探测 & 向量算力基准（Vue 3）'),
            h(
              'p',
              { class: 'ms-browser-sub' },
              '探测 navigator.gpu 适配器并实测 50 万 Float32 向量吞吐',
            ),
          ]),
          h(
            'button',
            {
              type: 'button',
              class: 'ms-browser-btn ms-browser-btn--primary',
              onClick: () => {
                bench.value = runVectorBench(500_000);
              },
            },
            '运行 50 万向量基准',
          ),
        ]),
        h('div', { class: 'ms-fullstack-hub__metrics' }, [
          h('div', { class: 'ms-fullstack-hub__metric' }, [
            h('span', { class: 'ms-fullstack-hub__label' }, 'WebGPU 支持'),
            h(
              'span',
              { class: 'ms-fullstack-hub__val' },
              gpu.value
                ? gpu.value.adapterAvailable
                  ? '硬件已就绪'
                  : gpu.value.supported
                    ? '无物理卡'
                    : '降级运行'
                : '探测中…',
            ),
          ]),
          h('div', { class: 'ms-fullstack-hub__metric' }, [
            h('span', { class: 'ms-fullstack-hub__label' }, '显卡架构'),
            h('span', { class: 'ms-fullstack-hub__val' }, gpu.value?.architecture ?? '-'),
          ]),
          h('div', { class: 'ms-fullstack-hub__metric' }, [
            h('span', { class: 'ms-fullstack-hub__label' }, '最大 2D 纹理'),
            h(
              'span',
              { class: 'ms-fullstack-hub__val' },
              gpu.value?.maxTextureDimension2D ? `${gpu.value.maxTextureDimension2D}px` : 'N/A',
            ),
          ]),
          h('div', { class: 'ms-fullstack-hub__metric' }, [
            h('span', { class: 'ms-fullstack-hub__label' }, '最新算力吞吐'),
            h(
              'span',
              { class: 'ms-fullstack-hub__val' },
              bench.value ? `${bench.value.mflops} MFLOPS` : '待测试',
            ),
          ]),
        ]),
        bench.value
          ? h('div', { class: 'ms-hw-bridge__device' }, [
              h(
                'span',
                null,
                `完成 ${bench.value.elements.toLocaleString()} 元素乘加计算 · 耗时 ${bench.value.elapsedMs} ms`,
              ),
              h('span', { class: 'ms-browser-sub' }, `校验和 ${bench.value.checksum}`),
            ])
          : null,
      ]);
  },
});

export const ImageTranscoder = defineComponent({
  name: 'MsImageTranscoder',
  setup() {
    const format = ref<TranscodeFormat>('image/webp');
    const quality = ref(0.8);
    const maxWidth = ref(960);
    const busy = ref(false);
    const srcUrl = ref('');
    const outUrl = ref('');
    const result = ref<TranscodeResult | null>(null);
    const error = ref('');

    onBeforeUnmount(() => {
      if (srcUrl.value) URL.revokeObjectURL(srcUrl.value);
      if (outUrl.value) URL.revokeObjectURL(outUrl.value);
    });

    const runBlob = async (blob: Blob) => {
      busy.value = true;
      error.value = '';
      try {
        if (srcUrl.value) URL.revokeObjectURL(srcUrl.value);
        srcUrl.value = URL.createObjectURL(blob);
        const res = await transcodeImageBlob(blob, {
          format: format.value,
          quality: quality.value,
          maxWidth: maxWidth.value,
        });
        if (outUrl.value) URL.revokeObjectURL(outUrl.value);
        outUrl.value = URL.createObjectURL(res.blob);
        result.value = res;
      } catch (e) {
        error.value = e instanceof Error ? e.message : '转码失败';
      } finally {
        busy.value = false;
      }
    };

    const runSample = async () => {
      const sample = await createSyntheticSampleImageBlob(1200, 720);
      await runBlob(sample);
    };

    return () =>
      h('section', { class: 'ms-transcoder' }, [
        h('div', { class: 'ms-browser-head' }, [
          h('div', null, [
            h('h3', { class: 'ms-browser-title' }, 'OffscreenCanvas 本地图片转码与压缩（Vue 3）'),
            h(
              'p',
              { class: 'ms-browser-sub' },
              '纯客户端零上传将大图转为 WebP / JPEG / PNG 并实时对比体积',
            ),
          ]),
          h(
            'button',
            {
              type: 'button',
              class: 'ms-browser-btn ms-browser-btn--primary',
              disabled: busy.value,
              onClick: () => void runSample(),
            },
            busy.value ? '转码中…' : '生成极光测试图并转码',
          ),
        ]),
        h('div', { class: 'ms-transcoder__controls' }, [
          h(
            'select',
            {
              class: 'ms-transcoder__select',
              'aria-label': '目标格式',
              value: format.value,
              onChange: (e: Event) => {
                format.value = (e.target as HTMLSelectElement).value as TranscodeFormat;
              },
            },
            [
              h('option', { value: 'image/webp' }, 'WebP（推荐）'),
              h('option', { value: 'image/jpeg' }, 'JPEG'),
              h('option', { value: 'image/png' }, 'PNG'),
            ],
          ),
          h('label', { class: 'ms-browser-sub' }, [
            `质量 ${Math.round(quality.value * 100)}% `,
            h('input', {
              type: 'range',
              class: 'ms-transcoder__range',
              min: 0.2,
              max: 1,
              step: 0.05,
              value: quality.value,
              onInput: (e: Event) => {
                quality.value = Number((e.target as HTMLInputElement).value);
              },
            }),
          ]),
          h('label', { class: 'ms-browser-btn' }, [
            '选择本地图片',
            h('input', {
              type: 'file',
              accept: 'image/*',
              class: 'ms-fs-explorer__hidden-input',
              onChange: (e: Event) => {
                const file = (e.target as HTMLInputElement).files?.[0];
                if (file) void runBlob(file);
              },
            }),
          ]),
        ]),
        error.value ? h('p', { class: 'ms-browser-sub' }, error.value) : null,
        result.value
          ? h('div', { class: 'ms-transcoder__compare' }, [
              h('div', { class: 'ms-transcoder__preview-card' }, [
                h('strong', null, '原图'),
                srcUrl.value
                  ? h('img', { class: 'ms-transcoder__img', src: srcUrl.value, alt: '原图' })
                  : null,
                h('div', { class: 'ms-transcoder__stats' }, [
                  h('span', null, `${(result.value.originalBytes / 1024).toFixed(1)} KB`),
                ]),
              ]),
              h('div', { class: 'ms-transcoder__preview-card' }, [
                h('strong', null, `转码产物（${result.value.format}）`),
                outUrl.value
                  ? h('img', { class: 'ms-transcoder__img', src: outUrl.value, alt: '产物' })
                  : null,
                h('div', { class: 'ms-transcoder__stats' }, [
                  h('span', null, `${(result.value.outputBytes / 1024).toFixed(1)} KB`),
                  h(
                    'span',
                    { class: 'ms-transcoder__saving' },
                    `节省 ${result.value.savedPercent}%`,
                  ),
                  h('span', null, `${result.value.elapsedMs}ms · ${result.value.engine}`),
                ]),
              ]),
            ])
          : null,
      ]);
  },
});

export const WebAudioVisualizer = defineComponent({
  name: 'MsWebAudioVisualizer',
  setup() {
    const canvasRef = ref<HTMLCanvasElement | null>(null);
    const active = ref<'idle' | 'synth' | 'mic'>('idle');
    const peakDb = ref(-60);
    const dominantHz = ref(0);
    const ctrl = createAudioVisualizer(256);
    let rafId = 0;

    const drawLoop = () => {
      const m = ctrl.sample();
      const canvas = canvasRef.value;
      if (m && canvas) {
        peakDb.value = m.peakDb;
        dominantHz.value = m.dominantHz;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const ht = canvas.height;
          ctx.clearRect(0, 0, w, ht);
          const bars = 36;
          const step = Math.max(1, Math.floor(m.frequencyData.length / bars));
          const bw = w / bars;
          for (let i = 0; i < bars; i++) {
            const v = (m.frequencyData[i * step] ?? 0) / 255;
            const bh = Math.max(4, v * (ht - 12));
            ctx.fillStyle = `hsl(${220 + i * 3} 82% 60%)`;
            ctx.fillRect(i * bw + 2, ht - bh, Math.max(2, bw - 4), bh);
          }
        }
      }
      if (active.value !== 'idle') rafId = requestAnimationFrame(drawLoop);
    };

    const stopAll = () => {
      cancelAnimationFrame(rafId);
      ctrl.stop();
      active.value = 'idle';
    };

    onBeforeUnmount(stopAll);

    const startSynth = async () => {
      const ok = await ctrl.startSynth();
      if (ok) {
        active.value = 'synth';
        rafId = requestAnimationFrame(drawLoop);
      }
    };

    return () =>
      h('section', { class: 'ms-audio-viz' }, [
        h('div', { class: 'ms-browser-head' }, [
          h('div', null, [
            h('h3', { class: 'ms-browser-title' }, 'Web Audio 实时频谱分析仪（Vue 3）'),
            h('p', { class: 'ms-browser-sub' }, '内置极光和弦合成源或麦克风实时 FFT 频谱'),
          ]),
          h('div', { class: 'ms-screen-recorder__bar' }, [
            active.value === 'idle'
              ? h(
                  'button',
                  {
                    type: 'button',
                    class: 'ms-browser-btn ms-browser-btn--primary',
                    disabled: !ctrl.supported,
                    onClick: () => void startSynth(),
                  },
                  '启动极光合成源',
                )
              : h(
                  'button',
                  {
                    type: 'button',
                    class: 'ms-browser-btn ms-browser-btn--danger',
                    onClick: stopAll,
                  },
                  '停止采样',
                ),
          ]),
        ]),
        h('canvas', { ref: canvasRef, class: 'ms-audio-viz__canvas', width: 480, height: 180 }),
        h('div', { class: 'ms-audio-viz__metrics' }, [
          h('span', null, `状态：${active.value === 'idle' ? '待机' : '采样中'}`),
          h('span', null, `峰值：${peakDb.value} dB`),
          h('span', null, `主频：${dominantHz.value} Hz`),
        ]),
      ]);
  },
});

export const BarcodeScanner = defineComponent({
  name: 'MsBarcodeScanner',
  setup() {
    const supported = isBarcodeDetectorSupported();
    const formats = ref<string[]>([]);
    const hits = ref<DetectedBarcode[]>([]);
    const status = ref(
      supported ? '可上传含二维码/条形码的本地图片识别' : '当前浏览器未开放 BarcodeDetector',
    );

    onMounted(() => {
      void getSupportedBarcodeFormats().then((f) => {
        formats.value = f;
      });
    });

    const onFile = async (e: Event) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      status.value = '识别中…';
      hits.value = await detectBarcodesFromFile(file);
      status.value =
        hits.value.length > 0 ? `已识别 ${hits.value.length} 项码值` : '未检测到条码/二维码';
    };

    return () =>
      h('section', { class: 'ms-barcode' }, [
        h('div', { class: 'ms-browser-head' }, [
          h('div', null, [
            h('h3', { class: 'ms-browser-title' }, '原生 BarcodeDetector 条码识别（Vue 3）'),
            h('p', { class: 'ms-browser-sub' }, status.value),
          ]),
          h('label', { class: 'ms-browser-btn ms-browser-btn--primary' }, [
            '拍照 / 识别图片',
            h('input', {
              type: 'file',
              accept: 'image/*',
              capture: 'environment',
              class: 'ms-fs-explorer__hidden-input',
              onChange: (e: Event) => void onFile(e),
            }),
          ]),
        ]),
        h(
          'p',
          { class: 'ms-browser-sub' },
          formats.value.length > 0
            ? `支持码制：${formats.value.slice(0, 6).join(' · ')}`
            : '降级态：支持标准文件选择回退',
        ),
        hits.value.length > 0
          ? h(
              'div',
              { class: 'ms-barcode__results' },
              hits.value.map((item, i) =>
                h('div', { key: `${item.rawValue}-${i}`, class: 'ms-barcode__hit' }, [
                  h('span', null, item.rawValue),
                  h('strong', null, item.format),
                ]),
              ),
            )
          : null,
      ]);
  },
});

export const GeolocationRadar = defineComponent({
  name: 'MsGeolocationRadar',
  setup() {
    const supported = isGeolocationSupported();
    const coord = ref<GeoCoord | null>(null);
    const err = ref('');
    const watching = ref(false);
    let stopWatch: (() => void) | null = null;
    const anchor = { latitude: 31.2304, longitude: 121.4737 };

    const toggle = () => {
      if (watching.value) {
        stopWatch?.();
        stopWatch = null;
        watching.value = false;
        return;
      }
      err.value = '';
      watching.value = true;
      stopWatch = watchGeoPosition({
        onPosition: (c) => {
          coord.value = c;
        },
        onError: (m) => {
          err.value = m;
          watching.value = false;
        },
      });
    };

    onBeforeUnmount(() => stopWatch?.());

    return () =>
      h('section', { class: 'ms-geo-radar' }, [
        h('div', { class: 'ms-browser-head' }, [
          h('div', null, [
            h('h3', { class: 'ms-browser-title' }, '高精度地理定位与球面测距雷达（Vue 3）'),
            h(
              'p',
              { class: 'ms-browser-sub' },
              err.value || '基于 Haversine 纯数学公式计算距参考地标直线距离',
            ),
          ]),
          h(
            'button',
            {
              type: 'button',
              class: ['ms-browser-btn', !watching.value && 'ms-browser-btn--primary'],
              disabled: !supported,
              onClick: toggle,
            },
            watching.value ? '停止定位' : '启动定位采样',
          ),
        ]),
        h('div', { class: 'ms-telemetry__grid' }, [
          h('div', { class: 'ms-telemetry__tile' }, [
            h('span', { class: 'ms-telemetry__label' }, '经纬度'),
            h(
              'span',
              { class: 'ms-telemetry__value' },
              coord.value ? `${coord.value.latitude}, ${coord.value.longitude}` : '未采样',
            ),
          ]),
          h('div', { class: 'ms-telemetry__tile' }, [
            h('span', { class: 'ms-telemetry__label' }, '定位精度'),
            h(
              'span',
              { class: 'ms-telemetry__value' },
              coord.value ? `±${coord.value.accuracyMeters} m` : '-',
            ),
          ]),
          h('div', { class: 'ms-telemetry__tile' }, [
            h('span', { class: 'ms-telemetry__label' }, '距上海人民广场'),
            h(
              'span',
              { class: 'ms-telemetry__value' },
              coord.value ? formatDistance(haversineDistanceMeters(coord.value, anchor)) : '-',
            ),
          ]),
        ]),
      ]);
  },
});

export const FileSystemExplorer = defineComponent({
  name: 'MsFileSystemExplorer',
  setup() {
    const supported = isFileSystemAccessSupported();
    const rootName = ref('未打开目录');
    const entries = ref<LocalFsEntry[]>([]);
    const activePath = ref('');
    const content = ref(
      '// 选择本地目录或文件后，可在此实时预览并导出保存\nexport const magicScope = "vue3-fs";',
    );
    const status = ref(
      supported ? '支持 File System Access API 直连本地目录' : '自动降级至多文件选择 + Blob 导出',
    );

    const pickDir = async () => {
      const res = await openLocalDirectory({ maxDepth: 2, maxEntries: 60 });
      if (!res) return;
      rootName.value = res.rootName;
      entries.value = res.entries;
      status.value = `已加载目录：${res.rootName}（${res.entries.length} 项）`;
    };

    const pickFiles = (e: Event) => {
      const files = (e.target as HTMLInputElement).files;
      if (!files || files.length === 0) return;
      rootName.value = '已选本地文件';
      entries.value = entriesFromFileList(files);
      status.value = `已载入 ${entries.value.length} 个文件`;
    };

    const openEntry = async (entry: LocalFsEntry) => {
      if (entry.kind !== 'file' || !entry.readText) return;
      activePath.value = entry.path;
      content.value = await entry.readText();
    };

    const saveFile = async () => {
      const ok = await saveLocalTextFile(activePath.value || 'magic-scope-note.txt', content.value);
      status.value = ok ? '已保存到本地 ✓' : '已取消保存';
    };

    return () =>
      h('section', { class: 'ms-fs-explorer' }, [
        h('div', { class: 'ms-browser-head' }, [
          h('div', null, [
            h('h3', { class: 'ms-browser-title' }, '本地文件系统直连浏览器（Vue 3）'),
            h('p', { class: 'ms-browser-sub' }, status.value),
          ]),
          h('div', { class: 'ms-screen-recorder__bar' }, [
            supported
              ? h(
                  'button',
                  {
                    type: 'button',
                    class: 'ms-browser-btn ms-browser-btn--primary',
                    onClick: () => void pickDir(),
                  },
                  '打开本地目录',
                )
              : null,
            h('label', { class: 'ms-browser-btn' }, [
              '选择文件',
              h('input', {
                type: 'file',
                multiple: true,
                class: 'ms-fs-explorer__hidden-input',
                onChange: pickFiles,
              }),
            ]),
            h(
              'button',
              { type: 'button', class: 'ms-browser-btn', onClick: () => void saveFile() },
              '导出保存',
            ),
          ]),
        ]),
        h('div', { class: 'ms-fs-explorer__split' }, [
          h(
            'div',
            { class: 'ms-fs-explorer__tree' },
            entries.value.length === 0
              ? [h('p', { class: 'ms-browser-sub' }, `${rootName.value} · 点击上方按钮加载`)]
              : entries.value.map((entry) =>
                  h(
                    'button',
                    {
                      key: entry.path,
                      type: 'button',
                      class: 'ms-fs-explorer__node',
                      'data-active': activePath.value === entry.path ? '' : undefined,
                      onClick: () => void openEntry(entry),
                    },
                    `${entry.kind === 'directory' ? '📁' : '📄'} ${entry.name}`,
                  ),
                ),
          ),
          h('div', { class: 'ms-fs-explorer__editor-wrap' }, [
            h('textarea', {
              class: 'ms-fs-explorer__editor',
              'aria-label': '文件内容编辑器',
              value: content.value,
              onInput: (e: Event) => {
                content.value = (e.target as HTMLTextAreaElement).value;
              },
            }),
          ]),
        ]),
      ]);
  },
});

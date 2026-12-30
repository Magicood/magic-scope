import {
  createAudioVisualizer,
  createIdleMonitor,
  type DetectedBarcode,
  type DeviceTelemetrySnapshot,
  decryptAesGcm,
  detectBarcodesFromFile,
  detectBarcodesFromSource,
  digestText,
  encryptAesGcm,
  formatDistance,
  type GeoCoord,
  generateSecureToken,
  haversineDistanceMeters,
  type IdleStatus,
  isBarcodeDetectorSupported,
  isMobileCameraSupported,
  isWebAudioSupported,
  isWebCryptoSupported,
  readDeviceTelemetry,
  watchGeoPosition,
} from '@magic-scope/browser';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Select } from '../components/Select';

/* ============================================================================
 * 1. WebAudioVisualizer —— Web Audio API + AnalyserNode 实时频谱与波形仪
 * ============================================================================ */

export interface WebAudioVisualizerProps {
  className?: string;
}

export function WebAudioVisualizer({ className }: WebAudioVisualizerProps) {
  const [mode, setMode] = useState<'bars' | 'wave'>('bars');
  const [source, setSource] = useState<'idle' | 'synth' | 'mic'>('idle');
  const [peakDb, setPeakDb] = useState(-60);
  const [dominantHz, setDominantHz] = useState(0);
  const [notice, setNotice] = useState('可零权限启动内置极光合成和弦，或开启麦克风实时分析');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ctrlRef = useRef<ReturnType<typeof createAudioVisualizer> | null>(null);
  const supported = useMemo(() => isWebAudioSupported(), []);

  useEffect(() => {
    if (source === 'idle') return;
    let raf = 0;
    const draw = () => {
      const canvas = canvasRef.current;
      const metrics = ctrlRef.current?.sample();
      if (canvas && metrics) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          ctx.clearRect(0, 0, w, h);
          const primary =
            getComputedStyle(canvas).getPropertyValue('--ms-color-primary').trim() || '#8B5CF6';
          const accent =
            getComputedStyle(canvas).getPropertyValue('--ms-color-accent').trim() || '#38BDF8';

          if (mode === 'bars') {
            const count = 48;
            const barW = w / count;
            for (let i = 0; i < count; i += 1) {
              const v = (metrics.frequencyData[i] ?? 0) / 255;
              const barH = Math.max(4, v * (h - 16));
              const grad = ctx.createLinearGradient(0, h, 0, h - barH);
              grad.addColorStop(0, primary);
              grad.addColorStop(1, accent);
              ctx.fillStyle = grad;
              ctx.fillRect(i * barW + 2, h - barH - 4, Math.max(2, barW - 4), barH);
            }
          } else {
            ctx.strokeStyle = primary;
            ctx.lineWidth = 2;
            ctx.beginPath();
            const buf = metrics.timeDomainData;
            for (let i = 0; i < buf.length; i += 1) {
              const x = (i / (buf.length - 1)) * w;
              const y = ((buf[i] ?? 128) / 255) * h;
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.stroke();
          }
        }
        setPeakDb(metrics.peakDb);
        setDominantHz(metrics.dominantHz);
      }
      raf = window.requestAnimationFrame(draw);
    };
    raf = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(raf);
  }, [mode, source]);

  useEffect(() => {
    return () => {
      ctrlRef.current?.stop();
    };
  }, []);

  const startSynth = async () => {
    const ctrl = ctrlRef.current ?? createAudioVisualizer(256);
    ctrlRef.current = ctrl;
    const ok = await ctrl.startSynth();
    if (ok) {
      setSource('synth');
      setNotice('内置四音极光和弦合成器运行中（零外部音频文件）');
    }
  };

  const startMic = async () => {
    const ctrl = ctrlRef.current ?? createAudioVisualizer(256);
    ctrlRef.current = ctrl;
    const ok = await ctrl.startMicrophone();
    if (ok) {
      setSource('mic');
      setNotice('麦克风实时采集分析中');
    } else {
      setNotice('未能获取麦克风权限，可改用内置合成信号源体验');
    }
  };

  const stop = () => {
    ctrlRef.current?.stop();
    setSource('idle');
    setPeakDb(-60);
    setDominantHz(0);
    setNotice('已停止音频引擎');
  };

  return (
    <section className={['ms-audio-viz', className].filter(Boolean).join(' ')}>
      <div className="ms-browser-head">
        <div>
          <h3 className="ms-browser-title">Web Audio 实时频谱与示波器</h3>
          <p className="ms-browser-sub">{notice}</p>
        </div>
        <div className="ms-eyedropper__actions">
          <button
            type="button"
            className={['ms-browser-btn', source === 'synth' && 'ms-browser-btn--primary']
              .filter(Boolean)
              .join(' ')}
            disabled={!supported}
            onClick={startSynth}
          >
            播放合成信号
          </button>
          <button
            type="button"
            className={['ms-browser-btn', source === 'mic' && 'ms-browser-btn--primary']
              .filter(Boolean)
              .join(' ')}
            disabled={!supported}
            onClick={startMic}
          >
            麦克风采集
          </button>
          {source !== 'idle' && (
            <button type="button" className="ms-browser-btn ms-browser-btn--danger" onClick={stop}>
              停止
            </button>
          )}
        </div>
      </div>

      <canvas ref={canvasRef} className="ms-audio-viz__canvas" width={540} height={184} />

      <div className="ms-browser-head">
        <div className="ms-audio-viz__metrics">
          <span>电平：{peakDb} dB</span>
          <span>主频：{dominantHz} Hz</span>
        </div>
        <div className="ms-eyedropper__actions">
          <button
            type="button"
            className={['ms-browser-btn', mode === 'bars' && 'ms-browser-btn--primary']
              .filter(Boolean)
              .join(' ')}
            onClick={() => setMode('bars')}
          >
            FFT 频谱柱
          </button>
          <button
            type="button"
            className={['ms-browser-btn', mode === 'wave' && 'ms-browser-btn--primary']
              .filter(Boolean)
              .join(' ')}
            onClick={() => setMode('wave')}
          >
            时域示波器
          </button>
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
 * 2. BarcodeScanner —— 原生 BarcodeDetector 条码 / 二维码识别器
 * ============================================================================ */

export interface BarcodeScannerProps {
  onDetect?: (items: DetectedBarcode[]) => void;
  className?: string;
}

export function BarcodeScanner({ onDetect, className }: BarcodeScannerProps) {
  const [scanning, setScanning] = useState(false);
  const [hits, setHits] = useState<DetectedBarcode[]>([]);
  const [manualCode, setManualCode] = useState('');
  const supported = useMemo(() => isBarcodeDetectorSupported(), []);
  const cameraSupported = useMemo(() => isMobileCameraSupported(), []);
  const [status, setStatus] = useState(
    supported
      ? '支持原生后置摄像头实时扫码或从相册/拍照图片离线识别二维码与条码'
      : '当前内核（如 iOS Safari）未开放 BarcodeDetector，已自动切换为后置取景 + 拍照/手动录入降级模式',
  );
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);

  const stopCamera = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      for (const t of streamRef.current.getTracks()) t.stop();
      streamRef.current = null;
    }
    setScanning(false);
  }, []);

  useEffect(() => stopCamera, [stopCamera]);

  const startCamera = async () => {
    if (!cameraSupported) {
      setStatus('当前环境未开放摄像头，请直接拍照导入或手动输入条码');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
      });
      streamRef.current = stream;
      setScanning(true);
      setStatus(
        supported
          ? '后置摄像头扫码中，将二维码置于画面中央…'
          : '后置取景已开启（iOS Safari 无原生解码器，请点击拍照或手动录入条码）',
      );
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      }, 40);
      if (supported) {
        timerRef.current = window.setInterval(async () => {
          if (!videoRef.current || videoRef.current.readyState < 2) return;
          const found = await detectBarcodesFromSource(videoRef.current);
          if (found.length > 0) {
            setHits(found);
            onDetect?.(found);
            setStatus(`成功识别 ${found.length} 个条码`);
          }
        }, 450);
      }
    } catch {
      setStatus('未获得摄像头权限，可点击「拍照/选图」或下方手动录入');
    }
  };

  const onFilePick = async (file: File | undefined) => {
    if (!file) return;
    if (!supported) {
      const fallbackHit: DetectedBarcode = {
        rawValue: `已载入图片：${file.name}（${Math.round(file.size / 1024)} KB · 需服务端/原生解码）`,
        format: 'ios-photo-fallback',
      };
      setHits([fallbackHit]);
      onDetect?.([fallbackHit]);
      setStatus('当前内核无原生 BarcodeDetector，已通过系统相机接管图片采集');
      return;
    }
    const found = await detectBarcodesFromFile(file);
    setHits(found);
    onDetect?.(found);
    setStatus(found.length > 0 ? `从图片识别到 ${found.length} 条结果` : '未在图片中检测到条码');
  };

  const submitManual = () => {
    const val = manualCode.trim();
    if (!val) return;
    const item: DetectedBarcode = { rawValue: val, format: 'manual_input' };
    setHits((prev) => [item, ...prev.slice(0, 4)]);
    onDetect?.([item]);
    setManualCode('');
    setStatus(`已录入条码：${val}`);
  };

  return (
    <section className={['ms-barcode', className].filter(Boolean).join(' ')}>
      <div className="ms-browser-head">
        <div>
          <h3 className="ms-browser-title">原生二维码 / 条码识别器</h3>
          <p className="ms-browser-sub">{status}</p>
        </div>
        <div className="ms-eyedropper__actions">
          {!scanning ? (
            <button
              type="button"
              className="ms-browser-btn ms-browser-btn--primary"
              disabled={!cameraSupported}
              onClick={startCamera}
            >
              {supported ? '摄像头扫码' : '后置取景'}
            </button>
          ) : (
            <button
              type="button"
              className="ms-browser-btn ms-browser-btn--danger"
              onClick={stopCamera}
            >
              关闭镜头
            </button>
          )}
          <button type="button" className="ms-browser-btn" onClick={() => fileRef.current?.click()}>
            拍照 / 选图
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="ms-fs-explorer__hidden-input"
            aria-label="拍照或上传条码图片"
            onChange={(e) => void onFilePick(e.target.files?.[0])}
          />
        </div>
      </div>

      {!supported && (
        <div
          className="ms-vv-phone__bar"
          style={{
            borderRadius: 'var(--ms-radius-md)',
            border: '1px solid var(--ms-color-border)',
          }}
        >
          <input
            type="text"
            className="ms-vv-phone__input"
            placeholder="iOS / 降级手动输入条码编号或链接…"
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') submitManual();
            }}
          />
          <button type="button" className="ms-browser-btn" onClick={submitManual}>
            录入
          </button>
        </div>
      )}

      {scanning && (
        <video ref={videoRef} className="ms-barcode__preview" muted playsInline>
          <track kind="captions" />
        </video>
      )}

      {hits.length > 0 && (
        <div className="ms-barcode__results">
          {hits.map((item) => (
            <div key={`${item.format}-${item.rawValue}`} className="ms-barcode__hit">
              <span>{item.rawValue}</span>
              <strong>{item.format}</strong>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

/* ============================================================================
 * 3. DeviceTelemetry —— 硬件 / 网络 / 电量 / 存储配额实时遥测仪表盘
 * ============================================================================ */

export function DeviceTelemetry({ className }: { className?: string }) {
  const [snap, setSnap] = useState<DeviceTelemetrySnapshot | null>(null);

  const refresh = useCallback(() => {
    void readDeviceTelemetry().then(setSnap);
  }, []);

  useEffect(() => {
    refresh();
    window.addEventListener('online', refresh);
    window.addEventListener('offline', refresh);
    return () => {
      window.removeEventListener('online', refresh);
      window.removeEventListener('offline', refresh);
    };
  }, [refresh]);

  return (
    <section className={['ms-telemetry', className].filter(Boolean).join(' ')}>
      <div className="ms-browser-head">
        <div>
          <h3 className="ms-browser-title">设备硬件与网络实时遥测</h3>
          <p className="ms-browser-sub">
            聚合 Battery / NetworkInfo / StorageManager / Hardware API
          </p>
        </div>
        <button type="button" className="ms-browser-btn" onClick={refresh}>
          刷新采样
        </button>
      </div>

      <div className="ms-telemetry__grid">
        <div className="ms-telemetry__tile">
          <span className="ms-telemetry__label">网络状态</span>
          <span className="ms-telemetry__value">
            {snap
              ? snap.online
                ? `在线 · ${snap.network.effectiveType.toUpperCase()}`
                : '离线'
              : '探测中…'}
          </span>
        </div>
        <div className="ms-telemetry__tile">
          <span className="ms-telemetry__label">下行带宽 / RTT</span>
          <span className="ms-telemetry__value">
            {snap?.network.downlinkMbps != null
              ? `${snap.network.downlinkMbps} Mbps / ${snap.network.rttMs ?? '-'}ms`
              : '未开放'}
          </span>
        </div>
        <div className="ms-telemetry__tile">
          <span className="ms-telemetry__label">CPU 逻辑核心 / 内存</span>
          <span className="ms-telemetry__value">
            {snap?.cpuCores ?? '-'} 核 / {snap?.memoryGb != null ? `${snap.memoryGb} GB` : '受限'}
          </span>
        </div>
        <div className="ms-telemetry__tile">
          <span className="ms-telemetry__label">电池电量</span>
          <span className="ms-telemetry__value">
            {snap?.battery.levelPct != null
              ? `${snap.battery.levelPct}% ${snap.battery.charging ? '⚡充电中' : '放电中'}`
              : '未开放'}
          </span>
        </div>
        <div className="ms-telemetry__tile">
          <span className="ms-telemetry__label">源站存储已用 / 配额</span>
          <span className="ms-telemetry__value">
            {snap?.storage.quotaMb != null
              ? `${snap.storage.usageMb ?? 0} MB / ${(snap.storage.quotaMb / 1024).toFixed(1)} GB`
              : '未开放'}
          </span>
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
 * 4. GeolocationRadar —— 高精度地理定位与 Haversine 球面测距雷达
 * ============================================================================ */

const DEFAULT_ANCHOR = { label: '上海人民广场', latitude: 31.2304, longitude: 121.4737 };

export function GeolocationRadar({ className }: { className?: string }) {
  const [coord, setCoord] = useState<GeoCoord | null>(null);
  const [watching, setWatching] = useState(false);
  const [msg, setMsg] = useState('点击启动实时定位，或用模拟坐标测试 Haversine 球面测距');
  const stopRef = useRef<(() => void) | null>(null);

  useEffect(() => () => stopRef.current?.(), []);

  const toggleWatch = () => {
    if (watching) {
      stopRef.current?.();
      stopRef.current = null;
      setWatching(false);
      setMsg('已停止定位监听');
      return;
    }
    setWatching(true);
    setMsg('正在请求浏览器定位…');
    stopRef.current = watchGeoPosition({
      onPosition: (c) => {
        setCoord(c);
        setMsg(`已锁定精度 ±${c.accuracyMeters}m`);
      },
      onError: (err) => {
        setMsg(`定位受限：${err}`);
        setWatching(false);
      },
    });
  };

  const distance = coord ? haversineDistanceMeters(coord, DEFAULT_ANCHOR) : null;

  return (
    <section className={['ms-geo-radar', className].filter(Boolean).join(' ')}>
      <div className="ms-browser-head">
        <div>
          <h3 className="ms-browser-title">高精度地理定位与球面测距</h3>
          <p className="ms-browser-sub">{msg}</p>
        </div>
        <div className="ms-eyedropper__actions">
          <button
            type="button"
            className={['ms-browser-btn', !watching && 'ms-browser-btn--primary']
              .filter(Boolean)
              .join(' ')}
            onClick={toggleWatch}
          >
            {watching ? '停止定位' : '获取实时坐标'}
          </button>
          <button
            type="button"
            className="ms-browser-btn"
            onClick={() => {
              setCoord({
                latitude: 31.2397,
                longitude: 121.4998,
                accuracyMeters: 12,
                timestamp: Date.now(),
              });
              setMsg('已加载陆家嘴示例坐标');
            }}
          >
            模拟坐标
          </button>
        </div>
      </div>

      <div className="ms-telemetry__grid">
        <div className="ms-telemetry__tile">
          <span className="ms-telemetry__label">纬度 / 经度</span>
          <span className="ms-telemetry__value">
            {coord ? `${coord.latitude}, ${coord.longitude}` : '尚未获取'}
          </span>
        </div>
        <div className="ms-telemetry__tile">
          <span className="ms-telemetry__label">距「{DEFAULT_ANCHOR.label}」球面距离</span>
          <span className="ms-telemetry__value">
            {distance !== null ? formatDistance(distance) : '—'}
          </span>
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
 * 5. IdlePresenceDetector —— 用户活跃态与防挂机自动锁屏守卫
 * ============================================================================ */

export interface IdlePresenceDetectorProps {
  thresholdSeconds?: number;
  className?: string;
}

export function IdlePresenceDetector({
  thresholdSeconds = 10,
  className,
}: IdlePresenceDetectorProps) {
  const [threshold, setThreshold] = useState(thresholdSeconds);
  const [status, setStatus] = useState<IdleStatus>('active');
  const [remainingMs, setRemainingMs] = useState(thresholdSeconds * 1000);
  const ctrlRef = useRef<ReturnType<typeof createIdleMonitor> | null>(null);

  useEffect(() => {
    const ctrl = createIdleMonitor({
      thresholdMs: threshold * 1000,
      onStatusChange: setStatus,
      onTick: (_e, rem) => setRemainingMs(rem),
    });
    ctrlRef.current = ctrl;
    ctrl.start();
    return () => ctrl.stop();
  }, [threshold]);

  const pct = Math.max(0, Math.min(100, Math.round((remainingMs / (threshold * 1000)) * 100)));

  return (
    <section
      className={['ms-idle-guard', className].filter(Boolean).join(' ')}
      data-idle={status === 'idle' ? '' : undefined}
    >
      <div className="ms-browser-head">
        <div>
          <h3 className="ms-browser-title">用户活跃态与挂机检测守卫</h3>
          <p className="ms-browser-sub">
            {status === 'active'
              ? `当前活跃 · 静置 ${(remainingMs / 1000).toFixed(1)}s 后转为空闲态`
              : '已进入空闲态（移动鼠标或按键立即唤醒）'}
          </p>
        </div>
        <div className="ms-eyedropper__actions">
          <Select
            size="sm"
            className="ms-browser-select"
            aria-label="空闲检测阈值"
            value={String(threshold)}
            options={[
              { value: '5', label: '5 秒阈值' },
              { value: '10', label: '10 秒阈值' },
              { value: '30', label: '30 秒阈值' },
            ]}
            onChange={(next) => setThreshold(Number(next))}
          />
          <button
            type="button"
            className="ms-browser-btn"
            onClick={() => ctrlRef.current?.resetActivity()}
          >
            立即保活
          </button>
        </div>
      </div>

      <div
        className="ms-idle-guard__meter"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className="ms-idle-guard__fill" style={{ inlineSize: `${pct}%` }} />
      </div>
    </section>
  );
}

/* ============================================================================
 * 6. WebCryptoVault —— SubtleCrypto 本地端到端 AES-256-GCM 加密与 SHA-256 保险箱
 * ============================================================================ */

export function WebCryptoVault({ className }: { className?: string }) {
  const [plain, setPlain] = useState('magic-scope 本地端到端认证加密明文');
  const [passphrase, setPassphrase] = useState('aurora-vault-key');
  const [cipher, setCipher] = useState('');
  const [decrypted, setDecrypted] = useState('');
  const [sha256, setSha256] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const supported = useMemo(() => isWebCryptoSupported(), []);

  useEffect(() => {
    if (!supported) return;
    void digestText(plain, 'SHA-256').then(setSha256);
  }, [plain, supported]);

  const handleEncrypt = async () => {
    setErr(null);
    try {
      const out = await encryptAesGcm(plain, passphrase);
      setCipher(out);
      setDecrypted('');
    } catch (e) {
      setErr(e instanceof Error ? e.message : '加密失败');
    }
  };

  const handleDecrypt = async () => {
    setErr(null);
    try {
      const out = await decryptAesGcm(cipher, passphrase);
      setDecrypted(out);
    } catch {
      setErr('解密失败：口令不匹配或密文已被篡改（AES-GCM 认证拦截）');
    }
  };

  return (
    <section className={['ms-crypto-vault', className].filter(Boolean).join(' ')}>
      <div className="ms-browser-head">
        <div>
          <h3 className="ms-browser-title">Web Crypto 本地加密保险箱（AES-256-GCM）</h3>
          <p className="ms-browser-sub">
            PBKDF2 10 万次密钥派生 + AES-256-GCM 硬件加速认证加密，数据全程不出浏览器
          </p>
        </div>
        <button
          type="button"
          className="ms-browser-btn"
          onClick={() => setPassphrase(generateSecureToken(20))}
        >
          生成强随机口令
        </button>
      </div>

      <div className="ms-crypto-vault__grid">
        <label className="ms-crypto-vault__field">
          <span className="ms-telemetry__label">待加密明文</span>
          <input
            type="text"
            className="ms-browser-input"
            value={plain}
            onChange={(e) => setPlain(e.target.value)}
          />
        </label>
        <label className="ms-crypto-vault__field">
          <span className="ms-telemetry__label">加密口令（Passphrase）</span>
          <input
            type="text"
            className="ms-browser-input"
            value={passphrase}
            onChange={(e) => setPassphrase(e.target.value)}
          />
        </label>
      </div>

      <div className="ms-eyedropper__actions">
        <button
          type="button"
          className="ms-browser-btn ms-browser-btn--primary"
          disabled={!supported || !passphrase}
          onClick={() => void handleEncrypt()}
        >
          AES-256-GCM 加密
        </button>
        <button
          type="button"
          className="ms-browser-btn"
          disabled={!supported || !cipher}
          onClick={() => void handleDecrypt()}
        >
          验证并解密密文
        </button>
      </div>

      {err && <p className="ms-browser-sub">错误：{err}</p>}
      {sha256 && <div className="ms-crypto-vault__output">SHA-256: {sha256}</div>}
      {cipher && <div className="ms-crypto-vault__output">密文 (salt.iv.data): {cipher}</div>}
      {decrypted && <div className="ms-crypto-vault__output">解密校验通过：{decrypted}</div>}
    </section>
  );
}

import {
  createSyntheticSampleImageBlob,
  deleteOpfsFile,
  type HardwareCapabilityStatus,
  listAuthorizedHardware,
  listOpfsFiles,
  type OpfsFileItem,
  type PairedHardwareDevice,
  probeHardwareCapabilities,
  readOpfsFile,
  readOpfsQuota,
  requestBluetoothDevice,
  requestSerialPort,
  requestUsbDevice,
  type TranscodeFormat,
  type TranscodeResult,
  transcodeImageBlob,
  writeOpfsFile,
} from '@magic-scope/browser';
import { useCallback, useEffect, useId, useState } from 'react';
import { Select } from '../components/Select';
import { Slider } from '../components/Slider';

export interface HardwareBridgeProps {
  onDevicePaired?: (device: PairedHardwareDevice) => void;
}

/** 硬件外设桥接器：Web Bluetooth / WebUSB / Web Serial / Web NFC 统一探测与授权配对。 */
export function HardwareBridge({ onDevicePaired }: HardwareBridgeProps) {
  const [caps] = useState<HardwareCapabilityStatus[]>(() => probeHardwareCapabilities());
  const [devices, setDevices] = useState<PairedHardwareDevice[]>([]);
  const [statusMsg, setStatusMsg] = useState<string>(
    '就绪：可在支持的安全上下文下触发系统设备选择器',
  );

  const refreshAuthorized = useCallback(async () => {
    const auth = await listAuthorizedHardware();
    setDevices(auth);
  }, []);

  useEffect(() => {
    void refreshAuthorized();
  }, [refreshAuthorized]);

  const pair = async (kind: 'bluetooth' | 'usb' | 'serial') => {
    const res =
      kind === 'bluetooth'
        ? await requestBluetoothDevice()
        : kind === 'usb'
          ? await requestUsbDevice()
          : await requestSerialPort();
    if (!res.ok) {
      setStatusMsg(res.reason);
      return;
    }
    setDevices((prev) => [res.device, ...prev.filter((d) => d.id !== res.device.id)]);
    setStatusMsg(`已配对 ${res.device.name}（${res.device.detail}）`);
    onDevicePaired?.(res.device);
  };

  return (
    <section className="ms-hw-bridge">
      <div className="ms-browser-head">
        <div>
          <h3 className="ms-browser-title">硬件外设协议桥接（Bluetooth / USB / Serial / NFC）</h3>
          <p className="ms-browser-sub">{statusMsg}</p>
        </div>
        <button type="button" className="ms-browser-btn" onClick={() => void refreshAuthorized()}>
          扫描已授权设备
        </button>
      </div>

      <div className="ms-hw-bridge__grid">
        {caps.map((cap) => (
          <div key={cap.protocol} className="ms-hw-bridge__card">
            <div className="ms-hw-bridge__name">{cap.label}</div>
            <div className="ms-hw-bridge__api">{cap.api}</div>
            <div className="ms-browser-head">
              <span className="ms-browser-sub">{cap.supported ? '原生支持 ✓' : '当前未开放'}</span>
              {cap.protocol !== 'nfc' && (
                <button
                  type="button"
                  className="ms-browser-btn"
                  onClick={() => void pair(cap.protocol as 'bluetooth' | 'usb' | 'serial')}
                >
                  配对设备
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {devices.length > 0 && (
        <div className="ms-hw-bridge__devices">
          {devices.map((dev) => (
            <div key={dev.id} className="ms-hw-bridge__device">
              <strong>{dev.name}</strong>
              <span className="ms-browser-sub">
                {dev.protocol.toUpperCase()} · {dev.detail}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

/** OPFS 浏览器私有高性能沙盒磁盘管理器（无原生支持时自动降级内存磁盘）。 */
export function OpfsDrive() {
  const [files, setFiles] = useState<OpfsFileItem[]>([]);
  const [activeName, setActiveName] = useState('aurora-manifest.json');
  const [content, setContent] = useState(
    JSON.stringify(
      {
        workspace: 'magic-scope',
        engine: 'OPFS Private Disk',
        updatedAt: new Date().toISOString(),
      },
      null,
      2,
    ),
  );
  const [quotaText, setQuotaText] = useState('探测配额中…');
  const [notice, setNotice] = useState('支持高吞吐异步读写，刷新后仍保留在源私有沙盒目录');
  const nameId = useId();

  const reload = useCallback(async () => {
    const [list, quota] = await Promise.all([listOpfsFiles(), readOpfsQuota()]);
    setFiles(list);
    const usedMb = (quota.usageBytes / (1024 * 1024)).toFixed(2);
    const totalGb = (quota.quotaBytes / (1024 * 1024 * 1024)).toFixed(1);
    setQuotaText(
      quota.supported
        ? `OPFS 原生引擎 · 已用 ${usedMb} MB / 配额 ${totalGb} GB`
        : '沙盒内存降级模式（当前环境未开放 OPFS）',
    );
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const handleSave = async () => {
    const saved = await writeOpfsFile(activeName, content);
    setActiveName(saved.name);
    setNotice(`已写入 ${saved.name}（${saved.size} B · ${saved.storage}）`);
    await reload();
  };

  const handleOpen = async (name: string) => {
    const text = await readOpfsFile(name);
    setActiveName(name);
    setContent(text ?? '');
    setNotice(`已读取 ${name}`);
  };

  const handleDelete = async (name: string) => {
    await deleteOpfsFile(name);
    setNotice(`已删除 ${name}`);
    await reload();
  };

  return (
    <section className="ms-opfs">
      <div className="ms-browser-head">
        <div>
          <h3 className="ms-browser-title">OPFS 浏览器私有高性能磁盘</h3>
          <p className="ms-browser-sub">
            {quotaText} · {notice}
          </p>
        </div>
        <button
          type="button"
          className="ms-browser-btn ms-browser-btn--primary"
          onClick={() => void handleSave()}
        >
          写入磁盘
        </button>
      </div>

      <div className="ms-opfs__layout">
        <div className="ms-opfs__list">
          {files.length === 0 ? (
            <p className="ms-browser-sub">目录为空，点击右上角「写入磁盘」创建首份私有文件。</p>
          ) : (
            files.map((f) => (
              <div key={f.name} className="ms-browser-head">
                <button
                  type="button"
                  className="ms-opfs__item"
                  data-active={activeName === f.name ? '' : undefined}
                  onClick={() => void handleOpen(f.name)}
                >
                  <span>{f.name}</span>
                  <span>{f.size}B</span>
                </button>
                <button
                  type="button"
                  className="ms-browser-btn"
                  aria-label={`删除 ${f.name}`}
                  onClick={() => void handleDelete(f.name)}
                >
                  ×
                </button>
              </div>
            ))
          )}
        </div>

        <div className="ms-opfs__editor">
          <input
            id={nameId}
            type="text"
            className="ms-browser-input"
            value={activeName}
            onChange={(e) => setActiveName(e.target.value)}
            aria-label="文件名"
            placeholder="输入文件名，如 notes.json"
          />
          <textarea
            className="ms-opfs__textarea"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            aria-label="文件内容"
          />
        </div>
      </div>
    </section>
  );
}

export interface ImageTranscoderProps {
  onTranscoded?: (result: TranscodeResult) => void;
}

/** OffscreenCanvas + createImageBitmap 客户端图片压缩与格式转码器。 */
export function ImageTranscoder({ onTranscoded }: ImageTranscoderProps) {
  const [format, setFormat] = useState<TranscodeFormat>('image/webp');
  const [quality, setQuality] = useState(0.78);
  const [maxWidth, setMaxWidth] = useState(960);
  const [sourceBlob, setSourceBlob] = useState<Blob | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string>('');
  const [result, setResult] = useState<TranscodeResult | null>(null);
  const [outUrl, setOutUrl] = useState<string>('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    };
  }, [sourceUrl]);

  useEffect(() => {
    return () => {
      if (outUrl) URL.revokeObjectURL(outUrl);
    };
  }, [outUrl]);

  const runTranscode = useCallback(
    async (blob: Blob, nextFormat = format, nextQuality = quality, nextWidth = maxWidth) => {
      setBusy(true);
      setError(null);
      try {
        const res = await transcodeImageBlob(blob, {
          format: nextFormat,
          quality: nextQuality,
          maxWidth: nextWidth,
        });
        setResult(res);
        setOutUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(res.blob);
        });
        onTranscoded?.(res);
      } catch (err) {
        setError(err instanceof Error ? err.message : '图片转码失败');
      } finally {
        setBusy(false);
      }
    },
    [format, maxWidth, onTranscoded, quality],
  );

  const generateSample = async () => {
    setBusy(true);
    setError(null);
    try {
      const sample = await createSyntheticSampleImageBlob(1200, 720);
      setSourceBlob(sample);
      setSourceUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return URL.createObjectURL(sample);
      });
      await runTranscode(sample);
    } catch (err) {
      setError(err instanceof Error ? err.message : '无法生成示例图');
      setBusy(false);
    }
  };

  const handleFileChange = (file: File | undefined) => {
    if (!file) return;
    setSourceBlob(file);
    setSourceUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(file);
    });
    void runTranscode(file);
  };

  const downloadOutput = () => {
    if (!outUrl || !result) return;
    const ext = result.format.split('/')[1] ?? 'webp';
    const a = document.createElement('a');
    a.href = outUrl;
    a.download = `aurora-transcoded.${ext}`;
    a.click();
  };

  return (
    <section className="ms-transcoder">
      <div className="ms-browser-head">
        <div>
          <h3 className="ms-browser-title">离屏图片转码与压缩引擎（OffscreenCanvas）</h3>
          <p className="ms-browser-sub">
            纯浏览器端完成 WebP / JPEG / PNG 格式转换与等比缩放，无需消耗服务器带宽
          </p>
        </div>
        <div className="ms-transcoder__controls">
          <button
            type="button"
            className="ms-browser-btn ms-browser-btn--primary"
            disabled={busy}
            onClick={() => void generateSample()}
          >
            {busy ? '转码中…' : '生成极光测试图并转码'}
          </button>
          <label className="ms-browser-btn">
            选择本地图片
            <input
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => handleFileChange(e.target.files?.[0])}
            />
          </label>
        </div>
      </div>

      <div className="ms-transcoder__controls">
        <Select
          size="sm"
          className="ms-transcoder__select"
          aria-label="目标图片格式"
          value={format}
          options={[
            { value: 'image/webp', label: 'WebP（高压缩比）' },
            { value: 'image/jpeg', label: 'JPEG（通用有损）' },
            { value: 'image/png', label: 'PNG（无损透明）' },
          ]}
          onChange={(nextVal) => {
            const next = String(nextVal) as TranscodeFormat;
            setFormat(next);
            if (sourceBlob) void runTranscode(sourceBlob, next, quality, maxWidth);
          }}
        />

        <div className="ms-browser-sub" style={{ minInlineSize: '9rem' }}>
          <span>质量 {Math.round(quality * 100)}%</span>
          <Slider
            size="sm"
            aria-label="压缩质量"
            min={0.2}
            max={1}
            step={0.05}
            value={quality}
            onValueChange={(q) => {
              setQuality(q);
              if (sourceBlob) void runTranscode(sourceBlob, format, q, maxWidth);
            }}
          />
        </div>

        <div className="ms-browser-sub" style={{ minInlineSize: '9rem' }}>
          <span>最大宽度 {maxWidth}px</span>
          <Slider
            size="sm"
            aria-label="最大宽度"
            min={360}
            max={1200}
            step={120}
            value={maxWidth}
            onValueChange={(w) => {
              setMaxWidth(w);
              if (sourceBlob) void runTranscode(sourceBlob, format, quality, w);
            }}
          />
        </div>

        {result && (
          <button type="button" className="ms-browser-btn" onClick={downloadOutput}>
            下载转码结果
          </button>
        )}
      </div>

      {error && <p className="ms-browser-sub">{error}</p>}

      {result && sourceUrl && outUrl && (
        <div className="ms-transcoder__compare">
          <div className="ms-transcoder__preview-card">
            <img className="ms-transcoder__img" src={sourceUrl} alt="原始图片预览" />
            <div className="ms-transcoder__stats">
              <span>原图：{(result.originalBytes / 1024).toFixed(1)} KB</span>
            </div>
          </div>
          <div className="ms-transcoder__preview-card">
            <img className="ms-transcoder__img" src={outUrl} alt="转码后图片预览" />
            <div className="ms-transcoder__stats">
              <span>输出：{(result.outputBytes / 1024).toFixed(1)} KB</span>
              <span>
                {result.width}×{result.height}
              </span>
              <span className="ms-transcoder__saving">
                {result.savedPercent >= 0
                  ? `节省 ${result.savedPercent}%`
                  : `增加 ${Math.abs(result.savedPercent)}%`}
              </span>
              <span>
                {result.elapsedMs}ms · {result.engine}
              </span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

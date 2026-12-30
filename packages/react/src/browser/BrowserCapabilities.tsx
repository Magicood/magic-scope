import {
  type BrowserCapabilityInfo,
  createScreenRecorder,
  createSpeechRecognizer,
  createTabSync,
  createWakeLock,
  detectBrowserEnvironment,
  entriesFromFileList,
  formatDurationMs,
  isDocumentPipSupported,
  isEyeDropperSupported,
  isFileSystemAccessSupported,
  isMobileCameraSupported,
  isScreenCaptureSupported,
  isSpeechRecognitionSupported,
  isSpeechSynthesisSupported,
  type LocalFsEntry,
  openLocalDirectory,
  openPipSession,
  type PipSession,
  parseHexColor,
  pickScreenColor,
  probeBrowserCapabilities,
  type RecorderSourceMode,
  type RecorderState,
  type SampledColor,
  saveLocalTextFile,
  shareNative,
  speakText,
} from '@magic-scope/browser';
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ColorPicker } from '../components/ColorPicker';

/* ============================================================================
 * 1. CapabilityMatrix —— 浏览器前沿能力探测矩阵
 * ============================================================================ */

export interface CapabilityMatrixProps {
  title?: string;
  className?: string;
}

export function CapabilityMatrix({
  title = '当前浏览器前沿 Web API 探测矩阵',
  className,
}: CapabilityMatrixProps) {
  const [reports, setReports] = useState<BrowserCapabilityInfo[]>(() => probeBrowserCapabilities());
  const [filter, setFilter] = useState<'all' | 'supported' | 'mobile-first' | 'desktop-only'>(
    'all',
  );
  const env = useMemo(() => detectBrowserEnvironment(), []);
  const supportedCount = reports.filter((r) => r.supported).length;
  const mobileNativeCount = reports.filter(
    (r) => r.platformScope === 'mobile-first' && r.supported,
  ).length;
  const mobileTotalCount = reports.filter((r) => r.platformScope === 'mobile-first').length;

  const visibleReports = useMemo(() => {
    if (filter === 'supported') return reports.filter((r) => r.supported);
    if (filter === 'mobile-first') return reports.filter((r) => r.platformScope === 'mobile-first');
    if (filter === 'desktop-only') return reports.filter((r) => r.platformScope === 'desktop-only');
    return reports;
  }, [reports, filter]);

  const scopeLabel = (scope: BrowserCapabilityInfo['platformScope']) =>
    scope === 'mobile-first' ? '移动优先' : scope === 'desktop-only' ? '仅桌面' : '全端';

  return (
    <section className={['ms-cap-matrix', className].filter(Boolean).join(' ')}>
      <div className="ms-browser-head">
        <div>
          <h3 className="ms-browser-title">{title}</h3>
          <p className="ms-browser-sub">
            区分全端、移动优先与仅桌面 API；所有不支持项均提供无感降级路径
          </p>
        </div>
        <div className="ms-cap-matrix__stats">
          <span>
            原生支持 {supportedCount} / {reports.length}
          </span>
          <button
            type="button"
            className="ms-browser-btn"
            onClick={() => setReports(probeBrowserCapabilities())}
          >
            重新探测
          </button>
        </div>
      </div>

      <div className="ms-cap-matrix__env">
        <div className="ms-cap-matrix__env-badges">
          <strong>当前宿主：{env.label}</strong>
          <span className="ms-cap-matrix__scope" data-scope={env.isMobile ? 'mobile-first' : 'all'}>
            {env.isWebView
              ? 'WebView 内嵌态'
              : env.isStandalonePwa
                ? 'PWA 独立态'
                : env.isMobile
                  ? '移动触控端'
                  : '桌面端'}
          </span>
          <span className="ms-cap-matrix__scope" data-scope="mobile-first">
            移动能力 {mobileNativeCount}/{mobileTotalCount}
          </span>
        </div>
        <div className="ms-cap-matrix__filters">
          {(
            [
              ['all', `全部 (${reports.length})`],
              ['supported', `原生可用 (${supportedCount})`],
              ['mobile-first', `移动优先 (${mobileTotalCount})`],
              ['desktop-only', '仅桌面'],
            ] as const
          ).map(([k, lab]) => (
            <button
              key={k}
              type="button"
              className={['ms-browser-btn', filter === k && 'ms-browser-btn--primary']
                .filter(Boolean)
                .join(' ')}
              onClick={() => setFilter(k)}
            >
              {lab}
            </button>
          ))}
        </div>
      </div>

      <div className="ms-cap-matrix__grid">
        {visibleReports.map((item) => (
          <div
            key={item.id}
            className="ms-cap-matrix__card"
            data-supported={item.supported ? '' : undefined}
          >
            <div className="ms-cap-matrix__row">
              <span className="ms-cap-matrix__name" title={item.name}>
                {item.name}
              </span>
              <span className="ms-cap-matrix__scope" data-scope={item.platformScope}>
                {scopeLabel(item.platformScope)}
              </span>
              <span className="ms-cap-matrix__tag">{item.supported ? '原生' : '降级'}</span>
            </div>
            <div className="ms-cap-matrix__meta">
              {item.supported ? item.api : `降级方案：${item.fallback}`}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ============================================================================
 * 2. PipWindow —— Document Picture-in-Picture 独立置顶画中画窗口 + 浮动小窗降级
 * ============================================================================ */

export interface PipWindowProps {
  title?: string;
  width?: number;
  height?: number;
  className?: string;
  children: ReactNode;
}

export function PipWindow({
  title = '独立画中画小窗',
  width = 380,
  height = 280,
  className,
  children,
}: PipWindowProps) {
  const [pipSession, setPipSession] = useState<PipSession | null>(null);
  const [floating, setFloating] = useState(false);
  const nativeSupported = useMemo(() => isDocumentPipSupported(), []);

  const closeAll = useCallback(() => {
    pipSession?.close();
    setPipSession(null);
    setFloating(false);
  }, [pipSession]);

  useEffect(() => {
    return () => {
      pipSession?.close();
    };
  }, [pipSession]);

  const openPip = async () => {
    if (pipSession || floating) {
      closeAll();
      return;
    }
    const session = await openPipSession({
      width,
      height,
      onClose: () => setPipSession(null),
    });
    if (session.mode === 'native' && session.mountNode) {
      setPipSession(session);
    } else {
      setFloating(true);
    }
  };

  const isOpen = Boolean(pipSession) || floating;

  return (
    <section className={['ms-pip', className].filter(Boolean).join(' ')}>
      <div className="ms-browser-head">
        <div>
          <h3 className="ms-browser-title">{title}</h3>
          <p className="ms-browser-sub">
            {nativeSupported
              ? '检测到 Document Picture-in-Picture 原生支持，可将任意交互组件弹出至桌面置顶独立窗'
              : '当前浏览器不支持 Document PiP，将自动降级为页内磨砂浮动小窗'}
          </p>
        </div>
        <button
          type="button"
          className={['ms-browser-btn', !isOpen && 'ms-browser-btn--primary']
            .filter(Boolean)
            .join(' ')}
          onClick={openPip}
        >
          {isOpen ? '收回窗口' : nativeSupported ? '弹出桌面画中画' : '打开浮动小窗'}
        </button>
      </div>

      {!isOpen && <div className="ms-pip__inline">{children}</div>}
      {isOpen && (
        <div className="ms-pip__inline">
          <p className="ms-browser-sub">
            内容已迁移至{pipSession ? '系统级 Document PiP 置顶窗口' : '页内浮动窗口'}运行中。
          </p>
        </div>
      )}

      {pipSession?.mountNode && createPortal(children, pipSession.mountNode)}

      {floating && (
        <aside className="ms-pip__floating" aria-label={title}>
          <div className="ms-pip__floating-bar">
            <span>{title}（页内兜底）</span>
            <button type="button" className="ms-browser-btn" onClick={closeAll}>
              收回
            </button>
          </div>
          <div className="ms-pip__floating-body">{children}</div>
        </aside>
      )}
    </section>
  );
}

/* ============================================================================
 * 3. EyeDropper —— 全屏屏幕取色器 + HEX/RGB/HSL/OKLCH 纯数学转换
 * ============================================================================ */

export interface EyeDropperProps {
  defaultColor?: string;
  onChange?: (color: SampledColor) => void;
  onApplyColor?: (color: SampledColor) => void;
  applyLabel?: string;
  className?: string;
}

export function EyeDropper({
  defaultColor = '#8B5CF6',
  onChange,
  onApplyColor,
  applyLabel = '应用为实时主题主色',
  className,
}: EyeDropperProps) {
  const [color, setColor] = useState<SampledColor>(() => parseHexColor(defaultColor));
  const [history, setHistory] = useState<string[]>([defaultColor.toUpperCase()]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const nativeSupported = useMemo(() => isEyeDropperSupported(), []);

  const commit = useCallback(
    (next: SampledColor) => {
      setColor(next);
      setHistory((prev) => [next.hex, ...prev.filter((h) => h !== next.hex)].slice(0, 8));
      onChange?.(next);
    },
    [onChange],
  );

  const handlePick = async () => {
    const picked = await pickScreenColor();
    if (picked) commit(picked);
  };

  const copySpace = async (key: string, val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1100);
    } catch {
      // 忽略剪贴板权限拒绝
    }
  };

  return (
    <section className={['ms-eyedropper', className].filter(Boolean).join(' ')}>
      <div className="ms-browser-head">
        <div>
          <h3 className="ms-browser-title">屏幕取色器 · OKLCH 实时解析</h3>
          <p className="ms-browser-sub">
            {nativeSupported
              ? '调用原生 EyeDropper API，可跨窗口吸取屏幕任意像素'
              : '当前环境未开放原生 EyeDropper，已自动启用系统色盘降级'}
          </p>
        </div>
      </div>

      <div className="ms-eyedropper__top">
        <div
          role="img"
          className="ms-eyedropper__swatch"
          style={{ background: color.hex }}
          aria-label={`当前颜色 ${color.hex}`}
        />
        <div className="ms-eyedropper__actions">
          {nativeSupported && (
            <button
              type="button"
              className="ms-browser-btn ms-browser-btn--primary"
              onClick={handlePick}
            >
              全屏吸管取色
            </button>
          )}
          <ColorPicker
            size="sm"
            format="hex"
            alpha={false}
            aria-label="选择颜色"
            value={color.hex}
            presets={['#8B5CF6', '#0EA5E9', '#10B981', '#F59E0B', '#F43F5E', '#6366F1']}
            onChange={(hex) => commit(parseHexColor(hex))}
          />
          {onApplyColor && (
            <button type="button" className="ms-browser-btn" onClick={() => onApplyColor(color)}>
              {applyLabel}
            </button>
          )}
        </div>
      </div>

      <div className="ms-eyedropper__spaces">
        {(
          [
            ['HEX', color.hex],
            ['RGB', color.rgbCss],
            ['HSL', color.hslCss],
            ['OKLCH', color.oklchCss],
          ] as const
        ).map(([label, val]) => (
          <button
            key={label}
            type="button"
            className="ms-eyedropper__code"
            onClick={() => copySpace(label, val)}
            title="点击复制"
          >
            <span>{val}</span>
            <strong>{copiedKey === label ? '✓' : label}</strong>
          </button>
        ))}
      </div>

      <section className="ms-eyedropper__history" aria-label="最近采样历史">
        {history.map((hex) => (
          <button
            key={hex}
            type="button"
            className="ms-eyedropper__chip"
            style={{ background: hex }}
            title={hex}
            aria-label={`切换到 ${hex}`}
            onClick={() => commit(parseHexColor(hex))}
          />
        ))}
      </section>
    </section>
  );
}

/* ============================================================================
 * 4. ScreenRecorder —— 原生屏幕录制 HUD (getDisplayMedia + MediaRecorder)
 * ============================================================================ */

export interface ScreenRecorderProps {
  className?: string;
  onRecorded?: (url: string, blob: Blob) => void;
}

export function ScreenRecorder({ className, onRecorded }: ScreenRecorderProps) {
  const screenSupported = useMemo(() => isScreenCaptureSupported(), []);
  const cameraSupported = useMemo(
    () => isMobileCameraSupported() && typeof MediaRecorder !== 'undefined',
    [],
  );
  const defaultMode: RecorderSourceMode = screenSupported
    ? 'screen'
    : cameraSupported
      ? 'camera'
      : 'canvas';
  const [sourceMode, setSourceMode] = useState<RecorderSourceMode>(defaultMode);
  const [state, setState] = useState<RecorderState>('idle');
  const [elapsedMs, setElapsedMs] = useState(0);
  const [includeAudio, setIncludeAudio] = useState(true);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoExt, setVideoExt] = useState<'mp4' | 'webm'>('webm');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const controllerRef = useRef<ReturnType<typeof createScreenRecorder> | null>(null);
  const canStart =
    (sourceMode === 'screen' && screenSupported) ||
    (sourceMode === 'camera' && cameraSupported) ||
    (sourceMode === 'canvas' && typeof MediaRecorder !== 'undefined');

  useEffect(() => {
    if (state !== 'recording') return;
    const id = window.setInterval(() => setElapsedMs((n) => n + 1000), 1000);
    return () => window.clearInterval(id);
  }, [state]);

  useEffect(() => {
    return () => {
      controllerRef.current?.dispose();
      if (videoUrl) URL.revokeObjectURL(videoUrl);
    };
  }, [videoUrl]);

  const start = async () => {
    setErrorMsg(null);
    if (videoUrl) {
      URL.revokeObjectURL(videoUrl);
      setVideoUrl(null);
    }
    setElapsedMs(0);
    const ctrl = createScreenRecorder(setState);
    controllerRef.current = ctrl;
    const stream = await ctrl.start({ audio: includeAudio, mode: sourceMode });
    if (!stream) {
      setErrorMsg('未能启动采集（用户取消、缺少摄像头权限或当前环境未开放 MediaRecorder）');
    }
  };

  const stop = async () => {
    const res = await controllerRef.current?.stop();
    if (res) {
      setVideoUrl(res.url);
      setVideoExt(res.extension);
      onRecorded?.(res.url, res.blob);
    }
  };

  return (
    <section className={['ms-screen-recorder', className].filter(Boolean).join(' ')}>
      <div className="ms-browser-head">
        <div>
          <h3 className="ms-browser-title">浏览器原生录屏器</h3>
          <p className="ms-browser-sub">
            桌面支持 getDisplayMedia 录屏；手机端自动切为摄像头/画布流录制并按 iOS/Android 协商
            MP4/WebM
          </p>
        </div>
        <span className="ms-screen-recorder__timer">
          <span
            className="ms-screen-recorder__rec"
            data-recording={state === 'recording' ? '' : undefined}
            aria-hidden="true"
          />
          {formatDurationMs(elapsedMs)}
        </span>
      </div>

      <div className="ms-screen-recorder__bar">
        {(
          [
            ['screen', '屏幕', screenSupported],
            ['camera', '手机镜头', cameraSupported],
            ['canvas', '画布流', typeof MediaRecorder !== 'undefined'],
          ] as const
        ).map(([mode, lab, enabled]) => (
          <button
            key={mode}
            type="button"
            className={['ms-browser-btn', sourceMode === mode && 'ms-browser-btn--primary']
              .filter(Boolean)
              .join(' ')}
            disabled={state === 'recording' || state === 'paused' || !enabled}
            onClick={() => setSourceMode(mode)}
          >
            {lab}
          </button>
        ))}

        {state === 'idle' || state === 'stopped' ? (
          <button
            type="button"
            className="ms-browser-btn ms-browser-btn--primary"
            disabled={!canStart}
            onClick={start}
          >
            {sourceMode === 'screen'
              ? '开始录屏'
              : sourceMode === 'camera'
                ? '开始镜头录制'
                : '录制画布流'}
          </button>
        ) : (
          <>
            <button
              type="button"
              className="ms-browser-btn"
              onClick={() =>
                state === 'recording'
                  ? controllerRef.current?.pause()
                  : controllerRef.current?.resume()
              }
            >
              {state === 'recording' ? '暂停' : '继续'}
            </button>
            <button type="button" className="ms-browser-btn ms-browser-btn--danger" onClick={stop}>
              结束录制
            </button>
          </>
        )}

        <button
          type="button"
          className="ms-browser-pill"
          data-active={includeAudio ? '' : undefined}
          onClick={() => setIncludeAudio((a) => !a)}
        >
          <span className="ms-browser-pill__dot" aria-hidden="true" />
          收录音频：{includeAudio ? '开' : '关'}
        </button>

        {videoUrl && (
          <a
            className="ms-browser-btn"
            href={videoUrl}
            download={`magic-scope-${Date.now()}.${videoExt}`}
          >
            下载 {videoExt.toUpperCase()}
          </a>
        )}
      </div>

      {errorMsg && <p className="ms-browser-sub">提示：{errorMsg}</p>}
      {videoUrl && (
        <video className="ms-screen-recorder__video" src={videoUrl} controls playsInline>
          <track kind="captions" />
        </video>
      )}
    </section>
  );
}

/* ============================================================================
 * 5. VoiceInput —— 实时语音听写 + 语音合成朗读
 * ============================================================================ */

export interface VoiceInputProps {
  lang?: string;
  defaultValue?: string;
  onChange?: (text: string) => void;
  className?: string;
}

export function VoiceInput({
  lang = 'zh-CN',
  defaultValue = '',
  onChange,
  className,
}: VoiceInputProps) {
  const [text, setText] = useState(defaultValue);
  const [interim, setInterim] = useState('');
  const [listening, setListening] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const recRef = useRef<ReturnType<typeof createSpeechRecognizer> | null>(null);
  const baseTextRef = useRef(defaultValue);
  const canRecognize = useMemo(() => isSpeechRecognitionSupported(), []);
  const canSpeak = useMemo(() => isSpeechSynthesisSupported(), []);

  useEffect(() => {
    return () => {
      recRef.current?.dispose();
    };
  }, []);

  const toggleListen = () => {
    if (listening) {
      recRef.current?.stop();
      setListening(false);
      setInterim('');
      return;
    }
    setStatusMsg(null);
    baseTextRef.current = text;
    const ctrl = createSpeechRecognizer({
      lang,
      continuous: true,
      interimResults: true,
      onResult: ({ finalTranscript, interimTranscript }) => {
        setInterim(interimTranscript);
        if (finalTranscript) {
          const next = `${baseTextRef.current}${finalTranscript}`;
          setText(next);
          onChange?.(next);
        }
      },
      onStateChange: (active) => {
        setListening(active);
        if (!active) setInterim('');
      },
      onError: (err) => {
        setStatusMsg(`识别状态：${err}`);
        setListening(false);
      },
    });
    recRef.current = ctrl;
    if (!ctrl.start()) {
      setStatusMsg('当前浏览器未开放 Web Speech 识别，请直接手动键入文本');
    }
  };

  return (
    <section
      className={['ms-voice-input', className].filter(Boolean).join(' ')}
      data-listening={listening ? '' : undefined}
    >
      <div className="ms-browser-head">
        <div>
          <h3 className="ms-browser-title">语音听写与朗读工作台</h3>
          <p className="ms-browser-sub">
            {canRecognize
              ? '支持原生 SpeechRecognition 连续听写与 SpeechSynthesis 语音播报'
              : '未检测到语音识别引擎，保留手动编辑与语音朗读能力'}
          </p>
        </div>
      </div>

      <div className="ms-voice-input__controls">
        <button
          type="button"
          className={[
            'ms-browser-btn',
            listening ? 'ms-browser-btn--danger' : 'ms-browser-btn--primary',
          ].join(' ')}
          onClick={toggleListen}
        >
          {listening ? '停止听写' : '开始语音听写'}
        </button>

        <div className="ms-voice-input__waves" aria-hidden="true">
          <span className="ms-voice-input__bar" />
          <span className="ms-voice-input__bar" />
          <span className="ms-voice-input__bar" />
          <span className="ms-voice-input__bar" />
          <span className="ms-voice-input__bar" />
        </div>

        <button
          type="button"
          className="ms-browser-btn"
          disabled={!canSpeak || !text.trim()}
          onClick={() => speakText(text, { lang })}
        >
          朗读文本
        </button>

        <button
          type="button"
          className="ms-browser-btn"
          disabled={!text}
          onClick={() => {
            setText('');
            onChange?.('');
          }}
        >
          清空
        </button>
      </div>

      {interim && <div className="ms-voice-input__interim">识别中：{interim}</div>}
      {statusMsg && <p className="ms-browser-sub">{statusMsg}</p>}

      <textarea
        className="ms-voice-input__area"
        value={text}
        placeholder="点击上方「开始语音听写」或直接在此输入内容…"
        onChange={(e) => {
          setText(e.target.value);
          onChange?.(e.target.value);
        }}
      />
    </section>
  );
}

/* ============================================================================
 * 6. FileSystemExplorer —— 本地目录树浏览 + 在线文本编辑与原文件回写
 * ============================================================================ */

export interface FileSystemExplorerProps {
  className?: string;
}

function flattenFiles(
  nodes: ReadonlyArray<LocalFsEntry>,
  depth = 0,
): Array<{ node: LocalFsEntry; depth: number }> {
  const out: Array<{ node: LocalFsEntry; depth: number }> = [];
  for (const n of nodes) {
    out.push({ node: n, depth });
    if (n.children) out.push(...flattenFiles(n.children, depth + 1));
  }
  return out;
}

export function FileSystemExplorer({ className }: FileSystemExplorerProps) {
  const [tree, setTree] = useState<LocalFsEntry[]>([]);
  const [activeFile, setActiveFile] = useState<LocalFsEntry | null>(null);
  const [content, setContent] = useState('');
  const [notice, setNotice] = useState('选择本地目录即可免上传预览与编辑文本文件');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const nativeSupported = useMemo(() => isFileSystemAccessSupported(), []);

  const flatNodes = useMemo(() => flattenFiles(tree), [tree]);

  const handleOpenDir = async () => {
    if (nativeSupported) {
      const res = await openLocalDirectory({ maxDepth: 3, maxEntries: 120 });
      if (res) {
        setTree(res.entries);
        setNotice(`已挂载目录「${res.rootName}」，共 ${flattenFiles(res.entries).length} 个条目`);
        return;
      }
    }
    fileInputRef.current?.click();
  };

  const handleSelectNode = async (node: LocalFsEntry) => {
    if (node.kind !== 'file') return;
    setActiveFile(node);
    if (node.readText) {
      const txt = await node.readText();
      setContent(txt);
      setNotice(`正在编辑：${node.path}`);
    }
  };

  const handleSave = async () => {
    if (!activeFile) return;
    if (activeFile.writeText) {
      await activeFile.writeText(content);
      setNotice(`已直接写回原文件：${activeFile.path}`);
    } else {
      await saveLocalTextFile(activeFile.name, content);
      setNotice(`已导出保存：${activeFile.name}`);
    }
  };

  return (
    <section className={['ms-fs-explorer', className].filter(Boolean).join(' ')}>
      <div className="ms-browser-head">
        <div>
          <h3 className="ms-browser-title">本地文件系统浏览器</h3>
          <p className="ms-browser-sub">{notice}</p>
        </div>
        <div className="ms-eyedropper__actions">
          <button
            type="button"
            className="ms-browser-btn ms-browser-btn--primary"
            onClick={handleOpenDir}
          >
            打开本地目录
          </button>
          <button
            type="button"
            className="ms-browser-btn"
            disabled={!activeFile}
            onClick={handleSave}
          >
            保存更改
          </button>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            className="ms-fs-explorer__hidden-input"
            aria-label="降级文件选择"
            onChange={(e) => {
              const files = e.target.files;
              if (!files) return;
              const nodes = entriesFromFileList(files);
              setTree(nodes);
              setNotice(`已通过降级选择器加载 ${nodes.length} 个文件`);
            }}
          />
        </div>
      </div>

      <div className="ms-fs-explorer__split">
        <div className="ms-fs-explorer__tree" role="tree" aria-label="目录文件树">
          {flatNodes.length === 0 ? (
            <p className="ms-browser-sub">尚未选择目录</p>
          ) : (
            flatNodes.map(({ node, depth }) => (
              <button
                key={node.path}
                type="button"
                className="ms-fs-explorer__node"
                data-active={activeFile?.path === node.path ? '' : undefined}
                style={{ paddingInlineStart: `${0.5 + depth * 0.85}rem` }}
                onClick={() => handleSelectNode(node)}
              >
                <span aria-hidden="true">{node.kind === 'directory' ? '▸' : '·'}</span>
                <span>{node.name}</span>
              </button>
            ))
          )}
        </div>

        <div className="ms-fs-explorer__editor-wrap">
          <textarea
            className="ms-fs-explorer__editor"
            value={content}
            placeholder="从左侧选择一个文本/代码文件查看并实时编辑…"
            onChange={(e) => setContent(e.target.value)}
          />
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
 * 7. WakeLockSwitch / NativeShareButton / TabSyncBadge —— 轻量原生能力组件
 * ============================================================================ */

export function WakeLockSwitch({ className }: { className?: string }) {
  const [active, setActive] = useState(false);
  const lockRef = useRef<ReturnType<typeof createWakeLock> | null>(null);

  useEffect(() => {
    const ctrl = createWakeLock((next) => setActive(next));
    lockRef.current = ctrl;
    return () => ctrl.dispose();
  }, []);

  return (
    <button
      type="button"
      className={['ms-browser-pill', className].filter(Boolean).join(' ')}
      data-active={active ? '' : undefined}
      onClick={() => (active ? lockRef.current?.release() : lockRef.current?.request())}
    >
      <span className="ms-browser-pill__dot" aria-hidden="true" />
      屏幕常亮：{active ? '已锁定' : '未开启'}
    </button>
  );
}

export interface NativeShareButtonProps {
  title: string;
  text?: string;
  url?: string;
  label?: string;
  className?: string;
}

export function NativeShareButton({
  title,
  text,
  url,
  label = '系统级分享',
  className,
}: NativeShareButtonProps) {
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleShare = async () => {
    const res = await shareNative({
      title,
      text,
      url: url ?? (typeof window !== 'undefined' ? window.location.href : ''),
    });
    if (res.ok && res.method === 'native') setFeedback('已调起系统分享');
    else if (res.ok && res.method === 'clipboard') setFeedback('已复制分享链接 ✓');
    else setFeedback('分享取消');
    setTimeout(() => setFeedback(null), 1600);
  };

  return (
    <button
      type="button"
      className={['ms-browser-pill', className].filter(Boolean).join(' ')}
      data-active={feedback ? '' : undefined}
      onClick={handleShare}
    >
      <span className="ms-browser-pill__dot" aria-hidden="true" />
      {feedback ?? label}
    </button>
  );
}

export interface TabSyncBadgeProps {
  channel?: string;
  className?: string;
}

export function TabSyncBadge({ channel = 'magic-scope-sync', className }: TabSyncBadgeProps) {
  const [pingCount, setPingCount] = useState(0);
  const [peers, setPeers] = useState(1);
  const [lastMsg, setLastMsg] = useState<string>('跨标签页实时通道就绪');
  const chRef = useRef<ReturnType<typeof createTabSync<{ seq: number; time: string }>> | null>(
    null,
  );

  useEffect(() => {
    const ch = createTabSync<{ seq: number; time: string }>(channel, {
      onMessage: (data) => {
        setPingCount((c) => c + 1);
        setLastMsg(`收到同源标签同步 #${data.seq} (${data.time})`);
      },
      onPeersChange: setPeers,
    });
    chRef.current = ch;
    return () => ch.dispose();
  }, [channel]);

  const broadcast = () => {
    const next = pingCount + 1;
    setPingCount(next);
    const time = new Date().toLocaleTimeString();
    chRef.current?.broadcast({ seq: next, time });
    setLastMsg(`已广播 #${next}（在线 ${peers} 页）`);
  };

  return (
    <button
      type="button"
      className={['ms-browser-pill', className].filter(Boolean).join(' ')}
      data-active={pingCount > 0 ? '' : undefined}
      onClick={broadcast}
      title="打开两个同源标签页点击即可观察零延迟同步"
    >
      <span className="ms-browser-pill__dot" aria-hidden="true" />
      {lastMsg}
    </button>
  );
}

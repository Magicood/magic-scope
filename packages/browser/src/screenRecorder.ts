import { isScreenCaptureSupported } from './capabilities';
import { isMobileCameraSupported, negotiateVideoMimeType } from './mobile';

export type RecorderState = 'idle' | 'recording' | 'paused' | 'stopped';
export type RecorderSourceMode = 'screen' | 'camera' | 'canvas';

export interface ScreenRecordingResult {
  readonly blob: Blob;
  readonly url: string;
  readonly mimeType: string;
  readonly extension: 'mp4' | 'webm';
  readonly source: RecorderSourceMode;
  readonly durationMs: number;
}

export interface ScreenRecorderController {
  readonly supported: boolean;
  readonly canRecordCamera: boolean;
  readonly canRecordCanvas: boolean;
  start(options?: {
    audio?: boolean | undefined;
    mode?: RecorderSourceMode | undefined;
    facingMode?: 'environment' | 'user' | undefined;
  }): Promise<MediaStream | null>;
  pause(): void;
  resume(): void;
  stop(): Promise<ScreenRecordingResult | null>;
  dispose(): void;
}

function createAnimatedCanvasStream(): { stream: MediaStream; stop: () => void } | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 360;
  const captureFn = (
    canvas as HTMLCanvasElement & { captureStream?: (fps?: number) => MediaStream }
  ).captureStream;
  if (typeof captureFn !== 'function') return null;
  const ctx = canvas.getContext('2d');
  let raf = 0;
  let tick = 0;
  const draw = () => {
    tick += 1;
    if (ctx) {
      const hue = (250 + tick * 0.6) % 360;
      const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      grad.addColorStop(0, `hsl(${hue}, 68%, 22%)`);
      grad.addColorStop(1, `hsl(${(hue + 55) % 360}, 74%, 14%)`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 28px system-ui, sans-serif';
      ctx.fillText('magic-scope · 移动端画布录制流', 44, 155);
      ctx.font = '18px monospace';
      ctx.fillStyle = 'rgba(255,255,255,0.82)';
      ctx.fillText(new Date().toLocaleTimeString(), 44, 200);
    }
    raf = window.requestAnimationFrame(draw);
  };
  draw();
  return {
    stream: captureFn.call(canvas, 24),
    stop: () => window.cancelAnimationFrame(raf),
  };
}

/** 创建浏览器原生录制控制器：桌面优先 getDisplayMedia，手机自动支持摄像头 / Canvas 流，并按 iOS/Android 协商 MP4/WebM。 */
export function createScreenRecorder(
  onStateChange?: (state: RecorderState) => void,
): ScreenRecorderController {
  const supported = isScreenCaptureSupported();
  const canRecordCamera = isMobileCameraSupported() && typeof MediaRecorder !== 'undefined';
  const canRecordCanvas =
    typeof document !== 'undefined' &&
    typeof MediaRecorder !== 'undefined' &&
    typeof HTMLCanvasElement !== 'undefined' &&
    typeof HTMLCanvasElement.prototype.captureStream === 'function';

  let stream: MediaStream | null = null;
  let recorder: MediaRecorder | null = null;
  let stopCanvasLoop: (() => void) | null = null;
  let chunks: Blob[] = [];
  let startedAt = 0;
  let activeSource: RecorderSourceMode = 'screen';
  let stopResolver: ((res: ScreenRecordingResult | null) => void) | null = null;

  const setState = (s: RecorderState) => onStateChange?.(s);

  const cleanupTracks = () => {
    if (stopCanvasLoop) {
      stopCanvasLoop();
      stopCanvasLoop = null;
    }
    if (stream) {
      for (const track of stream.getTracks()) track.stop();
      stream = null;
    }
  };

  return {
    supported,
    canRecordCamera,
    canRecordCanvas,
    async start(options) {
      const requested: RecorderSourceMode =
        options?.mode ?? (supported ? 'screen' : canRecordCamera ? 'camera' : 'canvas');
      activeSource = requested;

      if (requested === 'screen' && !supported) return null;
      if (requested === 'camera' && !canRecordCamera) return null;
      if (requested === 'canvas' && !canRecordCanvas) return null;

      try {
        if (requested === 'screen') {
          stream = await navigator.mediaDevices.getDisplayMedia({
            video: true,
            audio: Boolean(options?.audio),
          });
        } else if (requested === 'camera') {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: options?.facingMode ?? 'environment' } },
            audio: Boolean(options?.audio),
          });
        } else {
          const created = createAnimatedCanvasStream();
          if (!created) return null;
          stream = created.stream;
          stopCanvasLoop = created.stop;
        }

        chunks = [];
        startedAt = Date.now();
        const negotiated = negotiateVideoMimeType();
        recorder = negotiated.mimeType
          ? new MediaRecorder(stream, { mimeType: negotiated.mimeType })
          : new MediaRecorder(stream);
        const finalMime = recorder.mimeType || negotiated.mimeType || 'video/webm';
        const finalExt: 'mp4' | 'webm' = finalMime.includes('mp4') ? 'mp4' : negotiated.extension;

        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) chunks.push(e.data);
        };
        recorder.onstop = () => {
          const blob = new Blob(chunks, { type: finalMime });
          const url = URL.createObjectURL(blob);
          const result: ScreenRecordingResult = {
            blob,
            url,
            mimeType: finalMime,
            extension: finalExt,
            source: activeSource,
            durationMs: Math.max(0, Date.now() - startedAt),
          };
          cleanupTracks();
          setState('stopped');
          stopResolver?.(result);
          stopResolver = null;
        };
        const videoTrack = stream.getVideoTracks()[0];
        if (videoTrack) {
          videoTrack.onended = () => {
            if (recorder && recorder.state !== 'inactive') recorder.stop();
          };
        }
        recorder.start(250);
        setState('recording');
        return stream;
      } catch {
        cleanupTracks();
        setState('idle');
        return null;
      }
    },
    pause() {
      if (recorder && recorder.state === 'recording') {
        recorder.pause();
        setState('paused');
      }
    },
    resume() {
      if (recorder && recorder.state === 'paused') {
        recorder.resume();
        setState('recording');
      }
    },
    stop() {
      if (!recorder || recorder.state === 'inactive') return Promise.resolve(null);
      return new Promise((resolve) => {
        stopResolver = resolve;
        recorder?.stop();
      });
    },
    dispose() {
      if (recorder && recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch {
          // ignore
        }
      }
      cleanupTracks();
      recorder = null;
    },
  };
}

export function formatDurationMs(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

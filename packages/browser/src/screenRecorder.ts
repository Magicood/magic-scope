import { isScreenCaptureSupported } from './capabilities';

export type RecorderState = 'idle' | 'recording' | 'paused' | 'stopped';

export interface ScreenRecordingResult {
  readonly blob: Blob;
  readonly url: string;
  readonly mimeType: string;
  readonly durationMs: number;
}

export interface ScreenRecorderController {
  readonly supported: boolean;
  start(options?: { audio?: boolean | undefined }): Promise<MediaStream | null>;
  pause(): void;
  resume(): void;
  stop(): Promise<ScreenRecordingResult | null>;
  dispose(): void;
}

/** 创建浏览器原生屏幕录制控制器（getDisplayMedia + MediaRecorder，零插件零后端）。 */
export function createScreenRecorder(
  onStateChange?: (state: RecorderState) => void,
): ScreenRecorderController {
  const supported = isScreenCaptureSupported();
  let stream: MediaStream | null = null;
  let recorder: MediaRecorder | null = null;
  let chunks: Blob[] = [];
  let startedAt = 0;
  let stopResolver: ((res: ScreenRecordingResult | null) => void) | null = null;

  const setState = (s: RecorderState) => onStateChange?.(s);

  const cleanupTracks = () => {
    if (stream) {
      for (const track of stream.getTracks()) track.stop();
      stream = null;
    }
  };

  return {
    supported,
    async start(options) {
      if (!supported) return null;
      try {
        stream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: Boolean(options?.audio),
        });
        chunks = [];
        startedAt = Date.now();
        const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
          ? 'video/webm;codecs=vp9'
          : 'video/webm';
        recorder = new MediaRecorder(stream, { mimeType });
        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) chunks.push(e.data);
        };
        recorder.onstop = () => {
          const blob = new Blob(chunks, { type: mimeType });
          const url = URL.createObjectURL(blob);
          const result: ScreenRecordingResult = {
            blob,
            url,
            mimeType,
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

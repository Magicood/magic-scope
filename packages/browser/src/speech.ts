import { isSpeechRecognitionSupported, isSpeechSynthesisSupported } from './capabilities';

export interface SpeechRecognizerOptions {
  lang?: string | undefined;
  continuous?: boolean | undefined;
  interimResults?: boolean | undefined;
  onResult?:
    | ((payload: { finalTranscript: string; interimTranscript: string }) => void)
    | undefined;
  onStateChange?: ((listening: boolean) => void) | undefined;
  onError?: ((message: string) => void) | undefined;
}

export interface SpeechRecognizerController {
  readonly supported: boolean;
  start(): boolean;
  stop(): void;
  dispose(): void;
}

interface NativeRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult:
    | ((e: {
        resultIndex: number;
        results: ArrayLike<{ isFinal: boolean; 0?: { transcript?: string } }>;
      }) => void)
    | null;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

/** 创建浏览器原生语音识别控制器（封装 SpeechRecognition / webkitSpeechRecognition）。 */
export function createSpeechRecognizer(
  options: SpeechRecognizerOptions = {},
): SpeechRecognizerController {
  const supported = isSpeechRecognitionSupported();
  if (!supported) {
    return {
      supported: false,
      start: () => false,
      stop: () => {},
      dispose: () => {},
    };
  }

  const w = window as unknown as {
    SpeechRecognition?: new () => NativeRecognition;
    webkitSpeechRecognition?: new () => NativeRecognition;
  };
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  if (!Ctor) {
    return { supported: false, start: () => false, stop: () => {}, dispose: () => {} };
  }

  const rec = new Ctor();
  rec.lang = options.lang ?? 'zh-CN';
  rec.continuous = options.continuous ?? true;
  rec.interimResults = options.interimResults ?? true;

  let finalText = '';
  rec.onstart = () => options.onStateChange?.(true);
  rec.onend = () => options.onStateChange?.(false);
  rec.onerror = (e) => options.onError?.(e.error ?? 'speech-error');
  rec.onresult = (e) => {
    let interim = '';
    for (let i = e.resultIndex; i < e.results.length; i += 1) {
      const res = e.results[i];
      const text = res?.[0]?.transcript ?? '';
      if (res?.isFinal) finalText += text;
      else interim += text;
    }
    options.onResult?.({ finalTranscript: finalText, interimTranscript: interim });
  };

  return {
    supported: true,
    start() {
      try {
        finalText = '';
        rec.start();
        return true;
      } catch {
        return false;
      }
    },
    stop() {
      try {
        rec.stop();
      } catch {
        // 忽略重复 stop
      }
    },
    dispose() {
      try {
        rec.abort();
      } catch {
        // 安全忽略
      }
    },
  };
}

/** 浏览器原生 TTS 语音朗读（不支持时静默返回 false）。 */
export function speakText(
  text: string,
  options?: { lang?: string | undefined; rate?: number | undefined; pitch?: number | undefined },
): boolean {
  if (!isSpeechSynthesisSupported() || !text.trim()) return false;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    if (options?.lang) utter.lang = options.lang;
    if (options?.rate !== undefined) utter.rate = options.rate;
    if (options?.pitch !== undefined) utter.pitch = options.pitch;
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    return false;
  }
}

export function stopSpeaking(): void {
  if (isSpeechSynthesisSupported()) {
    window.speechSynthesis.cancel();
  }
}

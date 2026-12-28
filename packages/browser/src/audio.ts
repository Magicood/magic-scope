/**
 * Web Audio API 实时频谱与波形分析引擎 —— 支持麦克风采集或内置纯合成极光和弦信号源，
 * 零外部音频文件依赖，实时输出 FFT 频域数据、时域波形、峰值音量与主频 (Hz)。
 */

export interface AudioFrameMetrics {
  readonly frequencyData: Uint8Array;
  readonly timeDomainData: Uint8Array;
  readonly peakDb: number;
  readonly dominantHz: number;
}

export interface AudioVisualizerController {
  readonly supported: boolean;
  startSynth(): Promise<boolean>;
  startMicrophone(): Promise<boolean>;
  sample(): AudioFrameMetrics | null;
  stop(): void;
}

export function isWebAudioSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as {
    AudioContext?: unknown;
    webkitAudioContext?: unknown;
  };
  return typeof w.AudioContext === 'function' || typeof w.webkitAudioContext === 'function';
}

export function createAudioVisualizer(fftSize = 256): AudioVisualizerController {
  const supported = isWebAudioSupported();
  let ctx: AudioContext | null = null;
  let analyser: AnalyserNode | null = null;
  let stream: MediaStream | null = null;
  let oscs: OscillatorNode[] = [];
  let freqBuf: Uint8Array<ArrayBuffer> | null = null;
  let timeBuf: Uint8Array<ArrayBuffer> | null = null;

  const stop = () => {
    for (const o of oscs) {
      try {
        o.stop();
        o.disconnect();
      } catch {
        // 忽略已停止振荡器
      }
    }
    oscs = [];
    if (stream) {
      for (const t of stream.getTracks()) t.stop();
      stream = null;
    }
    if (ctx) {
      void ctx.close().catch(() => {});
      ctx = null;
    }
    analyser = null;
    freqBuf = null;
    timeBuf = null;
  };

  const initContext = (): { context: AudioContext; node: AnalyserNode } | null => {
    if (!supported) return null;
    stop();
    const w = window as unknown as {
      AudioContext?: new () => AudioContext;
      webkitAudioContext?: new () => AudioContext;
    };
    const Ctor = w.AudioContext ?? w.webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    analyser = ctx.createAnalyser();
    analyser.fftSize = fftSize;
    analyser.smoothingTimeConstant = 0.82;
    freqBuf = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
    timeBuf = new Uint8Array(new ArrayBuffer(analyser.fftSize));
    return { context: ctx, node: analyser };
  };

  return {
    supported,
    async startSynth() {
      const setup = initContext();
      if (!setup) return false;
      const { context, node } = setup;
      const masterGain = context.createGain();
      masterGain.gain.value = 0.08;
      // 柔和极光和弦(A3 / C#4 / E4 / B4)叠加低频 LFO 呼吸调制
      const freqs = [220, 277.18, 329.63, 493.88];
      const lfo = context.createOscillator();
      const lfoGain = context.createGain();
      lfo.frequency.value = 0.45;
      lfoGain.gain.value = 0.04;
      lfo.connect(lfoGain);
      lfoGain.connect(masterGain.gain);
      lfo.start();
      oscs.push(lfo);

      for (const f of freqs) {
        const osc = context.createOscillator();
        osc.type = f === 220 ? 'sine' : 'triangle';
        osc.frequency.value = f;
        osc.connect(masterGain);
        osc.start();
        oscs.push(osc);
      }
      masterGain.connect(node);
      node.connect(context.destination);
      if (context.state === 'suspended') await context.resume();
      return true;
    },
    async startMicrophone() {
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) return false;
      try {
        const media = await navigator.mediaDevices.getUserMedia({ audio: true });
        const setup = initContext();
        if (!setup) {
          for (const t of media.getTracks()) t.stop();
          return false;
        }
        stream = media;
        const src = setup.context.createMediaStreamSource(media);
        src.connect(setup.node);
        if (setup.context.state === 'suspended') await setup.context.resume();
        return true;
      } catch {
        stop();
        return false;
      }
    },
    sample() {
      if (!analyser || !freqBuf || !timeBuf || !ctx) return null;
      analyser.getByteFrequencyData(freqBuf);
      analyser.getByteTimeDomainData(timeBuf);

      let maxBin = 0;
      let maxVal = 0;
      let rmsSum = 0;
      for (let i = 0; i < freqBuf.length; i += 1) {
        const v = freqBuf[i] ?? 0;
        if (v > maxVal) {
          maxVal = v;
          maxBin = i;
        }
      }
      for (let i = 0; i < timeBuf.length; i += 1) {
        const norm = ((timeBuf[i] ?? 128) - 128) / 128;
        rmsSum += norm * norm;
      }
      const rms = Math.sqrt(rmsSum / timeBuf.length);
      const peakDb = rms > 0.0001 ? Math.max(-60, Math.round(20 * Math.log10(rms))) : -60;
      const dominantHz = Math.round((maxBin * ctx.sampleRate) / analyser.fftSize);

      return {
        frequencyData: freqBuf,
        timeDomainData: timeBuf,
        peakDb,
        dominantHz,
      };
    },
    stop,
  };
}

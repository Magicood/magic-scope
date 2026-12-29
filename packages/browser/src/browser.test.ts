// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import {
  computeScaledDimensions,
  createIdleMonitor,
  createPasskeyChallengePayload,
  createScreenRecorder,
  createSpeechRecognizer,
  createTabSync,
  createWakeLock,
  decryptAesGcm,
  deleteOpfsFile,
  detectBrowserEnvironment,
  digestText,
  encryptAesGcm,
  entriesFromFileList,
  extractiveFallbackSummary,
  formatDistance,
  formatDurationMs,
  generateSecureToken,
  haversineDistanceMeters,
  listOpfsFiles,
  negotiateVideoMimeType,
  openPipSession,
  parseHexColor,
  probeBrowserAiCapabilities,
  probeBrowserCapabilities,
  probeHardwareCapabilities,
  probePasskeyReadiness,
  probeWebGpuAdapter,
  readDeviceTelemetry,
  readOpfsFile,
  readScreenOrientation,
  readViewportMetrics,
  runVectorBench,
  runViewTransition,
  shareNative,
  summarizeWithBrowserAi,
  triggerHaptic,
  writeOpfsFile,
} from './index';

describe('@magic-scope/browser 能力探测与优雅降级', () => {
  it('probeBrowserCapabilities 返回全部 34 项前沿能力元数据（含 6 项手机端能力与平台范围）', () => {
    const caps = probeBrowserCapabilities();
    expect(caps.length).toBe(34);
    expect(caps.map((c) => c.id)).toContain('browserAi');
    expect(caps.map((c) => c.id)).toContain('webGpu');
    expect(caps.map((c) => c.id)).toContain('webAuthn');
    expect(caps.map((c) => c.id)).toContain('documentPip');
    expect(caps.map((c) => c.id)).toContain('eyeDropper');
    expect(caps.map((c) => c.id)).toContain('fileSystemAccess');
    expect(caps.map((c) => c.id)).toContain('webCrypto');
    expect(caps.map((c) => c.id)).toContain('barcodeDetector');
    expect(caps.map((c) => c.id)).toContain('opfs');
    expect(caps.map((c) => c.id)).toContain('offscreenCanvas');
    expect(caps.map((c) => c.id)).toContain('webBluetooth');
    expect(caps.map((c) => c.id)).toContain('haptics');
    expect(caps.map((c) => c.id)).toContain('deviceMotion');
    expect(caps.map((c) => c.id)).toContain('visualViewport');
    expect(caps.map((c) => c.id)).toContain('mobileCamera');
    expect(caps.map((c) => c.id)).toContain('screenOrientation');
    expect(caps.map((c) => c.id)).toContain('appBadging');
    for (const c of caps) {
      expect(c.fallback.length).toBeGreaterThan(0);
      expect(['all', 'mobile-first', 'desktop-only']).toContain(c.platformScope);
    }
  });

  it('移动端宿主识别、触觉震动降级、视口/方向读取与视频 MIME 协商工作正常', () => {
    const iosWechat = detectBrowserEnvironment(
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 MicroMessenger/8.0.50',
    );
    expect(iosWechat.platform).toBe('ios');
    expect(iosWechat.browser).toBe('wechat');
    expect(iosWechat.isMobile).toBe(true);
    expect(iosWechat.isWebView).toBe(true);
    expect(iosWechat.label).toBe('iOS · 微信 WebView');

    const androidChrome = detectBrowserEnvironment(
      'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
    );
    expect(androidChrome.platform).toBe('android');
    expect(androidChrome.browser).toBe('chrome');
    expect(androidChrome.isMobile).toBe(true);

    const haptic = triggerHaptic('success');
    expect(haptic.pattern).toEqual([14, 40, 22]);
    expect(['vibrate', 'ios-switch', 'visual-fallback']).toContain(haptic.method);

    const vp = readViewportMetrics();
    expect(vp.scale).toBeGreaterThan(0);

    const orient = readScreenOrientation();
    expect(orient.type.length).toBeGreaterThan(0);

    const mime = negotiateVideoMimeType();
    expect(['mp4', 'webm']).toContain(mime.extension);
  });

  it('parseHexColor 精确转换 HEX → RGB / HSL / OKLCH', () => {
    const violet = parseHexColor('#8b5cf6');
    expect(violet.hex).toBe('#8B5CF6');
    expect(violet.rgb).toEqual({ r: 139, g: 92, b: 246 });
    expect(violet.oklch.l).toBeGreaterThan(0.55);
    expect(violet.oklch.l).toBeLessThan(0.68);
    expect(violet.oklchCss).toMatch(/^oklch\(/);

    const white = parseHexColor('#fff');
    expect(white.hex).toBe('#FFFFFF');
    expect(white.oklch.l).toBeCloseTo(1, 2);
  });

  it('Document PiP / WakeLock / Speech / ScreenRecorder 在无原生支持环境安全降级', async () => {
    const pip = await openPipSession();
    expect(pip.mode).toBe('fallback');
    pip.close();

    let activeState: boolean | undefined;
    const wl = createWakeLock((a) => {
      activeState = a;
    });
    expect(await wl.request()).toBe(false);
    expect(activeState).toBe(false);
    wl.dispose();

    const speech = createSpeechRecognizer();
    expect(speech.supported).toBe(false);
    expect(speech.start()).toBe(false);

    const rec = createScreenRecorder();
    expect(rec.supported).toBe(false);
    expect(await rec.start()).toBeNull();
    expect(formatDurationMs(65_000)).toBe('01:05');
  });

  it('shareNative 在无 Web Share 时自动回退到剪贴板', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
    const res = await shareNative({ title: 'magic-scope', url: 'https://magic-scope.dev' });
    expect(res).toEqual({ ok: true, method: 'clipboard' });
    expect(writeText).toHaveBeenCalledWith('https://magic-scope.dev');
  });

  it('entriesFromFileList 规整文件列表、runViewTransition 降级执行回调、createTabSync 安全初始化', async () => {
    const f = new File(['hello'], 'demo.ts', { type: 'text/plain' });
    const entries = entriesFromFileList([f]);
    expect(entries.length).toBe(1);
    expect(entries[0]?.name).toBe('demo.ts');

    let ran = false;
    await runViewTransition(() => {
      ran = true;
    });
    expect(ran).toBe(true);

    const sync = createTabSync('test-chan');
    expect(sync.getPeerCount()).toBe(1);
    sync.dispose();
  });

  it('Web Crypto AES-256-GCM 端到端加解密与 SHA-256 摘要校验', async () => {
    const token = generateSecureToken(20);
    expect(token.length).toBe(20);
    const hash = await digestText('magic-scope', 'SHA-256');
    expect(hash.length).toBe(64);
    const cipher = await encryptAesGcm('极光设计系统', 'secret-key-2026');
    expect(cipher.split('.').length).toBe(3);
    const plain = await decryptAesGcm(cipher, 'secret-key-2026');
    expect(plain).toBe('极光设计系统');
  });

  it('Haversine 球面距离、DeviceTelemetry 与 IdleMonitor 安全运行', async () => {
    const dist = haversineDistanceMeters(
      { latitude: 31.2304, longitude: 121.4737 },
      { latitude: 31.2397, longitude: 121.4998 },
    );
    expect(dist).toBeGreaterThan(2000);
    expect(dist).toBeLessThan(3500);
    expect(formatDistance(850)).toBe('850 m');
    expect(formatDistance(2650)).toBe('2.65 km');

    const tele = await readDeviceTelemetry();
    expect(typeof tele.online).toBe('boolean');

    const idle = createIdleMonitor({ thresholdMs: 5000 });
    idle.start();
    idle.resetActivity();
    idle.stop();
  });

  it('OPFS 私有磁盘读写删降级、硬件协议探测与图片缩放比例计算', async () => {
    const hw = probeHardwareCapabilities();
    expect(hw.length).toBe(4);
    expect(hw.map((h) => h.protocol)).toEqual(['bluetooth', 'usb', 'serial', 'nfc']);

    const saved = await writeOpfsFile('aurora-note.txt', 'hello opfs');
    expect(saved.name).toBe('aurora-note.txt');
    expect(await readOpfsFile('aurora-note.txt')).toBe('hello opfs');
    const files = await listOpfsFiles();
    expect(files.some((f) => f.name === 'aurora-note.txt')).toBe(true);
    expect(await deleteOpfsFile('aurora-note.txt')).toBe(true);
    expect(await readOpfsFile('aurora-note.txt')).toBeNull();

    expect(computeScaledDimensions(1600, 900, 800)).toEqual({ width: 800, height: 450 });
    expect(computeScaledDimensions(600, 400, 800)).toEqual({ width: 600, height: 400 });
  });

  it('Browser AI 摘要降级、WebGPU 探测与向量算力基准、Passkey 挑战生成', async () => {
    expect(probeBrowserAiCapabilities().length).toBe(4);
    const sum = await summarizeWithBrowserAi(
      'magic-scope 采用三框架同源架构与 OKLCH 令牌引擎。服务端提供分片秒传与 SSE 推送。独立 MCP 服务端零 API Key 即可接入任意 AI 工具。',
    );
    expect(sum.summary.length).toBeGreaterThan(10);
    expect(
      extractiveFallbackSummary('第一句核心架构介绍。第二句普通说明。第三句协议细节。', 1).length,
    ).toBeGreaterThan(0);

    const gpu = await probeWebGpuAdapter();
    expect(typeof gpu.supported).toBe('boolean');
    const bench = runVectorBench(20_000);
    expect(bench.elements).toBe(20_000);
    expect(bench.mflops).toBeGreaterThan(0);

    const pk = await probePasskeyReadiness();
    expect(typeof pk.supported).toBe('boolean');
    const chal = createPasskeyChallengePayload('magic-scope', 'magic');
    expect(chal.challengeHex.length).toBe(64);
  });
});

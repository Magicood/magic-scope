import {
  type BrowserAiCapability,
  createPasskeyChallengePayload,
  type PasskeyReadiness,
  probeBrowserAiCapabilities,
  probePasskeyReadiness,
  probeWebGpuAdapter,
  runVectorBench,
  summarizeWithBrowserAi,
  type WebGpuProbeResult,
} from '@magic-scope/browser';
import { useEffect, useState } from 'react';

/** 浏览器端侧内置 AI（LanguageModel / Summarizer / Translator）探测与实时摘要工作台。 */
export function BrowserAiProbe() {
  const [caps] = useState<BrowserAiCapability[]>(() => probeBrowserAiCapabilities());
  const [input, setInput] = useState(
    'magic-scope 现已实现 React、Vue 3 与 Web Components 94/94 全量核心组件对齐。底层由 OKLCH 极光令牌引擎与 14 大纯自研复合场景驱动。服务端提供分片秒传、SSE 实时遥测与零 API Key 的独立 MCP 协议服务，让外部 AI 工具可直接检索规范并审计代码。',
  );
  const [summary, setSummary] = useState('');
  const [engine, setEngine] = useState('');
  const [busy, setBusy] = useState(false);

  const runSummarize = async () => {
    setBusy(true);
    try {
      const res = await summarizeWithBrowserAi(input);
      setSummary(res.summary);
      setEngine(res.engine);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="ms-hw-bridge">
      <div className="ms-browser-head">
        <div>
          <h3 className="ms-browser-title">
            浏览器端侧内置 AI 能力探测与摘要（Browser Built-in AI）
          </h3>
          <p className="ms-browser-sub">
            探测端侧 Prompt / Summarizer / Translator / LanguageDetector，未开启时零 Key
            自动降级本地抽取式摘要
          </p>
        </div>
        <button
          type="button"
          className="ms-browser-btn ms-browser-btn--primary"
          disabled={busy}
          onClick={() => void runSummarize()}
        >
          {busy ? '推理中…' : '执行端侧摘要'}
        </button>
      </div>

      <div className="ms-hw-bridge__grid">
        {caps.map((cap) => (
          <div key={cap.id} className="ms-hw-bridge__card">
            <div className="ms-hw-bridge__name">{cap.name}</div>
            <div className="ms-hw-bridge__api">{cap.api}</div>
            <span className="ms-browser-sub">
              {cap.supported ? '端侧已就绪 ✓' : '降级本地引擎'}
            </span>
          </div>
        ))}
      </div>

      <textarea
        className="ms-opfs__textarea"
        aria-label="待摘要文本"
        value={input}
        onChange={(e) => setInput(e.target.value)}
      />

      {summary && (
        <div className="ms-hw-bridge__device">
          <strong>摘要结果（{engine}）：</strong>
          <span>{summary}</span>
        </div>
      )}
    </section>
  );
}

/** WebGPU 物理显卡适配器探测与客户端 Float32 并行向量算力基准测试。 */
export function WebGpuBench() {
  const [gpu, setGpu] = useState<WebGpuProbeResult | null>(null);
  const [bench, setBench] = useState<{
    elements: number;
    elapsedMs: number;
    mflops: number;
    checksum: number;
  } | null>(null);

  useEffect(() => {
    void probeWebGpuAdapter().then(setGpu);
  }, []);

  return (
    <section className="ms-hw-bridge">
      <div className="ms-browser-head">
        <div>
          <h3 className="ms-browser-title">WebGPU 显卡适配器探测 & 向量算力基准</h3>
          <p className="ms-browser-sub">
            探测 navigator.gpu 物理算力与最大缓冲区配额，并可一键实测 50 万元素 Float32 向量吞吐
          </p>
        </div>
        <button
          type="button"
          className="ms-browser-btn ms-browser-btn--primary"
          onClick={() => setBench(runVectorBench(500_000))}
        >
          运行 50 万向量基准
        </button>
      </div>

      <div className="ms-fullstack-hub__metrics">
        <div className="ms-fullstack-hub__metric">
          <span className="ms-fullstack-hub__label">WebGPU 支持</span>
          <span className="ms-fullstack-hub__val">
            {gpu
              ? gpu.adapterAvailable
                ? '硬件已就绪'
                : gpu.supported
                  ? '无物理卡'
                  : '降级运行'
              : '探测中…'}
          </span>
        </div>
        <div className="ms-fullstack-hub__metric">
          <span className="ms-fullstack-hub__label">显卡架构</span>
          <span className="ms-fullstack-hub__val">{gpu?.architecture ?? '-'}</span>
        </div>
        <div className="ms-fullstack-hub__metric">
          <span className="ms-fullstack-hub__label">最大 2D 纹理</span>
          <span className="ms-fullstack-hub__val">
            {gpu?.maxTextureDimension2D ? `${gpu.maxTextureDimension2D}px` : 'N/A'}
          </span>
        </div>
        <div className="ms-fullstack-hub__metric">
          <span className="ms-fullstack-hub__label">最新算力吞吐</span>
          <span className="ms-fullstack-hub__val">
            {bench ? `${bench.mflops} MFLOPS` : '待测试'}
          </span>
        </div>
      </div>

      {bench && (
        <div className="ms-hw-bridge__device">
          <span>
            完成 {bench.elements.toLocaleString()} 元素乘加计算 · 耗时 {bench.elapsedMs} ms
          </span>
          <span className="ms-browser-sub">校验和 {bench.checksum}</span>
        </div>
      )}
    </section>
  );
}

/** WebAuthn / Passkeys 平台生物识别就绪探测与 FIDO2 Challenge 生成器。 */
export function PasskeyGuard() {
  const [info, setInfo] = useState<PasskeyReadiness | null>(null);
  const [challengeJson, setChallengeJson] = useState<string>('');

  useEffect(() => {
    void probePasskeyReadiness().then(setInfo);
  }, []);

  return (
    <section className="ms-hw-bridge">
      <div className="ms-browser-head">
        <div>
          <h3 className="ms-browser-title">WebAuthn / Passkeys 生物识别安全守卫</h3>
          <p className="ms-browser-sub">
            探测本机 Touch ID / Face ID / Windows Hello 平台认证器与自动填充就绪状态，一键签发 FIDO2
            Challenge
          </p>
        </div>
        <button
          type="button"
          className="ms-browser-btn ms-browser-btn--primary"
          onClick={() =>
            setChallengeJson(
              JSON.stringify(createPasskeyChallengePayload('magic-scope', 'magic'), null, 2),
            )
          }
        >
          生成 FIDO2 Challenge
        </button>
      </div>

      <div className="ms-fullstack-hub__metrics">
        <div className="ms-fullstack-hub__metric">
          <span className="ms-fullstack-hub__label">WebAuthn API</span>
          <span className="ms-fullstack-hub__val">{info?.supported ? '已支持 ✓' : '未开放'}</span>
        </div>
        <div className="ms-fullstack-hub__metric">
          <span className="ms-fullstack-hub__label">本机生物识别器</span>
          <span className="ms-fullstack-hub__val">
            {info?.platformAuthenticator ? '可用 ✓' : '未检出'}
          </span>
        </div>
        <div className="ms-fullstack-hub__metric">
          <span className="ms-fullstack-hub__label">无感自动填充</span>
          <span className="ms-fullstack-hub__val">
            {info?.conditionalMediation ? '支持 ✓' : '不支持'}
          </span>
        </div>
        <div className="ms-fullstack-hub__metric">
          <span className="ms-fullstack-hub__label">安全上下文</span>
          <span className="ms-fullstack-hub__val">
            {info?.secureContext ? 'HTTPS / Local' : '非安全'}
          </span>
        </div>
      </div>

      {challengeJson && <pre className="ms-mcp-console__pre">{challengeJson}</pre>}
    </section>
  );
}

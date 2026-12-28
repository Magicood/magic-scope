/**
 * 浏览器端内置端侧 AI API 探测与调用引擎（Prompt LanguageModel / Translator / Summarizer / LanguageDetector）。
 * 无需任何云端 API Key 即可探测并调用浏览器原生端侧模型，未开启时自动提供清晰的本地算法降级。
 */

export interface BrowserAiCapability {
  readonly id: 'languageModel' | 'translator' | 'summarizer' | 'languageDetector';
  readonly name: string;
  readonly api: string;
  readonly supported: boolean;
}

interface GlobalAiSurface {
  LanguageModel?: {
    availability?: () => Promise<string>;
    create?: (opts?: Record<string, unknown>) => Promise<{
      prompt: (text: string) => Promise<string>;
      destroy?: () => void;
    }>;
  };
  Summarizer?: {
    availability?: () => Promise<string>;
    create?: (opts?: Record<string, unknown>) => Promise<{
      summarize: (text: string) => Promise<string>;
      destroy?: () => void;
    }>;
  };
  Translator?: unknown;
  LanguageDetector?: unknown;
}

function aiSurface(): GlobalAiSurface {
  if (typeof globalThis === 'undefined') return {};
  return globalThis as unknown as GlobalAiSurface;
}

export function isBrowserBuiltInAiSupported(): boolean {
  const g = aiSurface();
  return Boolean(g.LanguageModel || g.Summarizer || g.Translator || g.LanguageDetector);
}

export function probeBrowserAiCapabilities(): BrowserAiCapability[] {
  const g = aiSurface();
  return [
    {
      id: 'languageModel',
      name: '端侧 Prompt 对话模型',
      api: 'LanguageModel.create()',
      supported: typeof g.LanguageModel !== 'undefined',
    },
    {
      id: 'summarizer',
      name: '端侧文档摘要引擎',
      api: 'Summarizer.create()',
      supported: typeof g.Summarizer !== 'undefined',
    },
    {
      id: 'translator',
      name: '端侧神经机器翻译',
      api: 'Translator.create()',
      supported: typeof g.Translator !== 'undefined',
    },
    {
      id: 'languageDetector',
      name: '端侧语种检测器',
      api: 'LanguageDetector.create()',
      supported: typeof g.LanguageDetector !== 'undefined',
    },
  ];
}

/** 轻量纯本地抽取式摘要降级算法（按句频与关键词权重抽取核心句）。 */
export function extractiveFallbackSummary(input: string, maxSentences = 2): string {
  const cleaned = input.trim();
  if (!cleaned) return '';
  const sentences = cleaned
    .split(/(?<=[。！？.!?\n])\s*/)
    .map((s) => s.trim())
    .filter((s) => s.length > 4);
  if (sentences.length <= maxSentences) return sentences.join(' ');
  const scored = sentences.map((text, idx) => {
    const posBonus = idx === 0 ? 3 : 0;
    const lenScore = Math.min(4, text.length / 18);
    const keyBonus = /(组件|引擎|协议|安全|性能|架构|全栈|MCP|OKLCH|AI)/i.test(text) ? 2.5 : 0;
    return { text, idx, score: posBonus + lenScore + keyBonus };
  });
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, maxSentences)
    .sort((a, b) => a.idx - b.idx)
    .map((s) => s.text)
    .join(' ');
}

export async function summarizeWithBrowserAi(text: string): Promise<{
  summary: string;
  engine: 'browser-builtin-ai' | 'local-extractive-fallback';
}> {
  const g = aiSurface();
  if (typeof g.Summarizer?.create === 'function') {
    try {
      const session = await g.Summarizer.create({ type: 'tl;dr', format: 'plain-text' });
      try {
        const out = await session.summarize(text);
        if (out?.trim()) return { summary: out.trim(), engine: 'browser-builtin-ai' };
      } finally {
        session.destroy?.();
      }
    } catch {
      // 浏览器未下载端侧模型权重时平滑降级
    }
  }
  return {
    summary: extractiveFallbackSummary(text, 2),
    engine: 'local-extractive-fallback',
  };
}

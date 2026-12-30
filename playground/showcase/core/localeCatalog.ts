import { getLocale } from '@magic-scope/core';
import { useEffect, useSyncExternalStore } from 'react';

export type LocaleDict = Record<string, string>;

const CJK_RE = /[\u4e00-\u9fff]/;
// 含日文假名或韩文谚文的文本已属于非简体中文翻译态，绝不当作中文源文缓存。
const NON_ZH_SCRIPT_RE = /[\u3040-\u30ff\uac00-\ud7af]/;

// 懒加载 8 套全量展示站语言包（zh-CN 为源文本无需额外加载；其余按需拉取单个 JSON chunk）。
const loaders = import.meta.glob<LocaleDict>('./locales/*.json', {
  import: 'default',
});

const cache = new Map<string, LocaleDict>();
const inflight = new Map<string, Promise<LocaleDict>>();
const listeners = new Set<() => void>();
let version = 0;

function emit(): void {
  version += 1;
  for (const fn of listeners) fn();
}

function subscribe(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

function getVersion(): number {
  return version;
}

function canonicalLocale(locale: string): string {
  return getLocale(locale)?.locale ?? 'zh-CN';
}

/** 预加载指定语言的全量翻译字典（幂等，自动缓存）。 */
export function ensureLocaleCatalog(locale: string): Promise<LocaleDict | undefined> {
  const code = canonicalLocale(locale);
  if (code === 'zh-CN') return Promise.resolve(undefined);
  const hit = cache.get(code);
  if (hit) return Promise.resolve(hit);
  const pending = inflight.get(code);
  if (pending) return pending;

  const key = `./locales/${code}.json`;
  const load = loaders[key];
  if (!load) return Promise.resolve(undefined);

  const p = load()
    .then((dict) => {
      cache.set(code, dict);
      inflight.delete(code);
      emit();
      return dict;
    })
    .catch(() => {
      inflight.delete(code);
      return {};
    });
  inflight.set(code, p);
  return p;
}

/** 同步读取当前已加载的语言字典（未加载完前返回 undefined 并自动触发拉取）。 */
export function useLocaleCatalog(locale: string): LocaleDict | undefined {
  useSyncExternalStore(subscribe, getVersion, getVersion);
  const code = canonicalLocale(locale);

  useEffect(() => {
    if (code !== 'zh-CN' && !cache.has(code)) {
      void ensureLocaleCatalog(code);
    }
  }, [code]);

  if (code === 'zh-CN') return undefined;
  return cache.get(code);
}

const WRAP_RE =
  /^([\s·•—–:：（）()「」【】✦◈⬡✧⚡◎✓✕→←▾▲▼+\-*]+)?([\s\S]*?)([\s·•—–:：（）()「」【】✓→←▾▲▼…]+)?$/;

const SPREAD_RE = /^透传原生\s+([\w-]+)\s+属性（className \/ style \/ aria-\* \/ 事件等）。$/;
const COUNT_SUFFIX_RE = /^([\s\S]+?)(\s*[（(]\d+[^)）]*[)）])$/;
const DASH_NUM_RE = /^([\u4e00-\u9fff][\u4e00-\u9fff\s]{1,12})([-–#]\d+[\w-]*)$/;
const SPACE_CODE_RE = /^(选择行|当前颜色|切换到)\s+([#\w-]+)$/;
const QUOTA_RE =
  /^原生引擎\s*·\s*已用\s*([\d.]+\s*[A-Za-z]+)\s*\/\s*配额\s*([\d.]+\s*[A-Za-z]+)(.*)$/;

function translateDynamicPattern(dict: LocaleDict, trimmed: string): string | undefined {
  const sp = trimmed.match(SPREAD_RE);
  if (sp?.[1]) {
    const tpl = dict['透传原生 {el} 属性（className / style / aria-* / 事件等）。'];
    if (tpl) return tpl.replace('{el}', sp[1]);
  }
  const qt = trimmed.match(QUOTA_RE);
  if (qt?.[1] && qt[2]) {
    const used = dict['原生引擎 · 已用'] ?? 'Native Engine · Used';
    const quota = dict.配额 ?? 'Quota';
    const tail = qt[3] ? lookupPiece(dict, qt[3]) : '';
    return `${used} ${qt[1]} / ${quota} ${qt[2]}${tail}`;
  }
  const sc = trimmed.match(SPACE_CODE_RE);
  if (sc?.[1] && sc[2]) {
    const head = dict[sc[1]];
    if (head) return `${head} ${sc[2]}`;
  }
  const dn = trimmed.match(DASH_NUM_RE);
  if (dn?.[1] && dn[2]) {
    const head = dict[dn[1].trim()];
    if (head) return `${head}${dn[2]}`;
  }
  const cs = trimmed.match(COUNT_SUFFIX_RE);
  if (cs?.[1] && cs[2]) {
    const head = dict[cs[1].trim()];
    if (head) return `${head}${cs[2]}`;
  }
  return undefined;
}

function lookupPiece(dict: LocaleDict, text: string): string {
  if (!text || !CJK_RE.test(text) || NON_ZH_SCRIPT_RE.test(text)) return text;
  const exact = dict[text];
  if (exact) return exact;

  const trimmed = text.trim();
  if (trimmed !== text && dict[trimmed]) {
    const start = text.indexOf(trimmed);
    return text.slice(0, start) + dict[trimmed] + text.slice(start + trimmed.length);
  }

  const dyn = translateDynamicPattern(dict, trimmed);
  if (dyn) {
    if (trimmed === text) return dyn;
    const start = text.indexOf(trimmed);
    return text.slice(0, start) + dyn + text.slice(start + trimmed.length);
  }

  const m = text.match(WRAP_RE);
  if (m?.[2] && m[2] !== text) {
    const inner = m[2];
    const hit = dict[inner] ?? translateDynamicPattern(dict, inner);
    if (hit) return `${m[1] ?? ''}${hit}${m[3] ?? ''}`;
  }

  // 常见拼接分隔符（如 "降级方案：自动复制…" 或 "动效 全"）逐段翻译。
  for (const sep of [' · ', ' —— ', ' — ', ' / ', '：', ': ', '，', '、']) {
    if (text.includes(sep)) {
      const parts = text.split(sep);
      let changed = false;
      const mapped = parts.map((part) => {
        const next = lookupPiece(dict, part);
        if (next !== part) changed = true;
        return next;
      });
      if (changed) return mapped.join(sep);
    }
  }

  return text;
}

/** 翻译任意中文 UI/文档文案（支持精确命中、动态模板、多行拆分、首尾标点保留与分段拼接回退）。 */
export function translateCopy(dict: LocaleDict | undefined, raw: string | undefined): string {
  if (!raw) return '';
  if (!dict || !CJK_RE.test(raw) || NON_ZH_SCRIPT_RE.test(raw)) return raw;

  const direct = dict[raw];
  if (direct) return direct;

  const trimmed = raw.trim();
  if (trimmed !== raw && dict[trimmed]) {
    const start = raw.indexOf(trimmed);
    return raw.slice(0, start) + dict[trimmed] + raw.slice(start + trimmed.length);
  }

  if (raw.includes('\n')) {
    const lines = raw.split('\n');
    let changed = false;
    const translated = lines.map((line) => {
      const next = lookupPiece(dict, line);
      if (next !== line) changed = true;
      return next;
    });
    if (changed) return translated.join('\n');
  }

  return lookupPiece(dict, raw);
}

/** 返回绑定的 `tr(text)` 翻译函数。 */
export function useShowcaseTranslator(locale: string): (raw: string | undefined) => string {
  const dict = useLocaleCatalog(locale);
  return (raw) => translateCopy(dict, raw);
}

// —— 可逆 DOM 文本节点翻译器：自动覆盖 94 个 Playground、582 个实时示例、8 大专题实验室与 Vue/WC 舞台 ——
// 注意跳过 React 原生已翻译区域（顶栏/侧栏/移动导航/带 data-ms-i18n-native 标记区块）与代码块，
// 避免在日文/繁中等含汉字语种切向英文时误把日文汉字当作中文源文覆写。
const SKIP_SELECTOR =
  'code, pre, script, style, noscript, svg, .sc-topbar, .sc-mobile-tabs, .sc-sidebar, .sc-code, .sc-codeblock pre, .sc-locale__pop, .sc-appearance__lang, .sc-sidebar__locale, [data-no-translate], [data-ms-i18n-native]';
const TRANSLATABLE_ATTRS = ['placeholder', 'title', 'aria-label'] as const;

const origTextMap = new WeakMap<Text, string>();
const lastWrittenTextMap = new WeakMap<Text, string>();
const origAttrMap = new WeakMap<Element, Map<string, string>>();
const lastWrittenAttrMap = new WeakMap<Element, Map<string, string>>();

function shouldSkipElement(el: Element | null): boolean {
  if (!el) return true;
  return Boolean(el.closest(SKIP_SELECTOR));
}

function processTextNode(node: Text, dict: LocaleDict | undefined): void {
  const parent = node.parentElement;
  if (!parent || shouldSkipElement(parent)) return;

  const currentVal = node.nodeValue ?? '';
  const prevWritten = lastWrittenTextMap.get(node);

  // 如果 React / Vue / WC 已改写了节点内容（而非我们上次写入的译文），重新校验是否为中文源文。
  if (prevWritten === undefined || currentVal !== prevWritten) {
    if (dict) {
      if (CJK_RE.test(currentVal) && !NON_ZH_SCRIPT_RE.test(currentVal)) {
        const candidate = translateCopy(dict, currentVal);
        if (candidate !== currentVal) {
          origTextMap.set(node, currentVal);
        } else {
          // 词典未命中时绝不缓存，防止非中文汉字（如日文汉字）在切语后覆写新语言文本。
          origTextMap.delete(node);
          lastWrittenTextMap.delete(node);
          return;
        }
      } else {
        origTextMap.delete(node);
        lastWrittenTextMap.delete(node);
        return;
      }
    } else if (!origTextMap.has(node)) {
      return;
    }
  }

  const orig = origTextMap.get(node);
  if (orig === undefined) return;

  const target = dict ? translateCopy(dict, orig) : orig;
  lastWrittenTextMap.set(node, target);
  if (node.nodeValue !== target) {
    node.nodeValue = target;
  }
}

function processElementAttrs(el: Element, dict: LocaleDict | undefined): void {
  if (shouldSkipElement(el)) return;
  for (const attr of TRANSLATABLE_ATTRS) {
    const val = el.getAttribute(attr);
    if (val === null) continue;
    let origs = origAttrMap.get(el);
    let writtens = lastWrittenAttrMap.get(el);
    const prevWritten = writtens?.get(attr);

    if (prevWritten === undefined || val !== prevWritten) {
      if (dict) {
        if (CJK_RE.test(val) && !NON_ZH_SCRIPT_RE.test(val)) {
          const candidate = translateCopy(dict, val);
          if (candidate !== val) {
            if (!origs) {
              origs = new Map();
              origAttrMap.set(el, origs);
            }
            origs.set(attr, val);
          } else {
            origs?.delete(attr);
            writtens?.delete(attr);
            continue;
          }
        } else {
          origs?.delete(attr);
          writtens?.delete(attr);
          continue;
        }
      } else if (!origs?.has(attr)) {
        continue;
      }
    }

    const orig = origs?.get(attr);
    if (orig === undefined) continue;
    const target = dict ? translateCopy(dict, orig) : orig;
    if (!writtens) {
      writtens = new Map();
      lastWrittenAttrMap.set(el, writtens);
    }
    writtens.set(attr, target);
    if (val !== target) {
      el.setAttribute(attr, target);
    }
  }
}

function walkAndApply(root: Node, dict: LocaleDict | undefined): void {
  if (root.nodeType === Node.TEXT_NODE) {
    processTextNode(root as Text, dict);
    return;
  }
  if (root.nodeType !== Node.ELEMENT_NODE) return;
  const el = root as Element;
  if (shouldSkipElement(el)) return;
  processElementAttrs(el, dict);

  const walker = document.createTreeWalker(el, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  let cur: Node | null = walker.nextNode();
  while (cur) {
    if (cur.nodeType === Node.TEXT_NODE) {
      processTextNode(cur as Text, dict);
    } else if (cur.nodeType === Node.ELEMENT_NODE) {
      processElementAttrs(cur as Element, dict);
    }
    cur = walker.nextNode();
  }
}

/** 在展示站根节点挂载可逆 DOM 翻译器：切回 zh-CN 完美还原，切任意语种即时覆盖全部实景内容且永不改动代码块。 */
export function useDomShowcaseTranslator(locale: string): void {
  const dict = useLocaleCatalog(locale);
  const code = canonicalLocale(locale);

  useEffect(() => {
    if (typeof document === 'undefined' || !document.body) return;
    // 非中文语种在词典尚未加载完毕时先等待，加载完成即刻执行全树翻译。
    if (code !== 'zh-CN' && !dict) return;

    let applying = false;
    const apply = (node: Node) => {
      if (applying) return;
      applying = true;
      try {
        walkAndApply(node, code === 'zh-CN' ? undefined : dict);
      } finally {
        applying = false;
      }
    };

    apply(document.body);

    if (code === 'zh-CN') return;

    const observer = new MutationObserver((records) => {
      if (applying) return;
      applying = true;
      try {
        for (const rec of records) {
          if (rec.type === 'characterData') {
            processTextNode(rec.target as Text, dict);
          } else if (rec.type === 'childList') {
            for (const added of rec.addedNodes) {
              walkAndApply(added, dict);
            }
          }
        }
      } finally {
        applying = false;
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    return () => {
      observer.disconnect();
    };
  }, [code, dict]);
}

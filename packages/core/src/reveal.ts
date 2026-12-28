/**
 * 进场 / 滚动特效框架无关内核 —— 单例 IntersectionObserver 池 + 文本切分 + 变量构建。
 * React <Reveal>、Vue v-reveal / <MsReveal>、Web Components <ms-reveal> 共享同一内核。
 */

export type RevealVariant =
  | 'fade'
  | 'up'
  | 'down'
  | 'left'
  | 'right'
  | 'up-left'
  | 'up-right'
  | 'down-left'
  | 'down-right'
  | 'zoom-in'
  | 'zoom-out'
  | 'flip-x'
  | 'flip-y'
  | 'rotate'
  | 'blur'
  | 'clip-up'
  | 'clip-down'
  | 'clip-left'
  | 'clip-right'
  | 'mask-up'
  | 'mask-down'
  | 'mask-left'
  | 'mask-right'
  | 'shine'
  | 'parallax'
  | 'progress'
  | 'text-lines'
  | 'text-words'
  | 'text-chars';

export type RevealTrigger = 'mount' | 'view' | 'scrub';

export interface RevealObserveOptions {
  trigger?: RevealTrigger | undefined;
  once?: boolean | undefined;
  amount?: number | undefined;
  margin?: string | undefined;
}

export interface RevealVarInput {
  distance?: number | string | undefined;
  duration?: number | string | undefined;
  delay?: number | string | undefined;
  ease?: string | undefined;
  stagger?: number | string | undefined;
}

export const MASK_REVEAL_VARIANTS: ReadonlySet<RevealVariant> = new Set([
  'mask-up',
  'mask-down',
  'mask-left',
  'mask-right',
]);

export const TEXT_REVEAL_VARIANTS: ReadonlySet<RevealVariant> = new Set([
  'text-lines',
  'text-words',
  'text-chars',
]);

const toLen = (v?: number | string) =>
  v == null ? undefined : typeof v === 'number' ? `${v}px` : v;
const toMs = (v?: number | string) =>
  v == null ? undefined : typeof v === 'number' ? `${v}ms` : v;

export function buildRevealVars(input: RevealVarInput): Record<string, string> {
  const vars: Record<string, string> = {};
  const d = toLen(input.distance);
  if (d) vars['--ms-reveal-distance'] = d;
  const du = toMs(input.duration);
  if (du) vars['--ms-reveal-duration'] = du;
  const de = toMs(input.delay);
  if (de) vars['--ms-reveal-delay'] = de;
  if (input.ease) vars['--ms-reveal-ease'] = input.ease;
  const st = toMs(input.stagger);
  if (st) vars['--ms-reveal-stagger'] = st;
  return vars;
}

type SegmenterCtor = new (
  locale?: string,
  opts?: { granularity: string },
) => { segment: (s: string) => Iterable<{ segment: string }> };

export function splitRevealText(text: string, variant: RevealVariant): string[] {
  if (variant === 'text-lines') return text.split('\n');
  const granularity = variant === 'text-chars' ? 'grapheme' : 'word';
  const Seg = (Intl as unknown as { Segmenter?: SegmenterCtor }).Segmenter;
  if (typeof Seg === 'function') {
    const s = new Seg(undefined, { granularity });
    return Array.from(s.segment(text), (x) => x.segment).filter((x) => x.length > 0);
  }
  return variant === 'text-chars' ? Array.from(text) : text.split(/(\s+)/).filter(Boolean);
}

/** 观察元素进入视口并回调 inView 变化(自动支持 mount / scrub / 无 IO 降级)。 */
export function observeReveal(
  el: Element,
  options: RevealObserveOptions,
  onChange: (inView: boolean) => void,
): () => void {
  const trigger = options.trigger ?? 'view';
  const once = options.once ?? true;

  if (trigger === 'scrub') {
    return () => {};
  }

  if (trigger === 'mount') {
    if (typeof requestAnimationFrame === 'function') {
      const id = requestAnimationFrame(() => onChange(true));
      return () => cancelAnimationFrame(id);
    }
    onChange(true);
    return () => {};
  }

  if (typeof IntersectionObserver === 'undefined') {
    onChange(true);
    return () => {};
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          onChange(true);
          if (once) observer.unobserve(el);
        } else if (!once) {
          onChange(false);
        }
      }
    },
    {
      threshold: options.amount ?? 0.2,
      rootMargin: options.margin ?? '0px',
    },
  );
  observer.observe(el);
  return () => observer.disconnect();
}

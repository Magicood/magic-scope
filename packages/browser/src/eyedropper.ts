import { isEyeDropperSupported } from './capabilities';

export interface SampledColor {
  readonly hex: string;
  readonly rgb: { r: number; g: number; b: number };
  readonly hsl: { h: number; s: number; l: number };
  readonly oklch: { l: number; c: number; h: number };
  readonly rgbCss: string;
  readonly hslCss: string;
  readonly oklchCss: string;
}

function srgbToLinear(c: number): number {
  const n = c / 255;
  return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
}

/** 纯数学将 #RRGGBB 转换为 RGB / HSL / OKLCH（零第三方色彩库依赖）。 */
export function parseHexColor(rawHex: string): SampledColor {
  const cleaned = rawHex.trim().replace(/^#/, '');
  const full =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((c) => c + c)
          .join('')
      : cleaned.padEnd(6, '0').slice(0, 6);
  const hex = `#${full.toUpperCase()}`;
  const r = Number.parseInt(full.slice(0, 2), 16) || 0;
  const g = Number.parseInt(full.slice(2, 4), 16) || 0;
  const b = Number.parseInt(full.slice(4, 6), 16) || 0;

  // HSL
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const d = max - min;
  let h = 0;
  let s = 0;
  if (d !== 0) {
    s = d / (1 - Math.abs(2 * l - 1));
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h = Math.round(h * 60);
    if (h < 0) h += 360;
  }

  // sRGB → 线性 RGB → OKLab → OKLCH 感知均匀色彩空间变换
  const lr = srgbToLinear(r);
  const lg = srgbToLinear(g);
  const lb = srgbToLinear(b);
  const l_ = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m_ = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s_ = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  const okL = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const okA = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const okB = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;
  const okC = Math.sqrt(okA * okA + okB * okB);
  let okH = (Math.atan2(okB, okA) * 180) / Math.PI;
  if (okH < 0) okH += 360;

  const r3 = (n: number) => Math.round(n * 1000) / 1000;
  const r1 = (n: number) => Math.round(n * 10) / 10;
  const hslObj = { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
  const oklchObj = { l: r3(okL), c: r3(okC), h: okC < 0.0005 ? 0 : r1(okH) };

  return {
    hex,
    rgb: { r, g, b },
    hsl: hslObj,
    oklch: oklchObj,
    rgbCss: `rgb(${r} ${g} ${b})`,
    hslCss: `hsl(${hslObj.h} ${hslObj.s}% ${hslObj.l}%)`,
    oklchCss: `oklch(${oklchObj.l} ${oklchObj.c} ${oklchObj.h})`,
  };
}

interface NativeEyeDropper {
  open(options?: { signal?: AbortSignal }): Promise<{ sRGBHex: string }>;
}

/** 调用浏览器原生全屏 EyeDropper API 取色；用户取消或不支持时安全返回 null。 */
export async function pickScreenColor(signal?: AbortSignal): Promise<SampledColor | null> {
  if (!isEyeDropperSupported()) return null;
  const Ctor = (window as unknown as { EyeDropper: new () => NativeEyeDropper }).EyeDropper;
  try {
    const res = await new Ctor().open(signal ? { signal } : undefined);
    return parseHexColor(res.sRGBHex);
  } catch {
    return null;
  }
}

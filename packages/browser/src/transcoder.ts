/**
 * OffscreenCanvas + createImageBitmap 浏览器端本地图片转码与压缩引擎。
 * 无需把大图传到服务端即可完成 WebP / JPEG / PNG 转码与尺寸缩放，支持内置极光矢量测试图即时体验。
 */

export type TranscodeFormat = 'image/webp' | 'image/jpeg' | 'image/png';

export interface TranscodeOptions {
  format: TranscodeFormat;
  /** 0.1 - 1.0 压缩质量（PNG 无损格式下自动忽略） */
  quality?: number;
  /** 最大输出宽度（等比缩放），默认保持原尺寸 */
  maxWidth?: number;
}

export interface TranscodeResult {
  readonly blob: Blob;
  readonly format: TranscodeFormat;
  readonly width: number;
  readonly height: number;
  readonly originalBytes: number;
  readonly outputBytes: number;
  readonly savedPercent: number;
  readonly elapsedMs: number;
  readonly engine: 'offscreen-canvas' | 'html-canvas';
}

export function isOffscreenCanvasSupported(): boolean {
  return typeof OffscreenCanvas !== 'undefined' && typeof createImageBitmap === 'function';
}

export function computeScaledDimensions(
  srcWidth: number,
  srcHeight: number,
  maxWidth?: number,
): { width: number; height: number } {
  if (!maxWidth || maxWidth <= 0 || srcWidth <= maxWidth) {
    return { width: Math.max(1, Math.round(srcWidth)), height: Math.max(1, Math.round(srcHeight)) };
  }
  const ratio = maxWidth / srcWidth;
  return {
    width: Math.max(1, Math.round(maxWidth)),
    height: Math.max(1, Math.round(srcHeight * ratio)),
  };
}

/**
 * 纯客户端将任意图片 Blob 转码并压缩为目标格式。
 * 优先走 OffscreenCanvas.convertToBlob()，不支持时平滑回退到标准 HTMLCanvasElement.toBlob()。
 */
export async function transcodeImageBlob(
  source: Blob,
  options: TranscodeOptions,
): Promise<TranscodeResult> {
  const start = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const quality = Math.min(1, Math.max(0.1, options.quality ?? 0.82));

  if (isOffscreenCanvasSupported()) {
    const bitmap = await createImageBitmap(source);
    try {
      const { width, height } = computeScaledDimensions(
        bitmap.width,
        bitmap.height,
        options.maxWidth,
      );
      const canvas = new OffscreenCanvas(width, height);
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('无法初始化 OffscreenCanvas 2D 上下文');
      ctx.drawImage(bitmap, 0, 0, width, height);
      const out = await canvas.convertToBlob({ type: options.format, quality });
      const elapsed = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - start;
      const savedPercent =
        source.size > 0 ? Math.round(((source.size - out.size) / source.size) * 100) : 0;
      return {
        blob: out,
        format: options.format,
        width,
        height,
        originalBytes: source.size,
        outputBytes: out.size,
        savedPercent,
        elapsedMs: Math.max(1, Math.round(elapsed)),
        engine: 'offscreen-canvas',
      };
    } finally {
      bitmap.close();
    }
  }

  // HTMLCanvasElement 兼容降级
  const url = URL.createObjectURL(source);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('图片解码失败'));
      el.src = url;
    });
    const { width, height } = computeScaledDimensions(
      img.naturalWidth || 640,
      img.naturalHeight || 400,
      options.maxWidth,
    );
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('无法初始化 Canvas 2D 上下文');
    ctx.drawImage(img, 0, 0, width, height);
    const out = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('图片编码失败'))),
        options.format,
        quality,
      );
    });
    const elapsed = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - start;
    const savedPercent =
      source.size > 0 ? Math.round(((source.size - out.size) / source.size) * 100) : 0;
    return {
      blob: out,
      format: options.format,
      width,
      height,
      originalBytes: source.size,
      outputBytes: out.size,
      savedPercent,
      elapsedMs: Math.max(1, Math.round(elapsed)),
      engine: 'html-canvas',
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * 在纯客户端绘制一张高分辨率极光工艺 PNG 示例图（含渐变、网格与高光几何），
 * 让用户无需挑选本地图片即可一键体验真实图片压缩与转码对比。
 */
export async function createSyntheticSampleImageBlob(width = 1200, height = 720): Promise<Blob> {
  const draw = (ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D) => {
    const bg = ctx.createLinearGradient(0, 0, width, height);
    bg.addColorStop(0, '#0B0B14');
    bg.addColorStop(0.45, '#1D1840');
    bg.addColorStop(1, '#0F2537');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    const glow1 = ctx.createRadialGradient(
      width * 0.28,
      height * 0.3,
      20,
      width * 0.28,
      height * 0.3,
      360,
    );
    glow1.addColorStop(0, 'rgba(139, 92, 246, 0.72)');
    glow1.addColorStop(1, 'rgba(139, 92, 246, 0)');
    ctx.fillStyle = glow1;
    ctx.fillRect(0, 0, width, height);

    const glow2 = ctx.createRadialGradient(
      width * 0.74,
      height * 0.65,
      20,
      width * 0.74,
      height * 0.65,
      340,
    );
    glow2.addColorStop(0, 'rgba(14, 165, 233, 0.65)');
    glow2.addColorStop(1, 'rgba(14, 165, 233, 0)');
    ctx.fillStyle = glow2;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x < width; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += 48) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // 极光工艺几何棱片
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(width * 0.14, height * 0.22, width * 0.72, height * 0.56, 28);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 54px system-ui, -apple-system, sans-serif';
    ctx.fillText('magic-scope · Aurora Craft', width * 0.19, height * 0.48);
    ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
    ctx.font = '500 24px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      `OffscreenCanvas ${width}×${height} High-Detail Test Frame`,
      width * 0.19,
      height * 0.58,
    );
  };

  if (typeof OffscreenCanvas !== 'undefined') {
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext('2d');
    if (ctx) draw(ctx);
    return canvas.convertToBlob({ type: 'image/png' });
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx);
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('无法生成示例图'))), 'image/png');
  });
}

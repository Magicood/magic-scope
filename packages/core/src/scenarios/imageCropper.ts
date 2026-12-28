/**
 * 图像裁剪与滤镜核心几何引擎（纯自研、框架无关）。
 * 负责归一化裁剪框约束、纵横比锁定、旋转/翻转矩阵与源图像素矩形映射。
 */

export type CropAspectPreset = 'free' | '1:1' | '16:9' | '4:3';
export type CropFilterPreset = 'none' | 'vivid' | 'mono' | 'warm' | 'cool';

export interface CropRect {
  /** 0..1 归一化坐标 */
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface CropTransformState {
  readonly rect: CropRect;
  readonly aspect: CropAspectPreset;
  readonly rotation: 0 | 90 | 180 | 270;
  readonly flipH: boolean;
  readonly flipV: boolean;
  readonly filter: CropFilterPreset;
}

export const CROP_FILTER_CSS: Record<CropFilterPreset, string> = {
  none: 'none',
  vivid: 'contrast(1.16) saturate(1.32)',
  mono: 'grayscale(1) contrast(1.12)',
  warm: 'sepia(0.28) saturate(1.22) brightness(1.03)',
  cool: 'hue-rotate(14deg) saturate(1.14) contrast(1.06)',
};

export function aspectRatioNumeric(aspect: CropAspectPreset): number | null {
  switch (aspect) {
    case '1:1':
      return 1;
    case '16:9':
      return 16 / 9;
    case '4:3':
      return 4 / 3;
    default:
      return null;
  }
}

export function clampCropRect(rect: CropRect, minSize = 0.12): CropRect {
  const width = Math.max(minSize, Math.min(1, rect.width));
  const height = Math.max(minSize, Math.min(1, rect.height));
  const x = Math.max(0, Math.min(1 - width, rect.x));
  const y = Math.max(0, Math.min(1 - height, rect.y));
  return { x, y, width, height };
}

/** 根据目标纵横比与源图自然宽高比，返回居中且完全落在画布内的归一化裁剪框。 */
export function fitCropRectToAspect(
  aspect: CropAspectPreset,
  imageWidth: number,
  imageHeight: number,
): CropRect {
  const target = aspectRatioNumeric(aspect);
  if (!target || imageWidth <= 0 || imageHeight <= 0) {
    return { x: 0.1, y: 0.1, width: 0.8, height: 0.8 };
  }
  const imgRatio = imageWidth / imageHeight;
  // 归一化空间中 (w * imageWidth) / (h * imageHeight) = target => w / h = target / imgRatio
  const normRatio = target / imgRatio;
  let width = 0.82;
  let height = width / normRatio;
  if (height > 0.84) {
    height = 0.84;
    width = height * normRatio;
  }
  if (width > 0.88) {
    width = 0.88;
    height = width / normRatio;
  }
  return clampCropRect({
    x: (1 - width) / 2,
    y: (1 - height) / 2,
    width,
    height,
  });
}

export function rotateClockwise(deg: 0 | 90 | 180 | 270): 0 | 90 | 180 | 270 {
  if (deg === 0) return 90;
  if (deg === 90) return 180;
  if (deg === 180) return 270;
  return 0;
}

export function computeCropSourceRect(
  rect: CropRect,
  sourceWidth: number,
  sourceHeight: number,
): { sx: number; sy: number; sw: number; sh: number } {
  const safe = clampCropRect(rect);
  return {
    sx: Math.round(safe.x * sourceWidth),
    sy: Math.round(safe.y * sourceHeight),
    sw: Math.max(1, Math.round(safe.width * sourceWidth)),
    sh: Math.max(1, Math.round(safe.height * sourceHeight)),
  };
}

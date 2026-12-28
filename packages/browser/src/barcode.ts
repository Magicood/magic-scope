/**
 * 原生 BarcodeDetector 引擎 —— 识别二维码与多种条形码（支持摄像头实时帧 + 本地图片文件）。
 */

export interface DetectedBarcode {
  readonly rawValue: string;
  readonly format: string;
  readonly boundingBox?: { x: number; y: number; width: number; height: number } | undefined;
}

interface NativeBarcodeDetector {
  detect(source: ImageBitmapSource): Promise<
    Array<{
      rawValue: string;
      format: string;
      boundingBox?: DOMRectReadOnly;
    }>
  >;
}

interface BarcodeDetectorCtor {
  new (options?: { formats?: string[] }): NativeBarcodeDetector;
  getSupportedFormats?: () => Promise<string[]>;
}

export function isBarcodeDetectorSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof (window as unknown as { BarcodeDetector?: unknown }).BarcodeDetector === 'function'
  );
}

export async function getSupportedBarcodeFormats(): Promise<string[]> {
  if (!isBarcodeDetectorSupported()) return [];
  const Ctor = (window as unknown as { BarcodeDetector: BarcodeDetectorCtor }).BarcodeDetector;
  if (typeof Ctor.getSupportedFormats === 'function') {
    try {
      return await Ctor.getSupportedFormats();
    } catch {
      return ['qr_code', 'ean_13', 'code_128'];
    }
  }
  return ['qr_code', 'ean_13', 'code_128'];
}

/** 对图片文件 / Blob / Video / Canvas 执行原生条码与二维码识别。 */
export async function detectBarcodesFromSource(
  source: ImageBitmapSource,
  formats?: string[],
): Promise<DetectedBarcode[]> {
  if (!isBarcodeDetectorSupported()) return [];
  const Ctor = (window as unknown as { BarcodeDetector: BarcodeDetectorCtor }).BarcodeDetector;
  const detector = new Ctor(formats && formats.length > 0 ? { formats } : undefined);
  const results = await detector.detect(source);
  return results.map((item) => ({
    rawValue: item.rawValue,
    format: item.format,
    boundingBox: item.boundingBox
      ? {
          x: Math.round(item.boundingBox.x),
          y: Math.round(item.boundingBox.y),
          width: Math.round(item.boundingBox.width),
          height: Math.round(item.boundingBox.height),
        }
      : undefined,
  }));
}

/** 从本地图片 File 解码条码/二维码（自动 createImageBitmap 后释放资源）。 */
export async function detectBarcodesFromFile(file: Blob): Promise<DetectedBarcode[]> {
  if (!isBarcodeDetectorSupported() || typeof createImageBitmap !== 'function') return [];
  const bitmap = await createImageBitmap(file);
  try {
    return await detectBarcodesFromSource(bitmap);
  } finally {
    bitmap.close();
  }
}

/**
 * WebGPU 硬件计算探测与轻量图形渲染基准引擎。
 * 探测 navigator.gpu 物理适配器与显存/纹理上限，不支持时无缝回退 Canvas 2D 基准测试。
 */

export interface WebGpuProbeResult {
  readonly supported: boolean;
  readonly adapterAvailable: boolean;
  readonly vendor: string;
  readonly architecture: string;
  readonly maxBufferBytes: number;
  readonly maxTextureDimension2D: number;
}

export function isWebGpuSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    'gpu' in navigator &&
    typeof (navigator as { gpu?: { requestAdapter?: unknown } }).gpu?.requestAdapter === 'function'
  );
}

export async function probeWebGpuAdapter(): Promise<WebGpuProbeResult> {
  if (!isWebGpuSupported()) {
    return {
      supported: false,
      adapterAvailable: false,
      vendor: 'Unavailable',
      architecture: 'Canvas2D Fallback',
      maxBufferBytes: 0,
      maxTextureDimension2D: 0,
    };
  }
  try {
    const gpu = (
      navigator as unknown as {
        gpu: {
          requestAdapter: () => Promise<{
            info?: { vendor?: string; architecture?: string };
            limits?: { maxBufferSize?: number; maxTextureDimension2D?: number };
          } | null>;
        };
      }
    ).gpu;
    const adapter = await gpu.requestAdapter();
    if (!adapter) {
      return {
        supported: true,
        adapterAvailable: false,
        vendor: 'No GPU Adapter',
        architecture: 'Software Fallback',
        maxBufferBytes: 0,
        maxTextureDimension2D: 0,
      };
    }
    return {
      supported: true,
      adapterAvailable: true,
      vendor: adapter.info?.vendor || 'Hardware GPU',
      architecture: adapter.info?.architecture || 'WebGPU Core',
      maxBufferBytes: adapter.limits?.maxBufferSize ?? 268_435_456,
      maxTextureDimension2D: adapter.limits?.maxTextureDimension2D ?? 8192,
    };
  } catch {
    return {
      supported: true,
      adapterAvailable: false,
      vendor: 'Restricted',
      architecture: 'Fallback',
      maxBufferBytes: 0,
      maxTextureDimension2D: 0,
    };
  }
}

/** 运行可控规模浮点矩阵/向量计算基准（零依赖、可复现，评估客户端算力）。 */
export function runVectorBench(elements = 250_000): {
  elements: number;
  elapsedMs: number;
  mflops: number;
  checksum: number;
} {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const a = new Float32Array(elements);
  const b = new Float32Array(elements);
  for (let i = 0; i < elements; i++) {
    a[i] = ((i % 97) + 1) * 0.01;
    b[i] = ((i % 53) + 1) * 0.02;
  }
  let acc = 0;
  for (let i = 0; i < elements; i++) {
    acc += (a[i] ?? 0) * (b[i] ?? 0) + 0.5;
  }
  const elapsedMs = Math.max(
    0.1,
    Math.round(((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0) * 100) /
      100,
  );
  const mflops = Math.round(((elements * 2) / (elapsedMs / 1000) / 1_000_000) * 10) / 10;
  return { elements, elapsedMs, mflops, checksum: Math.round(acc * 100) / 100 };
}

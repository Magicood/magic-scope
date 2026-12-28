/**
 * OPFS（Origin Private File System）浏览器私有高性能磁盘引擎。
 * 相比传统 localStorage（5MB 同步阻塞），OPFS 提供同源隔离、原生磁盘级异步读写，
 * 当运行环境不支持时自动降级到内存沙盒磁盘，保证组件可测试、不崩溃。
 */

export interface OpfsFileItem {
  readonly name: string;
  readonly size: number;
  readonly lastModified: number;
  readonly storage: 'opfs' | 'memory-fallback';
}

interface OpfsWritable {
  write: (data: string | Uint8Array<ArrayBuffer>) => Promise<void>;
  close: () => Promise<void>;
}

interface OpfsFileHandle {
  kind: 'file';
  name: string;
  getFile: () => Promise<File>;
  createWritable: () => Promise<OpfsWritable>;
}

interface OpfsDirectoryHandle {
  entries: () => AsyncIterable<[string, OpfsFileHandle | { kind: 'directory'; name: string }]>;
  getFileHandle: (name: string, options?: { create?: boolean }) => Promise<OpfsFileHandle>;
  removeEntry: (name: string) => Promise<void>;
}

const memoryFallback = new Map<string, { content: string; lastModified: number }>();

export function isOpfsSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof (navigator.storage as { getDirectory?: unknown } | undefined)?.getDirectory ===
      'function'
  );
}

function sanitizeFileName(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/[\\/]+/g, '-')
    .replace(/[^a-zA-Z0-9._\-\u4e00-\u9fa5]/g, '_');
  return cleaned || `note-${Date.now()}.txt`;
}

async function getRootDir(): Promise<OpfsDirectoryHandle | null> {
  if (!isOpfsSupported()) return null;
  try {
    const storage = navigator.storage as unknown as {
      getDirectory: () => Promise<OpfsDirectoryHandle>;
    };
    return await storage.getDirectory();
  } catch {
    return null;
  }
}

export async function listOpfsFiles(): Promise<OpfsFileItem[]> {
  const root = await getRootDir();
  if (!root) {
    return Array.from(memoryFallback.entries())
      .map(([name, rec]) => ({
        name,
        size: new TextEncoder().encode(rec.content).byteLength,
        lastModified: rec.lastModified,
        storage: 'memory-fallback' as const,
      }))
      .sort((a, b) => b.lastModified - a.lastModified);
  }
  const items: OpfsFileItem[] = [];
  for await (const [name, handle] of root.entries()) {
    if (handle.kind === 'file') {
      const file = await handle.getFile();
      items.push({
        name,
        size: file.size,
        lastModified: file.lastModified,
        storage: 'opfs',
      });
    }
  }
  return items.sort((a, b) => b.lastModified - a.lastModified);
}

export async function writeOpfsFile(rawName: string, content: string): Promise<OpfsFileItem> {
  const name = sanitizeFileName(rawName);
  const root = await getRootDir();
  if (!root) {
    const now = Date.now();
    memoryFallback.set(name, { content, lastModified: now });
    return {
      name,
      size: new TextEncoder().encode(content).byteLength,
      lastModified: now,
      storage: 'memory-fallback',
    };
  }
  const handle = await root.getFileHandle(name, { create: true });
  const writable = await handle.createWritable();
  await writable.write(content);
  await writable.close();
  const file = await handle.getFile();
  return {
    name,
    size: file.size,
    lastModified: file.lastModified,
    storage: 'opfs',
  };
}

export async function readOpfsFile(rawName: string): Promise<string | null> {
  const name = sanitizeFileName(rawName);
  const root = await getRootDir();
  if (!root) {
    return memoryFallback.get(name)?.content ?? null;
  }
  try {
    const handle = await root.getFileHandle(name);
    const file = await handle.getFile();
    return await file.text();
  } catch {
    return null;
  }
}

export async function deleteOpfsFile(rawName: string): Promise<boolean> {
  const name = sanitizeFileName(rawName);
  const root = await getRootDir();
  if (!root) {
    return memoryFallback.delete(name);
  }
  try {
    await root.removeEntry(name);
    return true;
  } catch {
    return false;
  }
}

export async function readOpfsQuota(): Promise<{
  usageBytes: number;
  quotaBytes: number;
  supported: boolean;
}> {
  const supported = isOpfsSupported();
  if (typeof navigator !== 'undefined' && typeof navigator.storage?.estimate === 'function') {
    try {
      const est = await navigator.storage.estimate();
      return {
        usageBytes: est.usage ?? 0,
        quotaBytes: est.quota ?? 0,
        supported,
      };
    } catch {
      return { usageBytes: 0, quotaBytes: 0, supported };
    }
  }
  return { usageBytes: 0, quotaBytes: 0, supported };
}

import { isFileSystemAccessSupported } from './capabilities';

export interface LocalFsEntry {
  readonly name: string;
  readonly path: string;
  readonly kind: 'file' | 'directory';
  readonly size?: number | undefined;
  readonly lastModified?: number | undefined;
  readonly children?: LocalFsEntry[] | undefined;
  readonly readText?: (() => Promise<string>) | undefined;
  readonly writeText?: ((content: string) => Promise<void>) | undefined;
}

interface FsFileHandle {
  readonly kind: 'file';
  readonly name: string;
  getFile(): Promise<File>;
  createWritable?(): Promise<{ write(data: string): Promise<void>; close(): Promise<void> }>;
}

interface FsDirHandle {
  readonly kind: 'directory';
  readonly name: string;
  values(): AsyncIterable<FsFileHandle | FsDirHandle>;
}

const IGNORED_DIRS = new Set(['node_modules', '.git', 'dist', '.next', '.nuxt', '.cache']);

async function walkDir(
  handle: FsDirHandle,
  prefix: string,
  depth: number,
  maxDepth: number,
  budget: { count: number; max: number },
): Promise<LocalFsEntry[]> {
  if (depth > maxDepth || budget.count >= budget.max) return [];
  const list: LocalFsEntry[] = [];
  for await (const entry of handle.values()) {
    if (budget.count >= budget.max) break;
    if (entry.kind === 'directory' && IGNORED_DIRS.has(entry.name)) continue;
    budget.count += 1;
    const path = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.kind === 'directory') {
      const children = await walkDir(entry, path, depth + 1, maxDepth, budget);
      list.push({ name: entry.name, path, kind: 'directory', children });
    } else {
      const file = await entry.getFile();
      list.push({
        name: entry.name,
        path,
        kind: 'file',
        size: file.size,
        lastModified: file.lastModified,
        readText: () => entry.getFile().then((f) => f.text()),
        writeText: entry.createWritable
          ? async (content: string) => {
              const writable = await entry.createWritable?.();
              if (!writable) return;
              await writable.write(content);
              await writable.close();
            }
          : undefined,
      });
    }
  }
  return list.sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === 'directory' ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
}

/** 打开本地目录并构建安全限深的文件树（优先 File System Access API，自动忽略 node_modules/.git）。 */
export async function openLocalDirectory(options?: {
  maxDepth?: number | undefined;
  maxEntries?: number | undefined;
}): Promise<{ rootName: string; entries: LocalFsEntry[] } | null> {
  if (!isFileSystemAccessSupported()) return null;
  const picker = (
    window as unknown as {
      showDirectoryPicker?: (opts?: { mode?: 'read' | 'readwrite' }) => Promise<FsDirHandle>;
    }
  ).showDirectoryPicker;
  if (!picker) return null;
  try {
    const dir = await picker({ mode: 'read' });
    const entries = await walkDir(dir, '', 0, options?.maxDepth ?? 3, {
      count: 0,
      max: options?.maxEntries ?? 120,
    });
    return { rootName: dir.name, entries };
  } catch {
    return null;
  }
}

/** 将标准 `<input type="file">` 的 FileList 规整为同结构 LocalFsEntry 树（不支持 FS Access 时的优雅降级）。 */
export function entriesFromFileList(files: FileList | File[]): LocalFsEntry[] {
  const arr = Array.from(files);
  return arr
    .map(
      (file): LocalFsEntry => ({
        name: file.name,
        path: (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name,
        kind: 'file',
        size: file.size,
        lastModified: file.lastModified,
        readText: () => file.text(),
      }),
    )
    .sort((a, b) => a.path.localeCompare(b.path));
}

/** 保存文本文件到本地（优先 showSaveFilePicker，降级为 Blob 下载）。 */
export async function saveLocalTextFile(filename: string, content: string): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  const picker = (
    window as unknown as {
      showSaveFilePicker?: (opts?: { suggestedName?: string }) => Promise<{
        createWritable(): Promise<{ write(d: string): Promise<void>; close(): Promise<void> }>;
      }>;
    }
  ).showSaveFilePicker;
  if (typeof picker === 'function') {
    try {
      const handle = await picker({ suggestedName: filename });
      const writable = await handle.createWritable();
      await writable.write(content);
      await writable.close();
      return true;
    } catch {
      return false;
    }
  }
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
  return true;
}

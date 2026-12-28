/**
 * 分片上传 / 断点续传 / 秒传调度状态机（纯自研、框架无关）。
 * 负责大文件分片切片规划、并发调度状态追踪、单分片位图进度与总进度计算。
 */

export type UploadTaskStatus =
  | 'queued'
  | 'hashing'
  | 'uploading'
  | 'paused'
  | 'instant'
  | 'done'
  | 'error';

export interface UploadChunkSlice {
  readonly index: number;
  readonly start: number;
  readonly end: number;
  readonly size: number;
}

export interface UploadTaskItem {
  readonly id: string;
  readonly name: string;
  readonly size: number;
  readonly mimeType: string;
  readonly sha256?: string;
  readonly uploadId?: string;
  readonly chunkSize: number;
  readonly totalChunks: number;
  readonly uploadedChunks: ReadonlyArray<number>;
  readonly status: UploadTaskStatus;
  readonly progress: number;
  readonly mode: 'server' | 'local-sim';
  readonly message?: string;
}

export interface UploadQueueState {
  readonly tasks: ReadonlyArray<UploadTaskItem>;
}

export function planFileChunks(fileSize: number, chunkSize = 256 * 1024): UploadChunkSlice[] {
  const safeChunk = Math.max(16 * 1024, chunkSize);
  const total = Math.max(1, Math.ceil(Math.max(0, fileSize) / safeChunk));
  const slices: UploadChunkSlice[] = [];
  for (let i = 0; i < total; i++) {
    const start = i * safeChunk;
    const end = Math.min(fileSize, start + safeChunk);
    slices.push({ index: i, start, end, size: Math.max(0, end - start) });
  }
  return slices;
}

export function computeTaskProgress(
  uploadedCount: number,
  totalChunks: number,
  status: UploadTaskStatus,
): number {
  if (status === 'done' || status === 'instant') return 100;
  if (totalChunks <= 0) return 0;
  return Math.min(99, Math.round((uploadedCount / totalChunks) * 100));
}

export function formatBytesCompact(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function createUploadQueueStore(initialTasks: ReadonlyArray<UploadTaskItem> = []) {
  let state: UploadQueueState = { tasks: [...initialTasks] };
  const listeners = new Set<() => void>();

  const emit = () => {
    for (const l of listeners) l();
  };

  return {
    getState: () => state,
    subscribe(fn: () => void) {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    addTask(task: UploadTaskItem) {
      state = { tasks: [task, ...state.tasks] };
      emit();
    },
    patchTask(id: string, patch: Partial<UploadTaskItem>) {
      state = {
        tasks: state.tasks.map((t) => {
          if (t.id !== id) return t;
          const next = { ...t, ...patch };
          const progress =
            patch.progress !== undefined
              ? patch.progress
              : computeTaskProgress(next.uploadedChunks.length, next.totalChunks, next.status);
          return { ...next, progress };
        }),
      };
      emit();
    },
    markChunkUploaded(id: string, chunkIndex: number) {
      state = {
        tasks: state.tasks.map((t) => {
          if (t.id !== id) return t;
          if (t.uploadedChunks.includes(chunkIndex)) return t;
          const uploadedChunks = [...t.uploadedChunks, chunkIndex].sort((a, b) => a - b);
          return {
            ...t,
            uploadedChunks,
            progress: computeTaskProgress(uploadedChunks.length, t.totalChunks, t.status),
          };
        }),
      };
      emit();
    },
    removeTask(id: string) {
      state = { tasks: state.tasks.filter((t) => t.id !== id) };
      emit();
    },
    clearFinished() {
      state = {
        tasks: state.tasks.filter((t) => t.status !== 'done' && t.status !== 'instant'),
      };
      emit();
    },
  };
}

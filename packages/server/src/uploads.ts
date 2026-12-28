import { createHash, randomUUID } from 'node:crypto';

/**
 * 纯自研分片上传、SHA-256 指纹秒传与断点续传状态引擎（生产加固版）：
 * - 单文件大小上限（默认 50MB）、全局活跃分片内存上限（默认 128MB）、并发会话上限（默认 32）
 * - 超时未完成会话 TTL 自动清理（默认 15 分钟），彻底杜绝公网恶意残片导致 Node OOM
 * - init()：依据文件 SHA-256 探测秒传，或恢复已有未完成上传会话的已接收分片列表
 * - putChunk()：接收任意顺序的二进制分片并实时统计活跃内存
 * - complete()：按序合并所有分片并复算 SHA-256 校验完整性，完成后立即释放内存分片
 */

export interface CompletedUploadRecord {
  readonly id: string;
  readonly filename: string;
  readonly size: number;
  readonly sha256: string;
  readonly mimeType: string;
  readonly chunksCount: number;
  readonly completedAt: number;
  readonly instantHit?: boolean | undefined;
}

interface ActiveSession {
  readonly id: string;
  readonly filename: string;
  readonly size: number;
  readonly sha256: string;
  readonly mimeType: string;
  readonly totalChunks: number;
  readonly chunks: Map<number, Buffer>;
  bytesBuffered: number;
  readonly createdAt: number;
  lastActivityAt: number;
}

export interface UploadStoreOptions {
  /** 单文件最大字节数（默认 50MB）。 */
  readonly maxFileBytes?: number | undefined;
  /** 所有未完成会话可占用的总内存上限（默认 128MB，防 OOM）。 */
  readonly maxTotalMemoryBytes?: number | undefined;
  /** 最大同时进行中的上传会话数（默认 32）。 */
  readonly maxActiveSessions?: number | undefined;
  /** 单文件最大分片数量（默认 1024）。 */
  readonly maxChunksPerFile?: number | undefined;
  /** 未完成上传会话超时自动回收时间（默认 15 分钟）。 */
  readonly sessionTtlMs?: number | undefined;
  /** 已完成历史记录最大保留条数（默认 50）。 */
  readonly maxCompletedRecords?: number | undefined;
}

export interface UploadInitInput {
  readonly filename: string;
  readonly size: number;
  readonly sha256: string;
  readonly totalChunks: number;
  readonly mimeType?: string | undefined;
}

export type UploadInitResult =
  | {
      readonly ok?: true;
      readonly instant: boolean;
      readonly uploadId: string;
      readonly uploadedChunks: number[];
      readonly record?: CompletedUploadRecord | undefined;
    }
  | {
      readonly ok: false;
      readonly status: 400 | 413 | 429;
      readonly error: string;
    };

export type UploadChunkResult =
  | { readonly ok: true; readonly received: number; readonly total: number }
  | { readonly ok: false; readonly status: 404 | 413; readonly error: string };

export interface UploadStoreStats {
  readonly activeSessions: number;
  readonly activeMemoryBytes: number;
  readonly maxTotalMemoryBytes: number;
  readonly maxFileBytes: number;
  readonly sessionTtlMs: number;
  readonly completedCount: number;
}

export interface UploadManagerStore {
  init(input: UploadInitInput): UploadInitResult;
  putChunk(uploadId: string, index: number, data: Buffer): UploadChunkResult;
  complete(
    uploadId: string,
  ): { ok: true; record: CompletedUploadRecord } | { ok: false; error: string };
  listCompleted(): CompletedUploadRecord[];
  removeByHash(sha256: string): boolean;
  pruneExpired(now?: number): number;
  getStats(): UploadStoreStats;
  close(): void;
}

export function createUploadStore(options: UploadStoreOptions = {}): UploadManagerStore {
  const maxFileBytes = Math.max(1024, options.maxFileBytes ?? 50 * 1024 * 1024);
  const maxTotalMemoryBytes = Math.max(
    maxFileBytes,
    options.maxTotalMemoryBytes ?? 128 * 1024 * 1024,
  );
  const maxActiveSessions = Math.max(1, options.maxActiveSessions ?? 32);
  const maxChunksPerFile = Math.max(1, options.maxChunksPerFile ?? 1024);
  const sessionTtlMs = Math.max(5_000, options.sessionTtlMs ?? 15 * 60 * 1000);
  const maxCompletedRecords = Math.max(10, options.maxCompletedRecords ?? 50);

  const sessions = new Map<string, ActiveSession>();
  const byHash = new Map<string, CompletedUploadRecord>();
  const completedList: CompletedUploadRecord[] = [];
  let activeMemoryBytes = 0;

  const dropSession = (id: string) => {
    const s = sessions.get(id);
    if (!s) return;
    activeMemoryBytes = Math.max(0, activeMemoryBytes - s.bytesBuffered);
    s.chunks.clear();
    sessions.delete(id);
  };

  const pruneExpired = (now = Date.now()): number => {
    let pruned = 0;
    for (const [id, s] of sessions) {
      if (now - s.lastActivityAt > sessionTtlMs) {
        dropSession(id);
        pruned += 1;
      }
    }
    return pruned;
  };

  const sweepTimer = setInterval(
    () => {
      pruneExpired();
    },
    Math.min(60_000, Math.max(5_000, Math.floor(sessionTtlMs / 3))),
  );
  sweepTimer.unref();

  return {
    init(input) {
      const now = Date.now();
      pruneExpired(now);

      if (!Number.isFinite(input.size) || input.size < 0) {
        return { ok: false, status: 400, error: '文件大小参数非法' };
      }
      if (input.size > maxFileBytes) {
        return {
          ok: false,
          status: 413,
          error: `单文件超过服务上限（最大 ${(maxFileBytes / 1048576).toFixed(0)} MB）`,
        };
      }
      const totalChunks = Math.max(1, Math.floor(input.totalChunks || 1));
      if (totalChunks > maxChunksPerFile) {
        return {
          ok: false,
          status: 400,
          error: `分片数量超过上限（最多 ${maxChunksPerFile} 片）`,
        };
      }

      const normalizedHash = input.sha256.trim().toLowerCase();
      // 1) 秒传命中：相同 SHA-256 已在服务端落库，零字节重复传输
      const existing = byHash.get(normalizedHash);
      if (existing) {
        const hitRecord: CompletedUploadRecord = {
          ...existing,
          filename: input.filename,
          instantHit: true,
          completedAt: now,
        };
        return {
          ok: true,
          instant: true,
          uploadId: existing.id,
          uploadedChunks: Array.from({ length: totalChunks }, (_, i) => i),
          record: hitRecord,
        };
      }

      // 2) 断点续传：查找同指纹未完成会话，返回已上传分片索引
      for (const s of sessions.values()) {
        if (s.sha256 === normalizedHash && s.totalChunks === totalChunks) {
          s.lastActivityAt = now;
          return {
            ok: true,
            instant: false,
            uploadId: s.id,
            uploadedChunks: [...s.chunks.keys()].sort((a, b) => a - b),
          };
        }
      }

      if (sessions.size >= maxActiveSessions) {
        return {
          ok: false,
          status: 429,
          error: `当前并发上传会话已满（上限 ${maxActiveSessions}），请稍后重试`,
        };
      }

      const id = `upl-${randomUUID().slice(0, 8)}`;
      sessions.set(id, {
        id,
        filename: input.filename.slice(0, 255),
        size: input.size,
        sha256: normalizedHash,
        mimeType: (input.mimeType || 'application/octet-stream').slice(0, 128),
        totalChunks,
        chunks: new Map(),
        bytesBuffered: 0,
        createdAt: now,
        lastActivityAt: now,
      });

      return {
        ok: true,
        instant: false,
        uploadId: id,
        uploadedChunks: [],
      };
    },

    putChunk(uploadId, index, data) {
      const now = Date.now();
      pruneExpired(now);
      const s = sessions.get(uploadId);
      if (!s || index < 0 || index >= s.totalChunks) {
        return { ok: false, status: 404, error: '上传会话或分片索引无效（可能已超时回收）' };
      }

      const prevChunk = s.chunks.get(index);
      const delta = data.byteLength - (prevChunk?.byteLength ?? 0);
      if (s.bytesBuffered + delta > maxFileBytes) {
        return {
          ok: false,
          status: 413,
          error: `累计分片大小超过单文件上限（${(maxFileBytes / 1048576).toFixed(0)} MB）`,
        };
      }
      if (activeMemoryBytes + delta > maxTotalMemoryBytes) {
        return {
          ok: false,
          status: 413,
          error: '服务端上传缓冲区已达内存保护上限，请稍后再试',
        };
      }

      s.chunks.set(index, data);
      s.bytesBuffered += delta;
      activeMemoryBytes += delta;
      s.lastActivityAt = now;
      return { ok: true, received: s.chunks.size, total: s.totalChunks };
    },

    complete(uploadId) {
      pruneExpired();
      const s = sessions.get(uploadId);
      if (!s) return { ok: false, error: '上传会话不存在或已过期' };
      if (s.chunks.size < s.totalChunks) {
        return {
          ok: false,
          error: `分片不完整：已收到 ${s.chunks.size} / ${s.totalChunks}`,
        };
      }

      const ordered: Buffer[] = [];
      for (let i = 0; i < s.totalChunks; i += 1) {
        const chunk = s.chunks.get(i);
        if (!chunk) return { ok: false, error: `缺少分片 #${i}` };
        ordered.push(chunk);
      }
      const merged = Buffer.concat(ordered);
      const serverHash = createHash('sha256').update(merged).digest('hex');

      if (s.sha256 && s.sha256.length === 64 && serverHash !== s.sha256) {
        return {
          ok: false,
          error: `SHA-256 完整性校验失败（服务端 ${serverHash.slice(0, 12)} ≠ 客户端 ${s.sha256.slice(0, 12)}）`,
        };
      }

      const record: CompletedUploadRecord = {
        id: s.id,
        filename: s.filename,
        size: merged.byteLength,
        sha256: serverHash,
        mimeType: s.mimeType,
        chunksCount: s.totalChunks,
        completedAt: Date.now(),
      };
      byHash.set(serverHash, record);
      completedList.unshift(record);
      while (completedList.length > maxCompletedRecords) {
        const evicted = completedList.pop();
        if (evicted) byHash.delete(evicted.sha256);
      }
      dropSession(uploadId);
      return { ok: true, record };
    },

    listCompleted: () => [...completedList],

    removeByHash(sha256: string) {
      const norm = sha256.trim().toLowerCase();
      const existed = byHash.delete(norm);
      const idx = completedList.findIndex((r) => r.sha256 === norm);
      if (idx >= 0) completedList.splice(idx, 1);
      return existed;
    },

    pruneExpired,

    getStats: () => ({
      activeSessions: sessions.size,
      activeMemoryBytes,
      maxTotalMemoryBytes,
      maxFileBytes,
      sessionTtlMs,
      completedCount: completedList.length,
    }),

    close() {
      clearInterval(sweepTimer);
      for (const id of [...sessions.keys()]) {
        dropSession(id);
      }
    },
  };
}

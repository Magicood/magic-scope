import {
  createUploadQueueStore,
  formatBytesCompact,
  planFileChunks,
  type UploadTaskItem,
} from '@magic-scope/core';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export interface FileUploadManagerProps {
  /** 配套后端前缀（默认 `/api/ms`），离线或不可达时自动降级本地模拟分片。 */
  apiBase?: string;
  chunkSize?: number;
  onComplete?: (task: UploadTaskItem) => void;
}

async function computeSha256Hex(blob: Blob): Promise<string> {
  const buf = await blob.arrayBuffer();
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const hashBuf = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(hashBuf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // 无 SubtleCrypto 的极端降级指纹
  const bytes = new Uint8Array(buf);
  let acc = 2166136261;
  for (let i = 0; i < bytes.length; i += Math.max(1, Math.floor(bytes.length / 4096))) {
    acc ^= bytes[i] ?? 0;
    acc = Math.imul(acc, 16777619);
  }
  return `fallback-${(acc >>> 0).toString(16).padStart(8, '0')}-${bytes.length}`;
}

/**
 * 全栈分片上传管理器：
 * - 浏览器端计算真实 SHA-256 指纹；
 * - 后端在线时走真实 `/api/ms/uploads/init` → 分片 `PUT` → `complete` 校验，重复文件触发真实秒传；
 * - 支持中途暂停与断点续传，无后端时优雅降级本地分片模拟。
 */
export function FileUploadManager({
  apiBase = '/api/ms',
  chunkSize = 256 * 1024,
  onComplete,
}: FileUploadManagerProps) {
  const store = useMemo(() => createUploadQueueStore(), []);
  const [state, setState] = useState(() => store.getState());
  const [serverOnline, setServerOnline] = useState(false);
  const pausedSet = useRef(new Set<string>());
  const fileMap = useRef(new Map<string, Blob>());

  useEffect(() => store.subscribe(() => setState(store.getState())), [store]);

  useEffect(() => {
    let alive = true;
    void fetch(`${apiBase}/health`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (alive && json && (json as { ok?: boolean }).ok) {
          setServerOnline(true);
        }
      })
      .catch(() => {
        if (alive) setServerOnline(false);
      });
    return () => {
      alive = false;
    };
  }, [apiBase]);

  const runUpload = useCallback(
    async (taskId: string) => {
      const blob = fileMap.current.get(taskId);
      const task = store.getState().tasks.find((t) => t.id === taskId);
      if (!blob || !task) return;

      pausedSet.current.delete(taskId);
      store.patchTask(taskId, { status: 'hashing', message: '正在计算 SHA-256 指纹…' });
      const sha256 = task.sha256 ?? (await computeSha256Hex(blob));
      const slices = planFileChunks(blob.size, chunkSize);

      if (serverOnline) {
        try {
          const initRes = await fetch(`${apiBase}/uploads/init`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              filename: task.name,
              size: blob.size,
              sha256,
              totalChunks: slices.length,
              mimeType: task.mimeType,
            }),
          });
          if (!initRes.ok) throw new Error(`初始化失败 (${initRes.status})`);
          const initJson = (await initRes.json()) as {
            instant: boolean;
            uploadId?: string;
            uploadedChunks?: number[];
          };

          if (initJson.instant) {
            store.patchTask(taskId, {
              sha256,
              status: 'instant',
              uploadedChunks: slices.map((s) => s.index),
              progress: 100,
              mode: 'server',
              message: `⚡ SHA-256 秒传命中（${sha256.slice(0, 12)}…）`,
            });
            const doneTask = store.getState().tasks.find((t) => t.id === taskId);
            if (doneTask) onComplete?.(doneTask);
            return;
          }

          const uploadId = initJson.uploadId ?? '';
          const already = new Set<number>(initJson.uploadedChunks ?? []);
          store.patchTask(taskId, {
            sha256,
            uploadId,
            uploadedChunks: Array.from(already).sort((a, b) => a - b),
            status: 'uploading',
            mode: 'server',
            message:
              already.size > 0
                ? `断点续传恢复：跳过已传 ${already.size} 片`
                : `正在向 @magic-scope/server 分片上传…`,
          });

          for (const slice of slices) {
            if (pausedSet.current.has(taskId)) {
              store.patchTask(taskId, {
                status: 'paused',
                message: '已暂停（点击续传跳过已完成分片）',
              });
              return;
            }
            if (already.has(slice.index)) continue;
            const part = blob.slice(slice.start, slice.end);
            const putRes = await fetch(`${apiBase}/uploads/${uploadId}/chunk/${slice.index}`, {
              method: 'PUT',
              body: part,
            });
            if (!putRes.ok) throw new Error(`分片 #${slice.index} 上传失败`);
            store.markChunkUploaded(taskId, slice.index);
          }

          const completeRes = await fetch(`${apiBase}/uploads/${uploadId}/complete`, {
            method: 'POST',
          });
          if (!completeRes.ok) throw new Error('服务端分片合并校验失败');
          store.patchTask(taskId, {
            status: 'done',
            progress: 100,
            message: `✓ 服务端合并并通过 SHA-256 校验（${sha256.slice(0, 12)}…）`,
          });
          const doneTask = store.getState().tasks.find((t) => t.id === taskId);
          if (doneTask) onComplete?.(doneTask);
          return;
        } catch (err) {
          store.patchTask(taskId, {
            status: 'error',
            message: err instanceof Error ? err.message : '后端上传异常',
          });
          return;
        }
      }

      // 离线本地模拟降级模式
      store.patchTask(taskId, {
        sha256,
        status: 'uploading',
        mode: 'local-sim',
        message: '后端离线，运行本地分片模拟…',
      });
      for (const slice of slices) {
        if (pausedSet.current.has(taskId)) {
          store.patchTask(taskId, { status: 'paused', message: '已暂停' });
          return;
        }
        const cur = store.getState().tasks.find((t) => t.id === taskId);
        if (cur?.uploadedChunks.includes(slice.index)) continue;
        await new Promise((r) => setTimeout(r, 90));
        store.markChunkUploaded(taskId, slice.index);
      }
      store.patchTask(taskId, {
        status: 'done',
        progress: 100,
        message: `✓ 本地模拟完成（指纹 ${sha256.slice(0, 12)}…）`,
      });
    },
    [apiBase, chunkSize, onComplete, serverOnline, store],
  );

  const enqueueBlob = (name: string, blob: Blob, mimeType = 'application/octet-stream') => {
    const id = `up-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const slices = planFileChunks(blob.size, chunkSize);
    fileMap.current.set(id, blob);
    store.addTask({
      id,
      name,
      size: blob.size,
      mimeType,
      chunkSize,
      totalChunks: slices.length,
      uploadedChunks: [],
      status: 'queued',
      progress: 0,
      mode: serverOnline ? 'server' : 'local-sim',
    });
    void runUpload(id);
  };

  const triggerSyntheticLargeFile = () => {
    // 构造确定性 1.5MB 二进制负载：第 1 次真实分片上传，第 2 次立刻触发后端 SHA-256 秒传！
    const size = 1536 * 1024;
    const buf = new Uint8Array(new ArrayBuffer(size));
    for (let i = 0; i < size; i++) {
      buf[i] = (i * 31 + 17) & 0xff;
    }
    const blob = new Blob([buf], { type: 'application/octet-stream' });
    enqueueBlob('aurora-release-1.5MB.bin', blob);
  };

  return (
    <section className="ms-uploader">
      <div className="ms-uploader__head">
        <div>
          <h3 className="ms-browser-title">大文件分片上传 / 断点续传 / SHA-256 秒传管理器</h3>
          <p className="ms-browser-sub">
            先点一次「生成 1.5MB 测试包」体验真实 6 分片上传，再点一次立即可见服务端 SHA-256
            秒传命中
          </p>
        </div>
        <span className="ms-uploader__status" data-online={serverOnline ? '' : undefined}>
          {serverOnline ? '● @magic-scope/server 已直连' : '○ 离线本地降级模式'}
        </span>
      </div>

      <div className="ms-uploader__dropzone">
        <div className="ms-browser-sub">
          单片大小 {formatBytesCompact(chunkSize)} · 客户端 Web Crypto 计算 SHA-256
        </div>
        <div className="ms-uploader__actions">
          <button
            type="button"
            className="ms-uploader__btn ms-uploader__btn--primary"
            onClick={triggerSyntheticLargeFile}
          >
            生成 1.5MB 测试包并上传
          </button>
          <label className="ms-uploader__btn">
            选择本地文件
            <input
              type="file"
              multiple
              hidden
              onChange={(e) => {
                for (const file of Array.from(e.target.files ?? [])) {
                  enqueueBlob(file.name, file, file.type || 'application/octet-stream');
                }
                e.target.value = '';
              }}
            />
          </label>
          {state.tasks.length > 0 && (
            <button
              type="button"
              className="ms-uploader__btn"
              onClick={() => store.clearFinished()}
            >
              清理已完成
            </button>
          )}
        </div>
      </div>

      {state.tasks.length > 0 && (
        <div className="ms-uploader__list">
          {state.tasks.map((task) => (
            <article key={task.id} className="ms-uploader__item">
              <div className="ms-uploader__item-top">
                <div>
                  <div className="ms-uploader__name">{task.name}</div>
                  <div className="ms-uploader__meta">
                    {formatBytesCompact(task.size)} · {task.uploadedChunks.length}/
                    {task.totalChunks} 片 · {task.message ?? task.status}
                  </div>
                </div>
                <div className="ms-uploader__actions">
                  <span
                    className={`ms-uploader__badge ${
                      task.status === 'instant' ? 'ms-uploader__badge--instant' : ''
                    }`}
                  >
                    {task.status === 'instant' ? '⚡ 秒传 100%' : `${task.progress}%`}
                  </span>
                  {task.status === 'uploading' && (
                    <button
                      type="button"
                      className="ms-uploader__btn"
                      onClick={() => pausedSet.current.add(task.id)}
                    >
                      暂停
                    </button>
                  )}
                  {(task.status === 'paused' || task.status === 'error') && (
                    <button
                      type="button"
                      className="ms-uploader__btn"
                      onClick={() => void runUpload(task.id)}
                    >
                      断点续传
                    </button>
                  )}
                </div>
              </div>
              <div
                className="ms-uploader__chunks"
                role="progressbar"
                aria-label="分片位图进度"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={task.progress}
              >
                {Array.from({ length: Math.min(task.totalChunks, 24) }, (_, i) => i).map(
                  (chunkNo) => {
                    const done = task.uploadedChunks.includes(chunkNo);
                    return (
                      <span
                        key={`${task.id}-chunk-${chunkNo}`}
                        className="ms-uploader__chunk"
                        data-done={done ? '' : undefined}
                        data-instant={task.status === 'instant' ? '' : undefined}
                      />
                    );
                  },
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

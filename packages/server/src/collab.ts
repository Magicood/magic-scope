import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * 实时协同房间状态存储 + 表单 Schema 与提交数据持久化引擎。
 * 支持可选的零依赖本地磁盘 JSON 原子落盘（dataDir），重启后自动恢复房间与表单记录。
 */

export interface CollabRoomState {
  readonly roomId: string;
  readonly version: number;
  readonly updatedAt: number;
  readonly updatedBy: string;
  readonly payload: Record<string, unknown>;
}

export interface SavedFormSchema {
  readonly id: string;
  readonly title: string;
  readonly fields: ReadonlyArray<Record<string, unknown>>;
  readonly updatedAt: number;
  readonly submissionCount: number;
}

export interface FormSubmissionRecord {
  readonly id: string;
  readonly formId: string;
  readonly submittedAt: number;
  readonly values: Record<string, unknown>;
}

interface PersistedSnapshot {
  rooms: CollabRoomState[];
  forms: SavedFormSchema[];
  submissions: FormSubmissionRecord[];
}

export function createCollabAndFormStore(dataDir?: string) {
  const rooms = new Map<string, CollabRoomState>();
  const forms = new Map<string, SavedFormSchema>();
  const submissions: FormSubmissionRecord[] = [];
  const stateFile = dataDir ? join(dataDir, 'magic-scope-state.json') : null;

  const hydrate = () => {
    if (!stateFile || !existsSync(stateFile)) return;
    try {
      const raw = JSON.parse(readFileSync(stateFile, 'utf8')) as Partial<PersistedSnapshot>;
      for (const r of raw.rooms ?? []) rooms.set(r.roomId, r);
      for (const f of raw.forms ?? []) forms.set(f.id, f);
      if (Array.isArray(raw.submissions)) submissions.push(...raw.submissions.slice(0, 100));
    } catch {
      // 忽略损坏快照，回退初始状态
    }
  };

  const persist = () => {
    if (!stateFile || !dataDir) return;
    try {
      mkdirSync(dataDir, { recursive: true });
      const tmp = `${stateFile}.tmp`;
      const snapshot: PersistedSnapshot = {
        rooms: [...rooms.values()],
        forms: [...forms.values()],
        submissions: [...submissions],
      };
      writeFileSync(tmp, JSON.stringify(snapshot, null, 2), 'utf8');
      renameSync(tmp, stateFile);
    } catch {
      // 磁盘不可写时保持内存运行，不中断请求
    }
  };

  hydrate();

  if (!rooms.has('aurora-studio')) {
    rooms.set('aurora-studio', {
      roomId: 'aurora-studio',
      version: 1,
      updatedAt: Date.now(),
      updatedBy: 'server-init',
      payload: {
        banner: 'Aurora Craft · 全栈协同在线编辑（支持刷新保留与跨标签页 SSE 同步）',
        status: 'running',
      },
    });
  }

  return {
    getRoom(roomId: string): CollabRoomState {
      const hit = rooms.get(roomId);
      if (hit) return hit;
      const fresh: CollabRoomState = {
        roomId,
        version: 0,
        updatedAt: Date.now(),
        updatedBy: 'system',
        payload: {},
      };
      rooms.set(roomId, fresh);
      return fresh;
    },

    patchRoom(
      roomId: string,
      patch: Record<string, unknown>,
      actor = 'anonymous',
    ): CollabRoomState {
      const prev = this.getRoom(roomId);
      const next: CollabRoomState = {
        roomId,
        version: prev.version + 1,
        updatedAt: Date.now(),
        updatedBy: actor,
        payload: { ...prev.payload, ...patch },
      };
      rooms.set(roomId, next);
      persist();
      return next;
    },

    listForms(): SavedFormSchema[] {
      return [...forms.values()].sort((a, b) => b.updatedAt - a.updatedAt);
    },

    saveForm(input: {
      id?: string | undefined;
      title: string;
      fields: ReadonlyArray<Record<string, unknown>>;
    }): SavedFormSchema {
      const id = input.id?.trim() || `form-${randomUUID().slice(0, 8)}`;
      const existing = forms.get(id);
      const saved: SavedFormSchema = {
        id,
        title: input.title || '未命名表单',
        fields: [...input.fields],
        updatedAt: Date.now(),
        submissionCount: existing?.submissionCount ?? 0,
      };
      forms.set(id, saved);
      persist();
      return saved;
    },

    submitForm(formId: string, values: Record<string, unknown>): FormSubmissionRecord {
      const existing = forms.get(formId);
      if (existing) {
        forms.set(formId, { ...existing, submissionCount: existing.submissionCount + 1 });
      }
      const rec: FormSubmissionRecord = {
        id: `sub-${randomUUID().slice(0, 8)}`,
        formId,
        submittedAt: Date.now(),
        values,
      };
      submissions.unshift(rec);
      if (submissions.length > 100) submissions.pop();
      persist();
      return rec;
    },

    listSubmissions(formId?: string): FormSubmissionRecord[] {
      return formId ? submissions.filter((s) => s.formId === formId) : [...submissions];
    },
  };
}

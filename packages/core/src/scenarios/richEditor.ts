import { createStore, type Store } from '../store';

/**
 * RichTextComposer 纯自研块级文档引擎：
 * 结构化块模型 + 撤销/重做历史栈 + 双向 Markdown 序列化/解析 + 字数/阅读时长统计。
 */

export type EditorBlockType =
  | 'heading1'
  | 'heading2'
  | 'paragraph'
  | 'quote'
  | 'code'
  | 'todo'
  | 'callout'
  | 'divider';

export interface EditorBlock {
  readonly id: string;
  readonly type: EditorBlockType;
  readonly text: string;
  readonly checked?: boolean | undefined;
  readonly language?: string | undefined;
}

export interface RichEditorState {
  readonly blocks: ReadonlyArray<EditorBlock>;
  readonly activeBlockId: string | null;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
}

export interface RichEditorStore extends Store<RichEditorState> {
  setActive(id: string | null): void;
  updateBlock(
    id: string,
    patch: Partial<Pick<EditorBlock, 'type' | 'text' | 'checked' | 'language'>>,
  ): void;
  insertAfter(afterId: string | null, block: EditorBlock): void;
  removeBlock(id: string): void;
  moveBlock(id: string, delta: -1 | 1): void;
  replaceAll(blocks: ReadonlyArray<EditorBlock>): void;
  undo(): boolean;
  redo(): boolean;
}

export function blocksToMarkdown(blocks: ReadonlyArray<EditorBlock>): string {
  return blocks
    .map((b) => {
      switch (b.type) {
        case 'heading1':
          return `# ${b.text}`;
        case 'heading2':
          return `## ${b.text}`;
        case 'quote':
          return `> ${b.text}`;
        case 'callout':
          return `> [!] ${b.text}`;
        case 'todo':
          return `- [${b.checked ? 'x' : ' '}] ${b.text}`;
        case 'code':
          return `\`\`\`${b.language ?? 'ts'}\n${b.text}\n\`\`\``;
        case 'divider':
          return '---';
        default:
          return b.text;
      }
    })
    .join('\n\n');
}

export function markdownToBlocks(md: string): EditorBlock[] {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const blocks: EditorBlock[] = [];
  let seq = 1;
  const nextId = () => `blk-${seq++}`;

  let i = 0;
  while (i < lines.length) {
    const line = lines[i] ?? '';
    const trimmed = line.trim();
    if (!trimmed) {
      i += 1;
      continue;
    }
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim() || 'ts';
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !(lines[i] ?? '').trim().startsWith('```')) {
        codeLines.push(lines[i] ?? '');
        i += 1;
      }
      i += 1;
      blocks.push({ id: nextId(), type: 'code', language: lang, text: codeLines.join('\n') });
      continue;
    }
    if (trimmed === '---' || trimmed === '***') {
      blocks.push({ id: nextId(), type: 'divider', text: '' });
    } else if (trimmed.startsWith('## ')) {
      blocks.push({ id: nextId(), type: 'heading2', text: trimmed.slice(3) });
    } else if (trimmed.startsWith('# ')) {
      blocks.push({ id: nextId(), type: 'heading1', text: trimmed.slice(2) });
    } else if (/^- \[(x|X| )\](?:\s+(.*))?$/.test(trimmed)) {
      const m = trimmed.match(/^- \[(x|X| )\](?:\s+(.*))?$/);
      const checked = m?.[1]?.toLowerCase() === 'x';
      blocks.push({ id: nextId(), type: 'todo', checked, text: m?.[2] ?? '' });
    } else if (trimmed.startsWith('> [!] ')) {
      blocks.push({ id: nextId(), type: 'callout', text: trimmed.slice(6) });
    } else if (trimmed.startsWith('> ')) {
      blocks.push({ id: nextId(), type: 'quote', text: trimmed.slice(2) });
    } else {
      blocks.push({ id: nextId(), type: 'paragraph', text: trimmed });
    }
    i += 1;
  }
  return blocks.length > 0 ? blocks : [{ id: nextId(), type: 'paragraph', text: '' }];
}

export function getDocumentStats(blocks: ReadonlyArray<EditorBlock>): {
  blockCount: number;
  charCount: number;
  todoDone: number;
  todoTotal: number;
  readingMinutes: number;
} {
  let charCount = 0;
  let todoDone = 0;
  let todoTotal = 0;
  for (const b of blocks) {
    charCount += b.text.replace(/\s+/g, '').length;
    if (b.type === 'todo') {
      todoTotal += 1;
      if (b.checked) todoDone += 1;
    }
  }
  return {
    blockCount: blocks.length,
    charCount,
    todoDone,
    todoTotal,
    readingMinutes: Math.max(1, Math.ceil(charCount / 360)),
  };
}

export function createRichEditorStore(initialBlocks: ReadonlyArray<EditorBlock>): RichEditorStore {
  let past: ReadonlyArray<EditorBlock>[] = [];
  let future: ReadonlyArray<EditorBlock>[] = [];
  let current: ReadonlyArray<EditorBlock> =
    initialBlocks.length > 0 ? initialBlocks : [{ id: 'blk-1', type: 'paragraph', text: '' }];
  let activeBlockId: string | null = current[0]?.id ?? null;

  const snap = (): RichEditorState => ({
    blocks: current,
    activeBlockId,
    canUndo: past.length > 0,
    canRedo: future.length > 0,
  });

  const store = createStore<RichEditorState>(snap());

  const commit = (next: ReadonlyArray<EditorBlock>, nextActive?: string | null) => {
    past = [...past.slice(-39), current];
    future = [];
    current = next;
    if (nextActive !== undefined) activeBlockId = nextActive;
    store.setState(snap());
  };

  return {
    getState: store.getState,
    subscribe: store.subscribe,
    setActive(id) {
      if (activeBlockId === id) return;
      activeBlockId = id;
      store.setState(snap());
    },
    updateBlock(id, patch) {
      const next = current.map((b) => (b.id === id ? { ...b, ...patch } : b));
      commit(next);
    },
    insertAfter(afterId, block) {
      if (!afterId) {
        commit([...current, block], block.id);
        return;
      }
      const idx = current.findIndex((b) => b.id === afterId);
      if (idx < 0) {
        commit([...current, block], block.id);
        return;
      }
      const next = [...current.slice(0, idx + 1), block, ...current.slice(idx + 1)];
      commit(next, block.id);
    },
    removeBlock(id) {
      if (current.length <= 1) {
        commit([{ id, type: 'paragraph', text: '' }], id);
        return;
      }
      const idx = current.findIndex((b) => b.id === id);
      const next = current.filter((b) => b.id !== id);
      const fallbackActive = next[Math.max(0, idx - 1)]?.id ?? null;
      commit(next, fallbackActive);
    },
    moveBlock(id, delta) {
      const idx = current.findIndex((b) => b.id === id);
      const target = idx + delta;
      if (idx < 0 || target < 0 || target >= current.length) return;
      const arr = [...current];
      const item = arr[idx];
      const swap = arr[target];
      if (!item || !swap) return;
      arr[idx] = swap;
      arr[target] = item;
      commit(arr, id);
    },
    replaceAll(blocks) {
      const safe: ReadonlyArray<EditorBlock> =
        blocks.length > 0 ? blocks : [{ id: 'blk-1', type: 'paragraph', text: '' }];
      commit(safe, safe[0]?.id ?? null);
    },
    undo() {
      const prev = past[past.length - 1];
      if (!prev) return false;
      past = past.slice(0, -1);
      future = [current, ...future];
      current = prev;
      store.setState(snap());
      return true;
    },
    redo() {
      const next = future[0];
      if (!next) return false;
      future = future.slice(1);
      past = [...past, current];
      current = next;
      store.setState(snap());
      return true;
    },
  };
}

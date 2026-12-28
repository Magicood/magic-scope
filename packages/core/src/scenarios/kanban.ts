import { createStore, type Store } from '../store';

export type KanbanPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface KanbanCardItem {
  readonly id: string;
  readonly title: string;
  readonly description?: string | undefined;
  readonly priority?: KanbanPriority | undefined;
  readonly tags?: ReadonlyArray<string> | undefined;
  readonly assignee?: string | undefined;
}

export interface KanbanColumnData {
  readonly id: string;
  readonly title: string;
  readonly tone?:
    | 'primary'
    | 'accent'
    | 'info'
    | 'success'
    | 'warning'
    | 'danger'
    | 'neutral'
    | undefined;
  readonly wipLimit?: number | undefined;
  readonly cards: ReadonlyArray<KanbanCardItem>;
}

export interface KanbanState {
  readonly columns: ReadonlyArray<KanbanColumnData>;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
}

export interface KanbanStore extends Store<KanbanState> {
  moveCard(cardId: string, toColumnId: string, toIndex?: number): boolean;
  addCard(columnId: string, card: KanbanCardItem): void;
  removeCard(cardId: string): void;
  undo(): boolean;
  redo(): boolean;
  isOverWip(columnId: string): boolean;
}

/**
 * KanbanBoard 无头引擎：跨列拖拽/键盘移动 + WIP 上限检测 + 完整 Undo/Redo 历史栈。
 */
export function createKanbanStore(initialColumns: ReadonlyArray<KanbanColumnData>): KanbanStore {
  let past: ReadonlyArray<KanbanColumnData>[] = [];
  let future: ReadonlyArray<KanbanColumnData>[] = [];
  let current: ReadonlyArray<KanbanColumnData> = initialColumns;

  const snapshot = (): KanbanState => ({
    columns: current,
    canUndo: past.length > 0,
    canRedo: future.length > 0,
  });

  const store = createStore<KanbanState>(snapshot());

  const commit = (next: ReadonlyArray<KanbanColumnData>) => {
    past = [...past.slice(-29), current];
    future = [];
    current = next;
    store.setState(snapshot());
  };

  return {
    getState: store.getState,
    subscribe: store.subscribe,
    moveCard(cardId, toColumnId, toIndex) {
      let found: KanbanCardItem | undefined;
      let fromColId: string | undefined;
      for (const col of current) {
        const hit = col.cards.find((c) => c.id === cardId);
        if (hit) {
          found = hit;
          fromColId = col.id;
          break;
        }
      }
      if (!found || !fromColId) return false;
      if (!current.some((c) => c.id === toColumnId)) return false;

      const cardToMove = found;
      const next = current.map((col) => {
        const filtered =
          col.id === fromColId ? col.cards.filter((c) => c.id !== cardId) : [...col.cards];
        if (col.id !== toColumnId) {
          return col.id === fromColId ? { ...col, cards: filtered } : col;
        }
        const idx =
          toIndex === undefined ? filtered.length : Math.max(0, Math.min(toIndex, filtered.length));
        const inserted = [...filtered.slice(0, idx), cardToMove, ...filtered.slice(idx)];
        return { ...col, cards: inserted };
      });
      commit(next);
      return true;
    },
    addCard(columnId, card) {
      if (!current.some((c) => c.id === columnId)) return;
      const next = current.map((col) =>
        col.id === columnId ? { ...col, cards: [...col.cards, card] } : col,
      );
      commit(next);
    },
    removeCard(cardId) {
      const next = current.map((col) => ({
        ...col,
        cards: col.cards.filter((c) => c.id !== cardId),
      }));
      commit(next);
    },
    undo() {
      const prev = past[past.length - 1];
      if (!prev) return false;
      past = past.slice(0, -1);
      future = [current, ...future];
      current = prev;
      store.setState(snapshot());
      return true;
    },
    redo() {
      const next = future[0];
      if (!next) return false;
      future = future.slice(1);
      past = [...past, current];
      current = next;
      store.setState(snapshot());
      return true;
    },
    isOverWip(columnId) {
      const col = current.find((c) => c.id === columnId);
      return Boolean(col?.wipLimit && col.cards.length > col.wipLimit);
    },
  };
}

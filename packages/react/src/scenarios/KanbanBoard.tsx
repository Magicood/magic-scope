import { runViewTransition } from '@magic-scope/browser';
import { createKanbanStore, type KanbanColumnData, type KanbanState } from '@magic-scope/core';
import { useEffect, useRef, useState } from 'react';

export interface KanbanBoardProps {
  initialColumns: ReadonlyArray<KanbanColumnData>;
  onChange?: (state: KanbanState) => void;
  className?: string;
}

export function KanbanBoard({ initialColumns, onChange, className }: KanbanBoardProps) {
  const storeRef = useRef<ReturnType<typeof createKanbanStore> | null>(null);
  if (!storeRef.current) {
    storeRef.current = createKanbanStore(initialColumns);
  }
  const store = storeRef.current;

  const [state, setState] = useState<KanbanState>(() => store.getState());
  const [dragCardId, setDragCardId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    return store.subscribe(() => {
      const next = store.getState();
      setState(next);
      onChange?.(next);
    });
  }, [store, onChange]);

  const moveWithTransition = (cardId: string, toColumnId: string) => {
    runViewTransition(() => {
      store.moveCard(cardId, toColumnId);
    });
  };

  const addCardToCol = (columnId: string) => {
    const title = (drafts[columnId] ?? '').trim();
    if (!title) return;
    runViewTransition(() => {
      store.addCard(columnId, {
        id: `card-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title,
        priority: 'medium',
        tags: ['新任务'],
      });
    });
    setDrafts((prev) => ({ ...prev, [columnId]: '' }));
  };

  return (
    <section className={['ms-kanban', className].filter(Boolean).join(' ')}>
      <div className="ms-kanban__bar">
        <span className="ms-browser-sub">
          支持拖拽换列、键盘左右快捷移卡、WIP 在制品超限告警、View Transitions 平滑位移与撤销重做
        </span>
        <div className="ms-kanban__tools">
          <button
            type="button"
            className="ms-kanban__btn"
            disabled={!state.canUndo}
            onClick={() => runViewTransition(() => store.undo())}
          >
            ↶ 撤销
          </button>
          <button
            type="button"
            className="ms-kanban__btn"
            disabled={!state.canRedo}
            onClick={() => runViewTransition(() => store.redo())}
          >
            ↷ 重做
          </button>
        </div>
      </div>

      <div className="ms-kanban__columns">
        {state.columns.map((col, colIdx) => {
          const wipExceeded = store.isOverWip(col.id);
          const prevCol = state.columns[colIdx - 1];
          const nextCol = state.columns[colIdx + 1];

          return (
            <section
              key={col.id}
              className="ms-kanban__column"
              aria-label={col.title}
              data-drag-over={dragOverCol === col.id ? '' : undefined}
              data-wip-exceeded={wipExceeded ? '' : undefined}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragOverCol !== col.id) setDragOverCol(col.id);
              }}
              onDragLeave={() => {
                if (dragOverCol === col.id) setDragOverCol(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setDragOverCol(null);
                const cid = dragCardId || e.dataTransfer.getData('text/plain');
                if (cid) moveWithTransition(cid, col.id);
                setDragCardId(null);
              }}
            >
              <div className="ms-kanban__col-head">
                <h4 className="ms-kanban__col-title">{col.title}</h4>
                <span className="ms-kanban__wip">
                  {col.cards.length}
                  {col.wipLimit ? ` / ${col.wipLimit}` : ''}
                  {wipExceeded ? ' 超限' : ''}
                </span>
              </div>

              <div className="ms-kanban__list">
                {col.cards.map((card) => (
                  <article
                    key={card.id}
                    className="ms-kanban__card"
                    draggable
                    style={{
                      viewTransitionName: `ms-kb-${card.id.replace(/[^a-zA-Z0-9_-]/g, '')}`,
                    }}
                    onDragStart={(e) => {
                      setDragCardId(card.id);
                      e.dataTransfer.setData('text/plain', card.id);
                      e.dataTransfer.effectAllowed = 'move';
                    }}
                    onDragEnd={() => {
                      setDragCardId(null);
                      setDragOverCol(null);
                    }}
                  >
                    <div className="ms-kanban__card-title">{card.title}</div>
                    {card.description && <p className="ms-kanban__card-desc">{card.description}</p>}
                    <div className="ms-kanban__card-foot">
                      <div className="ms-kanban__tags">
                        {card.priority && (
                          <span
                            className={[
                              'ms-kanban__tag',
                              (card.priority === 'high' || card.priority === 'urgent') &&
                                'ms-kanban__tag--high',
                              card.priority === 'medium' && 'ms-kanban__tag--medium',
                            ]
                              .filter(Boolean)
                              .join(' ')}
                          >
                            {card.priority === 'urgent'
                              ? '紧急'
                              : card.priority === 'high'
                                ? '高优'
                                : card.priority === 'medium'
                                  ? '中优'
                                  : '常规'}
                          </span>
                        )}
                        {card.tags?.map((tg) => (
                          <span key={tg} className="ms-kanban__tag">
                            {tg}
                          </span>
                        ))}
                      </div>
                      <div className="ms-kanban__move-btns">
                        {prevCol && (
                          <button
                            type="button"
                            className="ms-kanban__move"
                            aria-label={`将 ${card.title} 移至 ${prevCol.title}`}
                            onClick={() => moveWithTransition(card.id, prevCol.id)}
                          >
                            ←
                          </button>
                        )}
                        {nextCol && (
                          <button
                            type="button"
                            className="ms-kanban__move"
                            aria-label={`将 ${card.title} 移至 ${nextCol.title}`}
                            onClick={() => moveWithTransition(card.id, nextCol.id)}
                          >
                            →
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              <form
                className="ms-kanban__add-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  addCardToCol(col.id);
                }}
              >
                <input
                  type="text"
                  className="ms-kanban__add-input"
                  value={drafts[col.id] ?? ''}
                  placeholder={`添加到「${col.title}」…`}
                  aria-label={`添加卡片到 ${col.title}`}
                  onChange={(e) => setDrafts((prev) => ({ ...prev, [col.id]: e.target.value }))}
                />
                <button type="submit" className="ms-kanban__btn">
                  +
                </button>
              </form>
            </section>
          );
        })}
      </div>
    </section>
  );
}

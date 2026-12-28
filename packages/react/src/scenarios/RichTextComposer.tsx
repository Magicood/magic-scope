import {
  blocksToMarkdown,
  createRichEditorStore,
  type EditorBlock,
  type EditorBlockType,
  getDocumentStats,
  markdownToBlocks,
  type RichEditorState,
} from '@magic-scope/core';
import { useEffect, useMemo, useRef, useState } from 'react';

export interface RichTextComposerProps {
  initialBlocks?: ReadonlyArray<EditorBlock>;
  onChange?: (markdown: string, blocks: ReadonlyArray<EditorBlock>) => void;
  className?: string;
}

const DEFAULT_BLOCKS: EditorBlock[] = [
  { id: 'b-1', type: 'heading1', text: '极光多框架组件架构设计说明' },
  {
    id: 'b-2',
    type: 'callout',
    text: '支持点击类型切换、Enter 拆分新块、上下调整排序、撤销/重做及双向 Markdown 同步编辑。',
  },
  { id: 'b-3', type: 'todo', checked: true, text: '完成框架无关核心状态机与 20 项 Web API 引擎' },
  { id: 'b-4', type: 'todo', checked: false, text: '持续扩展更多生产级高复杂度复合业务组件' },
  {
    id: 'b-5',
    type: 'code',
    language: 'ts',
    text: "import { RichTextComposer } from '@magic-scope/react/scenarios';",
  },
];

const BLOCK_OPTIONS: Array<{ type: EditorBlockType; label: string }> = [
  { type: 'paragraph', label: '正文' },
  { type: 'heading1', label: '标题 1' },
  { type: 'heading2', label: '标题 2' },
  { type: 'todo', label: '待办' },
  { type: 'quote', label: '引用' },
  { type: 'callout', label: '提示卡' },
  { type: 'code', label: '代码块' },
  { type: 'divider', label: '分割线' },
];

export function RichTextComposer({
  initialBlocks = DEFAULT_BLOCKS,
  onChange,
  className,
}: RichTextComposerProps) {
  const storeRef = useRef<ReturnType<typeof createRichEditorStore> | null>(null);
  if (!storeRef.current) {
    storeRef.current = createRichEditorStore(initialBlocks);
  }
  const store = storeRef.current;

  const [state, setState] = useState<RichEditorState>(() => store.getState());
  const [viewMode, setViewMode] = useState<'blocks' | 'markdown'>('blocks');
  const [mdDraft, setMdDraft] = useState('');

  useEffect(() => {
    return store.subscribe(() => {
      const next = store.getState();
      setState(next);
      onChange?.(blocksToMarkdown(next.blocks), next.blocks);
    });
  }, [store, onChange]);

  const stats = useMemo(() => getDocumentStats(state.blocks), [state.blocks]);

  const insertBlock = (type: EditorBlockType) => {
    store.insertAfter(state.activeBlockId, {
      id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      type,
      text: type === 'divider' ? '' : '',
      checked: type === 'todo' ? false : undefined,
      language: type === 'code' ? 'ts' : undefined,
    });
  };

  return (
    <section className={['ms-editor', className].filter(Boolean).join(' ')}>
      <div className="ms-editor__bar">
        <div className="ms-editor__tools">
          <button type="button" className="ms-editor__btn" onClick={() => insertBlock('heading2')}>
            + 标题
          </button>
          <button type="button" className="ms-editor__btn" onClick={() => insertBlock('todo')}>
            + 待办
          </button>
          <button type="button" className="ms-editor__btn" onClick={() => insertBlock('callout')}>
            + 提示卡
          </button>
          <button type="button" className="ms-editor__btn" onClick={() => insertBlock('code')}>
            + 代码块
          </button>
          <button type="button" className="ms-editor__btn" onClick={() => insertBlock('divider')}>
            + 分割线
          </button>
        </div>

        <div className="ms-editor__tools">
          <button
            type="button"
            className="ms-editor__btn"
            disabled={!state.canUndo}
            onClick={() => store.undo()}
          >
            ↶ 撤销
          </button>
          <button
            type="button"
            className="ms-editor__btn"
            disabled={!state.canRedo}
            onClick={() => store.redo()}
          >
            ↷ 重做
          </button>
          <button
            type="button"
            className="ms-editor__btn"
            data-active={viewMode === 'blocks' ? '' : undefined}
            onClick={() => {
              if (viewMode === 'markdown') {
                store.replaceAll(markdownToBlocks(mdDraft));
              }
              setViewMode('blocks');
            }}
          >
            块级编辑
          </button>
          <button
            type="button"
            className="ms-editor__btn"
            data-active={viewMode === 'markdown' ? '' : undefined}
            onClick={() => {
              setMdDraft(blocksToMarkdown(state.blocks));
              setViewMode('markdown');
            }}
          >
            Markdown 源码
          </button>
        </div>
      </div>

      {viewMode === 'markdown' ? (
        <textarea
          className="ms-editor__md"
          value={mdDraft}
          aria-label="Markdown 源码编辑区"
          onChange={(e) => {
            setMdDraft(e.target.value);
            store.replaceAll(markdownToBlocks(e.target.value));
          }}
        />
      ) : (
        <div className="ms-editor__canvas">
          {state.blocks.map((block) => (
            <div
              key={block.id}
              className={['ms-editor__block', `ms-editor__block--${block.type}`].join(' ')}
              data-active={state.activeBlockId === block.id ? '' : undefined}
            >
              <select
                className="ms-editor__type-select"
                aria-label="切换块类型"
                value={block.type}
                onChange={(e) =>
                  store.updateBlock(block.id, { type: e.target.value as EditorBlockType })
                }
              >
                {BLOCK_OPTIONS.map((opt) => (
                  <option key={opt.type} value={opt.type}>
                    {opt.label}
                  </option>
                ))}
              </select>

              {block.type === 'divider' ? (
                <hr className="ms-editor__hr" />
              ) : block.type === 'todo' ? (
                <div className="ms-editor__todo-wrap">
                  <input
                    type="checkbox"
                    className="ms-editor__check"
                    checked={Boolean(block.checked)}
                    aria-label="标记完成"
                    onChange={(e) => store.updateBlock(block.id, { checked: e.target.checked })}
                  />
                  <input
                    type="text"
                    className="ms-editor__input"
                    value={block.text}
                    placeholder="输入待办事项…"
                    onFocus={() => store.setActive(block.id)}
                    onChange={(e) => store.updateBlock(block.id, { text: e.target.value })}
                  />
                </div>
              ) : (
                <textarea
                  rows={block.type === 'code' ? 3 : 1}
                  className="ms-editor__input"
                  value={block.text}
                  placeholder="键入内容，按 Enter 新建段落…"
                  onFocus={() => store.setActive(block.id)}
                  onChange={(e) => store.updateBlock(block.id, { text: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && block.type !== 'code' && !e.shiftKey) {
                      e.preventDefault();
                      store.insertAfter(block.id, {
                        id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                        type: 'paragraph',
                        text: '',
                      });
                    }
                  }}
                />
              )}

              <div className="ms-editor__tools">
                <button
                  type="button"
                  className="ms-editor__btn"
                  aria-label="上移块"
                  onClick={() => store.moveBlock(block.id, -1)}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="ms-editor__btn"
                  aria-label="下移块"
                  onClick={() => store.moveBlock(block.id, 1)}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className="ms-editor__btn"
                  aria-label="删除块"
                  onClick={() => store.removeBlock(block.id)}
                >
                  ×
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="ms-editor__footer">
        <span>
          {stats.blockCount} 个块 · {stats.charCount} 字 · 预计阅读 {stats.readingMinutes} 分钟
        </span>
        <span>
          待办完成：{stats.todoDone} / {stats.todoTotal}
        </span>
      </div>
    </section>
  );
}

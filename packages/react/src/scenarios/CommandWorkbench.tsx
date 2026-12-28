import { type CommandWorkbenchItem, filterCommands } from '@magic-scope/core';
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';

export interface CommandWorkbenchProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: ReadonlyArray<CommandWorkbenchItem>;
  placeholder?: string;
  enableGlobalShortcut?: boolean;
}

function HighlightedLabel({ text, indices }: { text: string; indices: number[] }) {
  if (indices.length === 0) return <>{text}</>;
  const hitSet = new Set(indices);
  const chars = Array.from(text).map((ch, offset) => ({
    ch,
    id: `${offset}:${ch}`,
    hit: hitSet.has(offset),
  }));
  return (
    <>
      {chars.map((c) =>
        c.hit ? <mark key={c.id}>{c.ch}</mark> : <Fragment key={c.id}>{c.ch}</Fragment>,
      )}
    </>
  );
}

export function CommandWorkbench({
  open,
  onOpenChange,
  items,
  placeholder = '输入命令、组件或动作名称（支持字符级模糊检索与多级钻取）…',
  enableGlobalShortcut = true,
}: CommandWorkbenchProps) {
  const [query, setQuery] = useState('');
  const [stack, setStack] = useState<CommandWorkbenchItem[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (dialogRef.current && !dialogRef.current.contains(e.target as Node)) {
        onOpenChange(false);
      }
    };
    window.addEventListener('mousedown', onPointerDown);
    return () => window.removeEventListener('mousedown', onPointerDown);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (!enableGlobalShortcut) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [enableGlobalShortcut, open, onOpenChange]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setStack([]);
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const currentPool = stack.length > 0 ? (stack[stack.length - 1]?.children ?? []) : items;
  const ranked = useMemo(() => filterCommands(currentPool, query), [currentPool, query]);

  const grouped = useMemo(() => {
    const map = new Map<string, Array<{ flatIndex: number; entry: (typeof ranked)[number] }>>();
    ranked.forEach((entry, idx) => {
      const list = map.get(entry.item.group) ?? [];
      list.push({ flatIndex: idx, entry });
      map.set(entry.item.group, list);
    });
    return [...map.entries()];
  }, [ranked]);

  const execute = (item: CommandWorkbenchItem) => {
    if (item.children && item.children.length > 0) {
      setStack((prev) => [...prev, item]);
      setQuery('');
      setActiveIndex(0);
      return;
    }
    item.onSelect?.();
    onOpenChange(false);
  };

  if (!open) return null;

  return (
    <div className="ms-cmd-wb__backdrop">
      <div
        ref={dialogRef}
        className="ms-cmd-wb"
        role="dialog"
        aria-modal="true"
        aria-label="命令工作台"
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault();
            onOpenChange(false);
          } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActiveIndex((i) => (ranked.length ? (i + 1) % ranked.length : 0));
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActiveIndex((i) => (ranked.length ? (i - 1 + ranked.length) % ranked.length : 0));
          } else if (e.key === 'Enter') {
            const target = ranked[activeIndex]?.item;
            if (target) {
              e.preventDefault();
              execute(target);
            }
          } else if (e.key === 'Backspace' && !query && stack.length > 0) {
            e.preventDefault();
            setStack((prev) => prev.slice(0, -1));
            setActiveIndex(0);
          }
        }}
      >
        <div className="ms-cmd-wb__header">
          {stack.length > 0 && (
            <div className="ms-cmd-wb__crumbs">
              <button
                type="button"
                className="ms-cmd-wb__crumb"
                onClick={() => {
                  setStack([]);
                  setActiveIndex(0);
                }}
              >
                全部
              </button>
              {stack.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  className="ms-cmd-wb__crumb"
                  onClick={() => {
                    setStack((prev) => prev.slice(0, idx + 1));
                    setActiveIndex(0);
                  }}
                >
                  {s.label}
                </button>
              ))}
            </div>
          )}
          <input
            ref={inputRef}
            type="text"
            className="ms-cmd-wb__input"
            value={query}
            placeholder={placeholder}
            aria-label="搜索命令"
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
          />
        </div>

        <div className="ms-cmd-wb__list" role="listbox">
          {ranked.length === 0 ? (
            <div className="ms-cmd-wb__empty">未找到匹配「{query}」的命令或组件</div>
          ) : (
            grouped.map(([groupName, entries]) => (
              <Fragment key={groupName}>
                <div className="ms-cmd-wb__group">{groupName}</div>
                {entries.map(({ flatIndex, entry }) => {
                  const { item, labelIndices } = entry;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="option"
                      aria-selected={flatIndex === activeIndex}
                      className="ms-cmd-wb__item"
                      data-active={flatIndex === activeIndex ? '' : undefined}
                      onMouseEnter={() => setActiveIndex(flatIndex)}
                      onClick={() => execute(item)}
                    >
                      <span className="ms-cmd-wb__item-main">
                        <span className="ms-cmd-wb__item-label">
                          <HighlightedLabel text={item.label} indices={labelIndices} />
                        </span>
                        {item.description && (
                          <span className="ms-cmd-wb__item-desc">{item.description}</span>
                        )}
                      </span>
                      <span className="ms-cmd-wb__keys">
                        {item.children && item.children.length > 0 && (
                          <span className="ms-cmd-wb__key">进入 →</span>
                        )}
                        {item.shortcut?.map((k) => (
                          <span key={k} className="ms-cmd-wb__key">
                            {k}
                          </span>
                        ))}
                      </span>
                    </button>
                  );
                })}
              </Fragment>
            ))
          )}
        </div>

        <div className="ms-cmd-wb__footer">
          <span>↑↓ 选择 · Enter 执行 / 钻取 · Backspace 返回上级</span>
          <span>Esc 关闭 · ⌘K 唤起</span>
        </div>
      </div>
    </div>
  );
}

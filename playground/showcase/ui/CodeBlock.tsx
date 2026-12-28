import { useEffect, useRef, useState } from 'react';
import type { FrameworkId } from '../core/types';

export type CodeTabId = FrameworkId | 'headless' | 'server';

const CODE_TABS: { id: CodeTabId; label: string }[] = [
  { id: 'react', label: 'React' },
  { id: 'vue', label: 'Vue 3' },
  { id: 'wc', label: 'Web Components' },
  { id: 'headless', label: '纯 JS / 内核' },
  { id: 'server', label: 'Node 后端 / MCP' },
];

/**
 * 代码块：支持 React / Vue 3 / Web Components / 纯 JS 内核 / Node 后端多端源码切换、
 * 外部页面级框架联动同步（不锁死单块自由切换）与一键复制。
 */
export function CodeBlock({
  sources,
  preferredFramework,
  defaultOpen = false,
}: {
  sources: Partial<Record<CodeTabId, string>>;
  preferredFramework?: CodeTabId;
  defaultOpen?: boolean;
}) {
  const firstAvailable = CODE_TABS.find((f) => sources[f.id])?.id ?? 'react';
  const [active, setActive] = useState<CodeTabId>(
    preferredFramework && sources[preferredFramework] ? preferredFramework : firstAvailable,
  );
  const [open, setOpen] = useState(defaultOpen);
  const [copied, setCopied] = useState(false);
  const prevPreferredRef = useRef<CodeTabId | undefined>(preferredFramework);

  // 仅当外部页面级 preferredFramework 真正发生变化时，才联动同步本块选中标签；
  // 避免用户点击本代码块内部 tab 时被旧的 preferredFramework 弹回。
  useEffect(() => {
    if (preferredFramework !== prevPreferredRef.current) {
      prevPreferredRef.current = preferredFramework;
      if (preferredFramework && sources[preferredFramework]) {
        setActive(preferredFramework);
      }
    }
  }, [preferredFramework, sources]);

  // 当前激活 tab 在新 sources 中不存在时，回退至首个可用 tab。
  useEffect(() => {
    if (!sources[active]) {
      setActive(firstAvailable);
    }
  }, [active, firstAvailable, sources]);

  const code = (sources[active] ?? '').trim();
  const visibleTabs = CODE_TABS.filter((f) => Boolean(sources[f.id]));
  const tabsToShow = visibleTabs.length > 0 ? visibleTabs : CODE_TABS.slice(0, 3);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      // 忽略剪贴板权限拒绝
    }
  };

  return (
    <div className="sc-codeblock" data-open={open ? '' : undefined}>
      <div className="sc-codeblock__bar">
        <div className="sc-codeblock__tabs">
          {tabsToShow.map((f) => {
            const has = Boolean(sources[f.id]);
            return (
              <button
                key={f.id}
                type="button"
                className="sc-codetab"
                data-active={active === f.id ? '' : undefined}
                disabled={!has}
                onClick={() => has && setActive(f.id)}
              >
                {f.label}
              </button>
            );
          })}
        </div>
        <div className="sc-codeblock__actions">
          {open && (
            <button type="button" className="sc-codebtn" onClick={copy}>
              {copied ? '已复制 ✓' : '复制'}
            </button>
          )}
          <button
            type="button"
            className="sc-codebtn"
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? '收起代码 ▲' : '展开代码 ▼'}
          </button>
        </div>
      </div>
      {open && (
        <pre className="sc-code sc-code--demo">
          <code>{code}</code>
        </pre>
      )}
    </div>
  );
}

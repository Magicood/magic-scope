import { buildSplitRows, computeLineDiff, getDiffStats } from '@magic-scope/core';
import { useMemo, useState } from 'react';

export interface DiffViewerProps {
  oldText: string;
  newText: string;
  filename?: string;
  defaultMode?: 'split' | 'unified';
  className?: string;
}

export function DiffViewer({
  oldText,
  newText,
  filename = 'tokens.config.ts',
  defaultMode = 'split',
  className,
}: DiffViewerProps) {
  const [mode, setMode] = useState<'split' | 'unified'>(defaultMode);
  const [copied, setCopied] = useState(false);

  const lines = useMemo(() => computeLineDiff(oldText, newText), [oldText, newText]);
  const splitRows = useMemo(() => buildSplitRows(lines), [lines]);
  const stats = useMemo(() => getDiffStats(lines), [lines]);

  const copyNew = async () => {
    try {
      await navigator.clipboard.writeText(newText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      // 忽略剪贴板权限拒绝
    }
  };

  return (
    <section className={['ms-diff', className].filter(Boolean).join(' ')}>
      <div className="ms-diff__bar">
        <div className="ms-diff__meta">
          <span className="ms-diff__filename">{filename}</span>
          <span className="ms-diff__stat-add">+{stats.added}</span>
          <span className="ms-diff__stat-del">-{stats.removed}</span>
        </div>
        <div className="ms-diff__controls">
          <button
            type="button"
            className="ms-diff__btn"
            data-active={mode === 'split' ? '' : undefined}
            onClick={() => setMode('split')}
          >
            分栏 Split
          </button>
          <button
            type="button"
            className="ms-diff__btn"
            data-active={mode === 'unified' ? '' : undefined}
            onClick={() => setMode('unified')}
          >
            统一 Unified
          </button>
          <button type="button" className="ms-diff__btn" onClick={copyNew}>
            {copied ? '已复制新版本 ✓' : '复制新版本'}
          </button>
        </div>
      </div>

      <div className="ms-diff__body">
        {mode === 'unified'
          ? lines.map((line) => (
              <div
                key={`u-${line.type}-${line.oldLine ?? 'x'}-${line.newLine ?? 'y'}`}
                className={[
                  'ms-diff__line',
                  line.type === 'insert' && 'ms-diff__line--add',
                  line.type === 'delete' && 'ms-diff__line--remove',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                <span className="ms-diff__ln">{line.newLine ?? line.oldLine ?? ''}</span>
                <span className="ms-diff__sign">
                  {line.type === 'insert' ? '+' : line.type === 'delete' ? '-' : ' '}
                </span>
                <span className="ms-diff__code">{line.text}</span>
              </div>
            ))
          : splitRows.map((row) => (
              <div
                key={`s-${row.left.line ?? 'e'}-${row.right.line ?? 'e'}-${row.left.type}-${row.right.type}`}
                className="ms-diff__split-row"
              >
                <div
                  className={[
                    'ms-diff__line',
                    row.left.type === 'empty' && 'ms-diff__line--empty',
                    row.left.type === 'delete' && 'ms-diff__line--remove',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  <span className="ms-diff__ln">{row.left.line ?? ''}</span>
                  <span className="ms-diff__sign">{row.left.type === 'delete' ? '-' : ' '}</span>
                  <span className="ms-diff__code">
                    {row.left.segments
                      ? row.left.segments.map((seg) =>
                          seg.changed ? (
                            <mark key={`ld-${seg.text}`} className="ms-diff__mark-del">
                              {seg.text}
                            </mark>
                          ) : (
                            <span key={`lu-${seg.text}`}>{seg.text}</span>
                          ),
                        )
                      : row.left.text}
                  </span>
                </div>

                <div
                  className={[
                    'ms-diff__line',
                    row.right.type === 'empty' && 'ms-diff__line--empty',
                    row.right.type === 'insert' && 'ms-diff__line--add',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  <span className="ms-diff__ln">{row.right.line ?? ''}</span>
                  <span className="ms-diff__sign">{row.right.type === 'insert' ? '+' : ' '}</span>
                  <span className="ms-diff__code">
                    {row.right.segments
                      ? row.right.segments.map((seg) =>
                          seg.changed ? (
                            <mark key={`ra-${seg.text}`} className="ms-diff__mark-add">
                              {seg.text}
                            </mark>
                          ) : (
                            <span key={`ru-${seg.text}`}>{seg.text}</span>
                          ),
                        )
                      : row.right.text}
                  </span>
                </div>
              </div>
            ))}
      </div>
    </section>
  );
}

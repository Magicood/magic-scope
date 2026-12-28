/**
 * DiffViewer 框架无关差异计算引擎：
 * 基于 LCS（最长公共子序列）的行级 Diff + 词级行内高亮 + Split 并排映射 + 变更统计。
 */

export type DiffLineType = 'equal' | 'insert' | 'delete';

export interface InlineDiffSegment {
  readonly text: string;
  readonly changed: boolean;
}

export interface DiffLine {
  readonly type: DiffLineType;
  readonly text: string;
  readonly oldLine: number | null;
  readonly newLine: number | null;
}

export interface SplitDiffRow {
  readonly left: {
    line: number | null;
    type: 'equal' | 'delete' | 'empty';
    text: string;
    segments?: InlineDiffSegment[] | undefined;
  };
  readonly right: {
    line: number | null;
    type: 'equal' | 'insert' | 'empty';
    text: string;
    segments?: InlineDiffSegment[] | undefined;
  };
}

export interface DiffStats {
  readonly added: number;
  readonly removed: number;
  readonly unchanged: number;
}

/** 计算两段文本的行级 LCS 差异。 */
export function computeLineDiff(oldText: string, newText: string): DiffLine[] {
  const a = oldText === '' ? [] : oldText.replace(/\r\n/g, '\n').split('\n');
  const b = newText === '' ? [] : newText.replace(/\r\n/g, '\n').split('\n');
  const n = a.length;
  const m = b.length;

  // DP 表(每行一维 Int32Array，内存紧凑且零递归栈溢出)
  const dp: Int32Array[] = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  for (let i = n - 1; i >= 0; i -= 1) {
    const row = dp[i];
    const nextRow = dp[i + 1];
    if (!row || !nextRow) continue;
    for (let j = m - 1; j >= 0; j -= 1) {
      if (a[i] === b[j]) {
        row[j] = (nextRow[j + 1] ?? 0) + 1;
      } else {
        row[j] = Math.max(nextRow[j] ?? 0, row[j + 1] ?? 0);
      }
    }
  }

  const out: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      out.push({ type: 'equal', text: a[i] ?? '', oldLine: i + 1, newLine: j + 1 });
      i += 1;
      j += 1;
    } else if ((dp[i + 1]?.[j] ?? 0) >= (dp[i]?.[j + 1] ?? 0)) {
      out.push({ type: 'delete', text: a[i] ?? '', oldLine: i + 1, newLine: null });
      i += 1;
    } else {
      out.push({ type: 'insert', text: b[j] ?? '', oldLine: null, newLine: j + 1 });
      j += 1;
    }
  }
  while (i < n) {
    out.push({ type: 'delete', text: a[i] ?? '', oldLine: i + 1, newLine: null });
    i += 1;
  }
  while (j < m) {
    out.push({ type: 'insert', text: b[j] ?? '', oldLine: null, newLine: j + 1 });
    j += 1;
  }
  return out;
}

/** 对相邻的删除行与新增行计算词级高亮片段（按空白/标识符边界切分）。 */
export function computeInlineDiff(
  oldLine: string,
  newLine: string,
): { left: InlineDiffSegment[]; right: InlineDiffSegment[] } {
  const split = (s: string) => s.split(/(\s+|[^\w\u4e00-\u9fa5]+)/).filter((t) => t.length > 0);
  const a = split(oldLine);
  const b = split(newLine);
  let prefix = 0;
  while (prefix < a.length && prefix < b.length && a[prefix] === b[prefix]) prefix += 1;
  let suffix = 0;
  while (
    suffix < a.length - prefix &&
    suffix < b.length - prefix &&
    a[a.length - 1 - suffix] === b[b.length - 1 - suffix]
  ) {
    suffix += 1;
  }

  const build = (tokens: string[]): InlineDiffSegment[] => {
    const segs: InlineDiffSegment[] = [];
    const head = tokens.slice(0, prefix).join('');
    const mid = tokens.slice(prefix, tokens.length - suffix).join('');
    const tail = suffix > 0 ? tokens.slice(tokens.length - suffix).join('') : '';
    if (head) segs.push({ text: head, changed: false });
    if (mid) segs.push({ text: mid, changed: true });
    if (tail) segs.push({ text: tail, changed: false });
    return segs;
  };
  return { left: build(a), right: build(b) };
}

/** 将行级 Diff 规整为并排 Split 视图行（自动配对连续 delete + insert 并附加行内高亮）。 */
export function buildSplitRows(lines: ReadonlyArray<DiffLine>): SplitDiffRow[] {
  const rows: SplitDiffRow[] = [];
  let i = 0;
  while (i < lines.length) {
    const cur = lines[i];
    if (!cur) break;
    if (cur.type === 'equal') {
      rows.push({
        left: { line: cur.oldLine, type: 'equal', text: cur.text },
        right: { line: cur.newLine, type: 'equal', text: cur.text },
      });
      i += 1;
      continue;
    }
    const dels: DiffLine[] = [];
    const ins: DiffLine[] = [];
    while (i < lines.length && lines[i]?.type === 'delete') {
      const item = lines[i];
      if (item) dels.push(item);
      i += 1;
    }
    while (i < lines.length && lines[i]?.type === 'insert') {
      const item = lines[i];
      if (item) ins.push(item);
      i += 1;
    }
    const maxLen = Math.max(dels.length, ins.length);
    for (let k = 0; k < maxLen; k += 1) {
      const d = dels[k];
      const n = ins[k];
      const inline = d && n ? computeInlineDiff(d.text, n.text) : undefined;
      rows.push({
        left: d
          ? { line: d.oldLine, type: 'delete', text: d.text, segments: inline?.left }
          : { line: null, type: 'empty', text: '' },
        right: n
          ? { line: n.newLine, type: 'insert', text: n.text, segments: inline?.right }
          : { line: null, type: 'empty', text: '' },
      });
    }
  }
  return rows;
}

export function getDiffStats(lines: ReadonlyArray<DiffLine>): DiffStats {
  let added = 0;
  let removed = 0;
  let unchanged = 0;
  for (const l of lines) {
    if (l.type === 'insert') added += 1;
    else if (l.type === 'delete') removed += 1;
    else unchanged += 1;
  }
  return { added, removed, unchanged };
}

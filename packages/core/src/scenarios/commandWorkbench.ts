/**
 * CommandWorkbench（多层级 ⌘K 命令工作台）无头内核：
 * 精确字符级模糊匹配打分 + 嵌套子页面包屑过滤 + 排序。
 */

export interface CommandWorkbenchItem {
  readonly id: string;
  readonly label: string;
  readonly group: string;
  readonly description?: string | undefined;
  readonly keywords?: ReadonlyArray<string> | undefined;
  readonly shortcut?: ReadonlyArray<string> | undefined;
  readonly icon?: string | undefined;
  /** 若存在 children，选中后钻取进入子级页面而非直接执行。 */
  readonly children?: ReadonlyArray<CommandWorkbenchItem> | undefined;
  readonly onSelect?: (() => void) | undefined;
}

export interface FuzzyMatchResult {
  readonly matched: boolean;
  readonly score: number;
  readonly indices: number[];
}

/** 轻量级高精度模糊匹配：连续命中与词首命中加权，返回高亮下标数组。 */
export function fuzzyMatch(query: string, target: string): FuzzyMatchResult {
  const q = query.trim().toLowerCase();
  if (!q) return { matched: true, score: 1, indices: [] };

  const t = target.toLowerCase();
  const indices: number[] = [];
  let qi = 0;
  let score = 0;
  let consecutive = 0;

  for (let ti = 0; ti < t.length && qi < q.length; ti += 1) {
    if (t[ti] === q[qi]) {
      indices.push(ti);
      consecutive += 1;
      const isBoundary = ti === 0 || /[\s\-_/.]/.test(t[ti - 1] ?? '');
      score += 10 + consecutive * 6 + (isBoundary ? 12 : 0);
      qi += 1;
    } else {
      consecutive = 0;
    }
  }

  if (qi < q.length) {
    return { matched: false, score: 0, indices: [] };
  }
  // 越短越精准的候选加分
  score += Math.max(0, 20 - (t.length - q.length));
  return { matched: true, score, indices };
}

export interface RankedCommandItem {
  readonly item: CommandWorkbenchItem;
  readonly score: number;
  readonly labelIndices: number[];
}

export function filterCommands(
  items: ReadonlyArray<CommandWorkbenchItem>,
  query: string,
): RankedCommandItem[] {
  const q = query.trim();
  if (!q) {
    return items.map((item) => ({ item, score: 1, labelIndices: [] }));
  }

  const ranked: RankedCommandItem[] = [];
  for (const item of items) {
    const labelHit = fuzzyMatch(q, item.label);
    if (labelHit.matched) {
      ranked.push({ item, score: labelHit.score + 30, labelIndices: labelHit.indices });
      continue;
    }
    const extra = [item.group, item.description ?? '', ...(item.keywords ?? [])].join(' ');
    const extraHit = fuzzyMatch(q, extra);
    if (extraHit.matched) {
      ranked.push({ item, score: extraHit.score, labelIndices: [] });
    }
  }

  return ranked.sort((a, b) => b.score - a.score);
}

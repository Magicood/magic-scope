import { createStore, type Store } from '../store';

export type AuditRiskLevel = 'low' | 'medium' | 'high' | 'critical';

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  operator: string;
  module: string;
  action: string;
  entityId: string;
  risk: AuditRiskLevel;
  ip: string;
  before: Record<string, unknown>;
  after: Record<string, unknown>;
  rolledBackFromId?: string;
}

export interface AuditFieldDiff {
  field: string;
  kind: 'added' | 'removed' | 'changed';
  before: unknown;
  after: unknown;
}

export interface AuditTrailState {
  entries: AuditLogEntry[];
  selectedId: string | null;
  query: string;
  riskFilter: AuditRiskLevel | 'all';
  moduleFilter: string;
}

export interface AuditTrailEngine extends Store<AuditTrailState> {
  getFilteredEntries(): AuditLogEntry[];
  getSelectedDiffs(): AuditFieldDiff[];
  selectEntry(id: string | null): void;
  setQuery(q: string): void;
  setRiskFilter(risk: AuditRiskLevel | 'all'): void;
  setModuleFilter(mod: string): void;
  rollbackEntry(entryId: string, operator?: string): AuditLogEntry | null;
  exportReportJson(): string;
}

/** 计算前后快照的字段级结构化差异。 */
export function computeRecordFieldDiffs(
  before: Record<string, unknown>,
  after: Record<string, unknown>,
): AuditFieldDiff[] {
  const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])].sort();
  const diffs: AuditFieldDiff[] = [];
  for (const field of keys) {
    const hasB = field in before;
    const hasA = field in after;
    const bv = before[field];
    const av = after[field];
    if (!hasB && hasA) {
      diffs.push({ field, kind: 'added', before: undefined, after: av });
    } else if (hasB && !hasA) {
      diffs.push({ field, kind: 'removed', before: bv, after: undefined });
    } else if (JSON.stringify(bv) !== JSON.stringify(av)) {
      diffs.push({ field, kind: 'changed', before: bv, after: av });
    }
  }
  return diffs;
}

/**
 * 纯自研企业合规审计追踪与快照回滚引擎：
 * 多维风险检索、字段级 before→after 结构化 Diff、追加式不可篡改回滚记录与合规报告导出。
 */
export function createAuditTrailEngine(initialEntries: AuditLogEntry[]): AuditTrailEngine {
  let seq = initialEntries.length + 1;
  const store = createStore<AuditTrailState>({
    entries: initialEntries,
    selectedId: initialEntries[0]?.id ?? null,
    query: '',
    riskFilter: 'all',
    moduleFilter: 'all',
  });

  const getFilteredEntries = (): AuditLogEntry[] => {
    const s = store.getState();
    const q = s.query.trim().toLowerCase();
    return s.entries.filter((e) => {
      if (s.riskFilter !== 'all' && e.risk !== s.riskFilter) return false;
      if (s.moduleFilter !== 'all' && e.module !== s.moduleFilter) return false;
      if (!q) return true;
      return (
        e.operator.toLowerCase().includes(q) ||
        e.module.toLowerCase().includes(q) ||
        e.action.toLowerCase().includes(q) ||
        e.entityId.toLowerCase().includes(q) ||
        e.id.toLowerCase().includes(q)
      );
    });
  };

  return {
    getState: store.getState,
    subscribe: store.subscribe,
    getFilteredEntries,
    getSelectedDiffs() {
      const s = store.getState();
      const target = s.entries.find((e) => e.id === s.selectedId);
      if (!target) return [];
      return computeRecordFieldDiffs(target.before, target.after);
    },
    selectEntry(id) {
      store.setState((s) => ({ ...s, selectedId: id }));
    },
    setQuery(q) {
      store.setState((s) => ({ ...s, query: q }));
    },
    setRiskFilter(risk) {
      store.setState((s) => ({ ...s, riskFilter: risk }));
    },
    setModuleFilter(mod) {
      store.setState((s) => ({ ...s, moduleFilter: mod }));
    },
    rollbackEntry(entryId, operator = 'System Admin') {
      const target = store.getState().entries.find((e) => e.id === entryId);
      if (!target) return null;
      const comp: AuditLogEntry = {
        id: `AUD-${String(seq++).padStart(4, '0')}`,
        timestamp: new Date().toISOString().slice(0, 19).replace('T', ' '),
        operator,
        module: target.module,
        action: `ROLLBACK(${target.action})`,
        entityId: target.entityId,
        risk: 'high',
        ip: '127.0.0.1',
        before: { ...target.after },
        after: { ...target.before },
        rolledBackFromId: target.id,
      };
      store.setState((s) => ({
        ...s,
        entries: [comp, ...s.entries],
        selectedId: comp.id,
      }));
      return comp;
    },
    exportReportJson() {
      return JSON.stringify(
        {
          exportedAt: new Date().toISOString(),
          count: getFilteredEntries().length,
          entries: getFilteredEntries(),
        },
        null,
        2,
      );
    },
  };
}

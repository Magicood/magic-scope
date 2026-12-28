/**
 * 服务端十万级数据网格查询引擎：
 * 支持实时全文搜索、字段排序、窗口切片（虚拟滚动按需拉取）与 RFC-4180 CSV 导出。
 */

export interface ServerGridRow {
  readonly id: string;
  readonly service: string;
  readonly region: string;
  readonly status: '健康' | '波动' | '降级';
  readonly p99Ms: number;
  readonly qps: number;
  readonly owner: string;
}

export interface ServerGridQuery {
  readonly q?: string | undefined;
  readonly sortKey?: keyof ServerGridRow | undefined;
  readonly sortDir?: 'asc' | 'desc' | undefined;
  readonly offset?: number | undefined;
  readonly limit?: number | undefined;
}

const REGIONS = ['华东-上海', '华北-北京', '华南-深圳', '亚太-新加坡', '欧洲-法兰克福'] as const;
const SERVICES = [
  '核心网关',
  '令牌引擎',
  '实时信令',
  '数据归档',
  '边缘缓存',
  '审计总线',
  '调度中心',
] as const;
const STATUSES: ReadonlyArray<ServerGridRow['status']> = ['健康', '健康', '健康', '波动', '降级'];
const OWNERS = ['林澈', '周屿', '苏衡', '陈墨', '陆远', '沈宁'] as const;

export function createServerGridEngine(totalCount = 100_000) {
  let cache: ServerGridRow[] | null = null;

  const ensureRows = (): ServerGridRow[] => {
    if (cache) return cache;
    cache = Array.from({ length: totalCount }, (_, i) => ({
      id: `NODE-${String(i + 1).padStart(6, '0')}`,
      service: `${SERVICES[i % SERVICES.length]}-${(i % 64) + 1}`,
      region: REGIONS[i % REGIONS.length] ?? '华东-上海',
      status: STATUSES[i % STATUSES.length] ?? '健康',
      p99Ms: 5 + ((i * 29) % 210),
      qps: 150 + ((i * 97) % 14500),
      owner: OWNERS[i % OWNERS.length] ?? '林澈',
    }));
    return cache;
  };

  const query = (params: ServerGridQuery) => {
    const t0 = performance.now();
    const all = ensureRows();
    const needle = (params.q ?? '').trim().toLowerCase();
    let list = needle
      ? all.filter(
          (r) =>
            r.id.toLowerCase().includes(needle) ||
            r.service.toLowerCase().includes(needle) ||
            r.region.toLowerCase().includes(needle) ||
            r.status.toLowerCase().includes(needle) ||
            r.owner.toLowerCase().includes(needle),
        )
      : all;

    if (params.sortKey) {
      const key = params.sortKey;
      const factor = params.sortDir === 'desc' ? -1 : 1;
      list = [...list].sort((a, b) => {
        const va = a[key];
        const vb = b[key];
        if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * factor;
        return String(va).localeCompare(String(vb)) * factor;
      });
    }

    const offset = Math.max(0, params.offset ?? 0);
    const limit = Math.max(1, Math.min(200, params.limit ?? 50));
    const slice = list.slice(offset, offset + limit);
    const elapsedMs = Math.round((performance.now() - t0) * 100) / 100;

    return {
      total: all.length,
      filtered: list.length,
      offset,
      limit,
      elapsedMs,
      rows: slice,
    };
  };

  const exportCsv = (params: ServerGridQuery, maxRows = 5000): string => {
    const res = query({ ...params, offset: 0, limit: Math.min(200, maxRows) });
    const all = ensureRows();
    const needle = (params.q ?? '').trim().toLowerCase();
    const list = needle
      ? all.filter(
          (r) =>
            r.id.toLowerCase().includes(needle) ||
            r.service.toLowerCase().includes(needle) ||
            r.region.toLowerCase().includes(needle) ||
            r.status.toLowerCase().includes(needle) ||
            r.owner.toLowerCase().includes(needle),
        )
      : all;
    const rows = list.slice(0, maxRows);
    const esc = (v: unknown) => {
      const s = String(v ?? '');
      return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const header = 'id,service,region,status,p99Ms,qps,owner';
    const body = rows
      .map((r) => [r.id, r.service, r.region, r.status, r.p99Ms, r.qps, r.owner].map(esc).join(','))
      .join('\n');
    return `\uFEFF${header}\n${body || (res.rows.length === 0 ? '' : '')}`;
  };

  return { query, exportCsv };
}

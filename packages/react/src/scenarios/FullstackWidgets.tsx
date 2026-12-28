import { type ReactNode, useCallback, useEffect, useState } from 'react';

interface SseFeedEntry {
  id: string;
  event: string;
  detail: string;
  at: string;
}

export interface RealtimeCollabHubProps {
  apiBase?: string;
  roomId?: string;
}

/** 服务端 SSE 实时遥测 + 多标签页乐观锁协同编辑中心。 */
export function RealtimeCollabHub({
  apiBase = '/api/ms',
  roomId = 'aurora-studio',
}: RealtimeCollabHubProps) {
  const [connected, setConnected] = useState(false);
  const [metrics, setMetrics] = useState({
    heapUsedMb: 0,
    rssMb: 0,
    uptimeSec: 0,
    clients: 0,
  });
  const [version, setVersion] = useState(0);
  const [banner, setBanner] = useState('Aurora Craft · 全栈协同在线编辑');
  const [actor, setActor] = useState('前端工程师-A');
  const [feed, setFeed] = useState<SseFeedEntry[]>([]);

  const pushFeed = useCallback((event: string, detail: string) => {
    const now = new Date();
    const at = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    setFeed((prev) =>
      [{ id: `${Date.now()}-${Math.random()}`, event, detail, at }, ...prev].slice(0, 14),
    );
  }, []);

  useEffect(() => {
    void fetch(`${apiBase}/collab/${encodeURIComponent(roomId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((room: { version?: number; payload?: { banner?: string } } | null) => {
        if (!room) return;
        if (typeof room.version === 'number') setVersion(room.version);
        if (typeof room.payload?.banner === 'string') setBanner(room.payload.banner);
      })
      .catch(() => {});
  }, [apiBase, roomId]);

  useEffect(() => {
    if (typeof EventSource === 'undefined') return;
    const es = new EventSource(`${apiBase}/events`);
    es.onopen = () => {
      setConnected(true);
      pushFeed('sse', '已建立实时推送长连接 (/api/ms/events)');
    };
    es.onerror = () => {
      setConnected(false);
    };
    es.addEventListener('telemetry', (ev) => {
      try {
        const d = JSON.parse((ev as MessageEvent).data) as {
          heapUsedMb?: number;
          rssMb?: number;
          uptimeSec?: number;
          clients?: number;
        };
        setMetrics({
          heapUsedMb: d.heapUsedMb ?? 0,
          rssMb: d.rssMb ?? 0,
          uptimeSec: d.uptimeSec ?? 0,
          clients: d.clients ?? 1,
        });
      } catch {
        // 忽略格式异常
      }
    });
    es.addEventListener('collab', (ev) => {
      try {
        const d = JSON.parse((ev as MessageEvent).data) as {
          version?: number;
          updatedBy?: string;
          payload?: { banner?: string };
        };
        if (typeof d.version === 'number') setVersion(d.version);
        if (typeof d.payload?.banner === 'string') setBanner(d.payload.banner);
        pushFeed(
          'collab',
          `v${d.version ?? 0} by ${d.updatedBy ?? 'peer'} → ${d.payload?.banner ?? ''}`,
        );
      } catch {
        // 忽略
      }
    });
    es.addEventListener('upload', (ev) => {
      pushFeed('upload', String((ev as MessageEvent).data).slice(0, 120));
    });
    es.addEventListener('form', (ev) => {
      pushFeed('form', String((ev as MessageEvent).data).slice(0, 120));
    });
    es.addEventListener('mcp', (ev) => {
      pushFeed('mcp', String((ev as MessageEvent).data).slice(0, 120));
    });
    es.addEventListener('ai', (ev) => {
      pushFeed('ai', String((ev as MessageEvent).data).slice(0, 140));
    });
    return () => {
      es.close();
    };
  }, [apiBase, pushFeed]);

  const broadcastPatch = async () => {
    try {
      const res = await fetch(`${apiBase}/collab/${encodeURIComponent(roomId)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ actor, patch: { banner } }),
      });
      if (res.ok) {
        const data = (await res.json()) as { version: number };
        setVersion(data.version);
      }
    } catch {
      pushFeed('offline', '后端离线，当前更改仅保存在本页');
    }
  };

  return (
    <section className="ms-fullstack-hub">
      <div className="ms-fullstack-hub__head">
        <div>
          <h3 className="ms-browser-title">SSE 实时服务端遥测 & 多标签页协同房间</h3>
          <p className="ms-browser-sub">
            房间号 <code>{roomId}</code> · 当前版本号 v{version}（再开一个浏览器标签页即可实时同步）
          </p>
        </div>
        <span className="ms-uploader__status" data-online={connected ? '' : undefined}>
          {connected ? '● SSE 实时推流中' : '○ 等待连接 /api/ms/events'}
        </span>
      </div>

      <div className="ms-fullstack-hub__metrics">
        <div className="ms-fullstack-hub__metric">
          <span className="ms-fullstack-hub__label">Node 堆内存</span>
          <span className="ms-fullstack-hub__val">{metrics.heapUsedMb} MB</span>
        </div>
        <div className="ms-fullstack-hub__metric">
          <span className="ms-fullstack-hub__label">常驻内存 RSS</span>
          <span className="ms-fullstack-hub__val">{metrics.rssMb} MB</span>
        </div>
        <div className="ms-fullstack-hub__metric">
          <span className="ms-fullstack-hub__label">在线 SSE 客户端</span>
          <span className="ms-fullstack-hub__val">{metrics.clients}</span>
        </div>
        <div className="ms-fullstack-hub__metric">
          <span className="ms-fullstack-hub__label">服务运行时长</span>
          <span className="ms-fullstack-hub__val">{metrics.uptimeSec}s</span>
        </div>
      </div>

      <div className="ms-fullstack-hub__split">
        <div className="ms-fullstack-hub__box">
          <strong className="ms-uploader__name">多端协同广播公告</strong>
          <input
            type="text"
            className="ms-form-designer__input"
            value={actor}
            aria-label="操作者昵称"
            onChange={(e) => setActor(e.target.value)}
            placeholder="你的名称"
          />
          <input
            type="text"
            className="ms-form-designer__input"
            value={banner}
            aria-label="协同内容"
            onChange={(e) => setBanner(e.target.value)}
          />
          <button
            type="button"
            className="ms-uploader__btn ms-uploader__btn--primary"
            onClick={() => void broadcastPatch()}
          >
            提交版本更新并广播到全部标签页
          </button>
        </div>

        <div className="ms-fullstack-hub__box">
          <strong className="ms-uploader__name">实时事件总线（SSE Event Stream）</strong>
          <div className="ms-sse-feed">
            {feed.length === 0 ? (
              <span className="ms-browser-sub">等待服务端推送事件…</span>
            ) : (
              feed.map((item) => (
                <div key={item.id} className="ms-sse-feed__row">
                  <span className="ms-sse-feed__tag">[{item.event}]</span>
                  <span>{item.at}</span>
                  <span>{item.detail}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

interface ServerGridItem {
  id: string;
  service: string;
  region: string;
  status: string;
  p99Ms: number;
  qps: number;
  owner: string;
}

export interface ServerDataGridProps {
  apiBase?: string;
  pageSize?: number;
}

/** 对接 `@magic-scope/server` 十万级真实后端检索、排序与分页的高吞吐数据表。 */
export function ServerDataGrid({ apiBase = '/api/ms', pageSize = 15 }: ServerDataGridProps) {
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<'id' | 'p99Ms' | 'qps'>('p99Ms');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(0);
  const [meta, setMeta] = useState({ total: 0, filtered: 0, queryMs: 0 });
  const [rows, setRows] = useState<ServerGridItem[]>([]);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => {
      const qs = new URLSearchParams({
        q: query,
        sortKey,
        sortDir,
        offset: String(page * pageSize),
        limit: String(pageSize),
      });
      void fetch(`${apiBase}/grid/query?${qs.toString()}`, { signal: ctrl.signal })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error('offline'))))
        .then(
          (res: {
            total: number;
            filtered: number;
            elapsedMs?: number;
            queryMs?: number;
            rows: ServerGridItem[];
          }) => {
            setOffline(false);
            setMeta({
              total: res.total,
              filtered: res.filtered,
              queryMs: res.elapsedMs ?? res.queryMs ?? 0,
            });
            setRows(res.rows);
          },
        )
        .catch((err: unknown) => {
          if ((err as { name?: string })?.name !== 'AbortError') setOffline(true);
        });
    }, 140);
    return () => {
      window.clearTimeout(timer);
      ctrl.abort();
    };
  }, [apiBase, page, pageSize, query, sortDir, sortKey]);

  const toggleSort = (key: 'id' | 'p99Ms' | 'qps') => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(key);
      setSortDir('asc');
    }
    setPage(0);
  };

  return (
    <section className="ms-server-grid">
      <div className="ms-server-grid__bar">
        <div>
          <h3 className="ms-browser-title">十万级服务端真查询网格（ServerDataGrid）</h3>
          <p className="ms-browser-sub">
            {offline
              ? '后端离线：启动 @magic-scope/server 即可解锁十万行服务端过滤与排序'
              : `服务端总库 ${meta.total.toLocaleString()} 行 · 命中 ${meta.filtered.toLocaleString()} 行 · 服务端查询耗时 ${meta.queryMs} ms`}
          </p>
        </div>
        <div className="ms-uploader__actions">
          <input
            type="search"
            className="ms-form-designer__input"
            style={{ maxInlineSize: '16rem' }}
            value={query}
            placeholder="服务端全文过滤（如 上海 / 网关 / 降级）…"
            aria-label="服务端网格搜索"
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(0);
            }}
          />
          <a
            className="ms-uploader__btn"
            href={`${apiBase}/grid/export.csv?q=${encodeURIComponent(query)}`}
            download="magic-scope-grid-export.csv"
          >
            导出服务端 CSV
          </a>
        </div>
      </div>

      <div className="ms-server-grid__table-wrap">
        <table className="ms-server-grid__table">
          <thead>
            <tr>
              <th>
                <button
                  type="button"
                  className="ms-form-designer__btn"
                  onClick={() => toggleSort('id')}
                >
                  实例 ID {sortKey === 'id' ? (sortDir === 'asc' ? '▲' : '▼') : ''}
                </button>
              </th>
              <th>服务节点</th>
              <th>区域</th>
              <th>状态</th>
              <th>
                <button
                  type="button"
                  className="ms-form-designer__btn"
                  onClick={() => toggleSort('p99Ms')}
                >
                  P99 延迟 {sortKey === 'p99Ms' ? (sortDir === 'asc' ? '▲' : '▼') : ''}
                </button>
              </th>
              <th>
                <button
                  type="button"
                  className="ms-form-designer__btn"
                  onClick={() => toggleSort('qps')}
                >
                  吞吐 QPS {sortKey === 'qps' ? (sortDir === 'asc' ? '▲' : '▼') : ''}
                </button>
              </th>
              <th>负责人</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{r.id}</td>
                <td>{r.service}</td>
                <td>{r.region}</td>
                <td>{r.status}</td>
                <td>{r.p99Ms} ms</td>
                <td>{r.qps.toLocaleString()}</td>
                <td>{r.owner}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="ms-server-grid__pager">
        <span>
          第 {page + 1} 页 · 每页 {pageSize} 条
        </span>
        <div className="ms-uploader__actions">
          <button
            type="button"
            className="ms-uploader__btn"
            disabled={page === 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
          >
            上一页
          </button>
          <button
            type="button"
            className="ms-uploader__btn"
            disabled={(page + 1) * pageSize >= meta.filtered}
            onClick={() => setPage((p) => p + 1)}
          >
            下一页
          </button>
        </div>
      </div>
    </section>
  );
}

interface McpToolItem {
  name: string;
  description: string;
}

const DEFAULT_TOOL_ARGS: Record<string, Record<string, unknown>> = {
  compose_page_blueprint: {
    requirement: '需要支持十万级表格检索、大文件秒传与实时推送监控的极光运维台',
    framework: 'vue',
    themeFamily: 'arcane',
    scheme: 'dark',
  },
  derive_aurora_theme: {
    primary: '#0EA5E9',
    scheme: 'dark',
    name: 'aurora-ocean',
  },
  get_component_spec: {
    componentId: 'data-grid',
  },
  audit_ui_code: {
    code: '<div onClick={run} style={{ color: "#ff0055" }}>Click</div>',
    framework: 'react',
  },
  list_components: {
    framework: 'wc',
  },
  list_browser_capabilities: {
    query: 'opfs',
  },
  list_backend_endpoints: {},
};

export interface McpStudioConsoleProps {
  apiBase?: string;
}

/**
 * 独立 MCP 服务器在线调试台：
 * 实时通过 JSON-RPC 2.0 调用 `POST /api/ms/mcp`，一键测试 7 大 MCP 工具并复制外部 AI 客户端配置。
 */
export function McpStudioConsole({ apiBase = '/api/ms' }: McpStudioConsoleProps) {
  const [tools, setTools] = useState<McpToolItem[]>([]);
  const [selectedTool, setSelectedTool] = useState<string>('compose_page_blueprint');
  const [argsJson, setArgsJson] = useState<string>(() =>
    JSON.stringify(DEFAULT_TOOL_ARGS.compose_page_blueprint, null, 2),
  );
  const [rpcOutput, setRpcOutput] = useState<string>(
    '点击左侧任意 MCP 工具或「发送 JSON-RPC 调用」查看实时响应…',
  );
  const [busy, setBusy] = useState(false);
  const [copiedCfg, setCopiedCfg] = useState(false);

  useEffect(() => {
    void fetch(`${apiBase}/mcp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((json: { result?: { tools?: McpToolItem[] } } | null) => {
        const list = json?.result?.tools ?? [];
        if (list.length > 0) setTools(list);
      })
      .catch(() => {});
  }, [apiBase]);

  const callSelectedTool = async () => {
    setBusy(true);
    try {
      const parsedArgs = JSON.parse(argsJson) as Record<string, unknown>;
      const reqPayload = {
        jsonrpc: '2.0',
        id: Date.now(),
        method: 'tools/call',
        params: { name: selectedTool, arguments: parsedArgs },
      };
      const res = await fetch(`${apiBase}/mcp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reqPayload),
      });
      const json = await res.json();
      setRpcOutput(JSON.stringify(json, null, 2));
    } catch (err) {
      setRpcOutput(`调用失败：${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setBusy(false);
    }
  };

  const clientConfigSnippet = JSON.stringify(
    {
      mcpServers: {
        'magic-scope-stdio': {
          command: 'npx',
          args: ['-y', '@magic-scope/mcp'],
        },
        'magic-scope-http': {
          url: `${typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5179'}${apiBase}/mcp`,
        },
      },
    },
    null,
    2,
  );

  const copyConfig = async () => {
    try {
      await navigator.clipboard.writeText(clientConfigSnippet);
      setCopiedCfg(true);
      setTimeout(() => setCopiedCfg(false), 1400);
    } catch {
      // 忽略剪贴板权限拒绝
    }
  };

  return (
    <section className="ms-mcp-console">
      <div className="ms-fullstack-hub__head">
        <div>
          <h3 className="ms-browser-title">
            @magic-scope/mcp 独立 AI 协议服务台（JSON-RPC 2.0 · stdio & HTTP）
          </h3>
          <p className="ms-browser-sub">
            已注册 {tools.length || 7} 项 MCP 工具 · 3 项知识资源 · 2 项提示模板 —— 外部 AI
            编码工具无需 API Key 即可直接接入本套组件系统
          </p>
        </div>
        <div className="ms-uploader__actions">
          <button type="button" className="ms-uploader__btn" onClick={() => void copyConfig()}>
            {copiedCfg ? '已复制 MCP 接入配置 ✓' : '复制 MCP 客户端配置'}
          </button>
          <button
            type="button"
            className="ms-uploader__btn ms-uploader__btn--primary"
            disabled={busy}
            onClick={() => void callSelectedTool()}
          >
            {busy ? '调用中…' : `执行 ${selectedTool}`}
          </button>
        </div>
      </div>

      <div className="ms-mcp-console__grid">
        <div className="ms-mcp-console__tools">
          {(tools.length > 0
            ? tools
            : Object.keys(DEFAULT_TOOL_ARGS).map((n) => ({ name: n, description: 'MCP 工具' }))
          ).map((t) => (
            <button
              key={t.name}
              type="button"
              className="ms-mcp-console__tool-btn"
              data-active={selectedTool === t.name ? '' : undefined}
              onClick={() => {
                setSelectedTool(t.name);
                setArgsJson(JSON.stringify(DEFAULT_TOOL_ARGS[t.name] ?? {}, null, 2));
              }}
            >
              <span className="ms-mcp-console__tool-name">{t.name}</span>
              <span className="ms-mcp-console__tool-desc">{t.description}</span>
            </button>
          ))}
        </div>

        <div className="ms-fullstack-hub__box">
          <strong className="ms-uploader__name">参数 JSON (tools/call → arguments)</strong>
          <textarea
            className="ms-opfs__textarea"
            aria-label="MCP 工具入参 JSON"
            value={argsJson}
            onChange={(e) => setArgsJson(e.target.value)}
          />
          <strong className="ms-uploader__name">JSON-RPC 2.0 实时响应</strong>
          <pre className="ms-mcp-console__pre">{rpcOutput}</pre>
          <strong className="ms-uploader__name">外部 AI 编辑器接入配置（stdio / HTTP）</strong>
          <pre className="ms-mcp-console__pre">{clientConfigSnippet}</pre>
        </div>
      </div>
    </section>
  );
}

interface ComposedBlueprintResult {
  mode: 'llm' | 'local-mcp-blueprint';
  model?: string;
  usage?: { promptTokens: number; completionTokens: number; totalTokens: number };
  cumulativeTokens?: number;
  quotaExhausted?: boolean;
  errorCode?: string;
  notice?: string;
  llmCode?: string;
  blueprint?: {
    framework: string;
    recommendedPackages: string[];
    components: Array<{ id: string; name: string; layer: string; summary: string }>;
    backendEndpoints: string[];
    scaffold: string;
  };
}

interface AiAuditFinding {
  severity: 'error' | 'warning' | 'info';
  rule: string;
  message: string;
}

const BLUEPRINT_PRESETS = [
  '需要十万级表格检索、大文件分片秒传和实时 SSE 监控推送的运维控制台',
  '需要可视化表单设计器、日程排班和审批流看板的协同工作台',
  '需要蓝牙/USB 硬件诊断、OPFS 本地缓存和端侧图片转码的边缘工具箱',
] as const;

export interface IntentBlueprintStudioProps {
  apiBase?: string;
  /** 可选自定义结果渲染器（展示站注入三框架实时可交互预览画布，库本身保持零跨框架依赖）。 */
  renderCodePreview?: (ctx: {
    code: string;
    framework: 'react' | 'vue' | 'wc';
    auditScore: number | null;
  }) => ReactNode;
  /** 可选附加请求头（如管理员免限通行证头）。 */
  getRequestHeaders?: () => Record<string, string>;
  /** 可选自定义编排处理器（支持纯静态站点浏览器直连 BYOK 或本地零网络兜底）。 */
  composeHandler?: (req: { requirement: string; framework: 'react' | 'vue' | 'wc' }) => Promise<
    ComposedBlueprintResult & {
      auditScore?: number | null;
      auditFindings?: AiAuditFinding[];
    }
  >;
  /** 可选点击“配置我的 API Key”按钮回调。 */
  onConfigureKey?: () => void;
  /** 可选覆盖右上角状态提示文案。 */
  statusLabel?: string;
  /** 可选覆盖右上角在线绿点状态。 */
  statusOnline?: boolean;
}

/**
 * AI 时代「业务意图 → 多框架实时编排 + 实时预览 + 契约审计」工作台：
 * 默认支持访客自带 Key（BYOK）与纯本地零网络蓝图引擎，同步联动 `audit_ui_code` 审计。
 */
export function IntentBlueprintStudio({
  apiBase = '/api/ms',
  renderCodePreview,
  getRequestHeaders,
  composeHandler,
  onConfigureKey,
  statusLabel,
  statusOnline,
}: IntentBlueprintStudioProps) {
  const [requirement, setRequirement] = useState<string>(BLUEPRINT_PRESETS[0]);
  const [framework, setFramework] = useState<'react' | 'vue' | 'wc'>('react');
  const [result, setResult] = useState<ComposedBlueprintResult | null>(null);
  const [auditScore, setAuditScore] = useState<number | null>(null);
  const [auditFindings, setAuditFindings] = useState<AiAuditFinding[]>([]);
  const [providerInfo, setProviderInfo] = useState<{
    publicMode: 'byok-only' | 'shared-quota';
    configured: boolean;
    model: string | null;
    status: string;
    totalTokensUsed: number;
  }>({
    publicMode: 'byok-only',
    configured: false,
    model: null,
    status: 'byok_only',
    totalTokensUsed: 0,
  });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (statusLabel !== undefined) return;
    void fetch(`${apiBase}/health`)
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          data: {
            ai?: {
              publicMode?: 'byok-only' | 'shared-quota';
              configured?: boolean;
              model?: string | null;
              status?: string;
              totalTokensUsed?: number;
            };
          } | null,
        ) => {
          if (data?.ai) {
            setProviderInfo({
              publicMode: data.ai.publicMode ?? 'byok-only',
              configured: Boolean(data.ai.configured),
              model: data.ai.model ?? null,
              status: data.ai.status ?? 'byok_only',
              totalTokensUsed: data.ai.totalTokensUsed ?? 0,
            });
          }
        },
      )
      .catch(() => {});
  }, [apiBase, statusLabel]);

  const generate = async (reqText = requirement, fw = framework) => {
    setBusy(true);
    try {
      if (composeHandler) {
        const custom = await composeHandler({ requirement: reqText, framework: fw });
        setResult(custom);
        if (typeof custom.auditScore === 'number') setAuditScore(custom.auditScore);
        if (Array.isArray(custom.auditFindings)) setAuditFindings(custom.auditFindings);
        return;
      }

      const res = await fetch(`${apiBase}/ai/compose`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(getRequestHeaders?.() ?? {}) },
        body: JSON.stringify({ requirement: reqText, framework: fw, scheme: 'dark' }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as ComposedBlueprintResult;
      setResult(data);
      if (typeof data.cumulativeTokens === 'number') {
        setProviderInfo((prev) => ({
          ...prev,
          status: data.quotaExhausted
            ? 'quota_exhausted'
            : data.mode === 'llm'
              ? 'ok'
              : prev.status,
          totalTokensUsed: data.cumulativeTokens ?? prev.totalTokensUsed,
        }));
      }
      const code = data.llmCode || data.blueprint?.scaffold || '';
      if (code) {
        const auditRes = await fetch(`${apiBase}/mcp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            jsonrpc: '2.0',
            id: Date.now(),
            method: 'tools/call',
            params: { name: 'audit_ui_code', arguments: { code, framework: fw } },
          }),
        });
        if (auditRes.ok) {
          const auditJson = (await auditRes.json()) as {
            result?: { structuredContent?: { score?: number; findings?: AiAuditFinding[] } };
          };
          setAuditScore(auditJson.result?.structuredContent?.score ?? 100);
          setAuditFindings(auditJson.result?.structuredContent?.findings ?? []);
        }
      }
    } catch {
      // 后端离线时静默保留当前界面
    } finally {
      setBusy(false);
    }
  };

  const activeCode = result?.llmCode || result?.blueprint?.scaffold || '';
  const resolvedOnline =
    statusOnline !== undefined
      ? statusOnline
      : providerInfo.configured && providerInfo.status !== 'quota_exhausted';
  const resolvedStatusText =
    statusLabel ??
    (providerInfo.status === 'quota_exhausted'
      ? '⚠ 密钥额度已耗尽 · 已切本地 MCP'
      : providerInfo.configured
        ? `● 实时大模型已接通 (${providerInfo.model ?? 'LLM'}${
            providerInfo.totalTokensUsed > 0 ? ` · 累计 ${providerInfo.totalTokensUsed} tokens` : ''
          })`
        : providerInfo.publicMode === 'byok-only'
          ? '🔐 访客自带 Key / 本地零网络模式'
          : '○ 本地零 Key MCP 模式');

  return (
    <section className="ms-mcp-console">
      <div className="ms-fullstack-hub__head">
        <div>
          <h3 className="ms-browser-title">
            AI 意图 → 三框架页面蓝图实时编排台（Blueprint Studio）
          </h3>
          <p className="ms-browser-sub">
            描述业务目标，一键通过你的个人 API Key
            或本地零网络蓝图引擎编排组件树、实时交互预览并执行契约审计
          </p>
        </div>
        <div className="ms-uploader__actions">
          <span className="ms-uploader__status" data-online={resolvedOnline ? '' : undefined}>
            {resolvedStatusText}
          </span>
          {onConfigureKey && (
            <button type="button" className="ms-uploader__btn" onClick={onConfigureKey}>
              ⚙️ 配置我的 API Key
            </button>
          )}
        </div>
      </div>

      <div className="ms-fullstack-hub__head">
        <div className="ms-uploader__actions">
          {BLUEPRINT_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              className="ms-uploader__btn"
              onClick={() => {
                setRequirement(preset);
                void generate(preset, framework);
              }}
            >
              预设：{preset.slice(0, 14)}…
            </button>
          ))}
        </div>
        <div className="ms-uploader__actions">
          {(['react', 'vue', 'wc'] as const).map((fw) => (
            <button
              key={fw}
              type="button"
              className={`ms-form-designer__btn ${framework === fw ? 'ms-form-designer__btn--primary' : ''}`}
              onClick={() => {
                setFramework(fw);
                if (result) void generate(requirement, fw);
              }}
            >
              {fw === 'react' ? 'React' : fw === 'vue' ? 'Vue 3' : 'Web Components'}
            </button>
          ))}
          <button
            type="button"
            className="ms-uploader__btn ms-uploader__btn--primary"
            disabled={busy}
            onClick={() => void generate()}
          >
            {busy ? '推理编排中…' : '生成蓝图并审计'}
          </button>
        </div>
      </div>

      <textarea
        className="ms-opfs__textarea"
        aria-label="业务页面需求描述"
        value={requirement}
        onChange={(e) => setRequirement(e.target.value)}
      />

      {result?.notice && (
        <div className="ms-ai-notice ms-ai-notice--warn" role="alert">
          <span>{result.notice}</span>
        </div>
      )}

      {result?.mode === 'llm' && (
        <div className="ms-ai-notice ms-ai-notice--ok" role="status">
          <span>
            ✓ 已通过实时大模型（<code>{result.model}</code>）结合 MCP 组件目录生成定制代码
          </span>
          {result.usage && (
            <span className="ms-uploader__meta">
              本次消耗 {result.usage.totalTokens} tokens（输入 {result.usage.promptTokens} / 输出{' '}
              {result.usage.completionTokens}）
            </span>
          )}
        </div>
      )}

      {result?.blueprint && (
        <div className="ms-fullstack-hub__box">
          <div className="ms-fullstack-hub__head">
            <strong className="ms-uploader__name">
              当前引擎：
              {result.mode === 'llm' ? `实时大模型 (${result.model})` : '本地 MCP 蓝图引擎'} ·
              推荐安装 {result.blueprint.recommendedPackages.join(' + ')}
            </strong>
            {auditScore !== null && (
              <span className="ms-uploader__badge ms-uploader__badge--instant">
                MCP 静态审计得分 {auditScore}/100
              </span>
            )}
          </div>

          {auditFindings.length > 0 && (
            <div className="ms-ai-findings">
              {auditFindings.map((f) => (
                <div key={`${f.rule}-${f.message}`}>
                  [{f.severity.toUpperCase()}] {f.rule}: {f.message}
                </div>
              ))}
            </div>
          )}

          <div className="ms-hw-bridge__grid">
            {result.blueprint.components.map((comp) => (
              <div key={comp.id} className="ms-hw-bridge__card">
                <div className="ms-hw-bridge__name">
                  {comp.name} ({comp.layer})
                </div>
                <span className="ms-browser-sub">{comp.summary}</span>
              </div>
            ))}
          </div>
          {renderCodePreview ? (
            renderCodePreview({ code: activeCode, framework, auditScore })
          ) : (
            <pre className="ms-mcp-console__pre">{activeCode}</pre>
          )}
        </div>
      )}
    </section>
  );
}

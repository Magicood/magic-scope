import {
  executeMcpTool,
  MCP_PROMPTS,
  MCP_RESOURCES,
  MCP_TOOLS,
  readMcpResource,
  renderMcpPrompt,
} from './tools';

export const MCP_PROTOCOL_VERSION = '2024-11-05';
export const MCP_SERVER_INFO = {
  name: '@magic-scope/mcp',
  version: '0.1.0',
} as const;

export interface JsonRpcRequest {
  readonly jsonrpc: '2.0';
  readonly id?: string | number | null;
  readonly method: string;
  readonly params?: Record<string, unknown>;
}

export interface JsonRpcSuccess {
  readonly jsonrpc: '2.0';
  readonly id: string | number | null;
  readonly result: unknown;
}

export interface JsonRpcFailure {
  readonly jsonrpc: '2.0';
  readonly id: string | number | null;
  readonly error: {
    readonly code: number;
    readonly message: string;
    readonly data?: unknown;
  };
}

export type JsonRpcResponse = JsonRpcSuccess | JsonRpcFailure;

function ok(id: string | number | null, result: unknown): JsonRpcSuccess {
  return { jsonrpc: '2.0', id, result };
}

function fail(
  id: string | number | null,
  code: number,
  message: string,
  data?: unknown,
): JsonRpcFailure {
  return {
    jsonrpc: '2.0',
    id,
    error: data !== undefined ? { code, message, data } : { code, message },
  };
}

/**
 * 纯自研零依赖 Model Context Protocol (MCP) JSON-RPC 2.0 调度引擎。
 * 可同时挂接于 stdio CLI（供本地 AI 编辑器/代理直连）或 HTTP POST `/api/ms/mcp`（供远程 Agent 与浏览器控制台调用）。
 */
export function createMagicScopeMcpEngine() {
  async function dispatchSingle(msg: unknown): Promise<JsonRpcResponse | null> {
    if (!msg || typeof msg !== 'object') {
      return fail(null, -32600, 'Invalid Request');
    }
    const req = msg as Partial<JsonRpcRequest>;
    const id = req.id === undefined ? undefined : req.id;

    if (req.jsonrpc !== '2.0' || typeof req.method !== 'string') {
      return fail(id ?? null, -32600, 'Invalid JSON-RPC 2.0 request');
    }

    // Notifications (no id) do not emit a JSON-RPC response
    if (id === undefined && req.method.startsWith('notifications/')) {
      return null;
    }

    const reqId = id ?? null;
    const params = (req.params && typeof req.params === 'object' ? req.params : {}) as Record<
      string,
      unknown
    >;

    try {
      switch (req.method) {
        case 'initialize':
          return ok(reqId, {
            protocolVersion:
              typeof params.protocolVersion === 'string'
                ? params.protocolVersion
                : MCP_PROTOCOL_VERSION,
            capabilities: {
              tools: { listChanged: false },
              resources: { subscribe: false, listChanged: false },
              prompts: { listChanged: false },
            },
            serverInfo: MCP_SERVER_INFO,
          });

        case 'ping':
          return ok(reqId, {});

        case 'tools/list':
          return ok(reqId, { tools: MCP_TOOLS });

        case 'tools/call': {
          const toolName = String(params.name ?? '');
          const toolArgs =
            params.arguments && typeof params.arguments === 'object'
              ? (params.arguments as Record<string, unknown>)
              : {};
          const res = executeMcpTool(toolName, toolArgs);
          if (!res.ok) {
            return ok(reqId, {
              isError: true,
              content: [{ type: 'text', text: res.error }],
            });
          }
          return ok(reqId, {
            content: [{ type: 'text', text: JSON.stringify(res.data, null, 2) }],
            structuredContent: res.data,
          });
        }

        case 'resources/list':
          return ok(reqId, { resources: MCP_RESOURCES });

        case 'resources/read': {
          const uri = String(params.uri ?? '');
          const doc = readMcpResource(uri);
          if (!doc) {
            return fail(reqId, -32602, `未找到资源: ${uri}`);
          }
          return ok(reqId, {
            contents: [{ uri, mimeType: doc.mimeType, text: doc.text }],
          });
        }

        case 'prompts/list':
          return ok(reqId, { prompts: MCP_PROMPTS });

        case 'prompts/get': {
          const promptName = String(params.name ?? '');
          const rawArgs =
            params.arguments && typeof params.arguments === 'object'
              ? (params.arguments as Record<string, string>)
              : {};
          const rendered = renderMcpPrompt(promptName, rawArgs);
          if (!rendered) {
            return fail(reqId, -32602, `未找到提示模板: ${promptName}`);
          }
          return ok(reqId, rendered);
        }

        default:
          return fail(reqId, -32601, `Method not found: ${req.method}`);
      }
    } catch (err) {
      return fail(reqId, -32603, err instanceof Error ? err.message : 'Internal error');
    }
  }

  async function handlePayload(
    payload: unknown,
  ): Promise<JsonRpcResponse | JsonRpcResponse[] | null> {
    if (Array.isArray(payload)) {
      const results = await Promise.all(payload.map((item) => dispatchSingle(item)));
      const nonNull = results.filter((r): r is JsonRpcResponse => r !== null);
      return nonNull.length > 0 ? nonNull : null;
    }
    return dispatchSingle(payload);
  }

  return {
    serverInfo: MCP_SERVER_INFO,
    protocolVersion: MCP_PROTOCOL_VERSION,
    handlePayload,
    listTools: () => MCP_TOOLS,
    listResources: () => MCP_RESOURCES,
    listPrompts: () => MCP_PROMPTS,
  };
}

import type { ServerResponse } from 'node:http';
import os from 'node:os';

/**
 * 纯原生 HTTP Server-Sent Events (SSE) 实时广播中心：
 * 零 WebSocket 第三方依赖，天然穿透各类反向代理，内置心跳、并发连接数保护与服务端实时遥测流。
 */

export interface SseClient {
  readonly id: string;
  readonly res: ServerResponse;
}

export interface SseHub {
  attach(res: ServerResponse): SseClient | null;
  broadcast(event: string, payload: unknown): void;
  getClientCount(): number;
  getMaxClients(): number;
  closeAll(): void;
}

export function createSseHub(options?: {
  telemetryIntervalMs?: number | undefined;
  maxClients?: number | undefined;
}): SseHub {
  const clients = new Map<string, SseClient>();
  const maxClients = Math.max(1, options?.maxClients ?? 200);
  let seq = 1;
  let timer: ReturnType<typeof setInterval> | null = null;

  const writeFrame = (res: ServerResponse, event: string, payload: unknown) => {
    try {
      const data = JSON.stringify(payload);
      res.write(`event: ${event}\ndata: ${data}\n\n`);
    } catch {
      // 客户端已断开
    }
  };

  const broadcast = (event: string, payload: unknown) => {
    for (const [id, client] of clients) {
      if (client.res.writableEnded || client.res.destroyed) {
        clients.delete(id);
        continue;
      }
      writeFrame(client.res, event, payload);
    }
  };

  const intervalMs = options?.telemetryIntervalMs ?? 2000;
  if (intervalMs > 0) {
    timer = setInterval(() => {
      if (clients.size === 0) return;
      const mem = process.memoryUsage();
      broadcast('telemetry', {
        timestamp: Date.now(),
        uptimeSec: Math.round(process.uptime()),
        heapUsedMb: Math.round((mem.heapUsed / 1048576) * 10) / 10,
        rssMb: Math.round((mem.rss / 1048576) * 10) / 10,
        loadAvg1m: Math.round((os.loadavg()[0] ?? 0) * 100) / 100,
        cpuCount: os.cpus().length,
        connectedClients: clients.size,
      });
    }, intervalMs);
    timer.unref();
  }

  return {
    attach(res) {
      if (clients.size >= maxClients) {
        return null;
      }
      const id = `sse-${seq++}`;
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      });
      const client: SseClient = { id, res };
      clients.set(id, client);
      writeFrame(res, 'connected', {
        clientId: id,
        connectedClients: clients.size,
        serverTime: Date.now(),
      });
      res.on('close', () => {
        clients.delete(id);
      });
      return client;
    },
    broadcast,
    getClientCount: () => clients.size,
    getMaxClients: () => maxClients,
    closeAll() {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
      for (const client of clients.values()) {
        try {
          client.res.end();
        } catch {
          // ignore
        }
      }
      clients.clear();
    },
  };
}

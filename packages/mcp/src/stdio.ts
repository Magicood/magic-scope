import type { Readable, Writable } from 'node:stream';
import { createMagicScopeMcpEngine } from './protocol';

/**
 * 启动基于标准输入输出（stdio）的 MCP 服务器，采用换行分隔 JSON-RPC 2.0 帧协议。
 * 诊断信息仅写入 stderr，确保 stdout 保持纯净的协议报文流。
 */
export function startStdioMcpServer(
  input: Readable = process.stdin,
  output: Writable = process.stdout,
) {
  const engine = createMagicScopeMcpEngine();
  let buffer = '';

  const onData = async (chunk: Buffer | string) => {
    buffer += typeof chunk === 'string' ? chunk : chunk.toString('utf8');
    let nlIdx = buffer.indexOf('\n');
    while (nlIdx !== -1) {
      const line = buffer.slice(0, nlIdx).trim();
      buffer = buffer.slice(nlIdx + 1);
      nlIdx = buffer.indexOf('\n');
      if (!line) continue;
      try {
        const parsed = JSON.parse(line);
        const reply = await engine.handlePayload(parsed);
        if (reply !== null) {
          output.write(`${JSON.stringify(reply)}\n`);
        }
      } catch {
        output.write(
          `${JSON.stringify({
            jsonrpc: '2.0',
            id: null,
            error: { code: -32700, message: 'Parse error' },
          })}\n`,
        );
      }
    }
  };

  input.on('data', (chunk) => {
    void onData(chunk);
  });

  return {
    engine,
    stop() {
      input.removeAllListeners('data');
    },
  };
}

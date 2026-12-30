import { runLocalCli } from './localCli';
import { startStdioMcpServer } from './stdio';

if (!runLocalCli(process.argv.slice(2))) {
  startStdioMcpServer(process.stdin, process.stdout);
  process.stderr.write('[magic-scope/mcp] stdio MCP server ready (JSON-RPC 2.0)\n');
}

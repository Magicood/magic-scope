import { startStdioMcpServer } from './stdio';

startStdioMcpServer(process.stdin, process.stdout);
process.stderr.write('[magic-scope/mcp] stdio MCP server ready (JSON-RPC 2.0)\n');

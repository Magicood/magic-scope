import { PassThrough } from 'node:stream';
import { describe, expect, it } from 'vitest';
import {
  createMagicScopeMcpEngine,
  generateEjectComponentSource,
  generateLocalThemeFile,
  startStdioMcpServer,
} from './index';

describe('@magic-scope/mcp 独立 MCP 服务端协议与工具测试', () => {
  it('完成 initialize / tools/list / resources/list / prompts/list 握手流程', async () => {
    const engine = createMagicScopeMcpEngine();
    const init = (await engine.handlePayload({
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: { protocolVersion: '2024-11-05' },
    })) as { result: { serverInfo: { name: string } } };
    expect(init.result.serverInfo.name).toBe('@magic-scope/mcp');

    const notif = await engine.handlePayload({
      jsonrpc: '2.0',
      method: 'notifications/initialized',
    });
    expect(notif).toBeNull();

    const tools = (await engine.handlePayload({
      jsonrpc: '2.0',
      id: 2,
      method: 'tools/list',
    })) as { result: { tools: Array<{ name: string }> } };
    expect(tools.result.tools.length).toBe(7);

    const resources = (await engine.handlePayload({
      jsonrpc: '2.0',
      id: 3,
      method: 'resources/list',
    })) as { result: { resources: Array<{ uri: string }> } };
    expect(resources.result.resources.length).toBe(3);

    const prompts = (await engine.handlePayload({
      jsonrpc: '2.0',
      id: 4,
      method: 'prompts/list',
    })) as { result: { prompts: Array<{ name: string }> } };
    expect(prompts.result.prompts.length).toBe(2);
  });

  it('调用 compose_page_blueprint / derive_aurora_theme / audit_ui_code / get_component_spec', async () => {
    const engine = createMagicScopeMcpEngine();

    const bp = (await engine.handlePayload({
      jsonrpc: '2.0',
      id: 10,
      method: 'tools/call',
      params: {
        name: 'compose_page_blueprint',
        arguments: {
          requirement: '需要支持十万级表格检索、大文件分片秒传与实时监控推送的运维工作台',
          framework: 'react',
        },
      },
    })) as {
      result: { structuredContent: { recommendedPackages: string[]; scaffold: string } };
    };
    expect(bp.result.structuredContent.recommendedPackages).toContain('@magic-scope/server');
    expect(bp.result.structuredContent.scaffold).toContain('GeneratedWorkspace');

    const theme = (await engine.handlePayload({
      jsonrpc: '2.0',
      id: 11,
      method: 'tools/call',
      params: {
        name: 'derive_aurora_theme',
        arguments: { primary: '#0EA5E9', scheme: 'dark', name: 'ocean-custom' },
      },
    })) as { result: { structuredContent: { css: string; name: string } } };
    expect(theme.result.structuredContent.name).toBe('ocean-custom');
    expect(theme.result.structuredContent.css).toContain('--ms-color-primary');

    const audit = (await engine.handlePayload({
      jsonrpc: '2.0',
      id: 12,
      method: 'tools/call',
      params: {
        name: 'audit_ui_code',
        arguments: {
          code: '.btn:hover { color: #ff0000; }',
          framework: 'css',
        },
      },
    })) as { result: { structuredContent: { passed: boolean; findings: unknown[] } } };
    expect(audit.result.structuredContent.passed).toBe(false);
    expect(audit.result.structuredContent.findings.length).toBeGreaterThanOrEqual(2);

    const spec = (await engine.handlePayload({
      jsonrpc: '2.0',
      id: 13,
      method: 'tools/call',
      params: {
        name: 'get_component_spec',
        arguments: { componentId: 'data-grid' },
      },
    })) as {
      result: { structuredContent: { snippets: { react: string; vue: string; wc: string } } };
    };
    expect(spec.result.structuredContent.snippets.vue).toContain('@magic-scope/vue');
    expect(spec.result.structuredContent.snippets.wc).toContain('<ms-data-grid>');
  });

  it('stdio 传输层正确解析换行分隔 JSON-RPC 请求并输出响应', async () => {
    const input = new PassThrough();
    const output = new PassThrough();
    const srv = startStdioMcpServer(input, output);

    const received = new Promise<string>((resolve) => {
      output.once('data', (chunk: Buffer) => resolve(chunk.toString('utf8')));
    });

    input.write(`${JSON.stringify({ jsonrpc: '2.0', id: 99, method: 'ping' })}\n`);
    const line = await received;
    const parsed = JSON.parse(line.trim()) as { id: number; result: Record<string, never> };
    expect(parsed.id).toBe(99);
    expect(parsed.result).toEqual({});
    srv.stop();
  });

  it('本地定制脚手架：generateLocalThemeFile 与 generateEjectComponentSource 支持三框架源码生成', () => {
    const theme = generateLocalThemeFile({ brand: '#0F766E', radiusMd: '10px' });
    expect(theme.css).toContain('@layer ms.overrides');
    expect(theme.css).toContain('--ms-radius-md: 10px');
    expect(theme.providerSnippet).toContain('componentDefaults');

    const reactEject = generateEjectComponentSource('EnterpriseForm', 'react');
    expect(reactEject.filename).toBe('LocalEnterpriseForm.tsx');
    expect(reactEject.content).toContain('@magic-scope/react/scenarios');

    const vueEject = generateEjectComponentSource('Button', 'vue');
    expect(vueEject.filename).toBe('LocalButton.ts');
    expect(vueEject.content).toContain('useComponentConfig');

    const wcEject = generateEjectComponentSource('EnterpriseTable', 'wc');
    expect(wcEject.filename).toBe('local-enterprise-table.ts');
    expect(wcEject.content).toContain('ms-enterprise-table');
  });
});

import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { createMagicScopeHandler, loadLocalEnvFile } from '../../packages/server/dist/index.js';

/** 挂载 @magic-scope/server + @magic-scope/mcp 到开发服务器 /api/ms/*，零 CORS、开箱即用。 */
function magicScopeCompanionBackend(): Plugin {
  return {
    name: 'magic-scope-companion-backend',
    configureServer(server) {
      // 仅在 Node 服务端读取 gitignore 的 .env.local，密钥绝不下发或打包进前端产物
      loadLocalEnvFile(fileURLToPath(new URL('../../.env.local', import.meta.url)));
      const backend = createMagicScopeHandler({
        prefix: '/api/ms',
        gridTotalRows: 100_000,
        telemetryIntervalMs: 2500,
        dataDir: fileURLToPath(new URL('../../.magic-scope-data', import.meta.url)),
      });
      server.middlewares.use((req, res, next) => {
        backend.handle(req, res, next);
      });
      server.httpServer?.once('close', () => {
        backend.close();
      });
    },
  };
}

// 多框架组件展示站(React + Vue 3 + Web Components + 全栈后端 & MCP 实时实验室)。
export default defineConfig({
  plugins: [react(), magicScopeCompanionBackend()],
  resolve: {
    alias: [
      // 启用 Vue 3 浏览器内模板编译能力，使 AI 生成的 Vue 3 SFC `<template>` 可直接实时渲染预览
      {
        find: /^vue$/,
        replacement: 'vue/dist/vue.esm-bundler.js',
      },
      {
        find: '@magic-scope/tokens/themes',
        replacement: fileURLToPath(
          new URL('../../packages/tokens/src/themes/index.ts', import.meta.url),
        ),
      },
      {
        find: '@magic-scope/tokens',
        replacement: fileURLToPath(new URL('../../packages/tokens/src/index.ts', import.meta.url)),
      },
      {
        find: '@magic-scope/icons/react',
        replacement: fileURLToPath(new URL('../../packages/icons/src/react.tsx', import.meta.url)),
      },
      {
        find: '@magic-scope/icons/vue',
        replacement: fileURLToPath(new URL('../../packages/icons/src/vue.ts', import.meta.url)),
      },
      {
        find: '@magic-scope/icons/wc',
        replacement: fileURLToPath(new URL('../../packages/icons/src/wc.ts', import.meta.url)),
      },
      {
        find: '@magic-scope/icons',
        replacement: fileURLToPath(new URL('../../packages/icons/src/index.ts', import.meta.url)),
      },
      {
        find: '@magic-scope/core',
        replacement: fileURLToPath(new URL('../../packages/core/src/index.ts', import.meta.url)),
      },
      {
        find: '@magic-scope/browser',
        replacement: fileURLToPath(new URL('../../packages/browser/src/index.ts', import.meta.url)),
      },
      {
        find: '@magic-scope/styles',
        replacement: fileURLToPath(
          new URL('../../packages/styles/src/styles.css', import.meta.url),
        ),
      },
      {
        find: '@magic-scope/react/browser',
        replacement: fileURLToPath(
          new URL('../../packages/react/src/browser/index.ts', import.meta.url),
        ),
      },
      {
        find: '@magic-scope/react/scenarios',
        replacement: fileURLToPath(
          new URL('../../packages/react/src/scenarios/index.ts', import.meta.url),
        ),
      },
      {
        find: '@magic-scope/react',
        replacement: fileURLToPath(new URL('../../packages/react/src/index.ts', import.meta.url)),
      },
      {
        find: '@magic-scope/vue',
        replacement: fileURLToPath(new URL('../../packages/vue/src/index.ts', import.meta.url)),
      },
      {
        find: '@magic-scope/wc',
        replacement: fileURLToPath(new URL('../../packages/wc/src/index.ts', import.meta.url)),
      },
    ],
  },
  build: {
    sourcemap: false,
    rollupOptions: {
      output: {
        banner: '/*! @magic-scope · Copyright (c) Magicood */',
      },
    },
  },
  server: { open: false },
});

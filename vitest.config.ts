import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      {
        find: '@magic-scope/tokens/themes',
        replacement: fileURLToPath(
          new URL('./packages/tokens/src/themes/index.ts', import.meta.url),
        ),
      },
      {
        find: '@magic-scope/tokens',
        replacement: fileURLToPath(new URL('./packages/tokens/src/index.ts', import.meta.url)),
      },
      {
        find: '@magic-scope/icons/react',
        replacement: fileURLToPath(new URL('./packages/icons/src/react.tsx', import.meta.url)),
      },
      {
        find: '@magic-scope/icons/vue',
        replacement: fileURLToPath(new URL('./packages/icons/src/vue.ts', import.meta.url)),
      },
      {
        find: '@magic-scope/icons/wc',
        replacement: fileURLToPath(new URL('./packages/icons/src/wc.ts', import.meta.url)),
      },
      {
        find: '@magic-scope/icons',
        replacement: fileURLToPath(new URL('./packages/icons/src/index.ts', import.meta.url)),
      },
      {
        find: '@magic-scope/core',
        replacement: fileURLToPath(new URL('./packages/core/src/index.ts', import.meta.url)),
      },
      {
        find: '@magic-scope/browser',
        replacement: fileURLToPath(new URL('./packages/browser/src/index.ts', import.meta.url)),
      },
      {
        find: '@magic-scope/styles',
        replacement: fileURLToPath(new URL('./packages/styles/src/styles.css', import.meta.url)),
      },
      {
        find: '@magic-scope/react/browser',
        replacement: fileURLToPath(
          new URL('./packages/react/src/browser/index.ts', import.meta.url),
        ),
      },
      {
        find: '@magic-scope/react/scenarios',
        replacement: fileURLToPath(
          new URL('./packages/react/src/scenarios/index.ts', import.meta.url),
        ),
      },
      {
        find: '@magic-scope/react/styles.css',
        replacement: fileURLToPath(new URL('./packages/react/src/styles.css', import.meta.url)),
      },
      {
        find: '@magic-scope/react',
        replacement: fileURLToPath(new URL('./packages/react/src/index.ts', import.meta.url)),
      },
      {
        find: '@magic-scope/vue/styles.css',
        replacement: fileURLToPath(new URL('./packages/styles/src/styles.css', import.meta.url)),
      },
      {
        find: '@magic-scope/vue',
        replacement: fileURLToPath(new URL('./packages/vue/src/index.ts', import.meta.url)),
      },
      {
        find: '@magic-scope/wc/styles.css',
        replacement: fileURLToPath(new URL('./packages/styles/src/styles.css', import.meta.url)),
      },
      {
        find: '@magic-scope/wc',
        replacement: fileURLToPath(new URL('./packages/wc/src/index.ts', import.meta.url)),
      },
    ],
  },
  test: {
    globals: true,
    setupFiles: ['./vitest.setup.ts'],
    exclude: [...configDefaults.exclude],
  },
});

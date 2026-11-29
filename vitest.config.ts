import { defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config.ts';

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      restoreMocks: true,
      unstubGlobals: true,
      projects: [
        {
          extends: true,
          test: {
            name: 'app',
            environment: 'jsdom',
            setupFiles: ['./src/test/setup.ts'],
            include: ['src/**/*.test.{ts,tsx}'],
          },
        },
        {
          // Server side, plain Node (no DOM): the ETL (data/etls), the shared data layer
          // (data/layer) and the read API (server/).
          extends: true,
          test: {
            name: 'node',
            environment: 'node',
            include: ['data/**/*.test.mjs', 'server/**/*.test.mjs'],
          },
        },
      ],
      coverage: {
        provider: 'v8',
        include: ['src/**/*.{ts,tsx}'],
        exclude: [
          'src/**/*.test.{ts,tsx}',
          'src/test/**',
          'src/main.tsx',
          'src/**/index.ts',
          'src/vite-env.d.ts',
        ],
        reporter: ['text-summary', 'text', 'html', 'lcov'],
        thresholds: {
          lines: 85,
          functions: 85,
          branches: 80,
          statements: 85,
          'src/domain/**': { lines: 90, functions: 90, branches: 90, statements: 90 },
        },
      },
    },
  }),
);

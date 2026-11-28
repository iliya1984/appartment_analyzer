import { defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config.ts';

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      restoreMocks: true,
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
          // The Excel → database ETL (data/etls): plain Node, no DOM.
          extends: true,
          test: { name: 'etl', environment: 'node', include: ['data/etls/**/*.test.mjs'] },
        },
      ],
      coverage: {
        provider: 'v8',
        include: ['src/**/*.{ts,tsx}'],
        exclude: [
          'src/**/*.test.{ts,tsx}',
          'src/test/**',
          'src/main.tsx',
          'src/data/apartments.data.ts',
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

import { defineConfig, devices } from '@playwright/test';

// Its own port, so a `vite preview` left on 4173 (which has no API) is never reused by mistake.
const PORT = 4180;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: 'he-IL',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  // The real site server (server/index.mjs): the build plus the read API. The API reads the
  // in-memory adapter, loaded at start-up from the frozen workbook through the ETL, so the e2e
  // run needs no MySQL and always sees the same data.
  webServer: {
    command: 'npm run build && npm run serve',
    url: `http://localhost:${PORT}/api/health`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    env: {
      API_PORT: String(PORT),
      API_SOURCE: 'memory',
      API_SEED_WORKBOOK: 'fixtures/Almogim_Prices_rev1.xlsx',
      // The frozen copy of config/preferred-views.json, so editing the live file never breaks e2e.
      API_PREFERRED_VIEWS: 'fixtures/preferred-views.json',
    },
  },
});

import { defineConfig } from '@playwright/test'
const baseURL = 'http://127.0.0.1:3245'
export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  timeout: 45000,
  workers: 2,
  reporter: 'list',
  use: { baseURL, trace: 'retain-on-failure', viewport: { width: 1366, height: 820 } },
  webServer: { command: 'pnpm start --hostname 127.0.0.1 --port 3245', url: baseURL, timeout: 60000 },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
})

import { defineConfig, devices } from '@playwright/test';

const isCI = !!process.env['CI'];

export default defineConfig({
  testDir: 'projects/e2e/tests',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  // Each test renders a map without a GPU, which takes a lot of CPU.
  workers: 2,
  reporter: isCI ? [['list'], ['html', { open: 'never' }]] : 'list',
  // Not always on: recording the map slows the tests down so much that they time out.
  use: { trace: 'on-first-retry' },
  projects: [
    {
      name: 'components',
      testIgnore: 'demo.spec.ts',
      use: { ...devices['Desktop Chrome'], baseURL: 'http://localhost:4300' },
    },
    {
      name: 'demo',
      testMatch: 'demo.spec.ts',
      use: { ...devices['Desktop Chrome'], baseURL: 'http://localhost:4200' },
    },
  ],
  webServer: [
    {
      command: 'pnpm exec ng serve e2e --watch=false --live-reload=false',
      url: 'http://localhost:4300',
      reuseExistingServer: !isCI,
      timeout: 180_000,
    },
    {
      command:
        'pnpm exec ng serve demo --configuration production --watch=false --live-reload=false',
      url: 'http://localhost:4200',
      reuseExistingServer: !isCI,
      timeout: 180_000,
    },
  ],
});

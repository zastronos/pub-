import { defineConfig, devices } from '@playwright/test';

const address = 'http://localhost:4173/pub-/';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: address, trace: 'on-first-retry' },
  projects: [
    // Everyone uses an iPhone, so Safari's engine is the one that matters most.
    { name: 'iphone', use: devices['iPhone 14'] },
    // The whole of Chrome. Playwright's usual cut-down version cannot show notifications.
    { name: 'chromium', use: { ...devices['Desktop Chrome'], channel: 'chromium' } },
  ],
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: address,
    // A server left running could be a build that points at the live database.
    reuseExistingServer: false,
  },
});

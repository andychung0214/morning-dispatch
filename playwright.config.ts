import { defineConfig } from '@playwright/test';

const local = 'http://127.0.0.1:4174/morning-dispatch/';
const baseURL = process.env['GAME_URL'] ?? local;
export default defineConfig({
  testDir: './e2e',
  workers: 1,
  retries: 0,
  timeout: 60000,
  use: {
    baseURL,
    channel: 'chromium',
    viewport: { width: 1280, height: 720 },
    launchOptions: { args: ['--enable-unsafe-swiftshader'] },
    screenshot: 'only-on-failure',
  },
  webServer: baseURL===local ? { command:'node tests/serve.cjs', url:local, reuseExistingServer:false } : undefined
});

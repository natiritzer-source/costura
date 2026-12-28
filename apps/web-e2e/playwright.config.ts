import { defineConfig } from '@playwright/test'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// E2E_PORT lets groups of files run at once, each with its own server and data.
const port = Number(process.env.E2E_PORT ?? 4373)
// Each run starts with an empty fabric inventory, never your real data.
const dataDir = mkdtempSync(path.join(tmpdir(), 'costura-e2e-'))

export default defineConfig({
  testDir: './tests',
  outputDir: `../../test-results/${port}`,
  // Tests share one server and one data folder: run them in order.
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: 'list',
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    trace: 'retain-on-failure',
    launchOptions: {
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    },
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1280, height: 900 } } },
  ],
  webServer: {
    // Nx builds the web app first; the real production server serves it.
    command: 'node apps/server/src/main.ts',
    env: { PORT: String(port), HOST: '127.0.0.1', DATA_DIR: dataDir },
    cwd: fileURLToPath(new URL('../..', import.meta.url)),
    url: `http://127.0.0.1:${port}/healthz`,
    reuseExistingServer: false,
  },
})

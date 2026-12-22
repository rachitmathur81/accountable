import { availableParallelism, totalmem } from 'node:os'
import { defineConfig } from '@playwright/test'

// Each worker runs a browser and two servers, so allow four cores and 6 GB for each.
const workers = Math.max(1, Math.min(4, Math.floor(availableParallelism() / 4), Math.floor(totalmem() / (6 * 2 ** 30))))

export default defineConfig({
  testDir: 'e2e',
  globalSetup: './e2e/setup.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  workers,
  reporter: 'list',
  use: {
    channel: 'chrome',
    viewport: { width: 1440, height: 900 },
    screenshot: 'only-on-failure',
    // Recording a trace slows every test. To get one: npx playwright test --trace on
  },
})

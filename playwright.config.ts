import { defineConfig } from '@playwright/test'

// The @visual screenshots run only when asked for with --grep @visual; a config-level grepInvert would
// otherwise filter them out even then.
const visualRun = process.argv.some((arg) => arg.includes('@visual'))

// One worker: there is one GPU and 8 GB of memory, and parallel browsers would distort the frame-time test.
export default defineConfig({
  testDir: 'e2e',
  workers: 1,
  fullyParallel: false,
  grepInvert: visualRun ? undefined : /@visual/,
  snapshotPathTemplate: 'e2e/baselines/{arg}-{projectName}{ext}',
  expect: {
    toHaveScreenshot: { maxDiffPixelRatio: 0.001, threshold: 0.1, animations: 'disabled' },
  },
  use: {
    baseURL: 'http://localhost:3000',
    channel: 'chromium',
    launchOptions: { args: ['--enable-gpu'] },
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    {
      name: 'phone',
      use: { viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 },
    },
  ],
  webServer: { command: 'npm run dev', port: 3000, reuseExistingServer: true },
})

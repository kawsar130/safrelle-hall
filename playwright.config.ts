import { defineConfig } from '@playwright/test'

// The @visual screenshot comparison and the @look pictures run only when the command line names their tag
// (--grep @visual, --grep @look); a config-level grepInvert would otherwise filter them out even then.
const leftOut = ['@visual', '@look'].filter((tag) => !process.argv.some((arg) => arg.includes(tag)))

// One worker: there is one GPU and 8 GB of memory, and parallel browsers would distort the frame-time test.
export default defineConfig({
  testDir: 'e2e',
  workers: 1,
  fullyParallel: false,
  grepInvert: leftOut.map((tag) => new RegExp(tag)),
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

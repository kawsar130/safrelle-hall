import { expect, test } from '@playwright/test'

// Screenshots and frame times mean nothing on a software renderer, so every run checks for a real GPU first.
test('renders on a hardware GPU', async ({ page }) => {
  await page.goto('/?test=1')
  await page.locator('canvas[data-rendered="true"]').waitFor()
  const renderer = await page.evaluate(() => (window as any).__stage.stats().renderer as string)
  test.info().annotations.push({ type: 'renderer', description: renderer })
  expect(renderer).not.toBe('')
  expect(renderer).not.toMatch(/swiftshader|llvmpipe|software/i)
})

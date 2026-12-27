import { expect, test } from '@playwright/test'
import { openStage } from './helpers'

// Regression screenshots in test mode, on this Mac's GPU. Run with --grep @visual.
// The same five views are kept of two bottles: the stand-in (`model=standin`), which is the fallback when the
// model cannot load, and the real bottle, which the stage shows without that option.
for (const variant of ['early-harvest', 'late-harvest']) {
  test(`inspection stand-in, ${variant} @visual`, async ({ page }) => {
    await openStage(page, `model=standin&variant=${variant}`)
    await expect(page).toHaveScreenshot(`inspection-standin-${variant}.png`)
  })
}

// Other views of the early-harvest bottle: turned to the side, to the back, and the closer view.
const views = [
  { name: 'side', query: 'yaw=90' },
  { name: 'back', query: 'yaw=180' },
  { name: 'closer', query: 'zoom=1' },
]
for (const view of views) {
  test(`inspection stand-in, ${view.name} view @visual`, async ({ page }) => {
    await openStage(page, `model=standin&variant=early-harvest&${view.query}`)
    await expect(page).toHaveScreenshot(`inspection-standin-${view.name}.png`)
  })
}

// The real bottle. The stand-in takes its place if the model fails to load, so each test checks which one is
// shown first: a stand-in picture must never be saved under a real bottle's name.
for (const variant of ['early-harvest', 'late-harvest']) {
  test(`inspection real, ${variant} @visual`, async ({ page }) => {
    await openStage(page, `variant=${variant}`)
    expect(await page.evaluate(() => window.__stage!.stats().source)).toBe('model')
    await expect(page).toHaveScreenshot(`inspection-real-${variant}.png`)
  })
}

for (const view of views) {
  test(`inspection real, ${view.name} @visual`, async ({ page }) => {
    await openStage(page, `variant=early-harvest&${view.query}`)
    expect(await page.evaluate(() => window.__stage!.stats().source)).toBe('model')
    await expect(page).toHaveScreenshot(`inspection-real-${view.name}.png`)
  })
}

// Not a comparison: saves both tone mappers side by side. The owner chose Neutral; `?tone=agx` still shows AgX.
test('saves tone previews @visual', async ({ page }, testInfo) => {
  for (const tone of ['agx', 'neutral']) {
    await openStage(page, `tone=${tone}`)
    await page.screenshot({ path: `test-results/provisional/tone-${tone}-${testInfo.project.name}.png` })
  }
})

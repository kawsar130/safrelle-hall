import { expect, test } from '@playwright/test'
import { openStage } from './helpers'

// Regression screenshots in test mode, on this Mac's GPU. Run with --grep @visual.
// These five views show the stand-in bottle (`model=standin`), which is the fallback when the model cannot load.
for (const variant of ['early-harvest', 'late-harvest']) {
  test(`inspection stand-in, ${variant} @visual`, async ({ page }) => {
    await openStage(page, `model=standin&variant=${variant}`)
    await expect(page).toHaveScreenshot(`inspection-standin-${variant}.png`)
  })
}

// Other views of the early-harvest stand-in: turned to the side, to the back, and the closer view.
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

// Not a comparison: saves both tone mappers for the owner to look at. The choice is made in plan 1B.
test('saves tone previews @visual', async ({ page }, testInfo) => {
  for (const tone of ['agx', 'neutral']) {
    await openStage(page, `tone=${tone}`)
    await page.screenshot({ path: `test-results/provisional/tone-${tone}-${testInfo.project.name}.png` })
  }
})

import { expect, test } from '@playwright/test'

// Regression screenshots in test mode, on this Mac's GPU. Run with --grep @visual.
for (const variant of ['early-harvest', 'late-harvest']) {
  test(`inspection stand-in, ${variant} @visual`, async ({ page }) => {
    await page.goto(`/?test=1&variant=${variant}`)
    await page.locator('canvas[data-rendered="true"]').waitFor()
    await expect(page).toHaveScreenshot(`inspection-standin-${variant}.png`)
  })
}

// Not a comparison: saves both tone mappers for the owner to look at. The choice is made in plan 1B.
test('saves tone previews @visual', async ({ page }, testInfo) => {
  for (const tone of ['agx', 'neutral']) {
    await page.goto(`/?test=1&tone=${tone}`)
    await page.locator('canvas[data-rendered="true"]').waitFor()
    await page.screenshot({ path: `test-results/provisional/tone-${tone}-${testInfo.project.name}.png` })
  }
})

import { expect, test } from '@playwright/test'
import { openStage } from './helpers'

// The ten views of docs/quality-rubric.md, for the look critic and the owner. It saves pictures and
// compares nothing. Run with: npx playwright test e2e/look.spec.ts --grep @look
// The pictures are saved as test-results/look/<view>.png.
const VIEWS = [
  { name: 'front-early', project: 'desktop', query: 'variant=early-harvest' },
  { name: 'front-late', project: 'desktop', query: 'variant=late-harvest' },
  { name: 'front-early-phone', project: 'phone', query: 'variant=early-harvest' },
  { name: 'front-late-phone', project: 'phone', query: 'variant=late-harvest' },
  { name: 'side', project: 'desktop', query: 'variant=early-harvest&yaw=90' },
  { name: 'back', project: 'desktop', query: 'variant=early-harvest&yaw=180' },
  { name: 'turned', project: 'desktop', query: 'variant=early-harvest&yaw=20' },
  { name: 'closer', project: 'desktop', query: 'variant=early-harvest&zoom=1' },
  { name: 'closer-phone', project: 'phone', query: 'variant=early-harvest&zoom=1' },
  // Quality level 3 is the cheaper glass, without transmission.
  { name: 'plain-glass', project: 'desktop', query: 'variant=early-harvest&quality=3' },
]

/** Saves one picture of the view, with `query` in place of the view's own URL options. */
function savePicture(title: string, view: (typeof VIEWS)[number], query: string, path: string) {
  test(`look, ${title} @look`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== view.project, `a ${view.project} picture`)
    await openStage(page, query)
    // The pictures are of the real bottle: the stand-in would take its place if the model failed to load.
    expect(await page.evaluate(() => window.__stage!.stats().source)).toBe('model')
    await page.screenshot({ path })
  })
}

for (const view of VIEWS) savePicture(view.name, view, view.query, `test-results/look/${view.name}.png`)

// Four of the views again under each tone mapper, for the owner to compare. AgX has its own exposure
// (createStage.ts), matched so that both show the same paper white. Saved as
// test-results/look/tone/<tone>-<view>.png.
const TONE_VIEWS = VIEWS.filter((v) => ['front-early', 'front-late', 'closer', 'front-early-phone'].includes(v.name))
for (const tone of ['neutral', 'agx'])
  for (const view of TONE_VIEWS)
    savePicture(
      `${view.name} under ${tone}`,
      view,
      `${view.query}&tone=${tone}`,
      `test-results/look/tone/${tone}-${view.name}.png`,
    )

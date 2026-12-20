import type { Page } from '@playwright/test'

export type ScreenRect = { left: number; top: number; right: number; bottom: number }

/** Opens the stage in test mode with extra URL options, e.g. `yaw=90`, and waits for the first full render. */
export async function openStage(page: Page, query: string): Promise<void> {
  await page.goto(`/?test=1&${query}`)
  await page.locator('canvas[data-rendered="true"]').waitFor()
}

/** Where the named object (default 'product') is on screen, in client CSS pixels. */
export function bounds(page: Page, objectName?: string): Promise<ScreenRect> {
  return page.evaluate((name) => window.__stage!.screenBounds(name), objectName)
}

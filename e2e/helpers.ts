import type { Page } from '@playwright/test'

export type ScreenRect = { left: number; top: number; right: number; bottom: number }

/**
 * True on GitHub's computers. Their macOS graphics device is a slow virtual one, so the tests that
 * depend on speed or timing are skipped there. They still run on the owner's Mac.
 */
export const onGitHub = process.env.GITHUB_ACTIONS === 'true'
export const skippedOnGitHub = "depends on speed or timing, and GitHub's graphics device is too slow"

/** Opens the stage in test mode with extra URL options, e.g. `yaw=90`, and waits for the first full render. */
export async function openStage(page: Page, query: string): Promise<void> {
  await page.goto(`/?test=1&${query}`)
  await page.locator('canvas[data-rendered="true"]').waitFor()
}

/** Where the named object (default 'product') is on screen, in client CSS pixels. */
export function bounds(page: Page, objectName?: string): Promise<ScreenRect> {
  return page.evaluate((name) => window.__stage!.screenBounds(name), objectName)
}

/**
 * Renders one frame and returns the share of pixels inside the bottle's screen bounds whose red,
 * green and blue are all at or above `threshold`. Read straight from the WebGL context, right after the render.
 */
export async function blownFraction(page: Page, threshold = 235): Promise<number> {
  const rect = await bounds(page)
  return page.evaluate(
    ({ b, threshold }) => {
      const renderer = window.__renderer__!
      renderer.render(window.scene!, window.__THREE_CAMERA__!)
      const gl = renderer.getContext()
      const canvas = renderer.domElement
      const client = canvas.getBoundingClientRect()
      const ratio = renderer.getPixelRatio()
      const left = Math.max(0, Math.floor((b.left - client.left) * ratio))
      const right = Math.min(canvas.width, Math.ceil((b.right - client.left) * ratio))
      const top = Math.max(0, Math.floor((b.top - client.top) * ratio))
      const bottom = Math.min(canvas.height, Math.ceil((b.bottom - client.top) * ratio))
      const width = right - left
      const height = bottom - top
      if (width <= 0 || height <= 0) throw new Error('The bottle is not on the canvas')
      const pixels = new Uint8Array(width * height * 4)
      // WebGL rows start at the bottom of the canvas.
      gl.readPixels(left, canvas.height - bottom, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
      let blown = 0
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i] >= threshold && pixels[i + 1] >= threshold && pixels[i + 2] >= threshold) blown += 1
      }
      return blown / (width * height)
    },
    { b: rect, threshold },
  )
}

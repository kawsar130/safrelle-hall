// Prints the name of the graphics device the browser tests will run on, so that a slow or software
// renderer on a build machine is visible in the log before the tests start.
import { chromium } from '@playwright/test'

const browser = await chromium.launch({ channel: 'chromium', args: ['--enable-gpu'] })
try {
  const page = await browser.newPage()
  const renderer = await page.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl2')
    if (!gl) return 'no WebGL2'
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    return String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
  })
  console.log(`WebGL renderer: ${renderer}`)
} finally {
  await browser.close()
}

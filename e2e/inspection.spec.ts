import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { blownFraction, bounds, onGitHub, openStage, skippedOnGitHub, type ScreenRect } from './helpers'

const budgets = JSON.parse(readFileSync(new URL('../docs/budgets.json', import.meta.url), 'utf8')).inspectionStage as {
  drawCallsMax: number
  trianglesMax: number
  frameMsMax: number
}

type StageStats = { calls: number; triangles: number; frameMs: number; level: number; renderer: string }

const rendered = (page: Page) => page.locator('canvas[data-rendered="true"]').waitFor()
const stats = (page: Page) => page.evaluate(() => (window as any).__stage.stats() as StageStats)

test('switches variant and adds twice', async ({ page }) => {
  await page.goto('/')
  const late = page.getByRole('radio', { name: 'Late Harvest' })
  await late.click()
  await expect(late).toBeChecked()
  const add = page.getByRole('button', { name: 'Add to cart' })
  await add.click()
  await add.click()
  await expect(page.getByLabel('Cart, 2 items')).toBeVisible()
})

test('works with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.getByRole('button', { name: 'Add to cart' }).click()
  await expect(page.getByLabel('Cart, 1 item')).toBeVisible()
})

test('a hidden tab does not lower quality', async ({ page }) => {
  await page.goto('/')
  await rendered(page)
  await page.waitForTimeout(1000)
  const setHidden = (value: boolean) =>
    page.evaluate((hidden) => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden })
      document.dispatchEvent(new Event('visibilitychange'))
    }, value)
  // While "hidden", make every frame look 40 ms slower, so an unguarded stage would lower its level.
  await page.evaluate(() => {
    const real = performance.now.bind(performance)
    let extra = 0
    ;(window as any).__slowDown = (on: boolean) => {
      performance.now = on ? () => real() + (extra += 40) : real
    }
  })
  await setHidden(true)
  await page.evaluate(() => (window as any).__slowDown(true))
  await page.waitForTimeout(3000)
  await page.evaluate(() => (window as any).__slowDown(false))
  await setHidden(false)
  await page.waitForTimeout(2000)
  expect((await stats(page)).level).toBe(0)
})

test('survives a missing label', async ({ page }) => {
  const errors: Error[] = []
  page.on('pageerror', (e) => errors.push(e))
  let aborted = 0
  // In dev the label URL carries a query, and the same file is also imported as a module for its
  // URL; only the image load itself is aborted.
  await page.route(/\/olive-oil-[^/?]*\.svg/, (route) => {
    if (route.request().resourceType() !== 'image') return route.continue()
    aborted += 1
    return route.abort()
  })
  // The stand-in bottle wears this image; the real bottle never asks for it.
  await page.goto('/?model=standin')
  await rendered(page)
  await expect(page.getByRole('region', { name: 'Product details' })).toBeVisible()
  expect(errors).toEqual([])
  expect(aborted).toBeGreaterThan(0)
})

test('falls back when the context is lost', async ({ page }) => {
  await page.goto('/?test=1')
  await rendered(page)
  await page.evaluate(() => (window as any).__renderer__.getContext().getExtension('WEBGL_lose_context').loseContext())
  await expect(page.getByText('The 3D view needs WebGL. You can still add this product to your cart.')).toBeVisible()
  await page.getByRole('button', { name: 'Add to cart' }).click()
  await expect(page.getByLabel('Cart, 1 item')).toBeVisible()
})

test('mute is remembered', async ({ page }) => {
  await page.goto('/')
  const mute = page.getByRole('button', { name: 'Mute sound' })
  await mute.click()
  await expect(mute).toHaveAttribute('aria-pressed', 'true')
  await page.reload()
  await expect(page.getByRole('button', { name: 'Mute sound' })).toHaveAttribute('aria-pressed', 'true')
})

test('phone layout does not cover the bottle', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'phone', 'phone layout only')
  await page.goto('/')
  await rendered(page)
  const canvas = await page.getByTestId('stage-canvas').boundingBox()
  const panel = await page.getByRole('region', { name: 'Product details' }).boundingBox()
  expect(canvas).not.toBeNull()
  expect(panel).not.toBeNull()
  expect(canvas!.y + canvas!.height).toBeLessThanOrEqual(panel!.y)

  // A real touch swipe that starts on the canvas; touch-action: pan-y must let the page scroll.
  const before = await page.evaluate(() => window.scrollY)
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Input.synthesizeScrollGesture', {
    x: Math.round(canvas!.x + canvas!.width / 2),
    y: Math.round(canvas!.y + canvas!.height * 0.75),
    yDistance: -300,
    gestureSourceType: 'touch',
  })
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(before)
})

test('tablet portrait stacks the panel below the bottle', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'desktop browser at a tablet size')
  await page.setViewportSize({ width: 768, height: 1024 })
  await page.goto('/')
  await rendered(page)
  const canvas = await page.getByTestId('stage-canvas').boundingBox()
  const panel = await page.getByRole('region', { name: 'Product details' }).boundingBox()
  expect(canvas).not.toBeNull()
  expect(panel).not.toBeNull()
  expect(canvas!.y + canvas!.height).toBeLessThanOrEqual(panel!.y)
})

test('phone landscape keeps the add button reachable', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'desktop browser at a phone-landscape size')
  await page.setViewportSize({ width: 812, height: 375 })
  await page.goto('/')
  await rendered(page)
  // The panel is taller than the screen; its top must not be cut off either.
  const panel = page.getByRole('region', { name: 'Product details' })
  await panel.evaluate((el) => el.scrollIntoView({ block: 'start' }))
  expect((await panel.boundingBox())!.y).toBeGreaterThanOrEqual(0)
  const add = page.getByRole('button', { name: 'Add to cart' })
  await add.scrollIntoViewIfNeeded()
  await add.click()
  await expect(page.getByLabel('Cart, 1 item')).toBeVisible()
})

test('shows no footer line', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('main')).toBeVisible()
  await expect(page.locator('footer')).toHaveCount(0)
})

test('test mode is repeatable', async ({ page }) => {
  await page.goto('/?test=1')
  await rendered(page)
  const canvas = page.getByTestId('stage-canvas')
  const first = await canvas.screenshot()
  await page.waitForTimeout(500)
  const second = await canvas.screenshot()
  expect(first.equals(second)).toBe(true)
})

test('stays inside the render budgets', async ({ page }) => {
  await page.goto('/?test=1')
  await rendered(page)
  const s = await stats(page)
  test.info().annotations.push({ type: 'render', description: `calls ${s.calls}, triangles ${s.triangles}` })
  expect(s.calls).toBeLessThanOrEqual(budgets.drawCallsMax)
  expect(s.triangles).toBeLessThanOrEqual(budgets.trianglesMax)
})

test('keeps a playable frame rate', async ({ page }) => {
  test.skip(onGitHub, skippedOnGitHub)
  // The display's own frame interval, on a blank page: a capped display (low battery) cannot beat it.
  const baseline = await page.evaluate(async () => {
    document.body.innerHTML = '<canvas width="64" height="64"></canvas>'
    const times: number[] = []
    await new Promise<void>((resolve) => {
      const step = (t: number) => {
        times.push(t)
        if (times.length > 60) resolve()
        else requestAnimationFrame(step)
      }
      requestAnimationFrame(step)
    })
    const gaps = times
      .slice(1)
      .map((t, i) => t - times[i])
      .sort((a, b) => a - b)
    return gaps[Math.floor(gaps.length / 2)]
  })
  await page.goto('/')
  await rendered(page)
  await page.waitForTimeout(3000)
  const s = await stats(page)
  test.info().annotations.push({
    type: 'frameMs',
    description: `${s.frameMs.toFixed(2)} ms (quality level ${s.level}); blank-page baseline ${baseline.toFixed(2)} ms`,
  })
  if (baseline > 20)
    test.info().annotations.push({ type: 'display capped', description: `${baseline.toFixed(2)} ms per frame` })
  expect(s.frameMs).toBeLessThanOrEqual(Math.max(budgets.frameMsMax, baseline * 1.05))
})

test('a fixed yaw turns the bottle', async ({ page }) => {
  await openStage(page, 'yaw=90')
  const yaw = await page.evaluate(() => window.scene!.getObjectByName('product')!.rotation.y)
  expect(Math.abs(yaw - Math.PI / 2)).toBeLessThan(0.001)
  const b = await bounds(page)
  expect(b.right).toBeGreaterThan(b.left)
  expect(b.bottom).toBeGreaterThan(b.top)
  const canvas = (await page.getByTestId('stage-canvas').boundingBox())!
  expect(b.left).toBeGreaterThanOrEqual(canvas.x)
  expect(b.right).toBeLessThanOrEqual(canvas.x + canvas.width)
  expect(b.top).toBeGreaterThanOrEqual(canvas.y)
  expect(b.bottom).toBeLessThanOrEqual(canvas.y + canvas.height)
})

test('the label is filtered for sharp angles', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'desktop only')
  await openStage(page, '')
  const anisotropy = await page.evaluate(
    () => ((window.scene!.getObjectByName('label') as any).material.map as { anisotropy: number }).anisotropy,
  )
  expect(anisotropy).toBeGreaterThan(1)
})

test('no face of the bottle is blown out to white', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'desktop only')
  for (const variant of ['early-harvest', 'late-harvest']) {
    for (const yaw of [0, 70, 110, 160, 250, 340]) {
      await openStage(page, `variant=${variant}&yaw=${yaw}`)
      const fraction = await blownFraction(page)
      test
        .info()
        .annotations.push({ type: 'blown', description: `${variant} yaw ${yaw}: ${(fraction * 100).toFixed(2)}%` })
      expect(fraction, `${variant} at yaw ${yaw}`).toBeLessThan(0.03)
    }
  }
})

/** Fails on the stand-in: these tests are about the real bottle. */
const onStage = async (page: Page) => expect(await page.evaluate(() => window.__stage!.stats().source)).toBe('model')

// The plain glass adds its reflections on top of what is behind it, so it can clip where the clear glass does
// not. Phones draw it, and a desktop does at its lower quality levels.
test('no face of the bottle is blown out to white through the plain glass', async ({ page }, testInfo) => {
  const quality = testInfo.project.name === 'desktop' ? '&quality=3' : ''
  for (const variant of ['early-harvest', 'late-harvest']) {
    for (const yaw of [0, 70, 110, 160, 250, 340]) {
      await openStage(page, `variant=${variant}&yaw=${yaw}${quality}`)
      await onStage(page)
      const transmission = await page.evaluate(
        () => (window.scene!.getObjectByName('glass') as any).material.transmission as number,
      )
      expect(transmission).toBe(0)
      const fraction = await blownFraction(page)
      test
        .info()
        .annotations.push({ type: 'blown', description: `${variant} yaw ${yaw}: ${(fraction * 100).toFixed(2)}%` })
      expect(fraction, `${variant} at yaw ${yaw}`).toBeLessThan(0.03)
    }
  }
})

test("the oil's light on the floor follows the variant", async ({ page }) => {
  await openStage(page, 'variant=late-harvest')
  await onStage(page)
  const colours = () =>
    page.evaluate(() => {
      const colourOf = (name: string) => (window.scene!.getObjectByName(name) as any).material.color.toArray()
      return { floor: colourOf('contact-shadow') as number[], oil: colourOf('liquid') as number[] }
    })
  const lit = async () => {
    const { floor, oil } = await colours()
    expect(floor[0]).toBeGreaterThan(0)
    // The oil's own hue.
    expect(floor[1] / floor[0]).toBeCloseTo(oil[1] / oil[0], 5)
    return floor
  }
  const late = await lit()
  await page.getByRole('radio', { name: 'Early Harvest' }).click()
  await expect.poll(async () => (await colours()).floor[0]).not.toBe(late[0])
  await lit()
})

// The key is upper left, so the light falls a little across the paper, as in a product photograph.
test('the light falls across the label from its upper left to its lower right', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'desktop only')
  await openStage(page, 'zoom=1')
  await onStage(page)
  // Bare paper just inside two opposite corners of the 44 by 118.8 mm label, outside its frame.
  const fall = await page.evaluate(() => {
    const renderer = window.__renderer__!
    const camera = window.__THREE_CAMERA__!
    renderer.render(window.scene!, camera)
    const gl = renderer.getContext()
    const { width, height } = renderer.domElement
    const luminance = (x: number, y: number) => {
      const point = camera.position.clone().set(x, y, 0.02915).project(camera)
      const pixel = new Uint8Array(4)
      const [px, py] = [((point.x + 1) / 2) * width, ((point.y + 1) / 2) * height]
      gl.readPixels(Math.floor(px), Math.floor(py), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
      const [r, g, b] = [...pixel].map((v) => (v / 255 <= 0.04045 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4))
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    return 1 - luminance(0.0208, 0.0309) / luminance(-0.0208, 0.1473)
  })
  test.info().annotations.push({ type: 'fall', description: `${(fall * 100).toFixed(1)}%` })
  expect(fall).toBeGreaterThan(0.1)
  expect(fall).toBeLessThan(0.15)
})

test('the foil reads as a smooth stamp, not as glitter', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'desktop only')
  await openStage(page, 'zoom=1')
  await onStage(page)
  // Along the top line of the frame (0.4 mm of foil), the darkest pixel of each step across it: a stamp is even,
  // while the paper's grain under it made it sparkle.
  const spread = await page.evaluate(() => {
    const renderer = window.__renderer__!
    const camera = window.__THREE_CAMERA__!
    renderer.render(window.scene!, camera)
    const gl = renderer.getContext()
    const { width, height } = renderer.domElement
    const at = (x: number, y: number) => {
      const point = camera.position.clone().set(x, y, 0.02915).project(camera)
      return [Math.floor(((point.x + 1) / 2) * width), Math.floor(((point.y + 1) / 2) * height)]
    }
    // The line is 25 of the artwork's 1190 units below the label's top, from 25 to 415 across its 440.
    const lineY = 0.0297 + (1 - 25 / 1190) * 0.1188
    const [left, row] = at((60 / 440 - 0.5) * 0.044, lineY)
    const [right] = at((380 / 440 - 0.5) * 0.044, lineY)
    const column = new Uint8Array(4 * 7)
    const darkest: number[] = []
    for (let x = left; x < right; x++) {
      gl.readPixels(x, row - 3, 1, 7, gl.RGBA, gl.UNSIGNED_BYTE, column)
      const luminances = Array.from({ length: 7 }, (_, i) => {
        const [r, g, b] = [...column.slice(4 * i, 4 * i + 3)].map((v) =>
          v / 255 <= 0.04045 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4,
        )
        return 0.2126 * r + 0.7152 * g + 0.0722 * b
      })
      const luminance = Math.min(...luminances)
      darkest.push(luminance > 0.008856 ? 116 * Math.cbrt(luminance) - 16 : 903.3 * luminance) // CIE L*
    }
    const mean = darkest.reduce((sum, v) => sum + v, 0) / darkest.length
    return Math.sqrt(darkest.reduce((sum, v) => sum + (v - mean) ** 2, 0) / darkest.length)
  })
  testInfo.annotations.push({ type: 'foil spread', description: `L* ${spread.toFixed(2)}` })
  expect(spread).toBeLessThan(3.5)
})

test('leaving the stage frees the studio the label mirrors', async ({ page }) => {
  await openStage(page, '')
  await onStage(page)
  const freed = await page.evaluate(() => {
    const environment = (window.scene!.getObjectByName('label') as any).material.envMap
    let times = 0
    environment.addEventListener('dispose', () => times++)
    window.__stage!.dispose()
    return `${environment.name} freed ${times} times`
  })
  expect(freed).toBe('label-environment freed 1 times')
})

// Behind the glass's base, below the oil, the floor has the shadow and the oil's light on it.
test('the floor shows through the base of the glass', async ({ page }) => {
  await openStage(page, '')
  await onStage(page)
  // A point of the base below the oil and right of the middle, where the oil's light falls behind it.
  const base = () =>
    page.evaluate(() => {
      const renderer = window.__renderer__!
      const camera = window.__THREE_CAMERA__!
      renderer.render(window.scene!, camera)
      const point = camera.position.clone().set(0.02, 0.004, 0.029).project(camera)
      const { width, height } = renderer.domElement
      const gl = renderer.getContext()
      const pixel = new Uint8Array(4)
      const [x, y] = [((point.x + 1) / 2) * width, ((point.y + 1) / 2) * height]
      gl.readPixels(Math.floor(x), Math.floor(y), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
      return [...pixel]
    })
  const lit = await base()
  // The flight to the cart fades the floor shadow by its opacity, which must still take it away.
  await page.evaluate(() => {
    const floor = window.scene!.getObjectByName('contact-shadow') as { material: { opacity: number } } & object
    floor.material.opacity = 0
  })
  const faded = await base()
  await page.evaluate(() => void (window.scene!.getObjectByName('contact-shadow')!.visible = false))
  const bare = await base()
  const apart = (a: number[], b: number[]) => Math.max(...[0, 1, 2].map((c) => Math.abs(a[c] - b[c])))
  expect(apart(lit, bare)).toBeGreaterThan(8)
  expect(apart(faded, bare)).toBeLessThan(2)
})

// three draws see-through meshes farthest first, by the middle of their geometry. The glass's middle is half
// way up the bottle, so tilting the top away once put it behind the floor shadow, and the shadow vanished
// from view through the base of the plain glass.
test('the floor shadow is drawn before the plain glass at every tilt', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'phone', 'phones draw the plain glass')
  await page.goto('/')
  await rendered(page)
  await onStage(page)
  const pitch = () => page.evaluate(() => window.scene!.getObjectByName('product')!.rotation.x)
  const drawOrder = () =>
    page.evaluate(() => {
      const order: string[] = []
      window.scene!.traverse((o: any) => {
        if (o.isMesh) o.onBeforeRender = () => void order.push(o.name)
      })
      window.__renderer__!.render(window.scene!, window.__THREE_CAMERA__!)
      return order
    })
  const shadowFirst = async () => {
    const order = await drawOrder()
    expect(order).toContain('contact-shadow')
    expect(order.indexOf('contact-shadow'), order.join(' > ')).toBeLessThan(order.indexOf('glass'))
  }
  await shadowFirst()
  const canvas = await canvasBox(page)
  const [x, y] = [canvas.x + canvas.width / 2, canvas.y + canvas.height / 2]
  // Up tilts the top away, down towards the visitor. A slow computer takes longer to tilt it: the loop caps
  // each step's time.
  const slow = { timeout: 15_000 }
  for (const dy of [-60, 60]) {
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x, y + dy, { steps: 5 })
    await expect.poll(async () => (await pitch()) * Math.sign(dy), slow).toBeGreaterThan(0.15)
    await shadowFirst()
    await page.mouse.up()
    await expect.poll(async () => Math.abs(await pitch()), slow).toBeLessThan(0.02)
  }
})

const nextFrame = (page: Page) =>
  page.evaluate(() => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))))

const canvasBox = async (page: Page) => (await page.getByTestId('stage-canvas').boundingBox())!

function expectInside(
  b: { left: number; top: number; right: number; bottom: number },
  box: { x: number; y: number; width: number; height: number },
) {
  expect(b.left).toBeGreaterThanOrEqual(box.x)
  expect(b.right).toBeLessThanOrEqual(box.x + box.width)
  expect(b.top).toBeGreaterThanOrEqual(box.y)
  expect(b.bottom).toBeLessThanOrEqual(box.y + box.height)
}

test('the bottle sits in the middle of the free space', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'desktop only')
  await openStage(page, '')
  const b = await bounds(page)
  expect(Math.abs((b.left + b.right) / 2 - 942)).toBeLessThanOrEqual(12)
  const fill = (b.bottom - b.top) / 900
  expect(fill).toBeGreaterThanOrEqual(0.6)
  expect(fill).toBeLessThanOrEqual(0.67)
})

test('the bottle fills the phone stage', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'phone', 'phone only')
  await openStage(page, '')
  const b = await bounds(page)
  const box = await canvasBox(page)
  const fill = (b.bottom - b.top) / box.height
  expect(fill).toBeGreaterThanOrEqual(0.8)
  expect(fill).toBeLessThanOrEqual(0.9)
  expectInside(b, box)
  expect(Math.abs((b.left + b.right) / 2 - (box.x + box.width / 2))).toBeLessThanOrEqual(6)
  expect(Math.abs((b.top + b.bottom) / 2 - (box.y + box.height / 2))).toBeLessThanOrEqual(6)
})

test('re-frames when the layout changes', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'desktop only')
  await openStage(page, '')
  await page.setViewportSize({ width: 800, height: 1000 })
  await nextFrame(page)
  const stacked = await bounds(page)
  const box = await canvasBox(page)
  expectInside(stacked, box)
  expect(Math.abs((stacked.left + stacked.right) / 2 - (box.x + box.width / 2))).toBeLessThanOrEqual(8)
  expect(Math.abs((stacked.top + stacked.bottom) / 2 - (box.y + box.height / 2))).toBeLessThanOrEqual(8)

  await page.setViewportSize({ width: 1440, height: 900 })
  await nextFrame(page)
  const wide = await bounds(page)
  expect(Math.abs((wide.left + wide.right) / 2 - 942)).toBeLessThanOrEqual(12)
})

test('everything needed to buy is on the first phone screen', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'phone', 'phone only')
  await openStage(page, '')
  const canvas = await canvasBox(page)
  const add = (await page.getByRole('button', { name: 'Add to cart' }).boundingBox())!
  expect(add.y + add.height).toBeLessThanOrEqual(812)
  expect(add.y).toBeGreaterThanOrEqual(canvas.y + canvas.height)
  expectInside(await bounds(page), { x: 0, y: 0, width: 375, height: 812 })

  const targets = [
    page.getByRole('button', { name: 'Mute sound' }),
    page.getByLabel(/^Cart, /),
    ...(await page.getByRole('radio').all()),
  ]
  for (const target of targets) {
    const box = (await target.boundingBox())!
    expect(box.width).toBeGreaterThanOrEqual(44)
    expect(box.height).toBeGreaterThanOrEqual(44)
  }
})

const height = (b: { top: number; bottom: number }) => b.bottom - b.top

// The closer view frames the label at 66–78% of the stage's height, whatever the layout.
const labelShare = async (page: Page) => height(await bounds(page, 'label')) / (await canvasBox(page)).height

test('looking closer enlarges the label', async ({ page }) => {
  await page.goto('/')
  await rendered(page)
  const first = height(await bounds(page, 'label'))
  const closer = page.getByRole('button', { name: 'Look closer' })
  await closer.click()
  await page.waitForTimeout(1200)
  const share = await labelShare(page)
  expect(share).toBeGreaterThanOrEqual(0.66)
  expect(share).toBeLessThanOrEqual(0.78)
  expect(height(await bounds(page, 'label'))).toBeGreaterThanOrEqual(first * 1.5)
  await expect(closer).toHaveAttribute('aria-pressed', 'true')
  await closer.click()
  await page.waitForTimeout(1200)
  expect(Math.abs(height(await bounds(page, 'label')) - first)).toBeLessThanOrEqual(2)
  await expect(closer).toHaveAttribute('aria-pressed', 'false')
})

test('double-click toggles the closer view', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'desktop only')
  await page.goto('/')
  await rendered(page)
  await page.getByTestId('stage-canvas').dblclick()
  await expect(page.getByRole('button', { name: 'Look closer' })).toHaveAttribute('aria-pressed', 'true')
  // The double-click selects no text.
  expect(await page.evaluate(() => window.getSelection()?.toString() ?? '')).toBe('')
})

test('the closer view survives a layout change', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'desktop only')
  await openStage(page, 'zoom=1')
  await page.setViewportSize({ width: 800, height: 1000 })
  await nextFrame(page)
  expectInside(await bounds(page, 'label'), await canvasBox(page))
})

test('reduced motion jumps to the closer view', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'desktop only')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await rendered(page)
  await page.getByRole('button', { name: 'Look closer' }).click()
  await page.waitForTimeout(100)
  const share = await labelShare(page)
  expect(share).toBeGreaterThanOrEqual(0.66)
  expect(share).toBeLessThanOrEqual(0.78)
})

const intersects = (r: ScreenRect, box: { x: number; y: number; width: number; height: number }) =>
  r.left < box.x + box.width && r.right > box.x && r.top < box.y + box.height && r.bottom > box.y

test('the closer view works on a landscape phone', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'desktop browser at a phone-landscape size')
  await page.setViewportSize({ width: 812, height: 375 })
  await openStage(page, '')
  const first = height(await bounds(page, 'label'))
  await page.getByRole('button', { name: 'Look closer' }).click()
  await page.waitForTimeout(1200)
  const label = await bounds(page, 'label')
  const share = height(label) / (await canvasBox(page)).height
  test.info().annotations.push({ type: 'share', description: `812x375: ${share.toFixed(3)}` })
  expect(share).toBeGreaterThanOrEqual(0.66)
  expect(share).toBeLessThanOrEqual(0.78)
  expect(height(label)).toBeGreaterThanOrEqual(first * 1.5)
  for (const target of [page.getByRole('button', { name: 'Mute sound' }), page.getByLabel(/^Cart, /)]) {
    const box = (await target.boundingBox())!
    expect(intersects(label, box), `label ${JSON.stringify(label)} against ${JSON.stringify(box)}`).toBe(false)
  }
})

test('the closer view clears the top buttons', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'phone', 'phone only')
  await openStage(page, 'zoom=1')
  const expectClear = async (size: string) => {
    const label = await bounds(page, 'label')
    for (const target of [page.getByRole('button', { name: 'Mute sound' }), page.getByLabel(/^Cart, /)]) {
      const box = (await target.boundingBox())!
      expect(intersects(label, box), `${size}: label ${JSON.stringify(label)} against ${JSON.stringify(box)}`).toBe(
        false,
      )
      const sideways = label.left < box.x + box.width && label.right > box.x
      if (!sideways) continue
      const gap = label.top - (box.y + box.height)
      test.info().annotations.push({ type: 'gap', description: `${size}: ${gap.toFixed(2)} px` })
      expect(gap, `${size}: label ${JSON.stringify(label)} under ${JSON.stringify(box)}`).toBeGreaterThanOrEqual(6)
    }
  }
  await expectClear('375x812')
  await page.setViewportSize({ width: 360, height: 740 })
  await nextFrame(page)
  await expectClear('360x740')
})

const canvasCursor = (page: Page) => page.getByTestId('stage-canvas').evaluate((el) => getComputedStyle(el).cursor)
const productYaw = (page: Page) => page.evaluate(() => window.scene!.getObjectByName('product')!.rotation.y)

test('the cursor shows the bottle can be grabbed', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'desktop only')
  await page.goto('/')
  await rendered(page)
  expect(await canvasCursor(page)).toBe('grab')
  const box = (await page.getByTestId('stage-canvas').boundingBox())!
  await page.mouse.move(box.x + box.width * 0.7, box.y + box.height / 2)
  await page.mouse.down()
  expect(await canvasCursor(page)).toBe('grabbing')
  await page.mouse.up()
  expect(await canvasCursor(page)).toBe('grab')
})

test('the hint goes away after the first drag', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'desktop only')
  await page.goto('/')
  await rendered(page)
  await expect(page.getByTestId('stage-hint')).toBeVisible()
  const box = (await page.getByTestId('stage-canvas').boundingBox())!
  const y = box.y + box.height / 2
  await page.mouse.move(box.x + box.width * 0.6, y)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * 0.7, y, { steps: 5 })
  await page.mouse.up()
  await expect(page.getByTestId('stage-hint')).toHaveCount(0)
  await openStage(page, '')
  await expect(page.getByTestId('stage-hint')).toHaveCount(0)
})

test('arrow keys turn the bottle', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'desktop only')
  await page.goto('/')
  await rendered(page)
  await page.getByTestId('stage-canvas').focus()
  // A difference, not an absolute yaw: the idle sway may already have moved the bottle.
  const before = await productYaw(page)
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight')
  await page.waitForTimeout(1000)
  expect(Math.abs((await productYaw(page)) - before - Math.PI / 4)).toBeLessThan(0.05)
})

test('idle motion keeps the label in view', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'desktop only')
  test.setTimeout(40_000)
  await page.goto('/')
  await rendered(page)
  const samples: number[] = []
  for (let i = 0; i < 24; i++) {
    await page.waitForTimeout(500)
    samples.push(await productYaw(page))
  }
  for (const yaw of samples) {
    expect(yaw).toBeGreaterThan(-0.4)
    expect(yaw).toBeLessThan(0.4)
  }
  expect(Math.max(...samples) - Math.min(...samples)).toBeGreaterThan(0.3)
})

const liquidHex = (page: Page) =>
  page.evaluate(() => (window.scene!.getObjectByName('liquid') as any).material.color.getHexString() as string)

test('changing variant turns the bottle once and swaps the oil', async ({ page }) => {
  await page.goto('/')
  await rendered(page)
  await page.getByRole('radio', { name: 'Late Harvest' }).click()
  await expect.poll(() => liquidHex(page), { timeout: 2000 }).toBe('c9a227')
  await expect.poll(() => productYaw(page), { timeout: 2500 }).toBeGreaterThan(2 * Math.PI - 0.1)
  await page.waitForTimeout(500)
  expect(Math.abs((await productYaw(page)) - 2 * Math.PI)).toBeLessThan(0.1)
})

test('two quick changes end on the last one', async ({ page }) => {
  await page.goto('/')
  await rendered(page)
  await page.getByRole('radio', { name: 'Late Harvest' }).click()
  await page.waitForTimeout(100)
  await page.getByRole('radio', { name: 'Early Harvest' }).click()
  await page.waitForTimeout(2500)
  expect(await liquidHex(page)).toBe('8fa02a')
  await expect(page.getByRole('radio', { name: 'Early Harvest' })).toBeChecked()
  expect(Math.abs((await productYaw(page)) - 2 * Math.PI)).toBeLessThan(0.1)
})

test('taking hold of the bottle during the turn still swaps the oil', async ({ page }) => {
  test.skip(onGitHub, skippedOnGitHub)
  await page.goto('/')
  await rendered(page)
  // Click the variant, let React hand it to the stage, then grab the bottle at once; read the yaw at the swap.
  const yawAtSwap = await page.evaluate(async () => {
    const hex = () => (window.scene!.getObjectByName('liquid') as any).material.color.getHexString() as string
    const frame = () => new Promise((r) => requestAnimationFrame(r))
    const before = hex()
    const radio = [...document.querySelectorAll<HTMLInputElement>('input[type="radio"]')].find((e) =>
      e.closest('label')?.textContent?.includes('Late Harvest'),
    )!
    radio.click()
    await frame()
    await frame()
    const canvas = document.querySelector('canvas')!
    canvas.dispatchEvent(
      new PointerEvent('pointerdown', {
        pointerId: 1,
        pointerType: 'mouse',
        button: 0,
        clientX: 300,
        clientY: 300,
        bubbles: true,
      }),
    )
    // Wait for the swap to show; the turn is far from its half.
    for (let i = 0; i < 60 && hex() === before; i++) await frame()
    return { changed: hex() !== before, yaw: window.scene!.getObjectByName('product')!.rotation.y }
  })
  expect(yawAtSwap.changed).toBe(true)
  expect(yawAtSwap.yaw).toBeLessThan(Math.PI)
})

test('reduced motion swaps without turning', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await rendered(page)
  await page.getByRole('radio', { name: 'Late Harvest' }).click()
  await expect.poll(() => liquidHex(page), { timeout: 300 }).toBe('c9a227')
  expect(Math.abs(await productYaw(page))).toBeLessThan(0.01)
})

type FlightSample = { x: number; y: number; z: number; scale: number; shadow: number }

// The product group's position and scale and the contact shadow's opacity.
const sample = (page: Page) =>
  page.evaluate(() => {
    const product = window.scene!.getObjectByName('product')!
    const shadow = window.scene!.getObjectByName('contact-shadow') as any
    return {
      x: product.position.x,
      y: product.position.y,
      z: product.position.z,
      scale: product.scale.x,
      shadow: shadow.material.opacity as number,
    }
  })

/** Samples the flight every 50 ms for 600 ms, in the page, with the canvas's box each time. */
const sampleFlight = (page: Page) =>
  page.evaluate(async () => {
    type Rect = { left: number; top: number; right: number; bottom: number }
    const out: { s: FlightSample; canvas: Rect; box: Rect }[] = []
    for (let t = 0; t <= 600; t += 50) {
      const product = window.scene!.getObjectByName('product')!
      const shadow = window.scene!.getObjectByName('contact-shadow') as any
      const box = document.querySelector('canvas')!.getBoundingClientRect()
      const productBox = window.__stage!.screenBounds()
      out.push({
        s: {
          x: product.position.x,
          y: product.position.y,
          z: product.position.z,
          scale: product.scale.x,
          shadow: shadow.material.opacity,
        },
        canvas: { left: box.left, top: box.top, right: box.right, bottom: box.bottom },
        box: productBox,
      })
      await new Promise((r) => setTimeout(r, 50))
    }
    return out
  })

const expectAtRest = (now: FlightSample, rest: FlightSample) => {
  for (const key of ['x', 'y', 'z', 'scale', 'shadow'] as const)
    expect(Math.abs(now[key] - rest[key])).toBeLessThan(0.001)
}

test('the bottle flies toward the cart and comes back', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'desktop only')
  await page.goto('/')
  await rendered(page)
  const rest = await sample(page)
  await page.getByRole('button', { name: 'Add to cart' }).click()
  const flight = (await sampleFlight(page)).map((f) => f.s)
  expect(Math.max(...flight.map((s) => s.x))).toBeGreaterThan(rest.x + 0.05)
  expect(Math.max(...flight.map((s) => s.y))).toBeGreaterThan(rest.y + 0.05)
  expect(Math.min(...flight.map((s) => s.scale))).toBeLessThan(0.3)
  // The sampling took about 600 ms; wait until 1.6 s after the click.
  await page.waitForTimeout(1000)
  expectAtRest(await sample(page), rest)
})

/** Samples the product's on-screen box and scale every 30 ms for 520 ms, in the page. */
const sampleBoxes = (page: Page) =>
  page.evaluate(async () => {
    const out: { scale: number; box: { left: number; top: number; right: number; bottom: number } }[] = []
    for (let t = 0; t <= 520; t += 30) {
      out.push({ scale: window.scene!.getObjectByName('product')!.scale.x, box: window.__stage!.screenBounds() })
      await new Promise((r) => setTimeout(r, 30))
    }
    return out
  })

test('the flying bottle stays in frame and reaches the badge', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'desktop only')
  test.skip(onGitHub, skippedOnGitHub)
  await page.goto('/')
  await rendered(page)
  const canvas = (await page.getByTestId('stage-canvas').boundingBox())!
  const badge = (await page.locator('[data-cart-target]').boundingBox())!
  const badgeX = badge.x + badge.width / 2
  const badgeY = badge.y + badge.height / 2
  await page.getByRole('button', { name: 'Add to cart' }).click()
  const samples = await sampleBoxes(page)
  for (const { scale, box } of samples) {
    if (scale <= 0.05) continue
    expect(box.top).toBeGreaterThanOrEqual(canvas.y - 8)
    expect(box.right).toBeLessThanOrEqual(canvas.x + canvas.width + 8)
  }
  const near = samples.filter(({ scale, box }) => {
    if (scale < 0.14 || scale > 0.3) return false
    return Math.hypot((box.left + box.right) / 2 - badgeX, (box.top + box.bottom) / 2 - badgeY) <= 80
  })
  expect(near.length).toBeGreaterThanOrEqual(1)
})

test('adding while looking closer still ends at rest', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'desktop only')
  await page.goto('/')
  await rendered(page)
  const rest = await sample(page)
  await page.getByRole('button', { name: 'Look closer' }).click()
  await page.waitForTimeout(1200)
  const add = page.getByRole('button', { name: 'Add to cart' })
  for (let i = 0; i < 3; i++) {
    if (i > 0) await page.waitForTimeout(150)
    await add.click()
  }
  await page.waitForTimeout(1700)
  await expect(page.getByLabel('Cart, 3 items')).toBeVisible()
  expectAtRest(await sample(page), rest)
})

test('the arriving bottle is small in the closer view too', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'desktop only')
  await page.goto('/')
  await rendered(page)
  const rest = await sample(page)
  await page.getByRole('button', { name: 'Look closer' }).click()
  await page.waitForTimeout(1200)
  const canvas = (await page.getByTestId('stage-canvas').boundingBox())!
  await page.getByRole('button', { name: 'Add to cart' }).click()
  const small = (await sampleBoxes(page)).filter(({ scale }) => scale < 0.3 * rest.scale)
  const arriving = small.filter(({ box }) => box.bottom - box.top <= 140 && box.top >= canvas.y - 8)
  expect(arriving.length).toBeGreaterThanOrEqual(1)
})

test('a phone scrolled to the end keeps the flight on screen', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'phone', 'phone only')
  await page.goto('/')
  await rendered(page)
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await page.waitForTimeout(300)
  // The page must really be scrolled, with the badge above the screen, for this test to mean anything.
  expect((await page.locator('[data-cart-target]').boundingBox())!.y).toBeLessThan(0)
  await page.getByRole('button', { name: 'Add to cart' }).tap()
  const viewport = page.viewportSize()!
  const flying = (await sampleBoxes(page)).filter(({ scale }) => scale > 0.05)
  expect(flying.length).toBeGreaterThanOrEqual(1)
  for (const { box } of flying) {
    const x = (box.left + box.right) / 2
    const y = (box.top + box.bottom) / 2
    expect(x).toBeGreaterThanOrEqual(0)
    expect(x).toBeLessThanOrEqual(viewport.width)
    expect(y).toBeGreaterThanOrEqual(0)
    expect(y).toBeLessThanOrEqual(viewport.height)
  }
})

test('adding during a variant turn still ends at rest', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'desktop only')
  await page.goto('/')
  await rendered(page)
  const rest = await sample(page)
  await page.getByRole('radio', { name: 'Late Harvest' }).click()
  await page.waitForTimeout(100)
  await page.getByRole('button', { name: 'Add to cart' }).click()
  await page.waitForTimeout(2400)
  await expect(page.getByLabel('Cart, 1 item')).toBeVisible()
  expect(await liquidHex(page)).toBe('c9a227')
  expectAtRest(await sample(page), rest)
})

test('the add motion is visible on a phone', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'phone', 'phone only')
  await page.goto('/')
  await rendered(page)
  await page.evaluate(() => window.scrollTo(0, 0))
  const canvasTop = (await page.getByTestId('stage-canvas').boundingBox())!.y
  await page.getByRole('button', { name: 'Add to cart' }).click()
  const flight = await sampleFlight(page)
  expect(Math.min(...flight.map((f) => f.s.scale))).toBeLessThan(0.3)
  // The flying bottle stays inside the top of the stage.
  for (const f of flight) if (f.s.scale > 0.05) expect(f.box.top).toBeGreaterThanOrEqual(canvasTop - 8)
  const viewport = page.viewportSize()!
  for (const { canvas } of flight) {
    expect(canvas.left).toBeGreaterThanOrEqual(0)
    expect(canvas.top).toBeGreaterThanOrEqual(0)
    expect(canvas.right).toBeLessThanOrEqual(viewport.width)
    expect(canvas.bottom).toBeLessThanOrEqual(viewport.height)
  }
})

test('the cart shows, changes and empties', async ({ page }, testInfo) => {
  await page.goto('/')
  await rendered(page)
  const add = page.getByRole('button', { name: 'Add to cart' })
  await add.click()
  await add.click()
  await page.getByRole('button', { name: 'Cart, 2 items' }).click()
  const dialog = page.getByRole('dialog', { name: 'Cart' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByText('$76.00').first()).toBeVisible()
  if (testInfo.project.name === 'phone') {
    const box = (await dialog.boundingBox())!
    const viewport = page.viewportSize()!
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.y).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(viewport.width)
    expect(box.y + box.height).toBeLessThanOrEqual(viewport.height)
  }
  await dialog.getByRole('button', { name: 'Increase quantity' }).click()
  await expect(dialog.getByText('$114.00').first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Cart, 3 items' })).toBeVisible()
  await dialog.getByRole('button', { name: 'Remove' }).click()
  await expect(dialog.getByText('Your cart is empty.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Cart, 0 items' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
})

test('a press outside closes the cart and keeps focus', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'desktop only')
  await page.goto('/')
  await rendered(page)
  await page.getByRole('button', { name: 'Add to cart' }).click()
  await page.getByRole('button', { name: 'Cart, 1 item' }).click()
  const dialog = page.getByRole('dialog', { name: 'Cart' })
  await expect(dialog).toBeVisible()
  // A press on the empty stage lands on the focusable canvas; the product name is plain ground.
  await page.getByRole('heading', { name: 'Koroneiki Extra Virgin Olive Oil' }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByRole('button', { name: 'Cart, 1 item' })).toBeFocused()
})

test('a press on another control closes the cart and leaves focus there', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'desktop only')
  await page.goto('/')
  await rendered(page)
  await page.getByRole('button', { name: 'Add to cart' }).click()
  await page.getByRole('button', { name: 'Cart, 1 item' }).click()
  const dialog = page.getByRole('dialog', { name: 'Cart' })
  await expect(dialog).toBeVisible()
  const late = page.getByRole('radio', { name: 'Late Harvest' })
  await late.click()
  await expect(dialog).toBeHidden()
  await expect(late).toBeChecked()
  const focus = await page.evaluate(() => ({
    badge: document.activeElement?.hasAttribute('data-cart-target'),
    body: document.activeElement === document.body,
  }))
  expect(focus).toEqual({ badge: false, body: false })
})

test('the stats readout appears only when asked for', async ({ page }) => {
  await page.goto('/?test=1')
  await rendered(page)
  await expect(page.getByTestId('stats-readout')).toHaveCount(0)
  await page.goto('/?test=1&stats=1')
  await rendered(page)
  await expect(page.getByTestId('stats-readout')).toContainText('frame')
})

test('the stats readout covers no button', async ({ page }) => {
  await page.goto('/?test=1&stats=1')
  await rendered(page)
  const readout = page.getByTestId('stats-readout')
  await expect(readout).toContainText('frame')
  const box = (await readout.boundingBox())!
  const { width, height } = page.viewportSize()!
  expect(box.x).toBe(8)
  // The wide layout keeps the readout at the bottom left.
  if (width >= 1024 && width >= height) {
    expect(box.y + box.height).toBe(height - 8)
    return
  }
  expect(box.y).toBe(8)
  expect(box.y + box.height).toBeLessThan(height / 2)
  const controls = [
    page.locator('.top-right'),
    page.locator('.zoom-button'),
    page.getByRole('button', { name: 'Add to cart' }),
  ]
  for (const control of controls) {
    const other = (await control.boundingBox())!
    const apart =
      box.x + box.width <= other.x ||
      other.x + other.width <= box.x ||
      box.y + box.height <= other.y ||
      other.y + other.height <= box.y
    expect(apart, `the readout lies over ${control}`).toBe(true)
  }
})

test('reports the cost of one frame', async ({ page }) => {
  test.skip(onGitHub, skippedOnGitHub)
  await page.goto('/?test=1')
  await rendered(page)
  const ms = await page.evaluate(() => window.__stage!.measureRenderCost(60))
  test.info().annotations.push({ type: 'renderMs', description: `${ms.toFixed(2)} ms per render` })
  expect(ms).toBeGreaterThan(0)
  expect(ms).toBeLessThan(budgets.frameMsMax)
  expect(await page.evaluate(() => window.__stage!.stats().renderMs)).toBe(ms)
})

test('the cost of one frame stays out of the frame timing', async ({ page }) => {
  test.skip(onGitHub, skippedOnGitHub)
  await page.goto('/?test=1')
  await rendered(page)
  // Long enough for the average of the last 60 frames to hold steady frames only.
  await page.waitForTimeout(2000)
  const { before, after, blocked } = await page.evaluate(async () => {
    const stage = window.__stage!
    const before = stage.stats().frameMs
    // Each render is held for 20 ms here, so that the blocked interval is far larger than the noise
    // between frames on any GPU.
    const renderer = window.__renderer__!
    const render = renderer.render
    renderer.render = (scene, camera) => {
      const until = performance.now() + 20
      while (performance.now() < until);
      render.call(renderer, scene, camera)
    }
    const blocked = stage.measureRenderCost(30) * 30
    renderer.render = render
    for (let i = 0; i < 10; i++) await new Promise(requestAnimationFrame)
    return { before, after: stage.stats().frameMs, blocked }
  })
  test.info().annotations.push({
    type: 'frameMs',
    description: `${before.toFixed(2)} before, ${after.toFixed(2)} after, ${blocked.toFixed(0)} ms blocked`,
  })
  // Counted as one of the 60 frames, the blocked interval would add blocked / 60 to the average.
  expect(after - before).toBeLessThan(blocked / 60 / 2)
})

const source = (page: Page) => page.evaluate(() => window.__stage!.stats().source)

/** Aborts the loads of files with this ending, but not the module request that gives their address. Counts the aborts. */
const abortFiles = async (page: Page, ending: 'glb' | 'ktx2') => {
  const count = { aborted: 0 }
  await page.route(new RegExp(`\\.${ending}(\\?|$)`), (route) => {
    if (route.request().resourceType() === 'script') return route.continue()
    count.aborted += 1
    return route.abort()
  })
  return count
}

const sizeMm = (page: Page, name: string) =>
  page.evaluate((n) => {
    window.scene!.updateMatrixWorld(true)
    const lo = [Infinity, Infinity, Infinity]
    const hi = [-Infinity, -Infinity, -Infinity]
    window.scene!.getObjectByName(n)!.traverse((m: any) => {
      if (!m.geometry) return
      m.geometry.computeBoundingBox()
      const box = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)
      box.min.toArray().forEach((v: number, i: number) => (lo[i] = Math.min(lo[i], v)))
      box.max.toArray().forEach((v: number, i: number) => (hi[i] = Math.max(hi[i], v)))
    })
    const mm = (v: number) => Math.round(v * 10000) / 10 + 0
    return { w: mm(hi[0] - lo[0]), h: mm(hi[1] - lo[1]), bottom: mm(lo[1]), top: mm(hi[1]) }
  }, name)

test('shows the real bottle', async ({ page }) => {
  await openStage(page, '')
  expect(await source(page)).toBe('model')
})

test('the real bottle keeps the stand-in sizes', async ({ page }) => {
  await openStage(page, '')
  expect(await sizeMm(page, 'product')).toEqual({ w: 58, h: 275, bottom: 0, top: 275 })
  expect(await sizeMm(page, 'label')).toEqual({ w: 44, h: 118.8, bottom: 29.7, top: 148.5 })
})

test('the parts are not scaled', async ({ page }) => {
  // A scaled glass mesh would lose its thickness: three.js multiplies thickness by the mesh's scale.
  await openStage(page, '')
  const scales = await page.evaluate(() =>
    ['glass', 'liquid', 'label', 'cap'].map((n) => {
      const m = window.scene!.getObjectByName(n)!
      window.scene!.updateMatrixWorld(true)
      // The length of each column of the world matrix is the scale along that axis.
      const e = m.matrixWorld.elements
      return [0, 4, 8].map((i) => Math.round(Math.hypot(e[i], e[i + 1], e[i + 2]) * 1000) / 1000)
    }),
  )
  expect(scales).toEqual([
    [1, 1, 1],
    [1, 1, 1],
    [1, 1, 1],
    [1, 1, 1],
  ])
})

test('falls back to the stand-in when the model is missing', async ({ page }) => {
  const errors: Error[] = []
  page.on('pageerror', (e) => errors.push(e))
  const files = await abortFiles(page, 'glb')
  await openStage(page, '')
  expect(files.aborted).toBeGreaterThan(0)
  expect(await source(page)).toBe('standin')
  await page.getByRole('button', { name: 'Add to cart' }).click()
  await expect(page.getByRole('button', { name: 'Cart, 1 item' })).toBeVisible()
  expect(errors).toEqual([])
})

test('keeps a plain label when its textures are missing', async ({ page }) => {
  const errors: Error[] = []
  page.on('pageerror', (e) => errors.push(e))
  const files = await abortFiles(page, 'ktx2')
  await openStage(page, '')
  expect(files.aborted).toBeGreaterThan(0)
  expect(await source(page)).toBe('model')
  expect(await page.evaluate(() => (window.scene!.getObjectByName('label') as any).material.map)).toBeNull()
  expect(errors).toEqual([])
})

test('the label texture stays compressed on the GPU', async ({ page }) => {
  await openStage(page, '')
  const s = await page.evaluate(() => window.__stage!.stats())
  expect(s.labelFormat).not.toBe('')
  expect(s.labelFormat).not.toBe('rgba')
})

test('the stand-in can be asked for', async ({ page }) => {
  await openStage(page, 'model=standin')
  expect(await source(page)).toBe('standin')
})

test('a variant change on the real bottle swaps the label texture', async ({ page }) => {
  await openStage(page, '')
  // The label is plain, with no texture, until the new variant's textures have arrived. An empty name is
  // polled again; a throw would end the poll at once.
  const name = () =>
    page.evaluate(() => ((window.scene!.getObjectByName('label') as any).material.map?.name ?? '') as string)
  expect(await name()).toContain('early-harvest')
  await page.getByRole('radio', { name: 'Late Harvest' }).click()
  await expect.poll(name).toContain('late-harvest')
})

test('adding before the bottle has arrived plays no flight', async ({ page }) => {
  // The model is held back until the test lets it through.
  let arrive!: () => void
  const held = new Promise<void>((r) => (arrive = r))
  await page.route(/\.glb(\?|$)/, async (route) => {
    if (route.request().resourceType() !== 'script') await held
    await route.continue()
  })
  await page.goto('/')
  await page.waitForFunction(() => !!window.__stage)
  const rest = await sample(page)
  await page.getByRole('button', { name: 'Add to cart' }).click()
  await expect(page.getByRole('button', { name: 'Cart, 1 item' })).toBeVisible()
  // Through the time of a flight nothing moves, and the shadow does not fade.
  for (let i = 0; i < 5; i++) {
    await page.waitForTimeout(100)
    expectAtRest(await sample(page), rest)
  }
  expect(await source(page)).toBe('loading')

  arrive()
  await rendered(page)
  expectAtRest(await sample(page), rest)
  // With the bottle there, the next add flies as usual.
  await page.getByRole('button', { name: 'Add to cart' }).click()
  const flight = await sampleFlight(page)
  expect(Math.min(...flight.map((f) => f.s.scale))).toBeLessThan(0.3)
  await expect(page.getByRole('button', { name: 'Cart, 2 items' })).toBeVisible()
})

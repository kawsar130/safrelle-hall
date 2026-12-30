import * as THREE from 'three'
import { stageBackground } from '../brand/theme'
import type { Product, Variant } from '../data/catalog'
import type { DeviceTier } from '../device/deviceTier'
import { createQualityScaler, qualityLevels } from '../device/qualityScaler'
import { frozenClock, realClock } from '../engine/clock'
import { createLoop } from '../engine/loop'
import { createRotationModel } from '../engine/rotationModel'
import { createZoomModel } from '../engine/zoomModel'
import { ARRIVAL_SCALE, createAddToCartAnimation } from './addToCartAnimation'
import { createAssetLoaders } from './assetLoaders'
import { bottleDimensions } from './bottleGeometry'
import { cameraPose, clientToWorld, closerLabelFill, projectBounds, type ScreenRect } from './framing'
import { liquidColour, type LoadTexture } from './oilBottle'
import { createPointerGesture, type PointerInput } from './pointerGesture'
import { createProductBottle, type BottleSource } from './productBottle'
import {
  createBackgroundGradient,
  createContactShadow,
  createLabelEnvironment,
  createStudioEnvironment,
  createStudioLights,
  lightFloor,
} from './studio'
import type { TestMode } from './testMode'

export type StageOptions = {
  product: Product
  variant: Variant
  tier: DeviceTier
  reducedMotion: boolean
  test: TestMode
  onGrab?(): void
  onRelease?(): void
  onTick?(): void
  onContextLost?(): void
  /** Called when the closer view is turned on or off, from any input. */
  onZoomChange?(closer: boolean): void
}

export type StageStats = {
  calls: number
  triangles: number
  frameMs: number
  /** What `measureRenderCost` returned last, or 0 before it has run. */
  renderMs: number
  level: number
  renderer: string
  /** Which bottle is on the stage. */
  source: BottleSource
  /** The format of the texture on the label, or '' when there is none. */
  labelFormat: string
}

/**
 * Where the bottle sits: its centre at `centerX` (0–1) of the canvas width, its height `fill` (0–1) of
 * the canvas height. In the closer view the label keeps `closerInsetPx` (default 0) clear at the
 * canvas's top and bottom, for the buttons laid over the stage.
 */
export type StageFrame = { centerX: number; fill: number; closerInsetPx?: number }

export type Stage = {
  setVariant(v: Variant): void
  /** Moves the camera so the bottle fills `fill` of the height and shifts the picture so its centre is at `centerX`. */
  setFrame(frame: StageFrame): void
  /** Plays the add-to-cart flight toward the client position `toClient` (CSS pixels), or up and to the right without one. */
  playAddToCart(toClient?: { x: number; y: number }): void
  /** Turns the bottle by `rad` around its upright axis, as a key press does. */
  turnBy(rad: number): void
  /** Turns the closer view of the label on or off. */
  setZoom(closer: boolean): void
  zoomed(): boolean
  resize(): void
  stats(): StageStats
  /**
   * Renders the scene `frames` times (default 30) one after another, waits for the GPU, and returns
   * the milliseconds per render.
   */
  measureRenderCost(frames?: number): number
  /** True once the ready signal (`data-rendered`) is set: the bottle and its label are on screen. */
  rendered(): boolean
  /** Bounds of the named object (default 'product') in client CSS pixels. */
  screenBounds(objectName?: string): ScreenRect
  dispose(): void
}

const FOV_DEG = 30
const FILL = 0.6
const FRAME_WINDOW = 60
// AgX compresses highlights more than Neutral, so it needs more exposure for the same paper white: at 3.8 the
// label's plain paper is as bright as under Neutral at 1.3, so the two can be compared side by side.
// Neutral 1.3 puts the label's paper close to parchment; the glass's tint takes the oil back to its colour.
const EXPOSURE = { agx: 3.8, neutral: 1.3 }

function gpuName(renderer: THREE.WebGLRenderer): string {
  const gl = renderer.getContext()
  const ext = gl.getExtension('WEBGL_debug_renderer_info')
  return ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : ''
}

export function createStage(canvas: HTMLCanvasElement, opts: StageOptions): Stage {
  const { product, test } = opts

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.toneMapping = test.tone === 'neutral' ? THREE.NeutralToneMapping : THREE.AgXToneMapping
  renderer.toneMappingExposure = EXPOSURE[test.tone]

  const levels = qualityLevels(opts.tier)
  let level = test.enabled ? Math.min(test.quality ?? 0, levels.length - 1) : 0
  const scaler = test.enabled ? null : createQualityScaler(levels.length)
  const pixelRatioFor = (i: number) => (test.enabled ? 1 : Math.min(window.devicePixelRatio || 1, levels[i].pixelRatio))
  renderer.setPixelRatio(pixelRatioFor(level))

  const scene = new THREE.Scene()
  scene.name = 'inspection'
  const environment = createStudioEnvironment(renderer)
  scene.environment = environment
  const labelEnvironment = createLabelEnvironment(renderer)
  const backgroundColours = stageBackground(product.category)
  let background: THREE.Texture | null = null
  const lights = createStudioLights()
  scene.add(lights)

  // The stand-in's label load is tracked so the ready signal waits for it, whether it succeeds or fails.
  // Labels get the GPU's full anisotropic filtering, so the text stays sharp when the bottle is turned.
  const loader = new THREE.TextureLoader()
  const maxAnisotropy = renderer.capabilities.getMaxAnisotropy()
  let labelsPending = 0
  const loadTexture: LoadTexture = (url) => {
    labelsPending += 1
    const request = loader.loadAsync(url).then((texture) => {
      texture.anisotropy = maxAnisotropy
      return texture
    })
    request.then(
      () => (labelsPending -= 1),
      () => (labelsPending -= 1),
    )
    return request
  }

  const loaders = createAssetLoaders(renderer)
  const bottle = createProductBottle(product, opts.variant, levels[level], {
    loadModel: loaders.loadModel,
    loadKtx2: (url) =>
      loaders.loadKtx2(url).then((texture) => {
        texture.anisotropy = maxAnisotropy
        return texture
      }),
    loadTexture,
    labelEnvironment,
    forceStandin: test.model === 'standin',
  })
  let bottleSettled = false
  scene.add(bottle.group)
  const dims = bottleDimensions({
    height: product.size_mm.height,
    width: product.size_mm.width,
    depth: product.size_mm.depth,
  })
  const footprintRadius = Math.hypot(dims.widthM, dims.depthM) / 2
  const shadow = createContactShadow(footprintRadius * 2)
  scene.add(shadow)
  // The oil's light on the floor shows once the bottle is there, and changes colour with it.
  let shownVariant = opts.variant
  const lightWithBottle = () => {
    if (bottleSettled) lightFloor(shadow, liquidColour(shownVariant))
  }
  void bottle.ready.then(() => {
    bottleSettled = true
    lightWithBottle()
  })
  const showVariant = (v: Variant) => {
    shownVariant = v
    bottle.setVariant(v)
    lightWithBottle()
  }

  const camera = new THREE.PerspectiveCamera(FOV_DEG, 1, 0.01, 10)
  camera.name = 'inspection-camera'
  let frame: StageFrame = { centerX: 0.5, fill: FILL }

  // The closer view. In test mode it is exactly what the URL says and changes jump, never ease.
  const zoom = createZoomModel({ reducedMotion: opts.reducedMotion || test.enabled })
  zoom.set(test.enabled && test.zoom === true)
  let zoomValue = zoom.update(0)
  // Moving the camera leaves its projection, and so the view offset from `resize`, untouched.
  // The label's share of the height in the closer view; set from the canvas's height by resize() and setFrame().
  let closerFill = closerLabelFill(canvas.clientHeight, frame.closerInsetPx ?? 0)
  function placeCamera(): void {
    const pose = cameraPose(dims, FOV_DEG, frame.fill, closerFill, camera.aspect, zoomValue)
    camera.position.set(0, pose.y, pose.z)
    camera.lookAt(0, pose.y, 0)
  }
  placeCamera()
  function setZoom(closer: boolean): void {
    if (zoom.closer() === closer) return
    zoom.set(closer)
    opts.onZoomChange?.(closer)
  }

  const turnsOnVariantChange = !opts.reducedMotion && !test.enabled
  // The variant waiting for the bottle's back to face the camera, and the shown yaw where the turn began.
  let pendingVariant: Variant | null = null
  let turnStartYaw = 0
  let shownYaw = 0
  const applyPendingVariant = () => {
    if (!pendingVariant) return
    showVariant(pendingVariant)
    pendingVariant = null
  }

  // The bottle's rest position, in its parent's space: the flight starts and ends here.
  const restPosition = bottle.group.position.clone()
  // The group's origin is the bottle's base, and it scales about it. Its height at rest, in its parent's units.
  const restHeight = dims.heightM * bottle.group.scale.y
  const addToCart = createAddToCartAnimation(bottle.group, shadow, !opts.reducedMotion && !test.enabled)

  // Input: dragging turns the bottle through the spring model.
  const rotation = createRotationModel({ reducedMotion: opts.reducedMotion, idle: !test.enabled })
  // The gesture picks the one pointer that holds the bottle and when the grab and release sounds play.
  canvas.style.touchAction = 'pan-y'
  const gesture = createPointerGesture()
  const input = (e: PointerEvent): PointerInput => ({
    pointerId: e.pointerId,
    pointerType: e.pointerType,
    button: e.button,
    x: e.clientX,
    y: e.clientY,
  })
  const onPointerDown = (e: PointerEvent) => {
    const { accepted, grab } = gesture.down(input(e))
    if (!accepted) return
    canvas.setPointerCapture?.(e.pointerId)
    rotation.pointerDown(e.clientX, e.clientY)
    canvas.dataset.dragging = 'true'
    if (grab) opts.onGrab?.()
  }
  const onPointerMove = (e: PointerEvent) => {
    const { accepted, grab } = gesture.move(input(e))
    if (!accepted) return
    rotation.pointerMove(e.clientX, e.clientY)
    if (grab) opts.onGrab?.()
  }
  const onPointerUp = (e: PointerEvent) => {
    const { accepted, release } = gesture.end(input(e))
    if (!accepted) return
    rotation.pointerUp()
    delete canvas.dataset.dragging
    if (release) opts.onRelease?.()
  }
  canvas.addEventListener('pointerdown', onPointerDown)
  canvas.addEventListener('pointermove', onPointerMove)
  canvas.addEventListener('pointerup', onPointerUp)
  canvas.addEventListener('pointercancel', onPointerUp)

  // A double-click toggles the closer view. The second press must not start a text selection.
  const onMouseDown = (e: MouseEvent) => {
    if (e.detail > 1) e.preventDefault()
  }
  const onDoubleClick = () => setZoom(!zoom.closer())
  // The wheel moves closer or back only where it cannot scroll the page (or with ctrl, a pinch on a
  // trackpad); only then does it keep the event from the page.
  const onWheel = (e: WheelEvent) => {
    const page = document.scrollingElement
    const pageCannotScroll = !page || page.scrollHeight <= window.innerHeight
    if (!e.ctrlKey && !pageCannotScroll) return
    if (e.deltaY === 0) return
    e.preventDefault()
    setZoom(e.deltaY < 0)
  }
  canvas.addEventListener('mousedown', onMouseDown)
  canvas.addEventListener('dblclick', onDoubleClick)
  canvas.addEventListener('wheel', onWheel, { passive: false })

  // Real frame intervals, for stats and the quality scaler. They never move anything on screen.
  const frameTimes: number[] = []
  let lastFrameAt: number | null = null
  function measureFrame(): void {
    // A hidden tab is not a slow GPU: feed nothing while hidden.
    if (document.hidden) {
      lastFrameAt = null
      return
    }
    const now = performance.now()
    if (lastFrameAt !== null) {
      const ms = now - lastFrameAt
      frameTimes.push(ms)
      if (frameTimes.length > FRAME_WINDOW) frameTimes.shift()
      if (scaler) {
        const next = scaler.sample(ms)
        if (next !== level) {
          level = next
          renderer.setPixelRatio(pixelRatioFor(level))
          bottle.setQuality(levels[level])
        }
      }
    }
    lastFrameAt = now
  }

  // When the tab comes back, start the quality window afresh and skip the first interval.
  function onVisibilityChange(): void {
    if (document.hidden) return
    scaler?.reset()
    lastFrameAt = null
  }
  document.addEventListener('visibilitychange', onVisibilityChange)

  const loop = createLoop({
    clock: test.enabled ? frozenClock() : realClock(),
    update(dt) {
      measureFrame()
      const pose = rotation.update(dt)
      shownYaw = pose.yaw
      // Swap at half the turn, or as soon as the turn is over (the visitor took hold of the bottle).
      if (pendingVariant && (pose.yaw >= turnStartYaw + Math.PI || !rotation.spinning())) applyPendingVariant()
      if (test.enabled) bottle.group.rotation.set(0, ((test.yawDeg ?? 0) * Math.PI) / 180, 0)
      else bottle.group.rotation.set(pose.pitch, pose.yaw, 0)
      if (pose.tick) opts.onTick?.()
      const nextZoom = zoom.update(dt)
      if (nextZoom !== zoomValue) {
        zoomValue = nextZoom
        placeCamera()
      }
    },
    render() {
      const settled = bottleSettled && labelsPending === 0
      renderer.render(scene, camera)
      if (settled && canvas.dataset.rendered !== 'true') canvas.dataset.rendered = 'true'
    },
  })

  // Sizes the renderer and applies the current frame. The view offset slides the picture sideways
  // without turning the camera, so the bottle is still seen straight on, just off-centre; it lives in
  // the projection matrix, so projected bounds stay true. The gradient behind it moves with it.
  function resize(): void {
    const width = canvas.clientWidth
    const height = canvas.clientHeight
    if (width === 0 || height === 0) return
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.setViewOffset(width, height, (0.5 - frame.centerX) * width, 0, width, height)
    camera.updateProjectionMatrix()
    // The closer view depends on the stage's shape.
    closerFill = closerLabelFill(height, frame.closerInsetPx ?? 0)
    placeCamera()
    background?.dispose()
    background = createBackgroundGradient(backgroundColours, width / height, frame.centerX)
    scene.background = background
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()

  const onContextLost = (e: Event) => {
    e.preventDefault()
    loop.stop()
    opts.onContextLost?.()
  }
  canvas.addEventListener('webglcontextlost', onContextLost)

  const renderedBy = gpuName(renderer)
  let renderMs = 0

  const stage: Stage = {
    setVariant(v) {
      if (!turnsOnVariantChange) {
        showVariant(v)
        return
      }
      if (rotation.spinning()) {
        // A turn is under way: before the swap the newer variant replaces the pending one, after it, apply at once.
        if (pendingVariant) pendingVariant = v
        else showVariant(v)
        return
      }
      pendingVariant = v
      turnStartYaw = shownYaw
      rotation.spin(2 * Math.PI)
    },
    setFrame(next) {
      if (
        next.centerX === frame.centerX &&
        next.fill === frame.fill &&
        (next.closerInsetPx ?? 0) === (frame.closerInsetPx ?? 0)
      )
        return
      frame = { ...next }
      // Placed here too, as resize() does nothing while the canvas has no size.
      closerFill = closerLabelFill(canvas.clientHeight, frame.closerInsetPx ?? 0)
      placeCamera()
      resize()
    },
    turnBy(rad) {
      rotation.turnBy(rad)
    },
    playAddToCart(toClient) {
      // No flight before the bottle is on the stage: it would arrive in the middle of it.
      if (bottle.source() === 'loading') return
      const parent = bottle.group.parent ?? scene
      parent.updateMatrixWorld()
      camera.updateMatrixWorld()
      const restWorld = parent.localToWorld(restPosition.clone())
      // The arriving bottle has the same size on screen in every view: in the closer view the camera
      // is nearer, so the bottle arrives smaller in the scene by the ratio of the two distances.
      const normalZ = cameraPose(dims, FOV_DEG, frame.fill, closerFill, camera.aspect, 0).z
      const arrivalScale = (ARRIVAL_SCALE * (camera.position.z - restWorld.z)) / (normalZ - restWorld.z)
      if (!toClient) {
        addToCart.play(undefined, arrivalScale)
        return
      }
      // The flight ends where the screen point meets the plane through the bottle's rest position,
      // facing the camera. The bottle's position is in its parent's space (the scene, at identity
      // today), so the world point is converted into it.
      const fallbackWorld = restWorld.clone().add(new THREE.Vector3(0.25, 0.3, 0))
      const world = clientToWorld(
        camera,
        canvas.getBoundingClientRect(),
        toClient.x,
        toClient.y,
        restWorld.z,
        fallbackWorld,
      )
      // Aim the bottle's centre, not its base, at the point: the base goes half the arrival height lower.
      const base = parent.worldToLocal(world)
      base.y -= (restHeight * arrivalScale) / 2
      addToCart.play(base, arrivalScale)
    },
    setZoom,
    zoomed: () => zoom.closer(),
    resize,
    stats() {
      const frameMs = frameTimes.length ? frameTimes.reduce((a, b) => a + b, 0) / frameTimes.length : 0
      return {
        calls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        frameMs,
        renderMs,
        level,
        renderer: renderedBy,
        source: bottle.source(),
        labelFormat: bottle.labelFormat(),
      }
    },
    measureRenderCost(frames = 30) {
      const gl = renderer.getContext()
      const pixel = new Uint8Array(4)
      const start = performance.now()
      for (let i = 0; i < frames; i++) renderer.render(scene, camera)
      // Reading a pixel back makes the CPU wait until the GPU has done all the renders.
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
      renderMs = (performance.now() - start) / frames
      // The renders held up the loop: skip the interval they fall in, so it is neither shown in the
      // frame time nor fed to the quality scaler.
      lastFrameAt = null
      return renderMs
    },
    rendered: () => canvas.dataset.rendered === 'true',
    screenBounds(objectName = 'product') {
      const object = scene.getObjectByName(objectName)
      if (!object) throw new Error(`No object named "${objectName}" in the scene`)
      scene.updateMatrixWorld(true)
      camera.updateMatrixWorld()
      const box = new THREE.Box3().setFromObject(object)
      return projectBounds(box, camera, canvas.getBoundingClientRect())
    },
    dispose() {
      pendingVariant = null
      addToCart.kill()
      loop.stop()
      observer.disconnect()
      canvas.removeEventListener('pointerdown', onPointerDown)
      canvas.removeEventListener('pointermove', onPointerMove)
      canvas.removeEventListener('pointerup', onPointerUp)
      canvas.removeEventListener('pointercancel', onPointerUp)
      canvas.removeEventListener('mousedown', onMouseDown)
      canvas.removeEventListener('dblclick', onDoubleClick)
      canvas.removeEventListener('wheel', onWheel)
      canvas.removeEventListener('webglcontextlost', onContextLost)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      delete canvas.dataset.rendered
      delete canvas.dataset.dragging
      bottle.dispose()
      loaders.dispose()
      environment.dispose()
      labelEnvironment.dispose()
      background?.dispose()
      const shadowMaterial = shadow.material as THREE.MeshBasicMaterial
      shadowMaterial.map?.dispose()
      shadowMaterial.dispose()
      shadow.geometry.dispose()
      renderer.dispose()
      if (window.__stage === stage) {
        delete window.scene
        delete window.__THREE_CAMERA__
        delete window.__renderer__
        delete window.__stage
      }
    },
  }

  if (import.meta.env.DEV || test.enabled) {
    window.scene = scene
    window.__THREE_CAMERA__ = camera
    window.__renderer__ = renderer
    window.__stage = stage
  }

  loop.start()
  return stage
}

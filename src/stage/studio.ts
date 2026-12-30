import * as THREE from 'three'
import { FILL_Y, fillShade, floorShade, softBox, softEdges, softStrip, type Shade } from './studioShades'

export type Vec3 = [number, number, number]

// Light colours of the environment panels; the direct rim shares the cool one.
export const KEY_WARM = '#FFC184' // about 3400 K, the owner's choice (decisions.md, 2026-12-26)
export const RIM_COOL = '#E8F0FF'
/** `along` is the direction of the panel's long side; default is straight up. */
export type Panel = {
  name: string
  colour: string
  intensity: number
  width: number
  height: number
  at: Vec3
  along?: Vec3
  /** How the brightness varies across the panel; without one it is evenly bright. */
  shade?: Shade
}

// The shares of its width (and, for the high box, height) over which each edge of a panel fades to dark.
const KEY_FEATHER = 0.3
const RIM_FEATHER = 0.3
const HIGH_FEATHER = 0.3
const KEY_FOOT_M = 1.1 // metres over which the key's lower end fades in

// Unlit panels around the origin. Their reflections are the studio lights.
export const PANELS: Panel[] = [
  // Warm (3400 K) key, upper left: the main directional light. A long soft strip, 100° from the camera, that
  // sweeps from the left up and back over the top: it lights the left side, gives the front a little of its
  // warmth and draws a gold line down the left of the neck, the shoulder and the body. Turned further to the
  // front it made the paper pink; further back it hardly lit the front. Its lower end, which reaches forward
  // at eye level, fades in: at full strength a face turned by 30° mirrored it as a gold sheet.
  {
    name: 'key',
    colour: KEY_WARM,
    intensity: 12,
    width: 0.5,
    height: 4.2,
    at: [-1.45, 0.88, -0.25],
    along: [0.1, 0.55, -0.83],
    shade: softStrip(KEY_FEATHER, KEY_FOOT_M),
  },
  // Cool-neutral strip behind, to the right, at 124° from the camera: it outlines the glass's right edge.
  // A flat face turned by half a strip's angle mirrors all of it, so it is placed where the faces of the
  // usual views (turned by 0°, 20°, 70° or 90°) do not: at 141° it made faces turned by 70° white sheets.
  {
    name: 'rim',
    colour: RIM_COOL,
    intensity: 4,
    width: 0.8,
    height: 4,
    at: [2.12, 0.3, -1.43],
    shade: softEdges(RIM_FEATHER),
  },
  // Low white fill from the front, lit at its two sides, high up and along one narrow strip (see fillShade).
  // Large and soft, and the weakest light per unit of area.
  { name: 'fill', colour: '#FFFFFF', intensity: 3.4, width: 10, height: 6, at: [0, FILL_Y, 2.6], shade: fillShade },
  // The fill's bounce off the floor, warm white, behind and below (see floorShade). It is behind the bottle,
  // so it adds no light to what faces the camera.
  {
    name: 'floor',
    colour: '#FFF2E0',
    intensity: 4,
    width: 1.9,
    height: 2.4,
    at: [0, -1.05, -1.1],
    shade: floorShade,
  },
  // A small bright soft box in front to the right (46°), a little above eye level (13°). Flat faces mirror
  // only what is nearer eye level, so they stay clear of it; the shoulder catches it as a crisp highlight when
  // the bottle is turned, and the brass foil, which is rough, lightens a little with it. It is small: it gives
  // the front less light than the key does.
  {
    name: 'high',
    colour: '#FFFFFF',
    intensity: 18,
    width: 0.4,
    height: 0.4,
    at: [1.91, 0.61, 1.85],
    shade: softBox(HIGH_FEATHER),
  },
]

// The resolution of a panel's shade: far more than the environment map can show.
const SHADE_PIXELS = [256, 128] as const

/** The shade as a texture that multiplies the panel's colour. */
function shadeTexture(panel: Panel, shade: Shade): THREE.DataTexture {
  const [width, height] = SHADE_PIXELS
  const data = new Uint8Array(width * height * 4)
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const right = ((x + 0.5) / width - 0.5) * panel.width
      const up = ((y + 0.5) / height - 0.5) * panel.height
      const level = Math.round(255 * shade(right, up, panel.width, panel.height))
      data.set([level, level, level, 255], 4 * (y * width + x))
    }
  const texture = new THREE.DataTexture(data, width, height)
  texture.name = `${panel.name}-shade`
  texture.magFilter = THREE.LinearFilter
  texture.minFilter = THREE.LinearFilter
  texture.needsUpdate = true
  return texture
}

// The label's own light: one small patch that only the label mirrors, added to its own copy of the studio. In the
// studio itself, the glass face behind the label would mirror it too. Found by looking. The bake tests depth, so
// the fill panel, which is nearer there, hides the top of the patch: it shows from about 7° below eye level.
const LABEL_PATCH_M = 2.66 // how far from the bottle, about the other panels' distance
const LABEL_FILL_DEG = { right: 0, wide: 20, up: [-13, -5] } as const

/** A patch spanning those angles, to the right of the camera and above eye level, facing the bottle. */
function patch(
  name: string,
  intensity: number,
  { right, wide, up }: { right: number; wide: number; up: readonly [number, number] },
  shade: Shade,
): Panel {
  const tan = (degrees: number) => Math.tan(THREE.MathUtils.degToRad(degrees))
  const [foot, top] = [LABEL_PATCH_M * tan(up[0]), LABEL_PATCH_M * tan(up[1])]
  const turn = THREE.MathUtils.degToRad(right)
  const at: Vec3 = [LABEL_PATCH_M * Math.sin(turn), (foot + top) / 2, LABEL_PATCH_M * Math.cos(turn)]
  return { name, colour: '#FFFFFF', intensity, width: 2 * LABEL_PATCH_M * tan(wide / 2), height: top - foot, at, shade }
}

export const LABEL_PANELS: Panel[] = [
  // Low in front, which the frame's lower line mirrors in the closer view: without it the line read dark brown.
  patch('label-fill', 3.5, LABEL_FILL_DEG, softBox(0.3, 0.15)),
]

/** A panel as a glowing rectangle that faces the bottle. */
function panelMesh(p: Panel): THREE.Mesh {
  const material = new THREE.MeshBasicMaterial({
    color: new THREE.Color(p.colour).multiplyScalar(p.intensity),
    map: p.shade ? shadeTexture(p, p.shade) : null,
    side: THREE.DoubleSide,
    toneMapped: false,
  })
  material.name = p.name
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(p.width, p.height), material)
  panel.name = p.name
  panel.position.set(...p.at)
  if (p.along) panel.up.set(...p.along).normalize()
  panel.lookAt(0, 0, 0)
  return panel
}

/** The studio as a scene of glowing panels, for baking into an environment map. */
export function buildStudioRig(): THREE.Scene {
  const rig = new THREE.Scene()
  rig.name = 'studio-rig'
  for (const p of PANELS) rig.add(panelMesh(p))
  return rig
}

/** The studio as the label sees it: with its own patches, which add their light to whatever is behind them. */
export function buildLabelRig(): THREE.Scene {
  const rig = buildStudioRig()
  rig.name = 'label-rig'
  for (const p of LABEL_PANELS) {
    const mesh = panelMesh(p)
    const material = mesh.material as THREE.MeshBasicMaterial
    material.blending = THREE.AdditiveBlending
    material.transparent = true // drawn after the studio's panels
    material.depthWrite = false
    rig.add(mesh)
  }
  return rig
}

/** Bakes the studio rig into a prefiltered environment map. Disposing the texture frees its render target. */
export function createStudioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  return bake(renderer, buildStudioRig(), 'studio-environment')
}

/** The same for the label's own studio. */
export function createLabelEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  return bake(renderer, buildLabelRig(), 'label-environment')
}

// How much the environment map is blurred, in radians. A little more than the 0.04 it was, which broke the thin
// highlight on the shoulder into beads; at 0.07 the spread sheen took the oil over 4 (CIE Lab) from the
// catalog's colour.
const ENVIRONMENT_BLUR = 0.05

/** Bakes a rig into a prefiltered environment map and frees the rig. */
function bake(renderer: THREE.WebGLRenderer, rig: THREE.Scene, name: string): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer)
  const target = pmrem.fromScene(rig, ENVIRONMENT_BLUR)
  pmrem.dispose()
  rig.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return
    object.geometry.dispose()
    const material = object.material as THREE.MeshBasicMaterial
    material.map?.dispose()
    material.dispose()
  })
  const texture = target.texture
  texture.name = name
  texture.addEventListener('dispose', () => target.dispose())
  return texture
}

// The floor under the bottle. The contact shadow, by shares of its radius (twice the footprint): a soft oval,
// black at 50% in its middle and clear at its edge, and a darker core right under the heel that reaches just
// past the footprint's corners. Without the core the bottle seemed to hover. The key is on the upper left, so
// the oval's middle is moved to the right, it reaches less far on the left, and the core is lighter there.
const SHADOW_FALL_M = 0.018
const SHADOW_LIT_REACH = 0.65 // the reach on the key's side, as a share of the radius
const SHADOW_LIT_CORE = 0.45 // the core's strength at the left foot
const SHADOW_SOFT = 0.5
const SHADOW_CORE = 0.5
const SHADOW_CORE_SHARES = [0.36, 0.53] as const // the core: full up to here, gone from here
// The key also throws the bottle's shadow to the right and a little toward the visitor, long and soft, so that
// the floor reads as a surface: from just left of the axis, fading out over its length. Metres.
const CAST = { from: -0.005, length: 0.2, towards: 0.01, halfWidth: 0.055, strength: 0.38 }
// How far the floor's disk reaches, as a share of the contact shadow's radius: far enough for the cast.
const SHADOW_SPAN = 2.6
const SHADOW_TEXELS = 256 // over the disk's width, about 1.7 mm each

/** How black the cast shadow is at a floor point, in metres from the bottle's axis (as `floorShadowAt`). */
function castShadowAt(x: number, z: number): number {
  const { smoothstep } = THREE.MathUtils
  const along = smoothstep(x, CAST.from, CAST.from + 0.03) * (1 - smoothstep(x, CAST.length * 0.3, CAST.length))
  const across = Math.exp(-(((z - CAST.towards * smoothstep(x, 0, CAST.length)) / CAST.halfWidth) ** 2))
  return CAST.strength * along * across
}

/**
 * How black the contact shadow is where its soft oval is `softShare` of the way out and its core
 * `coreShare`, the core at `coreStrength` of its full strength.
 */
export function contactShadowAlpha(softShare: number, coreShare = softShare, coreStrength = 1): number {
  const soft = SHADOW_SOFT * Math.max(0, 1 - softShare)
  const core = coreStrength * SHADOW_CORE * (1 - THREE.MathUtils.smoothstep(coreShare, ...SHADOW_CORE_SHARES))
  return 1 - (1 - soft) * (1 - core)
}

/** How black the shadow of radius `radiusM` is at a floor point, in metres from the bottle's axis: x to the
 * visitor's right, z toward them. */
export function floorShadowAt(x: number, z: number, radiusM: number): number {
  const dx = x - SHADOW_FALL_M
  const reach = dx > 0 ? radiusM - SHADOW_FALL_M : radiusM * SHADOW_LIT_REACH
  const soft = Math.hypot(dx / reach, z / radiusM)
  const toRight = THREE.MathUtils.smoothstep(x, -0.35 * radiusM, 0.15 * radiusM)
  const lit = THREE.MathUtils.lerp(SHADOW_LIT_CORE, 1, toRight)
  const contact = contactShadowAlpha(soft, Math.hypot(x, z) / radiusM, lit)
  return 1 - (1 - contact) * (1 - castShadowAt(x, z))
}

// The light that comes through the oil falls on the floor on the side away from the key, from the foot
// outwards: an ellipse, in metres from the bottle's axis (x to the visitor's right, z toward them), with the
// share of the colour it adds at its middle. Found by looking: further out it read as a coloured spot.
const FLOOR_LIGHT = { x: 0.026, z: -0.004, halfX: 0.046, halfZ: 0.042, share: 0.24 }
// Light that has come through a liquid is brighter than the liquid looks.
const FLOOR_LIGHT_GAIN = 1.8
// The thick base bends the light into a soft arc on the floor under the bottle, which shows through the base from
// in front: a bend of light, as in thick glass. It bows toward the visitor at its ends, its crest is brightest toward
// the key's side and fades toward the ends, and it trails off more slowly toward the visitor than away, so that it
// has no hard edge. The soft foot of that tail reaches further along (`foot`) and lifts the bottom of the base, so
// that the heel's edge does not stand out as a line. It ends at the heel's front edge: none spills onto the floor in
// front. Metres.
const BASE_ARC = {
  z: -0.008,
  bow: 0.012,
  at: -0.006,
  reach: 0.018,
  foot: 0.048,
  end: 0.034,
  back: 0.009,
  front: 0.05,
  share: 0.25,
}
const BASE_ARC_FOOT = [0.022, 0.033] as const // toward the visitor: fading from here, gone by the heel's front

/** The share of the light's colour in the base's arc at a floor point, in metres from the bottle's axis. */
export function baseArcAt(x: number, z: number): number {
  const across = z - (BASE_ARC.z + BASE_ARC.bow * (x / BASE_ARC.end) ** 2)
  const width = across < 0 ? BASE_ARC.back : BASE_ARC.front
  const reach = THREE.MathUtils.lerp(BASE_ARC.reach, BASE_ARC.foot, THREE.MathUtils.smoothstep(across, 0, 0.02))
  const along =
    Math.exp(-(((x - BASE_ARC.at) / reach) ** 2)) *
    (1 - THREE.MathUtils.smoothstep(Math.abs(x), 0.6 * BASE_ARC.end, BASE_ARC.end))
  const under = 1 - THREE.MathUtils.smoothstep(z, ...BASE_ARC_FOOT)
  return BASE_ARC.share * Math.exp(-((across / width) ** 2)) * along * under
}

/** The share of the light's colour that the floor gets at a point, in metres from the bottle's axis. */
function floorLightAt(x: number, z: number): number {
  const out = Math.hypot((x - FLOOR_LIGHT.x) / FLOOR_LIGHT.halfX, (z - FLOOR_LIGHT.z) / FLOOR_LIGHT.halfZ)
  return FLOOR_LIGHT.share * (1 - THREE.MathUtils.smoothstep(out, 0, 1)) + baseArcAt(x, z)
}

/** Lights the floor beside the bottle with the colour of its oil. Until then the floor has the shadow alone. */
export function lightFloor(shadow: THREE.Mesh, oil: string): void {
  ;(shadow.material as THREE.MeshBasicMaterial).color.set(oil).multiplyScalar(FLOOR_LIGHT_GAIN)
}

/**
 * The shadow on the floor, darkest right under the bottle's heel and cast long to the right, with the oil's
 * light beside it and under the base once `lightFloor` gives it a colour. One mesh: the alpha is the shadow
 * alone, and the colour, premultiplied, the light's share of the material's colour. So black adds nothing, and
 * fading the material fades both. `radiusM` is the contact shadow's radius; the disk reaches further.
 */
export function createContactShadow(radiusM: number): THREE.Mesh {
  const data = new Uint8Array(SHADOW_TEXELS * SHADOW_TEXELS * 4)
  for (let y = 0; y < SHADOW_TEXELS; y++)
    for (let x = 0; x < SHADOW_TEXELS; x++) {
      const [u, v] = [(2 * (x + 0.5)) / SHADOW_TEXELS - 1, (2 * (y + 0.5)) / SHADOW_TEXELS - 1]
      // The texture's v runs away from the visitor. The colour is multiplied by the alpha as it is drawn.
      const [right, near] = [u * radiusM * SHADOW_SPAN, -v * radiusM * SHADOW_SPAN]
      const alpha = Math.hypot(u, v) < 1 ? floorShadowAt(right, near, radiusM) : 0
      const light = alpha > 0 ? Math.min(1, floorLightAt(right, near) / alpha) : 0
      const at = 4 * (y * SHADOW_TEXELS + x)
      data[at] = data[at + 1] = data[at + 2] = Math.round(255 * light)
      data[at + 3] = Math.round(255 * alpha)
    }
  const texture = new THREE.DataTexture(data, SHADOW_TEXELS, SHADOW_TEXELS)
  texture.name = 'contact-shadow'
  texture.colorSpace = THREE.SRGBColorSpace
  texture.magFilter = THREE.LinearFilter
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  // The floor is seen almost edge on: without this the core blurs away under the heel.
  texture.anisotropy = 8
  // The pixels are needed only until the GPU has them; the flight and the variant change only the material.
  texture.onUpdate = () => {
    texture.image.data = null
  }
  texture.needsUpdate = true
  const material = new THREE.MeshBasicMaterial({
    color: '#000000',
    map: texture,
    // Blended, but not marked transparent: three draws the clear glass's own view of the scene from the
    // unmarked things only, so the floor shows through its base.
    transparent: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    premultipliedAlpha: true,
    depthWrite: false,
    toneMapped: false,
  })
  material.name = 'contact-shadow'
  const geometry = new THREE.CircleGeometry(radiusM * SHADOW_SPAN, 64)
  geometry.rotateX(-Math.PI / 2)
  const shadow = new THREE.Mesh(geometry, material)
  shadow.name = 'contact-shadow'
  shadow.position.y = 0.0005
  // Before everything else on the stage: it lies on the floor, so it is behind it all. See-through things that
  // write their depth, drawn after it, never hide it, whatever the tilt.
  shadow.renderOrder = -1
  return shadow
}

/**
 * The stage gradient as a scene background, so the glass has something to refract.
 * Same as the container's CSS (`stageBackgroundCss` in src/brand/theme.ts): a circle centred at `centerX` / 45%,
 * `inner` in the middle, `outer` from 75%. `centerX` is a share (0–1) of the width and follows the bottle.
 * Built for one aspect ratio and centre; make a new one when either changes.
 */
export function createBackgroundGradient(
  colours: { inner: string; outer: string },
  aspect: number,
  centerX = 0.5,
): THREE.CanvasTexture {
  const width = 512
  const height = Math.max(1, Math.round(width / aspect))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  const cx = width * centerX
  const cy = height * 0.45
  // CSS `circle` defaults to `farthest-corner`.
  const radius = Math.hypot(Math.max(cx, width - cx), Math.max(cy, height - cy))
  const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius)
  gradient.addColorStop(0, colours.inner)
  gradient.addColorStop(0.75, colours.outer)
  gradient.addColorStop(1, colours.outer)
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, width, height)

  const texture = new THREE.CanvasTexture(canvas)
  texture.name = 'stage-background'
  // An sRGB background is drawn without tone mapping, so it matches the CSS colours.
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

/**
 * The direct light that backs up the environment: a cool rim behind right, which lights the right side of the
 * cap, the right shoulder and the right edge of the neck. At 2 the right of the bottle got more light than the
 * left, the key's side. The warm key is the environment's strip alone: a direct key drew its mirror spot on the
 * glass as a lone white pixel on the left shoulder, at any strength, and added almost nothing else.
 */
export function createStudioLights(): THREE.Group {
  const lights = new THREE.Group()
  lights.name = 'studio-lights'
  const rim = new THREE.DirectionalLight(RIM_COOL, 1)
  rim.name = 'rim-light'
  rim.position.set(1, 0.5, -1.2)
  lights.add(rim)
  return lights
}

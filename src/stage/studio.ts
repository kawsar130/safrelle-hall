import * as THREE from 'three'

type Vec3 = [number, number, number]

// Light colours, shared by the environment panels and the direct lights.
const KEY_WARM = '#FFB46B' // about 3000 K
const RIM_COOL = '#E8F0FF'
/** `along` is the direction of the panel's long side; default is straight up. */
type Panel = { name: string; colour: string; intensity: number; width: number; height: number; at: Vec3; along?: Vec3 }

// Unlit panels around the origin. Their reflections are the studio lights.
const PANELS: Panel[] = [
  // Warm (3000 K) key, upper left: a long thin strip that sweeps from front-left at eye level
  // (reflected in the left glass edge) up and back over the top (reflected in the left shoulder).
  {
    name: 'key',
    colour: KEY_WARM,
    intensity: 8,
    width: 0.35,
    height: 4.2,
    at: [-1.34, 0.88, 0.1],
    along: [0.19, 0.42, -0.88],
  },
  // Cool-neutral thin strip behind, to the right, to outline the glass edge. A flat side face turned
  // about 70° mirrors the whole strip; at × 8 that face read as white, so the strip is kept at × 2.
  { name: 'rim', colour: RIM_COOL, intensity: 2, width: 1, height: 4, at: [1.6, 0.4, -2] },
  // Low white fill from the front.
  { name: 'fill', colour: '#FFFFFF', intensity: 1.1, width: 10, height: 6, at: [0, 0.3, 2.6] },
]

/** The studio as a scene of three glowing panels, for baking into an environment map. */
export function buildStudioRig(): THREE.Scene {
  const rig = new THREE.Scene()
  rig.name = 'studio-rig'
  for (const p of PANELS) {
    const material = new THREE.MeshBasicMaterial({
      color: new THREE.Color(p.colour).multiplyScalar(p.intensity),
      side: THREE.DoubleSide,
      toneMapped: false,
    })
    material.name = p.name
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(p.width, p.height), material)
    panel.name = p.name
    panel.position.set(...p.at)
    if (p.along) panel.up.set(...p.along).normalize()
    panel.lookAt(0, 0, 0)
    rig.add(panel)
  }
  return rig
}

/** Bakes the studio rig into a prefiltered environment map. Disposing the texture frees its render target. */
export function createStudioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer)
  const rig = buildStudioRig()
  const target = pmrem.fromScene(rig, 0.04)
  pmrem.dispose()
  rig.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return
    object.geometry.dispose()
    ;(object.material as THREE.Material).dispose()
  })
  const texture = target.texture
  texture.name = 'studio-environment'
  texture.addEventListener('dispose', () => target.dispose())
  return texture
}

/** A soft round shadow on the floor: black at 50% in the centre, clear at the edge. */
export function createContactShadow(radiusM: number): THREE.Mesh {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  gradient.addColorStop(0, 'rgba(0, 0, 0, 0.5)')
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, size, size)

  const texture = new THREE.CanvasTexture(canvas)
  texture.name = 'contact-shadow'
  texture.colorSpace = THREE.SRGBColorSpace
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  })
  material.name = 'contact-shadow'
  const geometry = new THREE.CircleGeometry(radiusM, 64)
  geometry.rotateX(-Math.PI / 2)
  const shadow = new THREE.Mesh(geometry, material)
  shadow.name = 'contact-shadow'
  shadow.position.y = 0.0005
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

/** Two direct lights that back up the environment: a warm key upper left and a cool rim behind right. */
export function createStudioLights(): THREE.Group {
  const lights = new THREE.Group()
  lights.name = 'studio-lights'
  const key = new THREE.DirectionalLight(KEY_WARM, 0.3)
  key.name = 'key-light'
  key.position.set(-1, 1.5, 0.8)
  const rim = new THREE.DirectionalLight(RIM_COOL, 2)
  rim.name = 'rim-light'
  rim.position.set(1, 0.5, -1.2)
  lights.add(key, rim)
  return lights
}

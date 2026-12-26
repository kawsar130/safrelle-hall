import * as THREE from 'three'

/**
 * Depth for the oil, which is drawn opaque: a shade and a glow painted into two small textures on the
 * liquid's own texture coordinates (once round, bottom to top). Most of the oil's colour is its own glow, as
 * of light that has come through it, so a warm light on one side cannot turn that face mustard. Each face is
 * lighter in the middle and deeper towards its edges and the lower corners, and a thin bright line runs where
 * the oil meets the glass at the fill line. The textures are grey, so a variant change recolours at once.
 */
export const OIL_SHADE = {
  // The shares of the oil's colour that the studio lights and that it gives off itself. The studio's share is
  // small: the warm key on a side face turned it mustard.
  studio: 0.15,
  glow: 0.9,
  // How much darker a face is at its corner, from `edgeFrom` of the way there (0 the middle, 1 the corner).
  edge: 0.4,
  edgeFrom: 0.3,
  // How much darker the foot is, over the lowest `footM` metres.
  foot: 0.22,
  footM: 0.03,
  // The line at the fill line: its height in metres, and how much it adds to the glow.
  lineM: 0.0018,
  line: 1.4,
  // A fainter line where the oil meets the thick glass at the bottom: how far up, and how much it adds.
  floorLineM: 0.003,
  floorLine: 0.7,
}

export type OilShade = typeof OIL_SHADE

// Behind the plain glass, whose reflections are added on top, the oil gives off a little less, so that through
// it the oil still shows the catalog's colour.
const BEHIND_PLAIN_GLASS = 0.92

/** How strongly the shaded oil's glow is drawn behind glass of this quality. */
export function oilGlow(transmission: boolean, look: OilShade = OIL_SHADE): number {
  return (look.glow + Math.max(look.line, look.floorLine)) * (transmission ? 1 : BEHIND_PLAIN_GLASS)
}

// The size of the two textures: about two texels for each screen pixel of the bottle on a desktop.
const WIDTH = 256
const HEIGHT = 512

/** How the oil looks at a point of its surface, within its own box: the two shares of its colour there. */
export function oilShadeAt(point: THREE.Vector3, box: THREE.Box3, look: OilShade = OIL_SHADE) {
  const x = Math.abs(point.x - (box.min.x + box.max.x) / 2)
  const z = Math.abs(point.z - (box.min.z + box.max.z) / 2)
  // 0 in the middle of a face and 1 at a corner, the same on all four faces.
  const toCorner = Math.max(x, z) === 0 ? 0 : Math.min(x, z) / Math.max(x, z)
  const edge = THREE.MathUtils.smoothstep(toCorner, look.edgeFrom, 1)
  const foot = 1 - THREE.MathUtils.smoothstep(point.y - box.min.y, 0, look.footM)
  const depth = (1 - look.edge * edge) * (1 - look.foot * foot)
  const line = THREE.MathUtils.smoothstep(point.y, box.max.y - look.lineM, box.max.y - look.lineM / 2)
  // Brightest half way up the rounded bottom edge's line, gone at the floor and above it.
  const aboveFloor = (point.y - box.min.y) / look.floorLineM
  const floor = Math.max(0, 1 - Math.abs(2 * aboveFloor - 1))
  return { studio: look.studio * depth, glow: look.glow * depth + look.line * line + look.floorLine * floor }
}

/** Calls `paint` for each texel that a face of the geometry covers in texture space, with its point there. */
function paintSurface(geometry: THREE.BufferGeometry, paint: (point: THREE.Vector3, texel: number) => void): void {
  const position = geometry.getAttribute('position')
  const uv = geometry.getAttribute('uv')
  const count = geometry.index ? geometry.index.count : position.count
  const points = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
  const texels = [new THREE.Vector2(), new THREE.Vector2(), new THREE.Vector2()]
  const point = new THREE.Vector3()
  for (let first = 0; first < count; first += 3) {
    for (let k = 0; k < 3; k++) {
      const corner = geometry.index ? geometry.index.getX(first + k) : first + k
      points[k].fromBufferAttribute(position, corner)
      texels[k].set(uv.getX(corner) * WIDTH - 0.5, uv.getY(corner) * HEIGHT - 0.5)
    }
    const [a, b, c] = texels
    const area = (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)
    if (Math.abs(area) < 1e-9) continue
    const lastRow = Math.min(HEIGHT - 1, Math.floor(Math.max(a.y, b.y, c.y)))
    const lastColumn = Math.min(WIDTH - 1, Math.floor(Math.max(a.x, b.x, c.x)))
    for (let row = Math.max(0, Math.ceil(Math.min(a.y, b.y, c.y))); row <= lastRow; row++)
      for (let column = Math.max(0, Math.ceil(Math.min(a.x, b.x, c.x))); column <= lastColumn; column++) {
        // The texel's barycentric weights in the face.
        const wb = ((column - a.x) * (c.y - a.y) - (c.x - a.x) * (row - a.y)) / area
        const wc = ((b.x - a.x) * (row - a.y) - (column - a.x) * (b.y - a.y)) / area
        const wa = 1 - wb - wc
        if (Math.min(wa, wb, wc) < -1e-6) continue
        point.set(0, 0, 0).addScaledVector(points[0], wa).addScaledVector(points[1], wb).addScaledVector(points[2], wc)
        paint(point, row * WIDTH + column)
      }
  }
}

function greyTexture(name: string, data: Uint8Array): THREE.DataTexture {
  const texture = new THREE.DataTexture(data, WIDTH, HEIGHT)
  texture.name = name
  texture.wrapS = THREE.RepeatWrapping
  texture.magFilter = THREE.LinearFilter
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}

/**
 * Gives the liquid its depth, on the geometry's texture coordinates, and returns the two textures for the
 * owner to dispose of. The liquid also loses its own reflection: the glass mirrors the studio, and against
 * the glass the oil reflects next to nothing. A geometry without texture coordinates is left as it is.
 */
export function shadeOil(
  liquid: THREE.MeshPhysicalMaterial,
  geometry: THREE.BufferGeometry,
  look: OilShade = OIL_SHADE,
): THREE.DataTexture[] {
  if (!geometry.getAttribute('position') || !geometry.getAttribute('uv')) return []
  geometry.computeBoundingBox()
  const box = geometry.boundingBox!
  // The brightest the glow gets, so that its texture uses its whole range.
  const peak = oilGlow(true, look)
  const studio = new Uint8Array(WIDTH * HEIGHT * 4)
  const glow = new Uint8Array(WIDTH * HEIGHT * 4)
  const grey = (data: Uint8Array, texel: number, value: number) => {
    const level = Math.round(255 * value)
    data.set([level, level, level, 255], 4 * texel)
  }
  // Texels that no face covers keep the look of the middle of a face.
  for (let texel = 0; texel < WIDTH * HEIGHT; texel++) {
    grey(studio, texel, look.studio)
    grey(glow, texel, look.glow / peak)
  }
  paintSurface(geometry, (point, texel) => {
    const at = oilShadeAt(point, box, look)
    grey(studio, texel, at.studio)
    grey(glow, texel, at.glow / peak)
  })
  liquid.map = greyTexture('oil-shade', studio)
  liquid.emissiveMap = greyTexture('oil-glow', glow)
  liquid.emissiveIntensity = peak
  liquid.specularIntensity = 0
  liquid.needsUpdate = true
  return [liquid.map as THREE.DataTexture, liquid.emissiveMap as THREE.DataTexture]
}

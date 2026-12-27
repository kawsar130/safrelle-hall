import * as THREE from 'three'

/**
 * Depth for the oil, which is drawn opaque: a shade and a glow painted into two small textures on the
 * liquid's own texture coordinates (once round, bottom to top). Most of the oil's colour is its own glow, as
 * of light that has come through it, so a warm light on one side cannot turn that face mustard. Each face is
 * lighter in the middle and deeper towards its edges and the lower corners, and a thin bright line runs where
 * the oil meets the glass at the fill line. The flat top, seen from above when the bottle is tilted, is the
 * oil's own calm colour with that bright line at its rim. Through the oil each face shows the far corners as
 * faint lines, and from behind the label on the front as a soft darker shape. The textures are grey, so a
 * variant change recolours at once.
 */
// Each value was found by looking at the bottle.
const OIL_SHADE = {
  // The shares of the oil's colour that the studio lights and that it gives off itself. The studio's share is
  // small: the warm key on a side face turned it mustard.
  studio: 0.15,
  glow: 0.9,
  // How much darker a face is at its corner, from `edgeFrom` of the way there (0 the middle, 1 the corner).
  edge: 0.4,
  edgeFrom: 0.3,
  // The far corners seen through the oil, bent by it: a faint line on each face, this far of the way to its
  // corner and this wide (the same scale), and a band just outside it where the liquid holds the light.
  farCorner: { at: 0.69, half: 0.054, darker: 0.14 },
  lensBand: { at: 0.84, half: 0.085, lighter: 0.1 },
  // How much darker the foot is, over the lowest `footM` metres.
  foot: 0.22,
  footM: 0.03,
  // The light where the oil meets the glass at the fill line: how far down it fades, in metres, and how much it
  // adds to the glow at the top. Soft, so that it is not an outline of the oil's own.
  lineM: 0.003,
  line: 0.85,
  // A fainter light where the oil meets the thick glass at the bottom: how far up, and how much it adds.
  floorLineM: 0.003,
  floorLine: 0.35,
  // How much darker the back face is where the label on the front holds back the light, and how soft its edge is.
  behindLabel: 0.22,
  behindLabelSoftM: 0.005,
}

// Behind the plain glass, whose reflections are added on top, the oil gives off a little less, so that through
// it the oil still shows the catalog's colour.
const BEHIND_PLAIN_GLASS = 0.92

/** How strongly the shaded oil's glow is drawn behind glass of this quality. */
export function oilGlow(transmission: boolean): number {
  const { glow, line, floorLine } = OIL_SHADE
  return (glow + Math.max(line, floorLine)) * (transmission ? 1 : BEHIND_PLAIN_GLASS)
}

// The size of the two textures. Round the bottle the depth changes smoothly, and 128 texels draw the same
// picture as 256; from bottom to top, 512 keep the fill line crisp.
const WIDTH = 128
const HEIGHT = 512

/** A corner this close to the oil's highest point, in metres, is on its flat top. */
const TOP_M = 1e-4

/** How much of the back face's light the label on the front holds back at a point, as a share of its colour. */
function heldBack(point: THREE.Vector3, box: THREE.Box3, label: THREE.Box3): number {
  if (point.z >= (box.min.z + box.max.z) / 2) return 0
  const { smoothstep } = THREE.MathUtils
  const soft = OIL_SHADE.behindLabelSoftM
  const half = (label.max.x - label.min.x) / 2
  const across = 1 - smoothstep(Math.abs(point.x - (label.min.x + label.max.x) / 2), half - soft, half + soft / 3)
  const along =
    smoothstep(point.y, label.min.y - soft / 3, label.min.y + soft) *
    (1 - smoothstep(point.y, label.max.y - soft, label.max.y + soft / 3))
  return OIL_SHADE.behindLabel * across * along
}

/**
 * How the oil looks at a point of its surface, within its own box: the two shares of its colour there. For a
 * point of the flat top, give its distance to where that surface meets the glass, in metres. With the box of
 * the label on the front, the back face holds its shape.
 */
export function oilShadeAt(point: THREE.Vector3, box: THREE.Box3, toRimM?: number, label?: THREE.Box3) {
  const look = OIL_SHADE
  if (toRimM !== undefined) {
    const rim = 1 - THREE.MathUtils.smoothstep(toRimM, 0, look.lineM)
    return { studio: look.studio, glow: look.glow + look.line * rim }
  }
  const x = Math.abs(point.x - (box.min.x + box.max.x) / 2)
  const z = Math.abs(point.z - (box.min.z + box.max.z) / 2)
  // 0 in the middle of a face and 1 at a corner, the same on all four faces.
  const toCorner = Math.max(x, z) === 0 ? 0 : Math.min(x, z) / Math.max(x, z)
  const edge = THREE.MathUtils.smoothstep(toCorner, look.edgeFrom, 1)
  const foot = 1 - THREE.MathUtils.smoothstep(point.y - box.min.y, 0, look.footM)
  const behind = label ? heldBack(point, box, label) : 0
  // Faded out near the floor and under the fill line, which have their own lines.
  const { smoothstep } = THREE.MathUtils
  const body =
    smoothstep(point.y, box.min.y + 0.004, box.min.y + 0.02) *
    (1 - smoothstep(point.y, box.max.y - 0.04, box.max.y - 0.01))
  const bump = ({ at, half }: { at: number; half: number }) => Math.exp(-(((toCorner - at) / half) ** 2))
  const corners =
    1 + body * (look.lensBand.lighter * bump(look.lensBand) - look.farCorner.darker * bump(look.farCorner))
  const depth = (1 - look.edge * edge) * (1 - look.foot * foot) * (1 - behind) * corners
  const line = THREE.MathUtils.smoothstep(point.y, box.max.y - look.lineM, box.max.y)
  // Brightest half way up the rounded bottom edge's line, gone at the floor and above it.
  const aboveFloor = (point.y - box.min.y) / look.floorLineM
  const floor = Math.max(0, 1 - Math.abs(2 * aboveFloor - 1))
  return { studio: look.studio * depth, glow: look.glow * depth + look.line * line + look.floorLine * floor }
}

/** Calls `face` for each triangle of the geometry, with its corners in space and in texture space. */
function eachFace(geometry: THREE.BufferGeometry, face: (points: THREE.Vector3[], texels: THREE.Vector2[]) => void) {
  const position = geometry.getAttribute('position')
  const uv = geometry.getAttribute('uv')
  const count = geometry.index ? geometry.index.count : position.count
  const points = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
  const texels = [new THREE.Vector2(), new THREE.Vector2(), new THREE.Vector2()]
  for (let first = 0; first < count; first += 3) {
    for (let k = 0; k < 3; k++) {
      const corner = geometry.index ? geometry.index.getX(first + k) : first + k
      points[k].fromBufferAttribute(position, corner)
      texels[k].set(uv.getX(corner) * WIDTH - 0.5, uv.getY(corner) * HEIGHT - 0.5)
    }
    face(points, texels)
  }
}

const onTop = (points: THREE.Vector3[], top: number) => points.every((p) => p.y > top - TOP_M)

/** Where the flat top meets the glass: the edges that only one face of the top has. */
function rimOfTop(geometry: THREE.BufferGeometry, top: number): THREE.Line3[] {
  const edges = new Map<string, THREE.Line3 | null>()
  eachFace(geometry, (points) => {
    if (!onTop(points, top)) return
    for (let k = 0; k < 3; k++) {
      const [a, b] = [points[k], points[(k + 1) % 3]]
      const name = [a, b]
        .map((p) => `${p.x.toFixed(5)},${p.z.toFixed(5)}`)
        .sort()
        .join()
      edges.set(name, edges.has(name) ? null : new THREE.Line3(a.clone(), b.clone()))
    }
  })
  return [...edges.values()].filter((edge) => edge !== null)
}

/**
 * Calls `paint` for each texel that a face of the geometry covers in texture space, with its point there and,
 * on the flat top, that point's distance to the rim.
 */
function paintSurface(
  geometry: THREE.BufferGeometry,
  box: THREE.Box3,
  paint: (point: THREE.Vector3, texel: number, toRimM?: number) => void,
): void {
  const rim = rimOfTop(geometry, box.max.y)
  const point = new THREE.Vector3()
  const nearest = new THREE.Vector3()
  const distanceToRim = (from: THREE.Vector3) =>
    rim.reduce(
      (least, edge) => Math.min(least, edge.closestPointToPoint(from, true, nearest).distanceTo(from)),
      Infinity,
    )
  // A point this much nearer the axis than the rim ever comes is further from the rim than the line is high,
  // and needs no search.
  const axis = box.getCenter(new THREE.Vector3()).setY(box.max.y)
  const calmWithin = distanceToRim(axis) - OIL_SHADE.lineM
  const toRim = () => (point.distanceTo(axis) < calmWithin ? OIL_SHADE.lineM : distanceToRim(point))
  eachFace(geometry, (points, texels) => {
    const flat = onTop(points, box.max.y)
    const [a, b, c] = texels
    const area = (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)
    if (Math.abs(area) < 1e-9) return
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
        paint(point, row * WIDTH + column, flat ? toRim() : undefined)
      }
  })
}

function greyTexture(name: string, data: Uint8Array): THREE.DataTexture {
  const texture = new THREE.DataTexture(data, WIDTH, HEIGHT)
  texture.name = name
  texture.wrapS = THREE.RepeatWrapping
  texture.magFilter = THREE.LinearFilter
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  // The pixels are needed only until the GPU has them. A lost context takes the whole stage down, so nothing
  // uploads them a second time.
  texture.onUpdate = () => {
    texture.image.data = null
  }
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
  label?: THREE.Box3,
): THREE.DataTexture[] {
  const look = OIL_SHADE
  if (!geometry.getAttribute('position') || !geometry.getAttribute('uv')) return []
  geometry.computeBoundingBox()
  const box = geometry.boundingBox!
  // The brightest the glow gets, so that its texture uses its whole range.
  const peak = oilGlow(true)
  const studio = new Uint8Array(WIDTH * HEIGHT * 4)
  const glow = new Uint8Array(WIDTH * HEIGHT * 4)
  // Written byte by byte: making an array for each of the many texels was slow.
  const grey = (data: Uint8Array, texel: number, value: number) => {
    const at = 4 * texel
    data[at] = data[at + 1] = data[at + 2] = Math.round(255 * value)
    data[at + 3] = 255
  }
  // Texels that no face covers keep the look of the middle of a face.
  for (let texel = 0; texel < WIDTH * HEIGHT; texel++) {
    grey(studio, texel, look.studio)
    grey(glow, texel, look.glow / peak)
  }
  paintSurface(geometry, box, (point, texel, toRimM) => {
    const at = oilShadeAt(point, box, toRimM, label)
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

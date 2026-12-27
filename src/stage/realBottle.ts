import * as THREE from 'three'
import { PALETTE } from '../brand/theme'

/** The names of the bottle's parts, in the model file and on the stage. */
export const PART_NAMES = ['glass', 'liquid', 'label', 'cap'] as const
export type PartName = (typeof PART_NAMES)[number]

/**
 * The four parts of a loaded model, by name. The model file stores them at real size with no scale
 * or offset of their own, so they can be moved to another parent as they are.
 */
export function takeParts(model: THREE.Group): Record<PartName, THREE.Mesh> {
  const entries = PART_NAMES.map((name) => {
    const part = model.getObjectByName(name)
    if (!(part instanceof THREE.Mesh)) throw new Error(`The model has no part named "${name}"`)
    return [name, part] as const
  })
  return Object.fromEntries(entries) as Record<PartName, THREE.Mesh>
}

export type LabelSet = { color: THREE.Texture | null; orm: THREE.Texture | null }

// The paper's finish where there is no finish texture.
const PAPER_ROUGHNESS = 0.85
// How often the paper grain repeats across the label and down it, and how deep it is. Both were found by
// looking, for the grain of uncoated paper in the closer view. One square tile per label width (44 mm)
// draws about one grain pixel per screen pixel there; with smaller tiles the grain averages out to flat
// paper. The grain fades out under the brass foil (below), so its depth is the paper's alone.
const GRAIN_REPEAT = [1, 2.7] as const
const GRAIN_STRENGTH = 3

// The one exception to "built-in materials only, no custom GLSL": a shader patch through `onBeforeCompile`, which
// the owner allowed on 2026-12-27 (docs/decisions.md). A foil stamp presses the paper flat under it and polishes
// the leaf, and the patch does both by the share of metal, with two lines in three's normal map chunk. One fades
// the paper's grain out where the finish is metal: under the foil the grain mirrored dark parts of the studio and
// read as glitter. The other takes 15% off the roughness there, so that in the closer view the frame's lower line
// is a lighter brass, and the foil changes a little more between the front and the turned view. Paper, which is
// not metal, keeps its grain and its roughness.
const FOIL_POLISH = 0.15 // the share of the built roughness taken off the foil: 0.30 to 0.255
function stampFoil(shader: THREE.WebGLProgramParametersWithUniforms): void {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <normal_fragment_maps>',
    THREE.ShaderChunk.normal_fragment_maps.replace(
      'mapN.xy *= normalScale;',
      'mapN.xy *= normalScale * max( 1.0 - 2.0 * metalnessFactor, 0.0 );',
    ) + `\nroughnessFactor *= 1.0 - ${FOIL_POLISH} * metalnessFactor;`,
  )
}

/**
 * Puts a variant's textures on the label. Without a colour texture the label is plain parchment, and
 * without a finish texture it is all paper: no foil is metal.
 */
export function applyLabelSet(
  label: THREE.MeshPhysicalMaterial,
  set: LabelSet,
  paperNormal: THREE.Texture | null,
): void {
  label.map = set.color
  label.color.set(set.color ? '#FFFFFF' : PALETTE.parchment)
  // The finish texture holds the roughness and the metalness, so the material's own values are 1.
  label.metalnessMap = set.orm
  label.roughnessMap = set.orm
  label.metalness = set.orm ? 1 : 0
  label.roughness = set.orm ? 1 : PAPER_ROUGHNESS
  // Where the finish is metal, a stamp's surface; without a finish texture there is none.
  label.onBeforeCompile = stampFoil
  label.customProgramCacheKey = () => 'label-foil'
  if (paperNormal) {
    paperNormal.wrapS = THREE.RepeatWrapping
    paperNormal.wrapT = THREE.RepeatWrapping
    paperNormal.repeat.set(...GRAIN_REPEAT)
    label.normalMap = paperNormal
    label.normalScale.set(GRAIN_STRENGTH, GRAIN_STRENGTH)
  }
  label.needsUpdate = true
}

// The soft shadow the label casts on the glass below and right of it, with the key upper left. Barely offset, so
// that it reads as the paper's thickness and not as a label standing off the glass, and soft over about two
// screen pixels: a thinner, darker line broke into dashes when the bottle turned.
const SHADOW_ALPHA = 0.2
const SHADOW_OFFSET_M = 0.0001
const SHADOW_SOFT_M = 0.0009
const SHADOW_BEHIND_M = 0.00008 // behind the label, so that the label covers it, and in front of the glass

/**
 * The label's shadow: a strip along its bottom and right edges, dark at the edge and fading out, shaded by its
 * corners' alpha alone, with no texture. `null` for a label without points.
 */
export function createLabelShadow(label: THREE.BufferGeometry): THREE.Mesh | null {
  if (!label.getAttribute('position')) return null
  label.computeBoundingBox()
  const { min, max } = label.boundingBox!
  const z = max.z - SHADOW_BEHIND_M
  // Three lines, each from the bottom-left, round the bottom-right corner, to the top-right: how far out from
  // the label's edge, and how dark. The shadow starts and ends a little in, as that of a shifted label would.
  const lines = [
    { out: 0, alpha: SHADOW_ALPHA },
    { out: SHADOW_OFFSET_M, alpha: SHADOW_ALPHA },
    { out: SHADOW_OFFSET_M + SHADOW_SOFT_M, alpha: 0 },
  ]
  const points: number[] = []
  const colours: number[] = []
  const faces: number[] = []
  for (const { out, alpha } of lines) {
    const start = Math.min(out, SHADOW_OFFSET_M)
    points.push(min.x + start, min.y - out, z, max.x + out, min.y - out, z, max.x + out, max.y - start, z)
    for (let k = 0; k < 3; k++) colours.push(0, 0, 0, alpha)
  }
  for (let line = 0; line < lines.length - 1; line++)
    for (let segment = 0; segment < 2; segment++) {
      // Inner and outer corners of one piece, counter-clockwise from the front.
      const [a, b] = [line * 3 + segment, (line + 1) * 3 + segment]
      faces.push(a, b, b + 1, a, b + 1, a + 1)
    }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 4))
  geometry.setIndex(faces)
  const material = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  })
  material.name = 'label-shadow'
  const shadow = new THREE.Mesh(geometry, material)
  shadow.name = 'label-shadow'
  return shadow
}

// The catalog's brushed brass: fine streaks across the cap's smooth bands, above and below the grip, as a lathe
// leaves them. The grip stays even: streaks across its grooves made a weave.
// An exception the owner allowed on 2026-12-27: the brand's brass is roughness 0.35 all over.
const BRUSH_ROUGHNESS = [0.22, 0.5] as const // the finest and the coarsest streak
const BRUSH_EVEN = 0.35 // the grip's: the brand's roughness for brass
// The real bottle's brass, a little yellower than the stand-in's (materials.ts): with the finish below, the whole
// cap averages close to Aged Brass and no part of it comes near Saffron. Under the same exception of the owner's.
const BRUSHED_CAP_BRASS = '#AB966E'
// A brushed surface mirrors more sharply one way than the other (anisotropy), turned here from the cap's way
// round. three bends each point's mirror direction with it, which spreads the key's warm reflection from the left
// edge round toward the middle: without it, an orange patch near Saffron on the left turned to khaki within a few
// pixels. Found by searching; the numbers are in the review notes of look fix round 3.
const BRUSH_ANISOTROPY = 0.35
const BRUSH_ANISOTROPY_TURN = -0.3 * Math.PI
const BRUSH_ROWS = 48 // over the cap's 24 mm, about half a millimetre each
const BRUSH_BAND = 1 / 6 // each smooth band's share of the height: 4 mm

/**
 * Brushes the real bottle's cap: gives its material its own brass, a map of its roughness, up and down the side's
 * texture coordinates, and the finish's direction, and returns the map for the caller to free.
 */
export function brushCap(cap: THREE.MeshPhysicalMaterial): THREE.DataTexture {
  const data = new Uint8Array(BRUSH_ROWS * 4)
  for (let row = 0; row < BRUSH_ROWS; row++) {
    const v = (row + 0.5) / BRUSH_ROWS
    // A fixed pattern: the stage draws no random numbers.
    const wave = Math.sin(row * 12.9898 + 4.1414) * 43758.5453
    const streak = THREE.MathUtils.lerp(...BRUSH_ROUGHNESS, wave - Math.floor(wave))
    const rough = v < BRUSH_BAND || v > 1 - BRUSH_BAND ? streak : BRUSH_EVEN
    const value = Math.round((255 * rough) / BRUSH_ROUGHNESS[1])
    data.set([value, value, value, 255], 4 * row)
  }
  const map = new THREE.DataTexture(data, 1, BRUSH_ROWS)
  map.name = 'cap-brush'
  map.magFilter = THREE.LinearFilter
  map.minFilter = THREE.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.anisotropy = 8
  map.needsUpdate = true
  cap.color.set(BRUSHED_CAP_BRASS)
  cap.roughness = BRUSH_ROUGHNESS[1]
  cap.roughnessMap = map
  cap.anisotropy = BRUSH_ANISOTROPY
  cap.anisotropyRotation = BRUSH_ANISOTROPY_TURN
  return map
}

// The light falls across the label from its upper left, where the key is, to its lower right: the studio lights
// the flat label evenly, which read flat. Painted as ambient occlusion, which dims paper and foil alike.
// The tone curve flattens the bright paper: painted 22% at the lower right corner, the fall draws as 11.5% from
// corner to corner (the browser test measures it).
const LABEL_FALL = 0.22 // the share lost at the lower right corner
const FALL_TEXELS = 64

/** The map of the light across the label, on the label's own texture coordinates, or `null` without them. */
export function createLabelFall(label: THREE.BufferGeometry): THREE.DataTexture | null {
  const position = label.getAttribute('position')
  const uv = label.getAttribute('uv')
  if (!position || !uv) return null
  /** The texture coordinates of the corner that scores highest. */
  const corner = (score: (x: number, y: number) => number) => {
    let best = 0
    for (let i = 1; i < position.count; i++)
      if (score(position.getX(i), position.getY(i)) > score(position.getX(best), position.getY(best))) best = i
    return new THREE.Vector2(uv.getX(best), uv.getY(best))
  }
  const from = corner((x, y) => y - x) // upper left
  const along = corner((x, y) => x - y).sub(from)
  const data = new Uint8Array(FALL_TEXELS * FALL_TEXELS * 4)
  const at = new THREE.Vector2()
  for (let y = 0; y < FALL_TEXELS; y++)
    for (let x = 0; x < FALL_TEXELS; x++) {
      at.set((x + 0.5) / FALL_TEXELS, (y + 0.5) / FALL_TEXELS).sub(from)
      const share = THREE.MathUtils.clamp(at.dot(along) / along.lengthSq(), 0, 1)
      const value = Math.round(255 * (1 - LABEL_FALL * share))
      data.set([value, value, value, 255], 4 * (y * FALL_TEXELS + x))
    }
  const map = new THREE.DataTexture(data, FALL_TEXELS, FALL_TEXELS)
  map.name = 'label-fall'
  map.magFilter = THREE.LinearFilter
  map.minFilter = THREE.LinearFilter
  map.needsUpdate = true
  return map
}

const FORMAT_NAMES = new Map<number, string>([
  [THREE.RGBA_ASTC_4x4_Format, 'astc'],
  [THREE.RGBA_BPTC_Format, 'bc7'],
  [THREE.RGB_ETC2_Format, 'etc2'],
  [THREE.RGBA_ETC2_EAC_Format, 'etc2'],
  [THREE.RGB_S3TC_DXT1_Format, 'dxt'],
  [THREE.RGBA_S3TC_DXT1_Format, 'dxt'],
  [THREE.RGBA_S3TC_DXT3_Format, 'dxt'],
  [THREE.RGBA_S3TC_DXT5_Format, 'dxt'],
  [THREE.RGB_PVRTC_4BPPV1_Format, 'pvrtc'],
  [THREE.RGB_PVRTC_2BPPV1_Format, 'pvrtc'],
  [THREE.RGBA_PVRTC_4BPPV1_Format, 'pvrtc'],
  [THREE.RGBA_PVRTC_2BPPV1_Format, 'pvrtc'],
  [THREE.RGBAFormat, 'rgba'],
])

/** A short name for a three.js texture format, for the stats readout. */
export function textureFormatName(format: number): string {
  return FORMAT_NAMES.get(format) ?? String(format)
}

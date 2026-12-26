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
// paper. Much deeper than this, the grain breaks up the thin lines of the brass foil.
const GRAIN_REPEAT = [1, 2.7] as const
const GRAIN_STRENGTH = 2.5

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
  if (paperNormal) {
    paperNormal.wrapS = THREE.RepeatWrapping
    paperNormal.wrapT = THREE.RepeatWrapping
    paperNormal.repeat.set(...GRAIN_REPEAT)
    label.normalMap = paperNormal
    label.normalScale.set(GRAIN_STRENGTH, GRAIN_STRENGTH)
  }
  label.needsUpdate = true
}

// The hairline shadow the label casts on the glass below and right of it, with the key upper left. Barely
// offset, so that it reads as the paper's thickness and not as a label standing off the glass.
const SHADOW_ALPHA = 0.32
const SHADOW_OFFSET_M = 0.00015
const SHADOW_SOFT_M = 0.00035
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

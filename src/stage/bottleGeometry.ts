import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export type BottleDims = {
  heightM: number
  widthM: number
  depthM: number
  bodyM: number
  shoulderM: number
  neckM: number
  capM: number
  neckRadiusM: number
  glassM: number
  liquidTopM: number
  labelWidthM: number
  labelHeightM: number
  labelCenterYM: number
}

const MM = 0.001
const CORNER_RADIUS_M = 6 * MM
const NECK_RADIUS_M = 12 * MM
const GLASS_M = 3 * MM

/** Real-scale part sizes in metres. The bottle base sits at y = 0. */
export function bottleDimensions(size: { height: number; width: number; depth: number }): BottleDims {
  const heightM = size.height * MM
  const widthM = size.width * MM
  const depthM = size.depth * MM
  const bodyM = heightM * 0.72
  const shoulderM = heightM * 0.08
  const neckM = heightM * 0.12
  const capM = heightM * 0.08
  return {
    heightM,
    widthM,
    depthM,
    bodyM,
    shoulderM,
    neckM,
    capM,
    neckRadiusM: NECK_RADIUS_M,
    glassM: GLASS_M,
    liquidTopM: bodyM + shoulderM - 5 * MM,
    // The flat part of the front face, less 1 mm on each side: the label stays clear of the corners.
    labelWidthM: widthM - 2 * CORNER_RADIUS_M - 2 * MM,
    labelHeightM: bodyM * 0.6,
    labelCenterYM: bodyM * 0.45,
  }
}

function box(width: number, height: number, depth: number, radius: number, y: number): THREE.BufferGeometry {
  const g = new RoundedBoxGeometry(width, height, depth, 4, radius)
  g.translate(0, y + height / 2, 0)
  return g
}

/** Square-to-round shoulder: a 4-sided frustum turned 45° so its corners meet the box corners. */
function shoulder(bottomRadius: number, topRadius: number, height: number, y: number): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(topRadius, bottomRadius, height, 4, 1)
  g.rotateY(Math.PI / 4)
  g.translate(0, y + height / 2, 0)
  return g
}

function round(radius: number, height: number, y: number): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(radius, radius, height, 32, 1)
  g.translate(0, y + height / 2, 0)
  return g
}

function merge(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  // RoundedBoxGeometry is non-indexed, so every part must be too before merging.
  const flat = parts.map((p) => (p.index ? p.toNonIndexed() : p))
  const merged = mergeGeometries(flat)
  parts.forEach((p) => p.dispose())
  flat.forEach((p) => p.dispose())
  return merged
}

export function createGlassGeometry(d: BottleDims): THREE.BufferGeometry {
  const halfDiagonal = (Math.min(d.widthM, d.depthM) / 2) * Math.SQRT2
  return merge([
    box(d.widthM, d.bodyM, d.depthM, CORNER_RADIUS_M, 0),
    shoulder(halfDiagonal, d.neckRadiusM, d.shoulderM, d.bodyM),
    round(d.neckRadiusM, d.neckM, d.bodyM + d.shoulderM),
  ])
}

/** The oil: the glass shapes inset by the glass thickness, filled up to `liquidTopM`. */
export function createLiquidGeometry(d: BottleDims): THREE.BufferGeometry {
  const w = d.widthM - 2 * d.glassM
  const depth = d.depthM - 2 * d.glassM
  const halfDiagonal = (Math.min(w, depth) / 2) * Math.SQRT2
  const neckInner = d.neckRadiusM - d.glassM
  const filled = d.liquidTopM - d.bodyM
  const topRadius = halfDiagonal + (neckInner - halfDiagonal) * (filled / d.shoulderM)
  return merge([
    box(w, d.bodyM - d.glassM, depth, Math.max(CORNER_RADIUS_M - d.glassM, 0.001), d.glassM),
    shoulder(halfDiagonal, topRadius, filled, d.bodyM),
  ])
}

export function createCapGeometry(d: BottleDims): THREE.BufferGeometry {
  return round(d.neckRadiusM + 1 * MM, d.capM, d.bodyM + d.shoulderM + d.neckM)
}

/** Label plane, 0.5 mm proud of the front (+z) face. */
export function createLabelGeometry(d: BottleDims): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(d.labelWidthM, d.labelHeightM)
  g.translate(0, d.labelCenterYM, d.depthM / 2 + 0.5 * MM)
  return g
}

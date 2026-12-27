import * as THREE from 'three'
import { createStudioLights, PANELS, type Panel, type Vec3 } from '../stage/studio'

// How many steps each way a panel is cut into for the estimate.
const SAMPLES = 64

/** A colour's luminance, in linear light. */
export function luminance(colour: THREE.ColorRepresentation): number {
  const { r, g, b } = new THREE.Color(colour)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** A panel's radiance over the part of its solid angle that a face turned toward `normal` sees. */
function fromPanel(panel: Panel, normal: THREE.Vector3): number {
  // The panel faces the origin, turned as `lookAt` turns it in buildStudioRig.
  const centre = new THREE.Vector3(...panel.at)
  const facing = centre.clone().negate().normalize()
  const up = new THREE.Vector3(...(panel.along ?? [0, 1, 0])).normalize()
  const right = new THREE.Vector3().crossVectors(up, facing).normalize()
  const upward = new THREE.Vector3().crossVectors(facing, right)
  const area = (panel.width * panel.height) / SAMPLES ** 2
  const point = new THREE.Vector3()
  let sum = 0
  for (let row = 0; row < SAMPLES; row++)
    for (let column = 0; column < SAMPLES; column++) {
      const x = ((column + 0.5) / SAMPLES - 0.5) * panel.width
      const y = ((row + 0.5) / SAMPLES - 0.5) * panel.height
      point.copy(centre).addScaledVector(right, x).addScaledVector(upward, y)
      const distance = point.length()
      const towards = point.divideScalar(distance)
      const cosine = normal.dot(towards)
      if (cosine <= 0) continue
      const brightness = panel.shade ? panel.shade(x, y, panel.width, panel.height) : 1
      sum += (brightness * cosine * Math.abs(towards.dot(facing)) * area) / distance ** 2
    }
  return sum * luminance(panel.colour) * panel.intensity
}

/** What a direct light gives a face turned toward `normal`. */
function fromLight(light: THREE.DirectionalLight, normal: THREE.Vector3): number {
  const towards = light.position.clone().sub(light.target.position).normalize()
  return light.intensity * luminance(light.color) * Math.max(0, normal.dot(towards))
}

/**
 * How much light each source of the studio gives a flat face turned toward `normal` (+x the camera's right,
 * +y up, +z toward the camera), by the source's name: each panel's radiance integrated over the face's
 * hemisphere, and each direct light, in luminance. It compares the sources and does not predict colours:
 * diffuse light only, no reflections, no blur of the environment map, nothing hiding anything (neither the
 * bottle nor one panel another), and no exposure or tone mapping.
 */
export function lightOnFace(
  normal: Readonly<Vec3>,
  panels: readonly Panel[] = PANELS,
  lights: THREE.Object3D = createStudioLights(),
): Record<string, number> {
  const face = new THREE.Vector3(...normal).normalize()
  const shares: Record<string, number> = {}
  for (const panel of panels) shares[panel.name] = fromPanel(panel, face)
  for (const light of lights.children)
    if (light instanceof THREE.DirectionalLight) shares[light.name] = fromLight(light, face)
  return shares
}

import * as THREE from 'three'
import { PALETTE } from '../brand/theme'

export type BottleMaterials = {
  glass: THREE.MeshPhysicalMaterial
  liquid: THREE.MeshPhysicalMaterial
  label: THREE.MeshPhysicalMaterial
  cap: THREE.MeshPhysicalMaterial
}

/** Only the glass uses transmission. Without it, the glass is a plain see-through material. */
export function createGlassMaterial(quality: { transmission: boolean }): THREE.MeshPhysicalMaterial {
  const glass = quality.transmission
    ? new THREE.MeshPhysicalMaterial({
        color: '#FFFFFF',
        transmission: 1,
        ior: 1.5,
        roughness: 0.03,
        thickness: 0.003,
        // A medium dark-green tint. What shows through the glass darkens with it and brightens with the
        // exposure, so the two are set together: here the oil shows its own colour (see createStage.ts).
        attenuationColor: new THREE.Color('#3F5A2C'),
        attenuationDistance: 0.03,
      })
    : new THREE.MeshPhysicalMaterial({
        // Lighter than the tint above, so that the see-through glass of phones matches it: at #2F4A26 the oil
        // looked darker there than on a desktop, and the walls and the thick base all but disappeared.
        color: '#4F6E3E',
        transparent: true,
        opacity: 0.3,
        roughness: 0.05,
      })
  glass.name = 'glass'
  return glass
}

/** A faint glow in the oil's own colour, suggesting light passing through it. */
export const LIQUID_GLOW = 0.15

export function createBottleMaterials(quality: { transmission: boolean }, liquidHex: string): BottleMaterials {
  const liquid = new THREE.MeshPhysicalMaterial({
    color: liquidHex,
    roughness: 0.15,
    emissive: liquidHex,
    emissiveIntensity: LIQUID_GLOW,
  })
  liquid.name = 'liquid'
  const label = new THREE.MeshPhysicalMaterial({ color: PALETTE.parchment, roughness: 0.85 })
  label.name = 'label'
  const cap = new THREE.MeshPhysicalMaterial({ color: PALETTE.agedBrass, metalness: 1, roughness: 0.35 })
  cap.name = 'cap'
  return { glass: createGlassMaterial(quality), liquid, label, cap }
}

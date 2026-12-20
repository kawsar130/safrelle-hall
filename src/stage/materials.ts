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
        attenuationColor: new THREE.Color('#3F5A2C'),
        attenuationDistance: 0.05,
      })
    : new THREE.MeshPhysicalMaterial({
        color: '#2F4A26',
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

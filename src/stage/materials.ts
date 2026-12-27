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
        // Its own light is added in full, so its colour is dark: the tint of the wall on the backdrop. A warm
        // grey-olive: through a greener one the late harvest's oil looked green, through a yellower one both
        // harvests strayed from the catalog on phones.
        color: '#2b2b21',
        transparent: true,
        opacity: 0.3,
        // Real glass mirrors as strongly however clear it is, so the reflections are added at full strength
        // and only what is behind fades, by the opacity. Blended the usual way, the highlights were cut to 30%
        // and the bottle faded into the backdrop.
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        roughness: 0.05,
        // Below glass's 1.5, so that the flat faces mirror less and the oil keeps its colour; the glancing
        // edges, shoulders and neck still shine as glass does.
        ior: 1.3,
      })
  glass.name = 'glass'
  return glass
}

/**
 * A faint glow in the oil's own colour, suggesting light passing through it. The stand-in wears it; the real
 * bottle's oil gets its own, stronger glow with its depth (see oilShade.ts).
 */
export const LIQUID_GLOW = 0.15

/**
 * Draws a material after the glass, so that the glass's transmission never samples it and blurs it, and writes
 * it solid: its colour replaces what is behind, and the canvas keeps its own alpha, so a partly transparent
 * row of a texture never lets the page behind the canvas show through.
 */
function drawAfterGlass(material: THREE.Material): void {
  material.transparent = true
  material.blending = THREE.CustomBlending
  material.blendSrc = THREE.OneFactor
  material.blendDst = THREE.ZeroFactor
  material.blendSrcAlpha = THREE.ZeroFactor
  material.blendDstAlpha = THREE.OneFactor
}

// The stand-in's cap, paler than Aged Brass (#B08D57): under the warm key, Aged Brass itself mirrored near
// Saffron on the cap's left. The real bottle's cap starts from this material and takes its own brass with its
// brushing (brushCap in realBottle.ts).
// An exception the owner allowed on 2026-12-27: a colour outside PALETTE.
const STANDIN_CAP_BRASS = '#A69874'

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
  drawAfterGlass(label)
  const cap = new THREE.MeshPhysicalMaterial({ color: STANDIN_CAP_BRASS, metalness: 1, roughness: 0.35 })
  cap.name = 'cap'
  return { glass: createGlassMaterial(quality), liquid, label, cap }
}

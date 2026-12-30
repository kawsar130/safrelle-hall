import * as THREE from 'three'
import { PALETTE } from '../brand/theme'
import type { Product, Variant } from '../data/catalog'
import { labelUrl } from '../data/labels'
import {
  bottleDimensions,
  createCapGeometry,
  createGlassGeometry,
  createLabelGeometry,
  createLiquidGeometry,
} from './bottleGeometry'
import { createBottleMaterials, createGlassMaterial } from './materials'

export type LoadTexture = (url: string) => Promise<THREE.Texture>

const DEFAULT_LIQUID = PALETTE.oliveBand

// Counts label loads per bottle, so a slow earlier load cannot overwrite a newer variant.
const labelRequests = new WeakMap<THREE.Group, number>()

function part(group: THREE.Group, name: string): THREE.Mesh {
  return group.getObjectByName(name) as THREE.Mesh
}

/** The colour of the oil in a variant's bottle, the real one and the stand-in. */
export function liquidColour(variant: Variant): string {
  return variant.colors?.liquid ?? DEFAULT_LIQUID
}

/** Colours the oil, and its faint glow, for a variant. */
export function setLiquidColour(liquid: THREE.MeshPhysicalMaterial, variant: Variant): void {
  liquid.color.set(liquidColour(variant))
  liquid.emissive.copy(liquid.color)
}

function mesh(name: string, geometry: THREE.BufferGeometry, material: THREE.Material): THREE.Mesh {
  const m = new THREE.Mesh(geometry, material)
  m.name = name
  return m
}

function resetLabel(label: THREE.MeshPhysicalMaterial): void {
  label.map?.dispose()
  label.map = null
  label.color.set(PALETTE.parchment)
  label.needsUpdate = true
}

function loadLabel(bottle: THREE.Group, variant: Variant, loadTexture: LoadTexture): void {
  const request = (labelRequests.get(bottle) ?? 0) + 1
  labelRequests.set(bottle, request)
  const url = labelUrl(variant.label)
  if (!url) return
  loadTexture(url).then(
    (texture) => {
      if (labelRequests.get(bottle) !== request) {
        texture.dispose()
        return
      }
      const label = part(bottle, 'label').material as THREE.MeshPhysicalMaterial
      texture.colorSpace = THREE.SRGBColorSpace
      label.map = texture
      label.color.set('#FFFFFF')
      label.needsUpdate = true
    },
    () => {
      // The label stays plain parchment.
    },
  )
}

export function createOilBottle(
  product: Product,
  variant: Variant,
  quality: { transmission: boolean },
  loadTexture: LoadTexture,
): THREE.Group {
  const { height, width, depth } = product.size_mm
  const dims = bottleDimensions({ height, width, depth })
  const materials = createBottleMaterials(quality, liquidColour(variant))

  const group = new THREE.Group()
  group.name = 'product'
  group.add(
    mesh('liquid', createLiquidGeometry(dims), materials.liquid),
    mesh('glass', createGlassGeometry(dims), materials.glass),
    mesh('label', createLabelGeometry(dims), materials.label),
    mesh('cap', createCapGeometry(dims), materials.cap),
  )
  loadLabel(group, variant, loadTexture)
  return group
}

export function setBottleVariant(bottle: THREE.Group, variant: Variant, loadTexture: LoadTexture): void {
  setLiquidColour(part(bottle, 'liquid').material as THREE.MeshPhysicalMaterial, variant)
  resetLabel(part(bottle, 'label').material as THREE.MeshPhysicalMaterial)
  loadLabel(bottle, variant, loadTexture)
}

export function setBottleQuality(bottle: THREE.Group, quality: { transmission: boolean }): void {
  const glass = part(bottle, 'glass')
  const old = glass.material as THREE.Material
  glass.material = createGlassMaterial(quality)
  old.dispose()
}

export function disposeBottle(bottle: THREE.Group): void {
  // Late label loads are discarded and their textures freed.
  labelRequests.set(bottle, (labelRequests.get(bottle) ?? 0) + 1)
  bottle.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return
    object.geometry.dispose()
    const material = object.material as THREE.MeshPhysicalMaterial
    material.map?.dispose()
    material.dispose()
  })
}

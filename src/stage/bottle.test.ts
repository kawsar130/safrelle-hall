// tsconfig.app.json only loads Vite's types, so declare the one Node global this test uses.
declare const process: { on(event: string, fn: () => void): void; off(event: string, fn: () => void): void }
import * as THREE from 'three'
import { describe, expect, it, vi } from 'vitest'
import { stageBackground } from '../brand/theme'
import { getHeroProduct } from '../data/catalog'
import { bottleDimensions } from './bottleGeometry'
import { createBottleMaterials } from './materials'
import { createOilBottle, setBottleQuality, setBottleVariant, type LoadTexture } from './oilBottle'

const d = bottleDimensions({ height: 275, width: 58, depth: 58 })
const p = getHeroProduct()
const ok: LoadTexture = async () => new THREE.Texture()
const names = (g: THREE.Group) =>
  ['glass', 'liquid', 'label', 'cap'].map((n) => g.getObjectByName(n) instanceof THREE.Mesh)
const mat = (g: THREE.Group, n: string) => (g.getObjectByName(n) as THREE.Mesh).material as THREE.MeshPhysicalMaterial

describe('olive oil bottle', () => {
  it('builds the bottle at real scale', () => {
    expect(d.heightM).toBeCloseTo(0.275, 4)
    expect(d.bodyM + d.shoulderM + d.neckM + d.capM).toBeCloseTo(d.heightM, 6)
    expect(d.labelWidthM).toBeCloseTo(0.044, 4)
    expect(d.liquidTopM).toBeLessThan(d.bodyM + d.shoulderM)
  })
  it('uses transmission only when the quality level allows it', () => {
    expect(createBottleMaterials({ transmission: true }, '#8FA02A').glass.transmission).toBe(1)
    const low = createBottleMaterials({ transmission: false }, '#8FA02A').glass
    expect([low.transmission, low.transparent, low.opacity]).toEqual([0, true, 0.3])
  })
  it('mirrors the studio at full strength through the plain glass, which keeps its low opacity', () => {
    // Real glass reflects as strongly however clear it is: the reflections are added on top, and what is
    // behind shows through by one minus the opacity.
    const low = createBottleMaterials({ transmission: false }, '#8FA02A').glass
    expect([low.blending, low.blendSrc, low.blendDst, low.premultipliedAlpha, low.opacity]).toEqual([
      THREE.CustomBlending,
      THREE.OneFactor,
      THREE.OneMinusSrcAlphaFactor,
      false,
      0.3,
    ])
  })
  it('colours the oil without transmission and makes the cap brass', () => {
    const m = createBottleMaterials({ transmission: true }, '#C9A227')
    expect(['#' + m.liquid.color.getHexString(), m.liquid.transmission]).toEqual(['#c9a227', 0])
    expect([m.cap.metalness, m.cap.roughness]).toEqual([1, 0.35])
  })
  it('maps categories to stage colours', () =>
    expect(stageBackground('Olive oil and vinegar')).toEqual({ inner: '#5B6B2F', outer: '#1E1E1C' }))
  it('builds the four named parts', () =>
    expect(names(createOilBottle(p, p.variants[0], { transmission: false }, ok))).toEqual([true, true, true, true]))
  it('keeps a plain parchment label when the image fails', async () => {
    const unhandled = vi.fn()
    process.on('unhandledRejection', unhandled)
    const g = createOilBottle(p, p.variants[0], { transmission: false }, async () => {
      throw new Error('404')
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(mat(g, 'label').map).toBeNull()
    expect('#' + mat(g, 'label').color.getHexString()).toBe('#f4eee2')
    expect(unhandled).not.toHaveBeenCalled()
    process.off('unhandledRejection', unhandled)
  })
  it('switches variant and frees the old label texture', async () => {
    const first = new THREE.Texture()
    const spy = vi.spyOn(first, 'dispose')
    const g = createOilBottle(p, p.variants[0], { transmission: false }, async () => first)
    await new Promise((r) => setTimeout(r, 0))
    setBottleVariant(g, p.variants[1], ok)
    await new Promise((r) => setTimeout(r, 0))
    expect('#' + mat(g, 'liquid').color.getHexString()).toBe('#c9a227')
    expect(spy).toHaveBeenCalled()
  })
  it('swaps the glass when quality changes', () => {
    const g = createOilBottle(p, p.variants[0], { transmission: true }, ok)
    setBottleQuality(g, { transmission: false })
    expect(mat(g, 'glass').transmission).toBe(0)
  })
})

import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { fakeModel } from '../test/fakeModel'
import { createBottleMaterials } from './materials'
import { applyLabelSet, createLabelShadow, takeParts, textureFormatName } from './realBottle'

describe('the parts of a loaded bottle', () => {
  it('takes the four parts by name', () =>
    expect(Object.keys(takeParts(fakeModel())).sort()).toEqual(['cap', 'glass', 'label', 'liquid']))
  it('names the part that is missing', () =>
    expect(() => takeParts(fakeModel(['glass', 'liquid', 'label']))).toThrow('The model has no part named "cap"'))
  it('makes the foil metal only when the finish texture is there', () => {
    const label = new THREE.MeshPhysicalMaterial()
    const orm = new THREE.Texture()
    const color = new THREE.Texture()
    applyLabelSet(label, { color, orm }, null)
    expect([label.map, label.metalnessMap, label.roughnessMap, label.metalness, label.roughness]).toEqual([
      color,
      orm,
      orm,
      1,
      1,
    ])
    applyLabelSet(label, { color: null, orm: null }, null)
    expect([label.map, label.metalnessMap, label.metalness, label.roughness, '#' + label.color.getHexString()]).toEqual(
      [null, null, 0, 0.85, '#f4eee2'],
    )
  })
  it('repeats the paper grain over the label, which is drawn after the glass and written solid', () => {
    const { label } = createBottleMaterials({ transmission: true }, '#8FA02A')
    const grain = new THREE.Texture()
    applyLabelSet(label, { color: new THREE.Texture(), orm: null }, grain)
    expect(label.normalMap).toBe(grain)
    expect([grain.wrapS, grain.wrapT]).toEqual([THREE.RepeatWrapping, THREE.RepeatWrapping])
    expect([grain.repeat.x, grain.repeat.y, label.normalScale.x, label.normalScale.y]).toEqual([1, 2.7, 2.5, 2.5])
    // Drawn after the glass, so that the glass never samples it (that blurred its edge).
    expect([label.transparent, label.alphaTest, label.depthWrite]).toEqual([true, 0, true])
    // Written solid: its colour replaces what is behind, and the canvas keeps its own alpha, so a partly
    // transparent row of the label's textures never lets the page show through.
    expect([label.blending, label.blendSrc, label.blendDst, label.blendSrcAlpha, label.blendDstAlpha]).toEqual([
      THREE.CustomBlending,
      THREE.OneFactor,
      THREE.ZeroFactor,
      THREE.ZeroFactor,
      THREE.OneFactor,
    ])
  })
  it('draws a named hairline shadow on the glass below and right of the label, away from the key', () => {
    // The real label: 44 by 118.8 mm, from 29.7 mm up, 0.15 mm in front of the glass at 29 mm.
    const label = new THREE.PlaneGeometry(0.044, 0.1188).translate(0, 0.0891, 0.02915)
    expect(createLabelShadow(new THREE.BufferGeometry())).toBeNull()
    const shadow = createLabelShadow(label)!
    const material = shadow.material as THREE.MeshBasicMaterial
    expect([shadow.name, material.name]).toEqual(['label-shadow', 'label-shadow'])
    expect([material.vertexColors, material.transparent, material.depthWrite]).toEqual([true, true, false])
    const position = shadow.geometry.getAttribute('position')
    const colour = shadow.geometry.getAttribute('color')
    expect(colour.itemSize).toBe(4)
    const points = Array.from({ length: position.count }, (_, i) => ({
      x: position.getX(i),
      y: position.getY(i),
      z: position.getZ(i),
      alpha: colour.getW(i),
    }))
    // Between the glass and the label, and nowhere left of or above the label.
    for (const p of points) {
      expect(p.z).toBeGreaterThan(0.029)
      expect(p.z).toBeLessThan(0.02915)
      expect(p.x).toBeGreaterThanOrEqual(-0.022 - 1e-7)
      expect(p.y).toBeLessThanOrEqual(0.1485 + 1e-7)
    }
    // Dark along the label's edge, gone within 1 mm of it.
    expect(Math.max(...points.map((p) => p.alpha))).toBeGreaterThan(0.3)
    const outermost = points.filter((p) => p.x > 0.022 + 0.0004 || p.y < 0.0297 - 0.0004)
    expect(outermost.length).toBeGreaterThan(0)
    expect(outermost.every((p) => p.alpha === 0 && p.x < 0.023 && p.y > 0.0287)).toBe(true)
  })
  it('names the compressed formats', () => {
    expect(textureFormatName(THREE.RGBA_ASTC_4x4_Format)).toBe('astc')
    expect(textureFormatName(THREE.RGBAFormat)).toBe('rgba')
    expect(textureFormatName(THREE.RGBA_BPTC_Format)).toBe('bc7')
    expect(textureFormatName(THREE.RGBA_ETC2_EAC_Format)).toBe('etc2')
    expect(textureFormatName(THREE.RGBA_S3TC_DXT5_Format)).toBe('dxt')
    expect(textureFormatName(THREE.RGBA_PVRTC_4BPPV1_Format)).toBe('pvrtc')
    expect(textureFormatName(THREE.RedFormat)).toBe(String(THREE.RedFormat))
  })
})

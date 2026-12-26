import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { fakeModel } from '../test/fakeModel'
import { applyLabelSet, takeParts, textureFormatName } from './realBottle'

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
  it('repeats the paper grain over an opaque label', () => {
    const label = new THREE.MeshPhysicalMaterial()
    const grain = new THREE.Texture()
    applyLabelSet(label, { color: new THREE.Texture(), orm: null }, grain)
    expect(label.normalMap).toBe(grain)
    expect([grain.wrapS, grain.wrapT]).toEqual([THREE.RepeatWrapping, THREE.RepeatWrapping])
    expect([grain.repeat.x, grain.repeat.y, label.normalScale.x, label.normalScale.y]).toEqual([1, 2.7, 2.5, 2.5])
    expect([label.transparent, label.alphaTest]).toEqual([false, 0])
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

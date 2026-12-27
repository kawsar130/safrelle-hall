import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { loadBottleModel } from '../test/loadModel'
import { createGlassDepth, createGlassEdge } from './glassSkin'

describe('the glass drawn twice', () => {
  it('darkens the glass where it turns away from the eye, less on the right, where the cool rim is', () => {
    const glass = new THREE.BoxGeometry()
    const edge = createGlassEdge(glass)
    const material = edge.material as THREE.MeshMatcapMaterial
    const matcap = material.matcap as THREE.DataTexture
    expect([edge.name, material.name, matcap.name]).toEqual(['glass-edge', 'glass-edge', 'glass-edge'])
    // It only darkens: multiplied over the glass, after it, writing no depth.
    expect([material.blending, material.transparent, material.premultipliedAlpha, material.depthWrite]).toEqual([
      THREE.MultiplyBlending,
      true,
      true,
      false,
    ])
    // A matcap is looked up by the normal as the eye sees it: its middle faces the eye, its rim is sideways.
    const { data, width, height } = matcap.image
    // A smooth gradient: a small picture holds it.
    expect([width, height]).toEqual([64, 64])
    const green = (u: number, v: number) =>
      data![4 * (Math.floor(v * height) * width + Math.floor(u * width)) + 1] / 255
    expect(green(0.5, 0.5)).toBe(1)
    expect(green(0.01, 0.5)).toBeLessThan(0.65)
    expect(green(0.99, 0.5)).toBeGreaterThan(green(0.01, 0.5) + 0.1)
    expect(green(0.99, 0.5)).toBeLessThan(0.85)
    // A face seen at 45 degrees barely darkens.
    expect(green(0.5 + 0.35, 0.5)).toBeGreaterThan(0.9)
  })
  it("lets go of the matcap's pixels once the GPU has them", () => {
    const material = createGlassEdge(new THREE.BoxGeometry()).material as THREE.MeshMatcapMaterial
    const matcap = material.matcap as THREE.DataTexture
    expect(matcap.image.data).not.toBeNull()
    matcap.onUpdate!(matcap)
    expect(matcap.image.data).toBeNull()
  })
  it('puts the edge skin on the curved parts only, so that no flat face darkens as the bottle turns', () => {
    expect(createGlassEdge(new THREE.BoxGeometry()).geometry.index!.count).toBe(0)
    // A mesh without normals gets no skin, rather than one with no strength, which would draw it black.
    const bare = new THREE.BufferGeometry().setAttribute(
      'position',
      new THREE.Float32BufferAttribute(new Array(9).fill(0), 3),
    )
    expect(createGlassEdge(bare).geometry.getAttribute('position')).toBeUndefined()
    const tube = new THREE.CylinderGeometry(1, 1, 2, 32, 1, true)
    const edge = createGlassEdge(tube).geometry
    expect(edge.index!.count).toBe(tube.index!.count)
    expect(edge.getAttribute('position')).toBe(tube.getAttribute('position'))
  })
  it('fades the edge skin out into the faces and into the dome above them, so that it ends in no line', async () => {
    const glass = ((await loadBottleModel()).getObjectByName('glass') as THREE.Mesh).geometry
    const skin = createGlassEdge(glass).geometry
    const position = skin.getAttribute('position')
    const colour = skin.getAttribute('color')
    const used = [...new Set(skin.index!.array)]
    /** The skin's strength at its point nearest to (x, y, z), in millimetres. */
    const at = (x: number, y: number, z: number) => {
      const target = new THREE.Vector3(x, y, z).divideScalar(1000)
      const point = new THREE.Vector3()
      const distance = (i: number) => point.fromBufferAttribute(position, i).distanceTo(target)
      return colour.getW(used.reduce((best, i) => (distance(i) < distance(best) ? i : best)))
    }
    expect(at(29, 188, 0)).toBeLessThan(0.05) // the middle of a face's top edge, where the dome begins
    expect(at(29, 100, 23)).toBeLessThan(0.05) // where a face ends and its corner begins
    expect(at(27.2, 100, 27.2)).toBeCloseTo(1, 2) // a corner
    expect(at(0, 240, 14)).toBeCloseTo(1, 2) // the neck
    // None on the bottom of the heel, whose thick glass shows a bright rim, and full where the corners' long
    // straight strips begin, 4 mm up.
    expect(at(29, 1, 0)).toBeLessThan(0.05)
    expect(at(27.2, 1, 27.2)).toBeLessThan(0.05)
    expect(at(27.2, 4, 27.2)).toBeCloseTo(1, 2)
  })
  it('makes the depth pass of the plain glass, which draws nothing but depth, after everything solid', () => {
    const glass = new THREE.BoxGeometry()
    const depth = createGlassDepth(glass)
    const material = depth.material as THREE.MeshBasicMaterial
    expect([depth.name, material.name, depth.geometry === glass]).toEqual(['glass-depth', 'glass-depth', true])
    expect([material.colorWrite, material.depthWrite, material.transparent]).toEqual([false, true, false])
    expect(depth.renderOrder).toBeGreaterThan(0)
  })
})

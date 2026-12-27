import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { loadBottleModel } from '../test/loadModel'
import { oilShadeAt, shadeOil } from './oilShade'

// The oil of the real bottle: 52 mm square, from 9 to 210 mm up.
const BOX = new THREE.Box3(new THREE.Vector3(-0.026, 0.009, -0.026), new THREE.Vector3(0.026, 0.21, 0.026))
const at = (x: number, y: number, z: number) => oilShadeAt(new THREE.Vector3(x, y, z), BOX)

describe('the depth of the oil', () => {
  it('is lighter in the middle of a face than towards its edges, and darkest at the corner', () => {
    const [middle, edge, corner] = [at(0, 0.12, 0.026), at(0.021, 0.12, 0.026), at(0.0245, 0.12, 0.0245)]
    expect(middle.glow).toBeGreaterThan(edge.glow)
    expect(edge.glow).toBeGreaterThan(corner.glow)
    expect(middle.studio).toBeGreaterThan(corner.studio)
  })
  it('is deeper towards the foot, most of all in the lower corners', () => {
    expect(at(0, 0.012, 0.026).glow).toBeLessThan(at(0, 0.12, 0.026).glow)
    expect(at(0.0245, 0.012, 0.0245).glow).toBeLessThan(at(0.0245, 0.12, 0.0245).glow)
    expect(at(0.0245, 0.012, 0.0245).glow).toBeLessThan(at(0, 0.012, 0.026).glow)
  })
  it('is the same on every face', () => {
    const faces = [at(0.01, 0.1, 0.026), at(0.026, 0.1, -0.01), at(-0.01, 0.1, -0.026), at(-0.026, 0.1, 0.01)]
    for (const face of faces) expect(face).toEqual(faces[0])
  })
  it('draws a thin bright line where the oil meets the glass at the fill line', () => {
    const middle = at(0, 0.12, 0.026).glow
    expect(at(0, BOX.max.y - 0.0005, 0.026).glow).toBeGreaterThan(middle * 1.5)
    expect(at(0, BOX.max.y - 0.004, 0.026).glow).toBeCloseTo(middle, 5)
  })
  it('shows the far corners faintly through the oil, with its light held in a band just outside them', () => {
    // Across a face: 0 its middle, 1 its corner.
    const face = (toCorner: number) => at(toCorner * 0.026, 0.1, 0.026).glow
    expect(face(0.69)).toBeLessThan(face(0.6))
    expect(face(0.69)).toBeLessThan(face(0.76))
    expect(face(0.76) - face(0.84)).toBeLessThan((face(0.84) - face(0.92)) / 4)
  })
  it('keeps both bright lines soft, adding less than the oil gives off itself', () => {
    const middle = at(0, 0.12, 0.026).glow
    const fill = at(0, BOX.max.y - 0.0005, 0.026).glow - middle
    const floor = at(0, BOX.min.y + 0.0015, 0.026).glow - at(0, BOX.min.y + 0.004, 0.026).glow
    expect(fill).toBeLessThan(middle * 0.9)
    expect(floor).toBeLessThan(middle * 0.45)
  })
  it('shows the back of the label through the oil as a soft darker shape, seen from behind', () => {
    // The real label: 44 mm wide, from 29.7 to 148.5 mm up, on the front.
    const label = new THREE.Box3(new THREE.Vector3(-0.022, 0.0297, 0.02915), new THREE.Vector3(0.022, 0.1485, 0.02915))
    const seen = (x: number, y: number, z: number) => oilShadeAt(new THREE.Vector3(x, y, z), BOX, undefined, label).glow
    const clear = seen(0, 0.09, 0.026)
    expect(seen(0, 0.09, -0.026)).toBeLessThan(clear * 0.85)
    expect(seen(0, 0.09, -0.026)).toBeGreaterThan(clear * 0.65)
    // Beside, above and below the label the back is as the front.
    expect(seen(0.0255, 0.09, -0.026)).toBeCloseTo(seen(0.0255, 0.09, 0.026), 5)
    for (const y of [0.175, 0.02]) expect(seen(0, y, -0.026)).toBeCloseTo(seen(0, y, 0.026), 5)
  })
  it('draws a fainter line where the oil meets the thick glass at the bottom', () => {
    const [atLine, above] = [at(0, BOX.min.y + 0.0015, 0.026).glow, at(0, BOX.min.y + 0.004, 0.026).glow]
    expect(atLine).toBeGreaterThan(above * 1.2)
    expect(atLine).toBeLessThan(at(0, BOX.max.y - 0.0005, 0.026).glow)
  })
})

/** The brightness (0–1) of a texel of a shade, at `u` round and `v` up. */
function texel(texture: THREE.Texture, u: number, v: number): number {
  const { data, width, height } = (texture as THREE.DataTexture).image
  const column = Math.min(width - 1, Math.floor(u * width))
  const row = Math.min(height - 1, Math.floor(v * height))
  return data![4 * (row * width + column)] / 255
}

/** A liquid with texture coordinates like the model's: once round from the front, bottom to top, each used once. */
const liquidGeometry = () => new THREE.CylinderGeometry(0.026, 0.026, 0.2, 32, 8, true).translate(0, 0.11, 0)

describe('the shade on the liquid', () => {
  it('lays two named textures on it, and gives the liquid no reflection of its own', () => {
    const liquid = new THREE.MeshPhysicalMaterial({ color: '#8FA02A', emissive: '#8FA02A' })
    const textures = shadeOil(liquid, liquidGeometry())
    expect(textures.map((t) => t.name)).toEqual(['oil-shade', 'oil-glow'])
    expect([liquid.map, liquid.emissiveMap]).toEqual(textures)
    // The colour stays the variant's own: the shade is grey, so a variant change recolours the oil at once.
    expect('#' + liquid.color.getHexString()).toBe('#8fa02a')
    // The glass is what mirrors the studio; the oil inside it reflects nothing against the glass.
    expect(liquid.specularIntensity).toBe(0)
  })
  it('lets go of its pixels once the GPU has them', () => {
    for (const texture of shadeOil(new THREE.MeshPhysicalMaterial(), liquidGeometry())) {
      expect(texture.image.data).not.toBeNull()
      texture.onUpdate!(texture)
      expect(texture.image.data).toBeNull()
    }
  })
  it('paints the depth where the geometry says it is', () => {
    const [studio, glow] = shadeOil(new THREE.MeshPhysicalMaterial(), liquidGeometry())
    // u = 0 is the middle of the front face, u = 0.125 its corner.
    for (const map of [studio, glow]) expect(texel(map, 0.001, 0.5)).toBeGreaterThan(texel(map, 0.125, 0.5))
    expect(texel(glow, 0.001, 0.999)).toBeGreaterThan(texel(glow, 0.001, 0.5))
    // 10 mm up from the floor, above the floor's own line.
    expect(texel(glow, 0.001, 0.05)).toBeLessThan(texel(glow, 0.001, 0.5))
  })
  it('leaves the flat top of the real oil calm, bright only where it meets the glass', async () => {
    const liquid = (await loadBottleModel()).getObjectByName('liquid') as THREE.Mesh
    const material = new THREE.MeshPhysicalMaterial()
    const [, glow] = shadeOil(material, liquid.geometry)
    const position = liquid.geometry.getAttribute('position')
    const uv = liquid.geometry.getAttribute('uv')
    const index = liquid.geometry.index!
    liquid.geometry.computeBoundingBox()
    const box = liquid.geometry.boundingBox!
    // The glow of the middle of a face, as the texture stores it: a share of the brightest.
    const calm = oilShadeAt(new THREE.Vector3(0, 0.12, box.max.z), box).glow / material.emissiveIntensity
    let flat = 0
    for (let first = 0; first < index.count; first += 3) {
      const face = [0, 1, 2].map((k) => index.getX(first + k))
      if (!face.every((i) => position.getY(i) > box.max.y - 1e-4)) continue
      flat += 1
      // Each face of the top runs from its middle to two points of the rim.
      const out = (i: number) => Math.hypot(position.getX(i), position.getZ(i))
      const [middle, a, b] = face.sort((i, j) => out(i) - out(j))
      const towardRim = (share: number) =>
        texel(
          glow,
          (1 - share) * uv.getX(middle) + (share * (uv.getX(a) + uv.getX(b))) / 2,
          (1 - share) * uv.getY(middle) + (share * (uv.getY(a) + uv.getY(b))) / 2,
        )
      expect(towardRim(0.5)).toBeCloseTo(calm, 2)
      expect(towardRim(0.99)).toBeGreaterThan(calm * 1.8)
    }
    expect(flat).toBeGreaterThan(0)
  })
  it('leaves a liquid without texture coordinates as it is', () => {
    const liquid = new THREE.MeshPhysicalMaterial()
    expect(shadeOil(liquid, new THREE.BufferGeometry())).toEqual([])
    expect([liquid.map, liquid.emissiveMap, liquid.specularIntensity]).toEqual([null, null, 1])
  })
})

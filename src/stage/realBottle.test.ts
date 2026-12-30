import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { fakeModel } from '../test/fakeModel'
import { loadBottleModel } from '../test/loadModel'
import { createBottleMaterials } from './materials'
import { applyLabelSet, brushCap, createLabelFall, createLabelShadow, takeParts, textureFormatName } from './realBottle'

describe('the parts of a loaded bottle', () => {
  it('takes the four parts by name', () =>
    expect(Object.keys(takeParts(fakeModel())).sort()).toEqual(['cap', 'glass', 'label', 'liquid']))
  it('names the part that is missing', () =>
    expect(() => takeParts(fakeModel(['glass', 'liquid', 'label']))).toThrow('The model has no part named "cap"'))
  it('presses the foil flat and polishes it, as a foil stamp does, and leaves the paper as it was', () => {
    const { label } = createBottleMaterials({ transmission: true }, '#8FA02A')
    // Installed with the finish, grain or no grain.
    applyLabelSet(label, { color: new THREE.Texture(), orm: new THREE.Texture() }, null)
    const shader = {
      fragmentShader: THREE.ShaderLib.physical.fragmentShader,
    } as THREE.WebGLProgramParametersWithUniforms
    label.onBeforeCompile(shader, {} as THREE.WebGLRenderer)
    // Both by the share of metal, which is read before them: paper is none, so it keeps its grain and roughness.
    const metalRead = shader.fragmentShader.indexOf('#include <metalnessmap_fragment>')
    for (const line of [
      'mapN.xy *= normalScale * max( 1.0 - 2.0 * metalnessFactor, 0.0 );',
      'roughnessFactor *= 1.0 - 0.15 * metalnessFactor;',
    ])
      expect(shader.fragmentShader.indexOf(line)).toBeGreaterThan(metalRead)
    expect(label.customProgramCacheKey()).toBe('label-foil')
  })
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
    expect([grain.repeat.x, grain.repeat.y, label.normalScale.x, label.normalScale.y]).toEqual([1, 2.7, 3, 3])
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
  it('brushes the smooth bands of the cap, above and below the grip, and leaves the grip even', () => {
    const cap = new THREE.MeshPhysicalMaterial({ roughness: 0.35 })
    const brush = brushCap(cap)
    expect([brush.name, cap.roughnessMap === brush]).toEqual(['cap-brush', true])
    const { data, width, height } = brush.image
    /** The cap's roughness at a height, v running from the top edge (0) to the bottom (1), as the model's does. */
    const rough = (v: number) => (cap.roughness * data![4 * width * Math.floor(v * height) + 1]) / 255
    const grip = [0.2, 0.4, 0.6, 0.8].map(rough)
    expect(new Set(grip).size).toBe(1)
    expect(grip[0]).toBeCloseTo(0.35, 2)
    for (const from of [0, 0.85]) {
      const band = Array.from({ length: 6 }, (_, i) => rough(from + (i + 0.5) * 0.025))
      expect(new Set(band).size).toBeGreaterThan(3)
      expect(Math.max(...band) - Math.min(...band)).toBeGreaterThan(0.1)
    }
  })
  // The owner's exceptions for the cap: a base colour outside the palette, and a brushed finish. Its direction
  // turns the key's warm reflection round the cap, so that no orange patch is left on the left.
  it('gives the brass its named colour and a brushed finish turned round the cap', () => {
    const { cap } = createBottleMaterials({ transmission: true }, '#8FA02A')
    expect('#' + cap.color.getHexString()).toBe('#a69874') // as the factory makes it, for the stand-in
    brushCap(cap)
    expect('#' + cap.color.getHexString()).toBe('#ab966e') // the real bottle's
    expect([cap.metalness, cap.roughness, cap.anisotropy]).toEqual([1, 0.5, 0.35])
    expect(cap.anisotropyRotation).toBeCloseTo(-0.3 * Math.PI, 6)
  })
  it("runs the cap's texture down its side, as its brushing needs, and straight across its top", async () => {
    const cap = ((await loadBottleModel()).getObjectByName('cap') as THREE.Mesh).geometry
    const [position, normal, uv] = ['position', 'normal', 'uv'].map((name) => cap.getAttribute(name))
    const points = Array.from({ length: position.count }, (_, i) => i)
    // The side, v from 0 at the top edge (y 275 mm) to 1 at the bottom (251 mm): brushCap counts its 4 mm bands
    // at each end by it.
    const side = points.filter((i) => Math.abs(normal.getY(i)) < 0.5)
    expect(side.length).toBeGreaterThan(0)
    for (const i of side) expect(uv.getY(i)).toBeCloseTo((0.275 - position.getY(i)) / 0.024, 3)
    // The flat top is mapped from its back edge to its front one, across the whole map: the even grip's value in
    // the middle, streaks side to side near the back and the front.
    const top = points.filter((i) => normal.getY(i) > 0.99)
    for (const i of top) expect(uv.getY(i)).toBeCloseTo(0.5 + position.getZ(i) / 0.0315, 3)
    const v = top.map((i) => uv.getY(i))
    expect([Math.min(...v) < 1 / 6, Math.max(...v) > 5 / 6]).toEqual([true, true])
  })
  it('lets the light fall across the label, from its upper left to its lower right', () => {
    const label = new THREE.PlaneGeometry(0.044, 0.1188)
    const map = createLabelFall(label)!
    expect(map.name).toBe('label-fall')
    const { data, width, height } = map.image
    const uv = label.getAttribute('uv')
    const position = label.getAttribute('position')
    /** The light left at the label's corner on the given side. */
    const at = (side: (x: number, y: number) => number) => {
      let corner = 0
      for (let i = 1; i < position.count; i++)
        if (side(position.getX(i), position.getY(i)) > side(position.getX(corner), position.getY(corner))) corner = i
      const column = Math.min(width - 1, Math.floor(uv.getX(corner) * width))
      const row = Math.min(height - 1, Math.floor(uv.getY(corner) * height))
      return data![4 * (row * width + column)] / 255
    }
    const [upperLeft, lowerRight] = [at((x, y) => y - x), at((x, y) => x - y)]
    expect(upperLeft).toBeCloseTo(1, 1)
    // Painted stronger than it looks: the tone curve flattens the bright paper (see the browser test).
    expect(lowerRight).toBeGreaterThan(0.72)
    expect(lowerRight).toBeLessThan(0.8)
    for (const other of [at((x, y) => x + y), at((x, y) => -x - y)]) {
      expect(other).toBeGreaterThan(lowerRight)
      expect(other).toBeLessThan(upperLeft)
    }
    expect(createLabelFall(new THREE.BufferGeometry())).toBeNull()
  })
  it('draws a named soft shadow on the glass below and right of the label, away from the key', () => {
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
    // Faint at the label's edge and soft, over a few pixels of screen (a thinner, darker one broke into dashes
    // when the bottle turned), and gone within 1.2 mm of it.
    const darkest = Math.max(...points.map((p) => p.alpha))
    expect(darkest).toBeGreaterThan(0.15)
    expect(darkest).toBeLessThan(0.25)
    const outermost = points.filter((p) => p.x > 0.022 + 0.0005 || p.y < 0.0297 - 0.0005)
    expect(outermost.length).toBeGreaterThan(0)
    expect(outermost.every((p) => p.alpha === 0 && p.x < 0.0232 && p.y > 0.0285)).toBe(true)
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

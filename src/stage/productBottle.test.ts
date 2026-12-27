// tsconfig.app.json only loads Vite's types, so declare the one Node global this test uses.
declare const process: { on(event: string, fn: () => void): void; off(event: string, fn: () => void): void }
import * as THREE from 'three'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getHeroProduct } from '../data/catalog'
import { fakeModel } from '../test/fakeModel'
import { createProductBottle, type BottleDeps, type ProductBottle } from './productBottle'
import { PART_NAMES } from './realBottle'

const p = getHeroProduct()
const tex = (name: string) => Object.assign(new THREE.Texture(), { name })
const settle = () => new Promise((r) => setTimeout(r, 0))
const deps = (over: Partial<BottleDeps> = {}): BottleDeps => ({
  loadModel: async () => fakeModel(),
  loadKtx2: async (url) => tex(url),
  loadTexture: async () => new THREE.Texture(),
  ...over,
})
const mat = (b: ProductBottle, n: string) =>
  (b.group.getObjectByName(n) as THREE.Mesh).material as THREE.MeshPhysicalMaterial

/** Loads that wait to be let through, so a test says when each texture arrives. */
const heldLoads = () => {
  const held: (() => void)[] = []
  const loadKtx2 = (url: string) => new Promise<THREE.Texture>((r) => held.push(() => r(tex(url))))
  return { loadKtx2, release: () => held.splice(0).forEach((arrive) => arrive()) }
}
const finish = (b: ProductBottle) => {
  const label = mat(b, 'label')
  return [label.map, label.metalnessMap, label.roughnessMap, label.metalness, label.roughness]
}

describe('the bottle on the stage', () => {
  // A failed texture is logged; the tests that fail one on purpose stay quiet.
  beforeEach(() => void vi.spyOn(console, 'warn').mockImplementation(() => {}))
  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })
  it('returns an empty group named product at once', () => {
    const b = createProductBottle(p, p.variants[0], { transmission: false }, deps())
    expect([b.group.name, b.group.children.length, b.source()]).toEqual(['product', 0, 'loading'])
  })
  it('shows the model with our own materials', async () => {
    const b = createProductBottle(p, p.variants[0], { transmission: true }, deps())
    expect(await b.ready).toBe('model')
    expect(PART_NAMES.map((n) => mat(b, n).name)).toEqual([...PART_NAMES])
    expect(mat(b, 'glass').transmission).toBe(1)
    expect(mat(b, 'label').map).not.toBeNull()
  })
  it('falls back to the stand-in when the model fails, without an unhandled error', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const b = createProductBottle(
      p,
      p.variants[0],
      { transmission: false },
      deps({
        loadModel: async () => {
          throw new Error('404')
        },
      }),
    )
    expect(await b.ready).toBe('standin')
    expect(PART_NAMES.map((n) => b.group.getObjectByName(n) instanceof THREE.Mesh)).toEqual([true, true, true, true])
    expect(warn).toHaveBeenCalledTimes(1)
  })
  it('falls back when a part is missing', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const b = createProductBottle(
      p,
      p.variants[0],
      { transmission: false },
      deps({ loadModel: async () => fakeModel(['glass']) }),
    )
    expect(await b.ready).toBe('standin')
  })
  it('never asks for the model when the stand-in is forced', async () => {
    const loadModel = vi.fn()
    const b = createProductBottle(p, p.variants[0], { transmission: false }, deps({ loadModel, forceStandin: true }))
    expect(await b.ready).toBe('standin')
    expect(loadModel).not.toHaveBeenCalled()
  })
  it('keeps a plain parchment label when its textures fail', async () => {
    const b = createProductBottle(
      p,
      p.variants[0],
      { transmission: false },
      deps({
        loadKtx2: async () => {
          throw new Error('404')
        },
      }),
    )
    expect(await b.ready).toBe('model')
    expect([mat(b, 'label').map, '#' + mat(b, 'label').color.getHexString()]).toEqual([null, '#f4eee2'])
  })
  it('ends on the last variant after quick changes', async () => {
    const b = createProductBottle(p, p.variants[0], { transmission: false }, deps())
    await b.ready
    b.setVariant(p.variants[1])
    b.setVariant(p.variants[0])
    b.setVariant(p.variants[1])
    await new Promise((r) => setTimeout(r, 0))
    expect(mat(b, 'label').map!.name).toBe('label-color:olive-oil-late-harvest.svg')
    expect('#' + mat(b, 'liquid').color.getHexString()).toBe('#c9a227')
  })
  it('frees a texture that arrives after dispose', async () => {
    let release!: (t: THREE.Texture) => void
    const late = tex('late')
    const spy = vi.spyOn(late, 'dispose')
    const b = createProductBottle(
      p,
      p.variants[0],
      { transmission: false },
      deps({ loadKtx2: () => new Promise((r) => (release = r)) }),
    )
    b.dispose()
    release(late)
    await new Promise((r) => setTimeout(r, 0))
    expect(spy).toHaveBeenCalled()
  })
  it('swaps the glass when quality changes', async () => {
    const b = createProductBottle(p, p.variants[0], { transmission: true }, deps())
    await b.ready
    b.setQuality({ transmission: false })
    expect(mat(b, 'glass').transmission).toBe(0)
  })
  it('applies a variant and a quality chosen before the bottle has loaded', async () => {
    const b = createProductBottle(p, p.variants[0], { transmission: true }, deps())
    b.setVariant(p.variants[1])
    b.setQuality({ transmission: false })
    expect(await b.ready).toBe('model')
    await settle()
    expect('#' + mat(b, 'liquid').color.getHexString()).toBe('#c9a227')
    expect(mat(b, 'label').map!.name).toBe('label-color:olive-oil-late-harvest.svg')
    expect(mat(b, 'glass').transmission).toBe(0)
  })
  it('does the same on the stand-in', async () => {
    const b = createProductBottle(p, p.variants[0], { transmission: true }, deps({ forceStandin: true }))
    b.setVariant(p.variants[1])
    b.setQuality({ transmission: false })
    expect(await b.ready).toBe('standin')
    expect('#' + mat(b, 'liquid').color.getHexString()).toBe('#c9a227')
    expect(mat(b, 'glass').transmission).toBe(0)
  })
  it('keeps the stand-in whole, so it can load its own label and change variant', async () => {
    const unhandled = vi.fn()
    process.on('unhandledRejection', unhandled)
    const b = createProductBottle(p, p.variants[0], { transmission: false }, deps({ forceStandin: true }))
    await b.ready
    await settle()
    expect(b.group.children.map((c) => c.name)).toEqual(['standin'])
    expect(mat(b, 'label').map).not.toBeNull()
    b.setVariant(p.variants[1])
    await settle()
    expect('#' + mat(b, 'liquid').color.getHexString()).toBe('#c9a227')
    expect(unhandled).not.toHaveBeenCalled()
    process.off('unhandledRejection', unhandled)
  })
  it('never frees a texture that is on the label', async () => {
    const b = createProductBottle(
      p,
      p.variants[0],
      { transmission: false },
      deps({
        loadKtx2: async (url) => {
          const t = tex(url)
          vi.spyOn(t, 'dispose')
          return t
        },
      }),
    )
    await b.ready
    b.setVariant(p.variants[1])
    b.setVariant(p.variants[0])
    await settle()
    expect(mat(b, 'label').map!.dispose).not.toHaveBeenCalled()
    expect(mat(b, 'label').metalnessMap!.dispose).not.toHaveBeenCalled()
  })
  it('frees a model that arrives after dispose, and never shows it', async () => {
    let release!: (g: THREE.Group) => void
    const model = fakeModel()
    const spy = vi.spyOn((model.children[0] as THREE.Mesh).geometry, 'dispose')
    const b = createProductBottle(
      p,
      p.variants[0],
      { transmission: false },
      deps({ loadModel: () => new Promise((r) => (release = r)) }),
    )
    b.dispose()
    release(model)
    await b.ready
    expect(spy).toHaveBeenCalled()
    expect(b.group.children).toHaveLength(0)
  })
  it('loads the other labels after ready, so a change applies at once', async () => {
    const loadKtx2 = vi.fn(async (url: string) => tex(url))
    const b = createProductBottle(p, p.variants[0], { transmission: false }, deps({ loadKtx2 }))
    await b.ready
    await settle()
    // Both textures of both labels, and the paper grain.
    expect(loadKtx2).toHaveBeenCalledTimes(5)
    b.setVariant(p.variants[1])
    expect(mat(b, 'label').map!.name).toBe('label-color:olive-oil-late-harvest.svg')
    expect(mat(b, 'label').metalnessMap!.name).toBe('label-orm:olive-oil-late-harvest.svg')
    expect(mat(b, 'label').normalMap!.name).toBe('paper-normal')
    expect(loadKtx2).toHaveBeenCalledTimes(5)
  })
  it('does not put a slow earlier label over a newer choice', async () => {
    const late: (() => void)[] = []
    const b = createProductBottle(
      p,
      p.variants[0],
      { transmission: false },
      deps({
        loadKtx2: (url) =>
          url.includes('late-harvest') ? new Promise((r) => late.push(() => r(tex(url)))) : Promise.resolve(tex(url)),
      }),
    )
    await b.ready
    b.setVariant(p.variants[1])
    // Its label is still on the way: the label is plain, not the other variant's.
    expect(mat(b, 'label').map).toBeNull()
    b.setVariant(p.variants[0])
    late.forEach((release) => release())
    await settle()
    expect(mat(b, 'label').map!.name).toBe('label-color:olive-oil-early-harvest.svg')
  })
  it('frees every geometry, material and cached texture when disposed', async () => {
    const textures: THREE.Texture[] = []
    const b = createProductBottle(
      p,
      p.variants[0],
      { transmission: false },
      deps({
        loadKtx2: async (url) => {
          const t = tex(url)
          vi.spyOn(t, 'dispose')
          textures.push(t)
          return t
        },
      }),
    )
    await b.ready
    await settle()
    const meshes = PART_NAMES.map((n) => b.group.getObjectByName(n) as THREE.Mesh)
    const spies = meshes.flatMap((m) => [
      vi.spyOn(m.geometry, 'dispose'),
      vi.spyOn(m.material as THREE.Material, 'dispose'),
    ])
    b.dispose()
    expect(textures).toHaveLength(5)
    for (const t of textures) expect(t.dispose).toHaveBeenCalledTimes(1)
    for (const spy of spies) expect(spy).toHaveBeenCalledTimes(1)
  })
  it('gives the real oil its depth, keeps it through a variant change, and frees it', async () => {
    const model = fakeModel()
    ;(model.getObjectByName('liquid') as THREE.Mesh).geometry = new THREE.CylinderGeometry(0.026, 0.026, 0.2)
    const b = createProductBottle(p, p.variants[0], { transmission: false }, deps({ loadModel: async () => model }))
    await b.ready
    const liquid = mat(b, 'liquid')
    const maps = [liquid.map!, liquid.emissiveMap!]
    expect(maps.map((t) => t.name)).toEqual(['oil-shade', 'oil-glow'])
    const spies = maps.map((t) => vi.spyOn(t, 'dispose'))
    b.setVariant(p.variants[1])
    expect(['#' + liquid.color.getHexString(), liquid.map, liquid.emissiveMap]).toEqual(['#c9a227', ...maps])
    b.dispose()
    for (const spy of spies) expect(spy).toHaveBeenCalledTimes(1)
  })
  it('lays the label shadow on the real glass, and frees it with the bottle', async () => {
    const model = fakeModel()
    ;(model.getObjectByName('label') as THREE.Mesh).geometry = new THREE.PlaneGeometry(0.044, 0.1188)
    const b = createProductBottle(p, p.variants[0], { transmission: false }, deps({ loadModel: async () => model }))
    await b.ready
    const shadow = b.group.getObjectByName('glass')!.getObjectByName('label-shadow') as THREE.Mesh
    const spies = [vi.spyOn(shadow.geometry, 'dispose'), vi.spyOn(shadow.material as THREE.Material, 'dispose')]
    b.dispose()
    for (const spy of spies) expect(spy).toHaveBeenCalledTimes(1)
  })
  it('lays the edge skin on the real glass, and frees it and its matcap with the bottle', async () => {
    const b = createProductBottle(p, p.variants[0], { transmission: true }, deps())
    await b.ready
    const edge = b.group.getObjectByName('glass')!.getObjectByName('glass-edge') as THREE.Mesh
    const material = edge.material as THREE.MeshMatcapMaterial
    const spies = [vi.spyOn(material, 'dispose'), vi.spyOn(material.matcap!, 'dispose')]
    b.dispose()
    for (const spy of spies) expect(spy).toHaveBeenCalledTimes(1)
  })
  it('lets the light fall across the real label, and frees the map with the bottle', async () => {
    const model = fakeModel()
    ;(model.getObjectByName('label') as THREE.Mesh).geometry = new THREE.PlaneGeometry(0.044, 0.1188)
    const b = createProductBottle(p, p.variants[0], { transmission: false }, deps({ loadModel: async () => model }))
    await b.ready
    const map = mat(b, 'label').aoMap!
    expect(map.name).toBe('label-fall')
    const freed = vi.spyOn(map, 'dispose')
    b.dispose()
    expect(freed).toHaveBeenCalledTimes(1)
  })
  it("leaves the stand-in's cap in its own brass, unbrushed", async () => {
    const b = createProductBottle(p, p.variants[0], { transmission: false }, deps({ forceStandin: true }))
    await b.ready
    const cap = mat(b, 'cap')
    expect(['#' + cap.color.getHexString(), cap.roughnessMap, cap.anisotropy]).toEqual(['#a69874', null, 0])
  })
  it('brushes the real cap in its own brass, and frees its map with the bottle', async () => {
    const b = createProductBottle(p, p.variants[0], { transmission: false }, deps())
    await b.ready
    expect('#' + mat(b, 'cap').color.getHexString()).toBe('#ab966e')
    const map = mat(b, 'cap').roughnessMap!
    expect(map.name).toBe('cap-brush')
    const freed = vi.spyOn(map, 'dispose')
    b.dispose()
    expect(freed).toHaveBeenCalledTimes(1)
  })
  it("gives the real label its own studio, and leaves the stand-in's in the scene's", async () => {
    const labelEnvironment = tex('label-environment')
    const real = createProductBottle(p, p.variants[0], { transmission: false }, deps({ labelEnvironment }))
    await real.ready
    expect(mat(real, 'label').envMap).toBe(labelEnvironment)
    expect(mat(real, 'glass').envMap).toBeNull()
    const standin = createProductBottle(
      p,
      p.variants[0],
      { transmission: false },
      deps({ labelEnvironment, forceStandin: true }),
    )
    await standin.ready
    expect(mat(standin, 'label').envMap).toBeNull()
  })
  it('frees the geometry the glass shares with its depth pass once', async () => {
    const b = createProductBottle(p, p.variants[0], { transmission: false }, deps())
    await b.ready
    const glass = b.group.getObjectByName('glass') as THREE.Mesh
    const depth = glass.getObjectByName('glass-depth') as THREE.Mesh
    expect(depth.geometry).toBe(glass.geometry)
    const freed = vi.spyOn(glass.geometry, 'dispose')
    b.dispose()
    expect(freed).toHaveBeenCalledTimes(1)
  })
  it('lays down the depth of the glass first only while the glass is plain', async () => {
    const b = createProductBottle(p, p.variants[0], { transmission: false }, deps())
    await b.ready
    const depth = () => b.group.getObjectByName('glass')!.getObjectByName('glass-depth')!
    expect(depth().visible).toBe(true)
    b.setQuality({ transmission: true })
    expect(depth().visible).toBe(false)
    b.setQuality({ transmission: false })
    expect(depth().visible).toBe(true)
  })
  it('shows the stand-in alone, and frees the model, when its parts cannot be finished', async () => {
    const model = fakeModel()
    const meshes = PART_NAMES.map((n) => model.getObjectByName(n) as THREE.Mesh)
    const [, liquid, label] = meshes
    liquid.geometry = new THREE.BoxGeometry()
    label.geometry = new THREE.PlaneGeometry(0.044, 0.1188)
    // The label's shadow is made last, after the oil has its textures.
    vi.spyOn(label.geometry, 'computeBoundingBox').mockImplementation(() => {
      throw new Error('no shadow')
    })
    const geometries = meshes.map((m) => vi.spyOn(m.geometry, 'dispose'))
    const materials = vi.spyOn(THREE.Material.prototype, 'dispose')
    const textures = vi.spyOn(THREE.Texture.prototype, 'dispose')
    const b = createProductBottle(p, p.variants[0], { transmission: false }, deps({ loadModel: async () => model }))
    expect(await b.ready).toBe('standin')
    expect(b.group.children.map((c) => c.name)).toEqual(['standin'])
    for (const spy of geometries) expect(spy).toHaveBeenCalled()
    expect(materials.mock.contexts).toEqual(expect.arrayContaining(meshes.map((m) => m.material as THREE.Material)))
    const oil = liquid.material as THREE.MeshPhysicalMaterial
    expect([oil.map, oil.emissiveMap].map((t) => t?.name)).toEqual(['oil-shade', 'oil-glow'])
    b.dispose()
    expect(textures.mock.contexts).toEqual(expect.arrayContaining([oil.map, oil.emissiveMap]))
  })
  it('lets the oil glow a little less behind the plain glass, which adds its reflections on top', async () => {
    const model = fakeModel()
    ;(model.getObjectByName('liquid') as THREE.Mesh).geometry = new THREE.CylinderGeometry(0.026, 0.026, 0.2)
    const b = createProductBottle(p, p.variants[0], { transmission: false }, deps({ loadModel: async () => model }))
    await b.ready
    const behindPlain = mat(b, 'liquid').emissiveIntensity
    b.setQuality({ transmission: true })
    const behindClear = mat(b, 'liquid').emissiveIntensity
    expect(behindPlain).toBeLessThan(behindClear)
    b.setQuality({ transmission: false })
    expect(mat(b, 'liquid').emissiveIntensity).toBe(behindPlain)
  })
  it('names the format of the label texture', async () => {
    const b = createProductBottle(
      p,
      p.variants[0],
      { transmission: false },
      deps({ loadKtx2: async (url) => Object.assign(tex(url), { format: THREE.RGBA_ASTC_4x4_Format }) }),
    )
    expect(b.labelFormat()).toBe('')
    await b.ready
    expect(b.labelFormat()).toBe('astc')
  })
  it('shows a plain label, with no foil, when only the colour texture fails', async () => {
    const textures: THREE.Texture[] = []
    const b = createProductBottle(
      p,
      p.variants[0],
      { transmission: false },
      deps({
        loadKtx2: async (url) => {
          if (url.includes('.color.')) throw new Error('404')
          const t = tex(url)
          vi.spyOn(t, 'dispose')
          textures.push(t)
          return t
        },
      }),
    )
    expect(await b.ready).toBe('model')
    await settle()
    expect(finish(b)).toEqual([null, null, null, 0, 0.85])
    expect('#' + mat(b, 'label').color.getHexString()).toBe('#f4eee2')
    b.dispose()
    // Both finish textures and the paper grain: none is on the label without its colour, all are freed.
    expect(textures).toHaveLength(3)
    for (const t of textures) expect(t.dispose).toHaveBeenCalledTimes(1)
  })
  it('keeps the colour, with a paper finish, when only the finish texture fails', async () => {
    const b = createProductBottle(
      p,
      p.variants[0],
      { transmission: false },
      deps({
        loadKtx2: async (url) => {
          if (url.includes('.orm.')) throw new Error('404')
          return tex(url)
        },
      }),
    )
    await b.ready
    expect(mat(b, 'label').map!.name).toBe('label-color:olive-oil-early-harvest.svg')
    expect(finish(b).slice(1)).toEqual([null, null, 0, 0.85])
  })
  it('tries a label again on the next choice when its colour texture failed', async () => {
    let failures = 1
    const loadKtx2 = vi.fn(async (url: string) => {
      if (url.includes('early-harvest.color') && failures-- > 0) throw new Error('network')
      return tex(url)
    })
    const calls = (part: string) => loadKtx2.mock.calls.filter(([url]) => url.includes(part)).length
    const b = createProductBottle(p, p.variants[0], { transmission: false }, deps({ loadKtx2 }))
    await b.ready
    await settle()
    expect([mat(b, 'label').map, calls('early-harvest.color')]).toEqual([null, 1])
    b.setVariant(p.variants[1])
    b.setVariant(p.variants[0])
    await settle()
    expect(mat(b, 'label').map!.name).toBe('label-color:olive-oil-early-harvest.svg')
    expect(mat(b, 'label').metalnessMap!.name).toBe('label-orm:olive-oil-early-harvest.svg')
    // Only the file that failed is asked for again.
    expect([calls('early-harvest.color'), calls('early-harvest.orm')]).toEqual([2, 1])
  })
  it('counts a choice made while loading as the next choice of a label that failed', async () => {
    let failures = 1
    let arrive!: (model: THREE.Group) => void
    const b = createProductBottle(
      p,
      p.variants[0],
      { transmission: false },
      deps({
        loadModel: () => new Promise((r) => (arrive = r)),
        loadKtx2: async (url) => {
          if (url.includes('early-harvest.color') && failures-- > 0) throw new Error('network')
          return tex(url)
        },
      }),
    )
    await settle()
    b.setVariant(p.variants[1])
    b.setVariant(p.variants[0])
    arrive(fakeModel())
    await b.ready
    await settle()
    expect(mat(b, 'label').map!.name).toBe('label-color:olive-oil-early-harvest.svg')
  })
  it('logs a texture that fails, once for each file', async () => {
    const warn = vi.spyOn(console, 'warn')
    const b = createProductBottle(
      p,
      p.variants[0],
      { transmission: false },
      deps({
        loadKtx2: async (url) => {
          if (url.includes('.color.')) throw new Error('404')
          return tex(url)
        },
      }),
    )
    await b.ready
    await settle()
    for (const v of [p.variants[1], p.variants[0], p.variants[1], p.variants[0]]) {
      b.setVariant(v)
      await settle()
    }
    expect(warn.mock.calls.map(([message]) => String(message).match(/"([^"]+)"/)?.[1]).sort()).toEqual([
      'label-color:olive-oil-early-harvest.svg',
      'label-color:olive-oil-late-harvest.svg',
    ])
  })
  it('appears with a plain label after ten seconds when the textures do not come', async () => {
    vi.useFakeTimers()
    const b = createProductBottle(p, p.variants[0], { transmission: false }, deps({ loadKtx2: heldLoads().loadKtx2 }))
    let shown: string | undefined
    void b.ready.then((source) => (shown = source))
    await vi.advanceTimersByTimeAsync(9_999)
    expect([shown, b.group.children.length]).toEqual([undefined, 0])
    await vi.advanceTimersByTimeAsync(1)
    expect([shown, b.group.children.length]).toEqual(['model', 4])
    expect(finish(b)).toEqual([null, null, null, 0, 0.85])
  })
  it('puts on the textures and the paper grain that arrive after the limit', async () => {
    vi.useFakeTimers()
    const loads = heldLoads()
    const b = createProductBottle(p, p.variants[0], { transmission: false }, deps({ loadKtx2: loads.loadKtx2 }))
    await vi.advanceTimersByTimeAsync(10_000)
    // The bottle is already on show; the textures go onto it.
    expect([b.source(), mat(b, 'label').map, mat(b, 'label').normalMap]).toEqual(['model', null, null])
    loads.release()
    await vi.advanceTimersByTimeAsync(0)
    expect(mat(b, 'label').map!.name).toBe('label-color:olive-oil-early-harvest.svg')
    expect(mat(b, 'label').metalnessMap!.name).toBe('label-orm:olive-oil-early-harvest.svg')
    expect(mat(b, 'label').normalMap!.name).toBe('paper-normal')
  })
  it('does not put a first label that arrives late over a newer choice', async () => {
    vi.useFakeTimers()
    const early = heldLoads()
    const b = createProductBottle(
      p,
      p.variants[0],
      { transmission: false },
      deps({
        loadKtx2: (url) => (url.includes('early-harvest') ? early.loadKtx2(url) : Promise.resolve(tex(url))),
      }),
    )
    await vi.advanceTimersByTimeAsync(10_000)
    expect(b.source()).toBe('model')
    b.setVariant(p.variants[1])
    await vi.advanceTimersByTimeAsync(0)
    early.release()
    await vi.advanceTimersByTimeAsync(0)
    expect(mat(b, 'label').map!.name).toBe('label-color:olive-oil-late-harvest.svg')
  })
  it('appears as soon as textures that are in time arrive', async () => {
    vi.useFakeTimers()
    const loads = heldLoads()
    const b = createProductBottle(p, p.variants[0], { transmission: false }, deps({ loadKtx2: loads.loadKtx2 }))
    let shown: string | undefined
    void b.ready.then((source) => (shown = source))
    await vi.advanceTimersByTimeAsync(3_000)
    expect(shown).toBeUndefined()
    loads.release()
    await vi.advanceTimersByTimeAsync(0)
    expect(shown).toBe('model')
    expect(mat(b, 'label').map!.name).toBe('label-color:olive-oil-early-harvest.svg')
    expect(mat(b, 'label').normalMap!.name).toBe('paper-normal')
  })
  it('does the same when only the paper grain is slow', async () => {
    vi.useFakeTimers()
    const grain = heldLoads()
    const b = createProductBottle(
      p,
      p.variants[0],
      { transmission: false },
      deps({ loadKtx2: (url) => (url.includes('paper') ? grain.loadKtx2(url) : Promise.resolve(tex(url))) }),
    )
    await vi.advanceTimersByTimeAsync(10_000)
    expect(mat(b, 'label').map!.name).toBe('label-color:olive-oil-early-harvest.svg')
    expect(mat(b, 'label').normalMap).toBeNull()
    grain.release()
    await vi.advanceTimersByTimeAsync(0)
    expect(mat(b, 'label').normalMap!.name).toBe('paper-normal')
  })
  /** A model load that the test settles when it chooses. */
  const heldModel = () => {
    let arrive!: (model: THREE.Group) => void
    let fail!: (error: Error) => void
    const load = new Promise<THREE.Group>((resolve, reject) => ([arrive, fail] = [resolve, reject]))
    return { loadModel: () => load, arrive, fail }
  }
  const names = (b: ProductBottle) => b.group.children.map((c) => c.name)
  const freeing = (model: THREE.Group) =>
    (model.children as THREE.Mesh[]).flatMap((m) => [
      vi.spyOn(m.geometry, 'dispose'),
      vi.spyOn(m.material as THREE.Material, 'dispose'),
    ])
  it('shows the stand-in when the model has not come after fifteen seconds, and not before', async () => {
    vi.useFakeTimers()
    const warn = vi.spyOn(console, 'warn')
    const b = createProductBottle(p, p.variants[0], { transmission: false }, deps({ loadModel: heldModel().loadModel }))
    let shown: string | undefined
    void b.ready.then((source) => (shown = source))
    await vi.advanceTimersByTimeAsync(14_999)
    expect([shown, b.source(), names(b)]).toEqual([undefined, 'loading', []])
    await vi.advanceTimersByTimeAsync(1)
    expect([shown, b.source(), names(b)]).toEqual(['standin', 'standin', ['standin']])
    expect(warn).toHaveBeenCalledTimes(1)
  })
  it('frees a model that comes after the limit, and does not show it', async () => {
    vi.useFakeTimers()
    const held = heldModel()
    const b = createProductBottle(p, p.variants[0], { transmission: false }, deps({ loadModel: held.loadModel }))
    await vi.advanceTimersByTimeAsync(15_000)
    const standinLabel = mat(b, 'label')
    const model = fakeModel()
    const spies = freeing(model)
    held.arrive(model)
    await vi.advanceTimersByTimeAsync(0)
    for (const spy of spies) expect(spy).toHaveBeenCalledTimes(1)
    expect([b.source(), names(b), model.children.length]).toEqual(['standin', ['standin'], 4])
    expect(mat(b, 'label')).toBe(standinLabel)
  })
  it('does nothing more when the model fails after the limit', async () => {
    vi.useFakeTimers()
    const warn = vi.spyOn(console, 'warn')
    const unhandled = vi.fn()
    process.on('unhandledRejection', unhandled)
    const held = heldModel()
    const b = createProductBottle(p, p.variants[0], { transmission: false }, deps({ loadModel: held.loadModel }))
    await vi.advanceTimersByTimeAsync(15_000)
    const standin = b.group.children[0]
    expect(standin?.name).toBe('standin')
    held.fail(new Error('reset'))
    // An unhandled rejection is reported only after a real turn of the event loop.
    vi.useRealTimers()
    await settle()
    expect([b.source(), b.group.children.length]).toEqual(['standin', 1])
    expect(b.group.children[0]).toBe(standin)
    expect(warn).toHaveBeenCalledTimes(1)
    expect(unhandled).not.toHaveBeenCalled()
    process.off('unhandledRejection', unhandled)
  })
  it('shows a model that comes before the limit, and the limit does nothing later', async () => {
    vi.useFakeTimers()
    const warn = vi.spyOn(console, 'warn')
    const held = heldModel()
    const b = createProductBottle(p, p.variants[0], { transmission: false }, deps({ loadModel: held.loadModel }))
    await vi.advanceTimersByTimeAsync(14_999)
    // The textures are in, so only the wait for the model is left.
    expect(vi.getTimerCount()).toBe(1)
    held.arrive(fakeModel())
    await vi.advanceTimersByTimeAsync(0)
    expect([b.source(), vi.getTimerCount()]).toEqual(['model', 0])
    await vi.advanceTimersByTimeAsync(60_000)
    expect([b.source(), names(b)]).toEqual(['model', [...PART_NAMES]])
    expect(warn).not.toHaveBeenCalled()
  })
  it('leaves no timer and does no late work when disposed before the limit', async () => {
    vi.useFakeTimers()
    const warn = vi.spyOn(console, 'warn')
    const held = heldModel()
    const b = createProductBottle(
      p,
      p.variants[0],
      { transmission: false },
      deps({ loadModel: held.loadModel, loadKtx2: heldLoads().loadKtx2 }),
    )
    let shown: string | undefined
    void b.ready.then((source) => (shown = source))
    await vi.advanceTimersByTimeAsync(1_000)
    // The wait for the model and the wait for the textures.
    expect(vi.getTimerCount()).toBe(2)
    b.dispose()
    await vi.advanceTimersByTimeAsync(0)
    expect([vi.getTimerCount(), shown, names(b)]).toEqual([0, 'loading', []])
    const model = fakeModel()
    const spies = freeing(model)
    held.arrive(model)
    await vi.advanceTimersByTimeAsync(0)
    for (const spy of spies) expect(spy).toHaveBeenCalledTimes(1)
    expect(names(b)).toEqual([])
    expect(warn).not.toHaveBeenCalled()
  })
  it('leaves no timer and does no late work when disposed after the limit', async () => {
    vi.useFakeTimers()
    const warn = vi.spyOn(console, 'warn')
    const held = heldModel()
    const b = createProductBottle(p, p.variants[0], { transmission: false }, deps({ loadModel: held.loadModel }))
    await vi.advanceTimersByTimeAsync(15_000)
    b.dispose()
    expect([b.source(), vi.getTimerCount()]).toEqual(['standin', 0])
    const model = fakeModel()
    const spies = freeing(model)
    held.arrive(model)
    await vi.advanceTimersByTimeAsync(0)
    for (const spy of spies) expect(spy).toHaveBeenCalledTimes(1)
    expect(names(b)).toEqual(['standin'])
    expect(warn).toHaveBeenCalledTimes(1)
  })
  it('frees the label picture of the stand-in when disposed', async () => {
    const picture = new THREE.Texture()
    const spy = vi.spyOn(picture, 'dispose')
    const b = createProductBottle(
      p,
      p.variants[0],
      { transmission: false },
      deps({ forceStandin: true, loadTexture: async () => picture }),
    )
    await b.ready
    await settle()
    b.dispose()
    expect(spy).toHaveBeenCalled()
  })
  it('frees a label picture of the stand-in that arrives after dispose', async () => {
    let release!: (t: THREE.Texture) => void
    const late = tex('late')
    const spy = vi.spyOn(late, 'dispose')
    const b = createProductBottle(
      p,
      p.variants[0],
      { transmission: false },
      deps({ forceStandin: true, loadTexture: () => new Promise((r) => (release = r)) }),
    )
    await b.ready
    b.dispose()
    release(late)
    await settle()
    expect(spy).toHaveBeenCalled()
    expect(mat(b, 'label').map).toBeNull()
  })
})

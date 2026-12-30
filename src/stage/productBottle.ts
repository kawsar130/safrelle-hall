import * as THREE from 'three'
import { labelTextureUrls, modelUrl, paperNormalUrl } from '../data/assets'
import type { Product, Variant } from '../data/catalog'
import type { AssetLoaders } from './assetLoaders'
import { createGlassDepth, createGlassEdge } from './glassSkin'
import { createBottleMaterials } from './materials'
import { oilGlow, shadeOil } from './oilShade'
import {
  createOilBottle,
  disposeBottle,
  liquidColour,
  setBottleQuality,
  setBottleVariant,
  setLiquidColour,
  type LoadTexture,
} from './oilBottle'
import {
  applyLabelSet,
  brushCap,
  createLabelFall,
  createLabelShadow,
  PART_NAMES,
  takeParts,
  textureFormatName,
  type LabelSet,
  type PartName,
} from './realBottle'

export type BottleSource = 'loading' | 'model' | 'standin'

export type BottleDeps = {
  loadModel: AssetLoaders['loadModel']
  loadKtx2(url: string): Promise<THREE.Texture>
  /** Loads the stand-in's label image. */
  loadTexture: LoadTexture
  /** What the real label mirrors in place of the scene's studio. The caller frees it. */
  labelEnvironment?: THREE.Texture
  forceStandin?: boolean
}

export type ProductBottle = {
  /** Named `product`. Empty until `ready` settles. */
  group: THREE.Group
  /** Never rejects. */
  ready: Promise<BottleSource>
  source(): BottleSource
  /** The format of the texture on the label, or '' when there is none. */
  labelFormat(): string
  setVariant(v: Variant): void
  setQuality(q: { transmission: boolean }): void
  dispose(): void
}

/** The longest the bottle waits for its first label textures and paper grain before it appears without them. */
const TEXTURE_WAIT_MS = 10_000

/** The longest the bottle waits for its model before the stand-in takes its place: a stalled download never fails. */
const MODEL_WAIT_MS = 15_000

const PLAIN: LabelSet = { color: null, orm: null }

/** Resolves when `work` has settled, or after `ms` milliseconds, whichever comes first. */
function atMost(work: Promise<unknown>, ms: number): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms)
    const done = () => {
      clearTimeout(timer)
      resolve()
    }
    work.then(done, done)
  })
}

/** Frees the geometry and material of every mesh under `object`, each geometry once. Textures are left alone. */
function disposeMeshes(object: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>()
  object.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return
    // The glass's skin and depth pass share the glass's geometry.
    geometries.add(child.geometry)
    ;(child.material as THREE.Material).dispose()
  })
  for (const geometry of geometries) geometry.dispose()
}

/**
 * The bottle the stage talks to. It shows the real model when that loads, and the stand-in bottle of
 * plain shapes when it cannot, or when `forceStandin` asks for it.
 */
export function createProductBottle(
  product: Product,
  variant: Variant,
  quality: { transmission: boolean },
  deps: BottleDeps,
): ProductBottle {
  const group = new THREE.Group()
  group.name = 'product'

  let source: BottleSource = 'loading'
  let disposed = false
  // The latest choices. Those made before the parts have arrived are applied when they do.
  let latestVariant = variant
  let latestQuality = quality
  // At most one of these is set: the parts of the real model, or the stand-in's whole group.
  let parts: Record<PartName, THREE.Mesh> | null = null
  let standin: THREE.Group | null = null
  // Whether the real bottle's oil has its depth painted on it.
  let oilShaded = false
  // The plain glass's depth pass, on the real bottle.
  let glassDepth: THREE.Mesh | null = null

  // Every texture of the real bottle is kept here until the bottle is disposed, so that a variant
  // change never frees one that is on the label and never loads one twice.
  const textures = new Set<THREE.Texture>()
  // One load for each file. A failed load is forgotten, so that the file can be asked for again.
  const loads = new Map<string, Promise<THREE.Texture | null>>()
  const warned = new Set<string>()
  // The label sets under way or in, and those in. A set without its colour texture is in neither.
  const labelSets = new Map<string, Promise<LabelSet>>()
  const loadedSets = new Map<string, LabelSet>()
  let paperNormal: THREE.Texture | null = null
  // The first label's load, until the visitor makes a choice. Showing the bottle is not a choice, so it
  // does not ask again for a label that has failed.
  let firstLabel: Promise<LabelSet> | undefined
  // Ends the waits of `build` when the bottle is disposed, so that no timer is left running.
  let endWaits!: () => void
  const waitsEnded = new Promise<void>((resolve) => (endWaits = resolve))
  const waitFor = (work: Promise<unknown>, ms: number) => atMost(Promise.race([work, waitsEnded]), ms)

  /** Loads one texture of the real bottle. It never rejects: a failed load counts as no texture. */
  function loadOwn(url: string | undefined, name: string): Promise<THREE.Texture | null> {
    if (!url) return Promise.resolve(null)
    let load = loads.get(url)
    if (!load) {
      // The executor runs at once, so the file is asked for before this function returns.
      load = new Promise<THREE.Texture>((resolve) => resolve(deps.loadKtx2(url))).then(
        (texture) => {
          if (disposed) {
            texture.dispose()
            return null
          }
          texture.name = name
          textures.add(texture)
          return texture
        },
        (error: unknown) => {
          loads.delete(url)
          if (!disposed && !warned.has(url)) {
            warned.add(url)
            console.warn(`The texture "${name}" could not be loaded; the bottle goes without it.`, error)
          }
          return null
        },
      )
      loads.set(url, load)
    }
    return load
  }

  function loadLabelSet(labelFile: string): Promise<LabelSet> {
    let request = labelSets.get(labelFile)
    if (!request) {
      const urls = labelTextureUrls(labelFile)
      request = Promise.all([
        loadOwn(urls.color, `label-color:${labelFile}`),
        loadOwn(urls.orm, `label-orm:${labelFile}`),
      ]).then(([color, orm]) => {
        // Without the colour the label is plain: the foil alone would be metal shapes on blank paper.
        // The set is not kept, so the next choice of this variant asks for a failed label file again. A
        // failed decoder is not tried again until the page is loaded again: the loader keeps its failure.
        if (!color) {
          labelSets.delete(labelFile)
          return PLAIN
        }
        const set = { color, orm }
        loadedSets.set(labelFile, set)
        return set
      })
      labelSets.set(labelFile, request)
    }
    return request
  }

  /** Puts on the label what has arrived for the latest variant, and the paper grain. */
  function paintLabel(): void {
    const label = parts!.label.material as THREE.MeshPhysicalMaterial
    applyLabelSet(label, loadedSets.get(latestVariant.label) ?? PLAIN, paperNormal)
  }

  /** Puts the latest variant's label on the real bottle, at once or when `request` for it arrives. */
  function showLabel(request = loadLabelSet(latestVariant.label)): void {
    const labelFile = latestVariant.label
    paintLabel()
    void request.then(() => {
      if (!disposed && latestVariant.label === labelFile) paintLabel()
    })
  }

  /** Sets the shaded oil's glow for the glass in front of it. */
  function glowOil(): void {
    if (oilShaded)
      (parts!.liquid.material as THREE.MeshPhysicalMaterial).emissiveIntensity = oilGlow(latestQuality.transmission)
  }

  /** Puts our materials on the model's parts and moves them into the group. */
  function showModel(model: THREE.Group): void {
    const found = takeParts(model)
    const materials = createBottleMaterials(latestQuality, liquidColour(latestVariant))
    materials.label.envMap = deps.labelEnvironment ?? null
    textures.add(brushCap(materials.cap))
    for (const name of PART_NAMES) {
      ;(found[name].material as THREE.Material).dispose()
      found[name].material = materials[name]
    }
    // The parts are moved only when nothing can fail any more: until then a failure leaves them in the model,
    // which is freed whole, and the stand-in stands alone.
    // The oil's depth is painted on the model's own texture coordinates; the stand-in's are others. From behind,
    // it shows the label's shape.
    const labelPoints = found.label.geometry.getAttribute('position') as THREE.BufferAttribute | undefined
    const labelBox = labelPoints && new THREE.Box3().setFromBufferAttribute(labelPoints)
    const shades = shadeOil(materials.liquid, found.liquid.geometry, labelBox)
    for (const texture of shades) textures.add(texture)
    const fall = createLabelFall(found.label.geometry)
    if (fall) {
      materials.label.aoMap = fall
      textures.add(fall)
    }
    // The label's shadow falls on the glass, so it goes with the glass, as do the glass's edge skin and depth.
    const labelShadow = createLabelShadow(found.label.geometry)
    if (labelShadow) found.glass.add(labelShadow)
    const edge = createGlassEdge(found.glass.geometry)
    textures.add((edge.material as THREE.MeshMatcapMaterial).matcap!)
    glassDepth = createGlassDepth(found.glass.geometry)
    glassDepth.visible = !latestQuality.transmission
    found.glass.add(edge, glassDepth)
    for (const name of PART_NAMES) group.add(found[name])
    oilShaded = shades.length > 0
    parts = found
    glowOil()
    source = 'model'
    showLabel(firstLabel)
  }

  function showStandin(): void {
    // The stand-in stays whole in its own group: its label load and its changes look the parts up there.
    standin = createOilBottle(product, latestVariant, latestQuality, deps.loadTexture)
    standin.name = 'standin'
    group.add(standin)
    source = 'standin'
  }

  /**
   * The model. It rejects when the load fails, and when nothing has come after MODEL_WAIT_MS; a model that
   * comes after that is freed and never shown.
   */
  async function loadModelInTime(url: string): Promise<THREE.Group> {
    let model: THREE.Group | null = null
    let failure: unknown = new Error(`The model did not arrive within ${MODEL_WAIT_MS / 1000} seconds`)
    let waiting = true
    const load = deps.loadModel(url).then(
      (arrived) => {
        if (waiting) model = arrived
        else disposeMeshes(arrived)
      },
      (error: unknown) => {
        failure = error
      },
    )
    await waitFor(load, MODEL_WAIT_MS)
    waiting = false
    if (!model) throw failure
    return model
  }

  // Everything is asked for here, before the first `await`, so the loads run side by side.
  async function build(): Promise<BottleSource> {
    const url = deps.forceStandin ? undefined : modelUrl(product.shape)
    // Why the stand-in is shown instead of the model.
    let failure: unknown = url ? null : new Error(`No model for the shape "${product.shape}"`)
    let model: THREE.Group | null = null
    if (url) {
      const first = (firstLabel = loadLabelSet(latestVariant.label))
      const grain = loadOwn(paperNormalUrl(), 'paper-normal').then((texture) => {
        paperNormal = texture
        // It can come after the bottle is on show.
        if (texture && parts && !disposed) paintLabel()
      })
      // The wait is counted from here, where the textures are asked for.
      const textureWait = waitFor(Promise.all([first, grain]), TEXTURE_WAIT_MS)
      try {
        model = await loadModelInTime(url)
        await textureWait
      } catch (error) {
        failure = error
      }
    } else {
      // Even without a load, the group is filled only after this call has returned.
      await Promise.resolve()
    }

    if (disposed) {
      if (model) disposeMeshes(model)
      return source
    }
    if (model) {
      try {
        showModel(model)
        return source
      } catch (error) {
        disposeMeshes(model)
        failure = error
      }
    }
    if (!deps.forceStandin) console.warn('The bottle model could not be shown; showing the stand-in.', failure)
    showStandin()
    return source
  }

  const ready = build()
  // The other variants' labels, so that a change does not wait for the network. The latest one has
  // been asked for already.
  void ready.then((shown) => {
    if (shown !== 'model' || disposed) return
    for (const v of product.variants) if (v.label !== latestVariant.label) void loadLabelSet(v.label)
  })

  return {
    group,
    ready,
    source: () => source,
    labelFormat() {
      const label = group.getObjectByName('label') as THREE.Mesh | undefined
      const map = (label?.material as THREE.MeshPhysicalMaterial | undefined)?.map
      return map ? textureFormatName(map.format) : ''
    },
    setVariant(v) {
      if (disposed) return
      latestVariant = v
      firstLabel = undefined
      if (standin) setBottleVariant(standin, v, deps.loadTexture)
      else if (parts) {
        setLiquidColour(parts.liquid.material as THREE.MeshPhysicalMaterial, v)
        showLabel()
      }
    },
    setQuality(q) {
      if (disposed) return
      latestQuality = q
      if (standin) setBottleQuality(standin, q)
      // The real parts are direct children of the group, under the same names.
      else if (parts) {
        setBottleQuality(group, q)
        glassDepth!.visible = !q.transmission
        glowOil()
      }
    },
    dispose() {
      if (disposed) return
      disposed = true
      endWaits()
      if (standin) disposeBottle(standin)
      else disposeMeshes(group)
      for (const texture of textures) texture.dispose()
      textures.clear()
    },
  }
}

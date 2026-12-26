// @vitest-environment node
// Reads the committed model file, and builds with stand-ins for the tools, so it needs no Blender and also
// runs on GitHub.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Document, NodeIO, getBounds } from '@gltf-transform/core'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import catalog from '../../docs/products/catalog.json'
import { buildModel, compressModel, loadModelFile } from './model.mjs'

const doc = await loadModelFile('src/assets/models/bottle-oil-square.glb')
const root = doc.getRoot()
const node = (name) => root.listNodes().find((n) => n.getName() === name)
const size = catalog.products.find((p) => p.hero).size_mm
const mm = (v) => Math.round(v * 10000) / 10 + 0 // metres to millimetres, one decimal; + 0 turns -0 into 0

/** The texture coordinate at the label's top-left (least x, greatest y) or bottom-right corner. */
function cornerUv(labelNode, corner) {
  const primitive = labelNode.getMesh().listPrimitives()[0]
  const position = primitive.getAttribute('POSITION')
  const score = (i) => {
    const [x, y] = position.getElement(i, [])
    return corner === 'top-left' ? y - x : x - y
  }
  let best = 0
  for (let i = 1; i < position.getCount(); i++) if (score(i) > score(best)) best = i
  return primitive
    .getAttribute('TEXCOORD_0')
    .getElement(best, [])
    .map((v) => Math.round(v * 100) / 100)
}

/** The triangles of a part, each as three points. */
function triangles(part) {
  const primitive = part.getMesh().listPrimitives()[0]
  const position = primitive.getAttribute('POSITION')
  const indices = primitive.getIndices()
  const corner = (i) => position.getElement(indices.getScalar(i), [])
  return Array.from({ length: indices.getCount() / 3 }, (_, t) => [0, 1, 2].map((k) => corner(3 * t + k)))
}

describe('the bottle model', () => {
  it('has the four named parts under one named root', () => {
    expect(
      root
        .listScenes()[0]
        .listChildren()
        .map((n) => n.getName()),
    ).toEqual(['bottle-oil-square'])
    expect(
      node('bottle-oil-square')
        .listChildren()
        .map((n) => n.getName())
        .sort(),
    ).toEqual(['cap', 'glass', 'label', 'liquid'])
    for (const name of ['glass', 'liquid', 'label', 'cap']) {
      expect(node(name).getMesh().getName()).toBe(name)
      expect(
        node(name)
          .getMesh()
          .listPrimitives()
          .map((p) => p.getMaterial().getName()),
      ).toEqual([name])
    }
  })

  it('is the size in the catalog, standing on y = 0', () => {
    // The glass and the cap only: the label stands 0.15 mm in front of the glass and has its own test.
    const boxes = ['glass', 'cap'].map((name) => getBounds(node(name)))
    const min = [0, 1, 2].map((i) => Math.min(...boxes.map((box) => box.min[i])))
    const max = [0, 1, 2].map((i) => Math.max(...boxes.map((box) => box.max[i])))
    expect(min.map(mm)).toEqual([-size.width / 2, 0, -size.depth / 2])
    expect(max.map(mm)).toEqual([size.width / 2, size.height, size.depth / 2])
  })

  it('puts the label where the stand-in has it', () => {
    const { min, max } = getBounds(node('label'))
    expect([mm(min[0]), mm(max[0])]).toEqual([-22, 22])
    expect([mm(min[1]), mm(max[1])]).toEqual([29.7, 148.5])
    expect(max[2] * 1000).toBeCloseTo(29.15, 1)
  })

  it('keeps the oil inside the glass and below the neck', () => {
    const oil = getBounds(node('liquid'))
    expect(mm(oil.min[1])).toBe(9)
    expect(mm(oil.max[1])).toBe(210)
    expect(mm(oil.max[0])).toBe(26)
  })

  it('gives the label and the cap texture coordinates, and every part normals', () => {
    for (const name of ['glass', 'liquid', 'label', 'cap'])
      expect(node(name).getMesh().listPrimitives()[0].getAttribute('NORMAL')).not.toBeNull()
    for (const name of ['label', 'cap'])
      expect(node(name).getMesh().listPrimitives()[0].getAttribute('TEXCOORD_0')).not.toBeNull()
  })

  it('maps the artwork the right way up', () => {
    // The label's top-left corner (least x, greatest y) has texture coordinate (0, 0); bottom-right has (1, 1).
    expect(cornerUv(node('label'), 'top-left')).toEqual([0, 0])
    expect(cornerUv(node('label'), 'bottom-right')).toEqual([1, 1])
  })

  it('stores the parts at real size, with nothing on their nodes', () => {
    for (const name of ['bottle-oil-square', 'glass', 'liquid', 'label', 'cap']) {
      expect(node(name).getScale()).toEqual([1, 1, 1])
      expect(node(name).getTranslation()).toEqual([0, 0, 0])
      expect(node(name).getRotation()).toEqual([0, 0, 0, 1])
    }
  })

  it('holds shapes only, compressed', () => {
    expect(root.listTextures()).toEqual([])
    expect(root.listAnimations()).toEqual([])
    expect(root.listCameras()).toEqual([])
    // The names that glTF Transform 4.5.1 wrote in the trial of 2026-12-24. three 0.187.0 reads both.
    expect(
      root
        .listExtensionsUsed()
        .map((e) => e.extensionName)
        .sort(),
    ).toEqual(['EXT_meshopt_compression', 'KHR_mesh_quantization'])
    for (const name of ['glass', 'liquid', 'label', 'cap'])
      expect(node(name).getMesh().listPrimitives()[0].getAttribute('POSITION').getArray()).toBeInstanceOf(Float32Array)
  })

  it('has its closed parts facing outwards and its label facing the front', () => {
    for (const name of ['glass', 'liquid', 'cap']) {
      const volume = triangles(node(name)).reduce((sum, [a, b, c]) => {
        const crossed = [b[1] * c[2] - b[2] * c[1], b[2] * c[0] - b[0] * c[2], b[0] * c[1] - b[1] * c[0]]
        return sum + (a[0] * crossed[0] + a[1] * crossed[1] + a[2] * crossed[2]) / 6
      }, 0)
      expect(volume, name).toBeGreaterThan(0)
    }
    for (const [a, b, c] of triangles(node('label'))) {
      const facing = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
      expect(facing).toBeGreaterThan(0)
    }
  })
})

/** The bytes of a model of one triangle. Texture coordinates outside 0 to 1 make glTF Transform warn. */
async function triangleModel(uvs) {
  const scratch = new Document()
  const buffer = scratch.createBuffer()
  const accessor = (type, values) =>
    scratch.createAccessor().setType(type).setArray(new Float32Array(values)).setBuffer(buffer)
  const primitive = scratch
    .createPrimitive()
    .setAttribute('POSITION', accessor('VEC3', [0, 0, 0, 1, 0, 0, 0, 1, 0]))
    .setAttribute('TEXCOORD_0', accessor('VEC2', uvs))
  const part = scratch.createNode('part').setMesh(scratch.createMesh('part').addPrimitive(primitive))
  scratch.createScene().addChild(part)
  return new NodeIO().writeBinary(scratch)
}

describe('building the model', () => {
  let dir, work, out, good, warning
  beforeEach(async () => {
    dir = mkdtempSync(join(tmpdir(), 'model-test-'))
    work = join(dir, 'work')
    out = join(dir, 'models', 'bottle.glb')
    mkdirSync(join(dir, 'models'))
    writeFileSync(out, 'the committed model')
    good = await triangleModel([0, 0, 1, 0, 0, 1])
    warning = await triangleModel([0, 0, 2, 0, 0, 3])
  })
  afterEach(() => rmSync(dir, { recursive: true, force: true }))

  // Stands in for Blender: writes `bytes` where the raw model was asked for.
  const blender = (bytes) => (tool, args, file) => writeFileSync(file, bytes)
  const passes = () => {}
  const fails = (message) => () => {
    throw new Error(message)
  }

  it('replaces the model when every step passes', async () => {
    await buildModel(size, out, work, blender(good), compressModel, passes)
    expect(readFileSync(out)).toEqual(readFileSync(join(work, 'bottle.glb')))
    const built = (await loadModelFile(out)).getRoot()
    expect(built.listNodes().map((n) => n.getName())).toEqual(['part'])
    expect(built.listExtensionsUsed().map((e) => e.extensionName)).toContain('EXT_meshopt_compression')
  })

  const failures = [
    ['the check of the shape fails', () => [blender(good), compressModel, fails('wrong shape')], 'wrong shape'],
    ['Blender fails', () => [fails('blender failed'), compressModel, passes], 'blender failed'],
    ['glTF Transform warns', () => [blender(warning), compressModel, passes], 'out of [0,1] range'],
  ]
  for (const [step, standIns, message] of failures)
    it(`leaves the model as it was when ${step}`, async () => {
      await expect(buildModel(size, out, work, ...standIns())).rejects.toThrow(message)
      expect(readFileSync(out, 'utf8')).toBe('the committed model')
    })

  it('writes no file when glTF Transform warns', async () => {
    const input = join(dir, 'raw.glb')
    const small = join(dir, 'small.glb')
    writeFileSync(input, warning)
    await expect(compressModel(input, small)).rejects.toThrow('glTF Transform warned')
    expect(existsSync(small)).toBe(false)
  })
})

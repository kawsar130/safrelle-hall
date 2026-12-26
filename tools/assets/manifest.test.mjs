// @vitest-environment node
// The manifest of what each built asset was made from. Each test works in a fresh temporary folder.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { textureSteps } from './labels.mjs'
import {
  MANIFEST_FILE,
  MODEL_ASSET,
  buildCommand,
  commandTools,
  hashFile,
  keptEntries,
  makeManifest,
  modelInputs,
  previousManifest,
  readManifest,
  staleAssets,
  textureInputs,
  toolVersions,
  writeManifest,
} from './manifest.mjs'

const folders = []
afterEach(() => {
  for (const folder of folders.splice(0)) rmSync(folder, { recursive: true, force: true })
})

function put(root, file, text) {
  mkdirSync(dirname(join(root, file)), { recursive: true })
  writeFileSync(join(root, file), text)
}

/** A temporary folder that holds `files`, a map from path to text. */
function tempRepo(files) {
  const root = mkdtempSync(join(tmpdir(), 'manifest-test-'))
  folders.push(root)
  for (const [file, text] of Object.entries(files)) put(root, file, text)
  return root
}

/** A temporary folder that holds every input and every finished file of `assets`. */
function builtRepo(assets) {
  const files = Object.entries(assets).flatMap(([asset, inputs]) => [asset, ...inputs])
  return tempRepo(Object.fromEntries(files.map((file) => [file, `the bytes of ${file}`])))
}

const SHA_OF_ONE = '7692c3ad3540bb803c020b3aee66cd8887123234ea0c6e7143c0add73ff431ed'
const manifestOfA = (root) => ({
  tools: {},
  assets: {
    'out.ktx2': { hash: hashFile(join(root, 'out.ktx2')), inputs: { 'a.svg': hashFile(join(root, 'a.svg')) } },
  },
})

describe('the hash of a file', () => {
  it('is its SHA-256 as hex', () => {
    expect(hashFile(join(tempRepo({ 'a.svg': 'one' }), 'a.svg'))).toBe(SHA_OF_ONE)
  })
})

describe('stale assets', () => {
  it('passes when nothing changed', () => {
    const root = tempRepo({ 'a.svg': 'one', 'out.ktx2': 'x' })
    expect(staleAssets(manifestOfA(root), root)).toEqual([])
  })

  it('names the asset whose source changed', () => {
    const root = tempRepo({ 'a.svg': 'one', 'out.ktx2': 'x' })
    const manifest = manifestOfA(root)
    writeFileSync(join(root, 'a.svg'), 'two')
    expect(staleAssets(manifest, root)).toEqual(['out.ktx2: a.svg changed since the last build'])
  })

  it('names a missing asset and a missing source', () => {
    const root = tempRepo({})
    expect(staleAssets({ tools: {}, assets: { 'out.ktx2': { inputs: { 'a.svg': 'abc' } } } }, root)).toEqual([
      'out.ktx2: the file is missing',
      'out.ktx2: a.svg is missing',
    ])
  })

  it('names an asset whose own content is not what the last build wrote', () => {
    const root = tempRepo({ 'a.svg': 'one', 'out.ktx2': 'x' })
    const manifest = manifestOfA(root)
    writeFileSync(join(root, 'out.ktx2'), 'another texture')
    expect(staleAssets(manifest, root)).toEqual(['out.ktx2: the file is not the one the last build wrote'])
    writeFileSync(join(root, 'a.svg'), 'two')
    expect(staleAssets(manifest, root)).toEqual([
      'out.ktx2: the file is not the one the last build wrote',
      'out.ktx2: a.svg changed since the last build',
    ])
  })

  it('does not let an entry without the hash of the built file pass', () => {
    const root = tempRepo({ 'a.svg': 'one', 'out.ktx2': 'x' })
    const manifest = manifestOfA(root)
    delete manifest.assets['out.ktx2'].hash
    expect(staleAssets(manifest, root)).toEqual(['out.ktx2: the manifest has no hash for it'])
  })

  it('names an entry that lists no inputs, whatever is in their place', () => {
    const root = tempRepo({ 'out.ktx2': 'x' })
    const hash = hashFile(join(root, 'out.ktx2'))
    for (const inputs of [undefined, null, {}, [], ['a.svg'], 'a.svg'])
      expect(
        staleAssets({ tools: {}, assets: { 'out.ktx2': { hash, inputs } } }, root),
        JSON.stringify(inputs),
      ).toEqual(['out.ktx2: the manifest lists no inputs for it'])
  })

  it('names an entry that is not an entry at all', () => {
    const root = tempRepo({ 'out.ktx2': 'x' })
    for (const entry of [null, 'abc', 5])
      expect(staleAssets({ tools: {}, assets: { 'out.ktx2': entry } }, root), JSON.stringify(entry)).toEqual([
        'out.ktx2: the manifest has no hash for it',
        'out.ktx2: the manifest lists no inputs for it',
      ])
  })

  it('names a built file that the manifest does not list', () => {
    const root = tempRepo({ 'src/assets/labels/extra.ktx2': 'x' })
    expect(staleAssets({ tools: {}, assets: {} }, root)).toEqual(['src/assets/labels/extra.ktx2: not in the manifest'])
  })

  it('looks for unlisted files among the models and textures under src/assets only', () => {
    const root = tempRepo({
      'src/assets/models/extra.glb': 'x',
      'src/assets/manifest.json': '{}',
      'src/assets/notes.txt': 'x',
      'docs/elsewhere.ktx2': 'x',
    })
    expect(staleAssets({ tools: {}, assets: {} }, root)).toEqual(['src/assets/models/extra.glb: not in the manifest'])
  })

  it('names the model when its profile changed', () => {
    const root = builtRepo(modelInputs())
    const manifest = makeManifest({ root, assets: modelInputs(), tools: {} })
    writeFileSync(join(root, 'tools/assets/blender/bottle_profile.py'), 'a rounder shoulder')
    expect(staleAssets(manifest, root)).toEqual([
      'src/assets/models/bottle-oil-square.glb: tools/assets/blender/bottle_profile.py changed since the last build',
    ])
  })
})

const FONT_FILES = [
  'cormorant-garamond/files/cormorant-garamond-latin-500-normal.woff',
  'cormorant-garamond/files/cormorant-garamond-latin-500-italic.woff',
  'cormorant-garamond/files/cormorant-garamond-latin-600-normal.woff',
  'inter/files/inter-latin-400-normal.woff',
  'inter/files/inter-latin-500-normal.woff',
  'inter/files/inter-latin-600-normal.woff',
].map((file) => `node_modules/@fontsource/${file}`)

describe('what each asset is made from', () => {
  const labelInputs = [
    'docs/brand/assets/labels/masters/oil.svg',
    'docs/brand/assets/labels/oil.svg',
    'tools/assets/labels.mjs',
    'tools/assets/fonts.mjs',
    ...FONT_FILES,
  ]

  it('lists the sources of each texture', () => {
    expect(textureInputs(['oil.svg'])).toEqual({
      'src/assets/labels/oil.color.ktx2': labelInputs,
      'src/assets/labels/oil.orm.ktx2': [...labelInputs, 'tools/assets/label-orm.css'],
      'src/assets/labels/paper.normal.ktx2': ['tools/assets/blender/paper_normal.py', 'tools/assets/labels.mjs'],
    })
  })

  it('lists the sources of the model', () => {
    expect(modelInputs()).toEqual({
      [MODEL_ASSET]: [
        'tools/assets/blender/bottle_profile.py',
        'tools/assets/blender/bottle_oil_square.py',
        'tools/assets/model.mjs',
      ],
    })
  })

  it('lists the textures that the build makes, and no others', () => {
    const files = ['early.svg', 'late.svg']
    const built = textureSteps(files, 'work').map(({ name }) => `src/assets/labels/${name}.ktx2`)
    expect(Object.keys(textureInputs(files)).sort()).toEqual(built.sort())
  })

  it('names sources that are in the repository', () => {
    const assets = { ...textureInputs(['olive-oil-early-harvest.svg']), ...modelInputs() }
    for (const input of Object.values(assets).flat()) expect(existsSync(input), input).toBe(true)
  })
})

describe('the manifest', () => {
  const label = { 'src/assets/labels/oil.color.ktx2': ['z.svg', 'a.svg'] }
  const model = { 'src/assets/models/bottle.glb': ['profile.py'] }

  it('records the hash of the built file and of each input, in a fixed order', () => {
    const assets = { ...model, ...label }
    const root = builtRepo(assets)
    const manifest = makeManifest({ root, assets, tools: { resvg: '0.51.0', blender: '5.3.1' } })
    expect(Object.keys(manifest)).toEqual(['tools', 'assets'])
    expect(Object.entries(manifest.tools)).toEqual([
      ['blender', '5.3.1'],
      ['resvg', '0.51.0'],
    ])
    expect(Object.keys(manifest.assets)).toEqual(['src/assets/labels/oil.color.ktx2', 'src/assets/models/bottle.glb'])
    expect(Object.keys(manifest.assets['src/assets/labels/oil.color.ktx2'])).toEqual(['hash', 'inputs'])
    expect(manifest.assets['src/assets/labels/oil.color.ktx2'].hash).toBe(
      hashFile(join(root, 'src/assets/labels/oil.color.ktx2')),
    )
    expect(Object.entries(manifest.assets['src/assets/labels/oil.color.ktx2'].inputs)).toEqual([
      ['a.svg', hashFile(join(root, 'a.svg'))],
      ['z.svg', hashFile(join(root, 'z.svg'))],
    ])
  })

  it('keeps the entries of the assets that a partial build did not make, with their old hashes', () => {
    const root = builtRepo({ ...label, ...model })
    const previous = makeManifest({
      root,
      assets: { ...label, ...model },
      tools: { blender: '5.3.0', ktx: '4.4.2' },
    })
    // A source of the label changed and the label was not rebuilt: that must stay visible.
    writeFileSync(join(root, 'a.svg'), 'changed')
    writeFileSync(join(root, 'src/assets/labels/oil.color.ktx2'), 'changed')
    writeFileSync(join(root, 'profile.py'), 'changed')
    const manifest = makeManifest({ root, assets: model, tools: { blender: '5.3.1' }, previous })

    expect(manifest.tools).toEqual({ blender: '5.3.1', ktx: '4.4.2' })
    expect(manifest.assets['src/assets/labels/oil.color.ktx2']).toEqual(
      previous.assets['src/assets/labels/oil.color.ktx2'],
    )
    expect(staleAssets(manifest, root)).toEqual([
      'src/assets/labels/oil.color.ktx2: the file is not the one the last build wrote',
      'src/assets/labels/oil.color.ktx2: a.svg changed since the last build',
    ])
  })

  it('takes over from the old manifest the entries of the folders that are not built now', () => {
    const previous = {
      'src/assets/labels/a.ktx2': 1,
      'src/assets/labels/gone.ktx2': 2,
      'src/assets/models/m.glb': 3,
    }
    expect(keptEntries(previous, ['src/assets/labels/a.ktx2'])).toEqual({ 'src/assets/models/m.glb': 3 })
    expect(keptEntries(previous, ['src/assets/models/other.glb'])).toEqual({
      'src/assets/labels/a.ktx2': 1,
      'src/assets/labels/gone.ktx2': 2,
    })
    expect(keptEntries(previous, ['src/assets/labels/a.ktx2', 'src/assets/models/m.glb'])).toEqual({})
    expect(keptEntries(undefined, ['src/assets/models/m.glb'])).toEqual({})
  })

  it('drops an old entry from the folder that was rebuilt, so a file left there is reported', () => {
    const old = { 'src/assets/labels/old.color.ktx2': ['a.svg'] }
    const root = builtRepo({ ...old, ...label })
    const previous = makeManifest({ root, assets: old, tools: {} })
    const manifest = makeManifest({ root, assets: label, tools: {}, previous })
    expect(Object.keys(manifest.assets)).toEqual(['src/assets/labels/oil.color.ktx2'])
    expect(staleAssets(manifest, root)).toEqual(['src/assets/labels/old.color.ktx2: not in the manifest'])
  })

  it('lists only what was built when there is no manifest yet, so the rest is reported', () => {
    const root = builtRepo({ ...label, ...model })
    const manifest = makeManifest({ root, assets: model, tools: {} })
    expect(Object.keys(manifest.assets)).toEqual(['src/assets/models/bottle.glb'])
    expect(staleAssets(manifest, root)).toEqual(['src/assets/labels/oil.color.ktx2: not in the manifest'])
  })

  it('is written the same way every time, as Prettier writes it, and read back', async () => {
    const root = builtRepo(model)
    const manifest = makeManifest({ root, assets: model, tools: { blender: '5.3.1' } })
    expect(readManifest(root)).toBeUndefined()
    await writeManifest(root, manifest)
    const first = readFileSync(join(root, MANIFEST_FILE), 'utf8')
    await writeManifest(root, manifest)
    expect(readFileSync(join(root, MANIFEST_FILE), 'utf8')).toBe(first)
    expect(first).toBe(`${JSON.stringify(manifest, null, 2)}\n`)
    expect(readManifest(root)).toEqual(manifest)
  })

  it('refuses a manifest file that it cannot read', () => {
    expect(() => readManifest(tempRepo({ [MANIFEST_FILE]: '<<<<<<< HEAD' }))).toThrow(MANIFEST_FILE)
    expect(() => readManifest(tempRepo({ [MANIFEST_FILE]: '{}' }))).toThrow(MANIFEST_FILE)
  })
})

describe('the commands of the build', () => {
  it('builds everything when no word is given', () => {
    expect(buildCommand(undefined)).toBe('all')
    for (const word of ['all', 'labels', 'model']) expect(buildCommand(word)).toBe(word)
  })

  it('does not know any other word', () => {
    for (const word of ['', 'labelz', 'toString', '--all']) expect(buildCommand(word), word).toBeUndefined()
  })

  it('records the versions of the tools that the command uses', () => {
    expect(commandTools('labels')).toEqual(['blender', 'inkscape', 'ktx', 'resvg'])
    expect(commandTools('model')).toEqual(['blender', 'gltf-transform', 'meshoptimizer'])
    expect(commandTools('all')).toEqual(['blender', 'gltf-transform', 'inkscape', 'ktx', 'meshoptimizer', 'resvg'])
  })

  it('reads the old manifest for a partial build only', () => {
    const root = tempRepo({ [MANIFEST_FILE]: '{"tools":{},"assets":{}}' })
    expect(previousManifest(root, 'labels')).toEqual({ tools: {}, assets: {} })
    expect(previousManifest(root, 'model')).toEqual({ tools: {}, assets: {} })
    expect(previousManifest(root, 'all')).toBeUndefined()
  })

  it('can build everything over a manifest that cannot be read, but not one part', () => {
    const root = tempRepo({ [MANIFEST_FILE]: '<<<<<<< HEAD' })
    expect(previousManifest(root, 'all')).toBeUndefined()
    expect(() => previousManifest(root, 'model')).toThrow(MANIFEST_FILE)
  })
})

describe('the versions of the tools', () => {
  // What each tool printed on this Mac.
  const printed = {
    blender: 'Blender 5.3.1\n\tbuild date: 2026-12-08\n',
    inkscape:
      '(<unknown>:1): Gdk-WARNING **: 15:17:00.363: Failed to initialize CVDisplayLink!\nInkscape 1.4.4 (dcaf3e7)\n',
    ktx: 'ktx version: v4.4.2\n',
    resvg: '0.51.0\n',
  }
  const run = (tool) => printed[tool]

  it('reads the version of each tool that was used', () => {
    expect(toolVersions(['blender', 'inkscape', 'ktx', 'resvg'], run)).toEqual({
      blender: '5.3.1',
      inkscape: '1.4.4',
      ktx: '4.4.2',
      resvg: '0.51.0',
    })
  })

  it('takes the version of each library from its installed package', () => {
    const installed = (name) => JSON.parse(readFileSync(`node_modules/${name}/package.json`, 'utf8')).version
    const neverRun = () => {
      throw new Error('no tool is started for a package')
    }
    expect(toolVersions(['gltf-transform', 'meshoptimizer'], neverRun)).toEqual({
      'gltf-transform': installed('@gltf-transform/core'),
      meshoptimizer: installed('meshoptimizer'),
    })
  })

  it('stops when a tool prints no version', () => {
    expect(() => toolVersions(['ktx'], () => 'command not found')).toThrow('ktx')
  })
})

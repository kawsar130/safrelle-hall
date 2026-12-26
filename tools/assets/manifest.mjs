// What each built asset was made from. src/assets/manifest.json holds a hash of every built file and of every
// input, so a source that changed without a rebuild, or a built file that is not the one the last build wrote,
// is found without any of the build's tools.
// A tool is started only by toolVersions, which only the build calls, never on import.
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, dirname, extname, join, posix, sep } from 'node:path'
import { format, resolveConfig } from 'prettier'
import { BRAND_FONTS } from './fonts.mjs'

// Every path here and in the manifest is relative to the repository root, with forward slashes.
export const MANIFEST_FILE = 'src/assets/manifest.json'
export const MODEL_ASSET = 'src/assets/models/bottle-oil-square.glb'

/** The SHA-256 of a file, as hex. */
export const hashFile = (path) => createHash('sha256').update(readFileSync(path)).digest('hex')

/** The models and textures under src/assets, in order. */
export function builtFiles(root) {
  const dir = join(root, 'src/assets')
  if (!existsSync(dir)) return []
  return readdirSync(dir, { recursive: true })
    .filter((file) => ['.glb', '.ktx2'].includes(extname(file)))
    .map((file) => posix.join('src/assets', file.split(sep).join('/')))
    .sort()
}

// An update of a font package changes these files, and the labels are then stale.
const FONT_FILES = BRAND_FONTS.map((font) => `node_modules/@fontsource/${font.package}/files/${font.file}`)

/** The inputs of each texture, for the label files that the build makes textures of. */
export function textureInputs(labelFiles) {
  const assets = {}
  for (const file of labelFiles) {
    const texture = `src/assets/labels/${basename(file, '.svg')}`
    const inputs = [
      `docs/brand/assets/labels/masters/${file}`,
      `docs/brand/assets/labels/${file}`,
      'tools/assets/labels.mjs',
      'tools/assets/fonts.mjs',
      ...FONT_FILES,
    ]
    assets[`${texture}.color.ktx2`] = inputs
    assets[`${texture}.orm.ktx2`] = [...inputs, 'tools/assets/label-orm.css']
  }
  assets['src/assets/labels/paper.normal.ktx2'] = ['tools/assets/blender/paper_normal.py', 'tools/assets/labels.mjs']
  return assets
}

/** The inputs of the model. The catalog is not one: the model test reads the size from it. */
export function modelInputs() {
  return {
    [MODEL_ASSET]: [
      'tools/assets/blender/bottle_profile.py',
      'tools/assets/blender/bottle_oil_square.py',
      'tools/assets/model.mjs',
    ],
  }
}

const byKey = (object) =>
  Object.fromEntries(
    Object.keys(object)
      .sort()
      .map((key) => [key, object[key]]),
  )

/** The entries of `previous` that a build of `files` keeps: those of the folders that it does not build into. */
export function keptEntries(previous = {}, files) {
  const rebuilt = new Set(files.map((file) => posix.dirname(file)))
  return Object.fromEntries(Object.entries(previous).filter(([file]) => !rebuilt.has(posix.dirname(file))))
}

/**
 * The manifest after a build of `assets` (finished file to input files) with `tools` (name to version).
 * The entries that it keeps from `previous` keep their old hashes, so that a partial build does not hide
 * that one of them is stale.
 */
export function makeManifest({ root, assets, tools, previous }) {
  const hashOf = (file) => hashFile(join(root, file))
  const made = Object.entries(assets).map(([file, inputs]) => [
    file,
    { hash: hashOf(file), inputs: byKey(Object.fromEntries(inputs.map((input) => [input, hashOf(input)]))) },
  ])
  const kept = keptEntries(previous?.assets, Object.keys(assets))
  return { tools: byKey({ ...previous?.tools, ...tools }), assets: byKey({ ...kept, ...Object.fromEntries(made) }) }
}

/** The manifest of the repository at `root`, or undefined when there is none. */
export function readManifest(root) {
  const path = join(root, MANIFEST_FILE)
  if (!existsSync(path)) return undefined
  const unreadable = `${MANIFEST_FILE} is not a manifest; run npm run assets:build -- all`
  let manifest
  try {
    manifest = JSON.parse(readFileSync(path, 'utf8'))
  } catch (error) {
    throw new Error(unreadable, { cause: error })
  }
  if (!manifest?.tools || !manifest.assets) throw new Error(unreadable)
  return manifest
}

/** Writes the manifest as Prettier formats it, so that the format check passes. */
export async function writeManifest(root, manifest) {
  const path = join(root, MANIFEST_FILE)
  const options = await resolveConfig(path)
  const text = await format(JSON.stringify(manifest, null, 2), { ...options, filepath: path })
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, text)
}

const listsInputs = (inputs) =>
  typeof inputs === 'object' && inputs !== null && !Array.isArray(inputs) && Object.keys(inputs).length > 0

/** One line for each thing that shows a built file is not what its sources would give. */
export function staleAssets(manifest, root) {
  const problems = []
  for (const [asset, entry] of Object.entries(manifest.assets)) {
    // A manifest that was edited by hand may hold anything here.
    const { hash, inputs } = entry ?? {}
    const built = join(root, asset)
    if (!existsSync(built)) problems.push(`${asset}: the file is missing`)
    else if (!hash) problems.push(`${asset}: the manifest has no hash for it`)
    else if (hashFile(built) !== hash) problems.push(`${asset}: the file is not the one the last build wrote`)

    if (!listsInputs(inputs)) {
      problems.push(`${asset}: the manifest lists no inputs for it`)
      continue
    }
    for (const [input, inputHash] of Object.entries(inputs)) {
      const path = join(root, input)
      if (!existsSync(path)) problems.push(`${asset}: ${input} is missing`)
      else if (hashFile(path) !== inputHash) problems.push(`${asset}: ${input} changed since the last build`)
    }
  }
  for (const file of builtFiles(root))
    if (!Object.hasOwn(manifest.assets, file)) problems.push(`${file}: not in the manifest`)
  return problems
}

// The groups of assets that each command of the build makes.
export const COMMAND_GROUPS = new Map([
  ['labels', ['labels']],
  ['model', ['model']],
  ['all', ['labels', 'model']],
])

// What each group is made with: tools of this computer, and libraries of the project.
const GROUP_TOOLS = {
  labels: ['blender', 'inkscape', 'ktx', 'resvg'],
  model: ['blender', 'gltf-transform', 'meshoptimizer'],
}

/** The command that the word after `build.mjs` asks for, or undefined for a word it does not know. */
export const buildCommand = (word = 'all') => (COMMAND_GROUPS.has(word) ? word : undefined)

/** The names of the tools whose versions a command records. */
export const commandTools = (command) =>
  [...new Set(COMMAND_GROUPS.get(command).flatMap((group) => GROUP_TOOLS[group]))].sort()

/**
 * The manifest that a command takes entries from. `all` starts afresh, so it can also repair a manifest
 * that cannot be read.
 */
export const previousManifest = (root, command) => (command === 'all' ? undefined : readManifest(root))

// How each tool writes its version.
const VERSION_LINE = {
  blender: /^Blender (\d+\.\d+\.\d+)/m,
  inkscape: /^Inkscape (\d+\.\d+(?:\.\d+)?)/m,
  ktx: /^ktx version: v(\d+\.\d+\.\d+)/m,
  resvg: /^(\d+\.\d+\.\d+)\s*$/m,
}

// The libraries among the tools, by the package that gives their version.
const PACKAGES = { 'gltf-transform': '@gltf-transform/core', meshoptimizer: 'meshoptimizer' }

function packageVersion(name) {
  const file = new URL(`../../node_modules/${name}/package.json`, import.meta.url)
  return JSON.parse(readFileSync(file, 'utf8')).version
}

function printVersion(tool) {
  const run = spawnSync(tool, ['--version'], { encoding: 'utf8' })
  if (run.error) throw run.error
  if (run.status !== 0) throw new Error(`${tool} --version failed:\n${run.stderr}`)
  return `${run.stdout}\n${run.stderr}`
}

/** The version of each named tool. `run` stands in for the tools in the tests. */
export function toolVersions(names, run = printVersion) {
  return Object.fromEntries(
    names.map((tool) => {
      if (tool in PACKAGES) return [tool, packageVersion(PACKAGES[tool])]
      const version = VERSION_LINE[tool].exec(run(tool))?.[1]
      if (!version) throw new Error(`${tool} --version printed no version`)
      return [tool, version]
    }),
  )
}

// The one entry point of the asset build: node tools/assets/build.mjs [labels|model|all]
// Without a word it builds all. Every command ends with the manifest of what each asset was made from, and the report. The build writes
// into docs/brand/ (labels) and docs/ (the report).
import { copyFileSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { writeBrandFonts } from './fonts.mjs'
import { WORK_DIR, buildTextures, checkLabel, outlineLabel } from './labels.mjs'
import {
  COMMAND_GROUPS,
  MANIFEST_FILE,
  MODEL_ASSET,
  buildCommand,
  commandTools,
  makeManifest,
  modelInputs,
  previousManifest,
  textureInputs,
  toolVersions,
  writeManifest,
} from './manifest.mjs'
import { buildModel } from './model.mjs'
import { main as report } from './report.mjs'

const ROOT = fileURLToPath(new URL('../..', import.meta.url))
const LABELS_DIR = join(ROOT, 'docs/brand/assets/labels')
const TEXTURES_DIR = join(ROOT, 'src/assets/labels')
const MODEL_FILE = join(ROOT, MODEL_ASSET)

// Python and Blender must not leave __pycache__ folders beside the scripts.
process.env.PYTHONDONTWRITEBYTECODE = '1'

/** The product whose labels and model are built. */
function heroProduct() {
  const catalog = JSON.parse(readFileSync(join(ROOT, 'docs/products/catalog.json'), 'utf8'))
  return catalog.products.find((p) => p.hero)
}

/** The label files to build. Only the hero product has label masters so far. */
function labelFiles() {
  return heroProduct().variants.map((v) => v.label)
}

function buildLabels() {
  const { fontsDir, fontsConf } = writeBrandFonts(join(WORK_DIR, 'fonts'))
  const files = labelFiles()
  const problems = []
  for (const file of files) {
    const master = join(LABELS_DIR, 'masters', file)
    const outlined = join(WORK_DIR, 'labels', file)
    outlineLabel(master, outlined, fontsConf)
    problems.push(...checkLabel(master, outlined, fontsDir).map((problem) => `${file}: ${problem}`))
  }
  if (problems.length) throw new Error(`The labels were not written:\n${problems.join('\n')}`)

  // Only labels that all passed their checks replace the committed files.
  for (const file of files) copyFileSync(join(WORK_DIR, 'labels', file), join(LABELS_DIR, file))
  console.log(`${files.length} labels built`)

  const labels = files.map((file) => join(LABELS_DIR, file))
  const textures = buildTextures(labels, TEXTURES_DIR, join(WORK_DIR, 'labels'))
  console.log(`${textures.length} textures built`)
}

async function buildBottle() {
  await buildModel(heroProduct().size_mm, MODEL_FILE)
  console.log(`1 model built: ${relative(ROOT, MODEL_FILE)}`)
}

// Each group of assets: what builds it, and what its files are made from.
const GROUPS = {
  labels: { build: buildLabels, inputs: () => textureInputs(labelFiles()) },
  model: { build: buildBottle, inputs: modelInputs },
}

async function build(command) {
  // Both are read first, so that a manifest or a tool that cannot be read stops the build before it starts.
  const previous = previousManifest(ROOT, command)
  const tools = toolVersions(commandTools(command))
  const groups = COMMAND_GROUPS.get(command).map((name) => GROUPS[name])

  for (const group of groups) await group.build()

  if (command !== 'all' && !previous)
    console.log('There was no manifest, so it lists only what was built now. Run npm run assets:build -- all.')
  const assets = Object.assign({}, ...groups.map((group) => group.inputs()))
  await writeManifest(ROOT, makeManifest({ root: ROOT, assets, tools, previous }))
  console.log(`manifest written: ${MANIFEST_FILE}`)
  // Not zero when a file that was just built cannot be read.
  process.exitCode = await report(['--write'])
}

const command = buildCommand(process.argv[2])
if (!command) {
  console.error(`Usage: node tools/assets/build.mjs [${[...COMMAND_GROUPS.keys()].join('|')}]; no word means all`)
  process.exit(1)
}

try {
  await build(command)
} catch (error) {
  console.error(error.message)
  process.exit(1)
}

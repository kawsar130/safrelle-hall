// The one entry point of the asset build: node tools/assets/build.mjs labels|model
import { copyFileSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { writeBrandFonts } from './fonts.mjs'
import { WORK_DIR, buildTextures, checkLabel, outlineLabel } from './labels.mjs'
import { buildModel } from './model.mjs'

const ROOT = fileURLToPath(new URL('../..', import.meta.url))
const LABELS_DIR = join(ROOT, 'docs/brand/assets/labels')
const TEXTURES_DIR = join(ROOT, 'src/assets/labels')
const MODEL_FILE = join(ROOT, 'src/assets/models/bottle-oil-square.glb')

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

const COMMANDS = new Map([
  ['labels', buildLabels],
  ['model', buildBottle],
])

const command = COMMANDS.get(process.argv[2])
if (!command) {
  console.error(`Usage: node tools/assets/build.mjs ${[...COMMANDS.keys()].join('|')}`)
  process.exit(1)
}

try {
  await command()
} catch (error) {
  console.error(error.message)
  process.exit(1)
}

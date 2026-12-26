// The one entry point of the asset build: node tools/assets/build.mjs labels
import { copyFileSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { writeBrandFonts } from './fonts.mjs'
import { WORK_DIR, buildTextures, checkLabel, outlineLabel } from './labels.mjs'

const ROOT = fileURLToPath(new URL('../..', import.meta.url))
const LABELS_DIR = join(ROOT, 'docs/brand/assets/labels')
const TEXTURES_DIR = join(ROOT, 'src/assets/labels')

/** The label files to build. Only the hero product has label masters so far. */
function labelFiles() {
  const catalog = JSON.parse(readFileSync(join(ROOT, 'docs/products/catalog.json'), 'utf8'))
  return catalog.products.find((p) => p.hero).variants.map((v) => v.label)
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

if (process.argv[2] !== 'labels') {
  console.error('Usage: node tools/assets/build.mjs labels')
  process.exit(1)
}

try {
  buildLabels()
} catch (error) {
  console.error(error.message)
  process.exit(1)
}

// Builds the bottle model: Blender makes the shapes from the profile, glTF Transform makes the file small.
// Python and Blender are started only by the functions that need them, never on import.
import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { NodeIO } from '@gltf-transform/core'
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions'
import { dedup, prune, quantize, reorder, weld } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'
import { WORK_DIR, runTool } from './labels.mjs'

const BLENDER_DIR = fileURLToPath(new URL('./blender', import.meta.url))
const BOTTLE_SCRIPT = join(BLENDER_DIR, 'bottle_oil_square.py')

/** A reader and writer of model files with both extensions and the Meshopt coders registered. */
async function modelIO() {
  await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready])
  return new NodeIO()
    .registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
    .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder })
}

/** Opens a model file. Without the decoder, reading a compressed one throws. */
export async function loadModelFile(path) {
  return (await modelIO()).read(path)
}

/**
 * Writes a smaller copy of a model file. It does not join, flatten, simplify or instance anything, and
 * positions stay floats, so that no part is scaled: three.js multiplies the glass's thickness by that.
 * A warning from glTF Transform stops the build, and then nothing is written.
 */
export async function compressModel(input, out) {
  const warnings = []
  const logger = { debug() {}, info() {}, warn: (text) => warnings.push(text), error: (text) => warnings.push(text) }
  const io = (await modelIO()).setLogger(logger)
  const doc = await io.read(input)
  doc.setLogger(logger)
  await doc.transform(
    dedup({ keepUniqueNames: true }), // the default joins the four materials into one, named `glass`
    prune({ keepAttributes: true }), // the default removes the texture coordinates, because no material has a texture
    weld(),
    reorder({ encoder: MeshoptEncoder, target: 'size' }),
    quantize({ pattern: /^(?!POSITION)/ }), // normals and texture coordinates become whole numbers
  )
  doc.createExtension(KHRMeshQuantization).setRequired(true)
  doc
    .createExtension(EXTMeshoptCompression)
    .setRequired(true)
    .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE })
  // Writing can warn too, so the bytes are made first and reach the disk only when nothing did.
  const bytes = await io.writeBinary(doc)
  if (warnings.length) throw new Error(`glTF Transform warned about ${input}:\n${warnings.join('\n')}`)
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(out, bytes)
}

/** Runs the Python checks of the shape. A warning from Python fails them too. */
function checkShape() {
  const tests = ['-B', '-W', 'error', '-m', 'unittest', 'discover', '-s', BLENDER_DIR, '-p', 'test_*.py']
  execFileSync('python3', tests, { stdio: 'inherit' })
}

/**
 * Builds the model of a bottle of the catalog's size, in millimetres, and writes it to `out`. The checks of
 * the shape run first. The files are made in `workDir`, and `out` changes only when every step passed.
 * `run`, `compress` and `check` stand in for the tools in the tests.
 */
export async function buildModel(
  size,
  out,
  workDir = join(WORK_DIR, 'models'),
  run = runTool,
  compress = compressModel,
  check = checkShape,
) {
  check()

  mkdirSync(workDir, { recursive: true })
  const raw = join(workDir, `${basename(out, '.glb')}.raw.glb`)
  const small = join(workDir, basename(out))
  const sizes = ['--height', size.height, '--width', size.width, '--depth', size.depth].map(String)
  const blender = ['-b', '--factory-startup', '--python-exit-code', '1', '-P', BOTTLE_SCRIPT]
  run('blender', [...blender, '--', '--out', raw, ...sizes], raw)
  await compress(raw, small)

  mkdirSync(dirname(out), { recursive: true })
  copyFileSync(small, out)
}

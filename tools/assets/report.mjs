// The size and triangle report of the built assets, and the check that fails when one is stale, cannot be
// read or is too big, or when the written report no longer matches.
//   node tools/assets/report.mjs --check   prints the table; exits 1 with one line per problem
//   node tools/assets/report.mjs --write   prints the table and writes docs/assets-report.md
// It only reads files, so it runs on GitHub, where the tools of the build do not exist.
import { existsSync, mkdirSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readKtx2Header } from './ktx2.mjs'
import { MANIFEST_FILE, builtFiles, readManifest, staleAssets } from './manifest.mjs'
import { loadModelFile } from './model.mjs'

const ROOT = fileURLToPath(new URL('../..', import.meta.url))
export const REPORT_FILE = 'docs/assets-report.md'

async function triangleCount(path) {
  const doc = await loadModelFile(path)
  const primitives = doc
    .getRoot()
    .listMeshes()
    .flatMap((mesh) => mesh.listPrimitives())
  // Three indices make a triangle; without indices, three vertices do.
  return primitives.reduce((sum, p) => sum + (p.getIndices() ?? p.getAttribute('POSITION')).getCount() / 3, 0)
}

/** One row for every model and texture under src/assets. A file that cannot be read has its `error` instead. */
export function assetRows(root) {
  return Promise.all(
    builtFiles(root).map(async (file) => {
      const path = join(root, file)
      const row = { file, kind: file.endsWith('.glb') ? 'model' : 'texture', bytes: statSync(path).size }
      try {
        if (row.kind === 'model') return { ...row, triangles: await triangleCount(path) }
        const { width, height, levels } = readKtx2Header(readFileSync(path))
        return { ...row, width, height, levels }
      } catch (error) {
        return { ...row, error: error.message }
      }
    }),
  )
}

// The keys of the heroAsset block in docs/budgets.json.
const LIMITS = ['trianglesMax', 'modelKbMax', 'textureKbMax', 'textureMaxPx', 'totalKbMax']

const isSet = (limit) => Number.isFinite(limit)
const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`
const totalBytes = (rows) => rows.reduce((sum, row) => sum + row.bytes, 0)

/** One line for each limit that is passed, and one for each limit that the budgets file does not give. */
export function overLimits(rows, limits) {
  const problems = LIMITS.filter((key) => !isSet(limits?.[key])).map(
    (key) => `budgets.json: heroAsset.${key} is ${limits?.[key] === undefined ? 'missing' : 'not a number'}`,
  )
  const check = (value, key, name, found) => {
    if (isSet(limits?.[key]) && value > limits[key]) problems.push(`${name}: ${found}, limit ${limits[key]}`)
  }

  for (const { file, kind, bytes, triangles, width, height } of rows) {
    if (kind === 'model') {
      check(triangles, 'trianglesMax', file, `${triangles} triangles`)
      check(bytes / 1024, 'modelKbMax', file, kb(bytes))
    } else {
      check(bytes / 1024, 'textureKbMax', file, kb(bytes))
      const longest = Math.max(width, height)
      check(longest, 'textureMaxPx', file, `${longest} px`)
    }
  }
  const total = totalBytes(rows)
  check(total / 1024, 'totalKbMax', 'all hero assets', kb(total))
  return problems
}

const count = (value) => value.toLocaleString('en-US')
const table = (head, rows) =>
  [head, head.map(() => '---'), ...rows].map((cells) => `| ${cells.join(' | ')} |`).join('\n')

/** The report as Markdown: a row for each asset, then the largest values and the total against the limits. */
export function reportMarkdown(rows, limits) {
  const assets = rows.map(({ file, kind, bytes, triangles, width, height, levels }) => [
    `\`${file}\``,
    kind,
    kb(bytes),
    triangles === undefined ? '-' : count(triangles),
    width === undefined ? '-' : `${width} x ${height}`,
    levels ?? '-',
  ])

  const models = rows.filter((row) => row.kind === 'model')
  const textures = rows.filter((row) => row.kind === 'texture')
  const wholeKb = (value) => `${count(value)} KB`
  const pixels = (value) => `${count(value)} px`
  /** A line of the totals: the largest of `values`, against the limit named `key`. */
  const measure = (name, values, show, key, showLimit = show) => {
    const known = values.filter(Number.isFinite) // a file that could not be read gives no value
    return [
      name,
      known.length ? show(Math.max(...known)) : '-',
      isSet(limits?.[key]) ? showLimit(limits[key]) : 'limit not set',
    ]
  }
  const triangles = models.map((row) => row.triangles)
  const modelBytes = models.map((row) => row.bytes)
  const textureBytes = textures.map((row) => row.bytes)
  const sides = textures.map((row) => Math.max(row.width, row.height))
  const totals = [
    measure('Triangles of one model, the most', triangles, count, 'trianglesMax'),
    measure('Size of one model, the largest', modelBytes, kb, 'modelKbMax', wholeKb),
    measure('Size of one texture, the largest', textureBytes, kb, 'textureKbMax', wholeKb),
    measure('Longest side of one texture', sides, pixels, 'textureMaxPx'),
    measure('Models and textures together', [totalBytes(rows)], kb, 'totalKbMax', wholeKb),
  ]

  return `# Asset report

The size of each built model and texture under \`src/assets/\`. The asset build writes this file; do not edit
it by hand. 1 KB is 1,024 bytes.

## Assets

${table(['File', 'Kind', 'Size', 'Triangles', 'Pixels', 'Mip levels'], assets)}

## Totals against the limits

The limits are the \`heroAsset\` block of [budgets.json](budgets.json). \`npm run budgets\` fails when one is passed.

${table(['Measure', 'Now', 'Limit'], totals)}
`
}

// The report on disk is the one that the build wrote, so it is compared as it is.
function reportProblems(root, report) {
  const path = join(root, REPORT_FILE)
  if (existsSync(path) && readFileSync(path, 'utf8') === report) return []
  return [`${REPORT_FILE}: out of date; run npm run assets:build`]
}

function staleProblems(root) {
  const manifest = readManifest(root)
  if (!manifest) return [`${MANIFEST_FILE}: the file is missing; run npm run assets:build -- all`]
  return staleAssets(manifest, root)
}

/** Runs the command on the repository at `root` and returns the exit code. */
export async function main(args, root = ROOT) {
  if (!args.length || args.some((arg) => arg !== '--check' && arg !== '--write')) {
    console.error('Usage: node tools/assets/report.mjs --check | --write (or both)')
    return 1
  }

  const rows = await assetRows(root)
  const limits = JSON.parse(readFileSync(join(root, 'docs/budgets.json'), 'utf8')).heroAsset
  const report = reportMarkdown(rows, limits)
  console.log(report)
  const unreadable = rows.filter((row) => row.error).map((row) => `${row.file}: cannot be read (${row.error})`)
  // A report with a file that cannot be read would be wrong, so then the old one stays.
  if (args.includes('--write') && !unreadable.length) {
    mkdirSync(dirname(join(root, REPORT_FILE)), { recursive: true })
    writeFileSync(join(root, REPORT_FILE), report)
  }

  let problems = unreadable
  // Writing alone never fails on a limit: the first report is written before the limits are set.
  if (args.includes('--check'))
    problems = [
      ...staleProblems(root),
      ...unreadable,
      ...overLimits(rows, limits),
      ...(unreadable.length ? [] : reportProblems(root, report)),
    ]
  for (const problem of problems) console.error(problem)
  return problems.length ? 1 : 0
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = await main(process.argv.slice(2))
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}

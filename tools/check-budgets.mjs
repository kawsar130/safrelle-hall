// Fails (exit 1) when the built site in dist/ passes the download budgets in docs/budgets.json.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { gzipSync } from 'node:zlib'

const root = new URL('..', import.meta.url).pathname
const dist = join(root, 'dist')
const budget = JSON.parse(readFileSync(join(root, 'docs/budgets.json'), 'utf8')).inspectionStage

function listFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? listFiles(path) : [path]
  })
}

let files
try {
  files = listFiles(dist)
} catch {
  console.error('No dist/ folder. Run "npm run build" first.')
  process.exit(1)
}

let jsGzip = 0
let allGzip = 0
let largest = { path: '', bytes: 0 }
for (const path of files) {
  const bytes = readFileSync(path)
  const gzipped = gzipSync(bytes).length
  allGzip += gzipped
  if (path.endsWith('.js')) jsGzip += gzipped
  if (bytes.length > largest.bytes) largest = { path, bytes: bytes.length }
}

const jsKb = jsGzip / 1024
const distKb = allGzip / 1024
const largestMb = largest.bytes / (1024 * 1024)

const failures = []
if (jsKb > budget.initialJsGzipKbMax)
  failures.push(`JavaScript is ${jsKb.toFixed(1)} KB gzip, budget ${budget.initialJsGzipKbMax} KB`)
if (distKb > budget.distGzipKbMax)
  failures.push(`dist/ is ${distKb.toFixed(1)} KB gzip, budget ${budget.distGzipKbMax} KB`)
if (largestMb > budget.largestFileMbMax)
  failures.push(`${relative(root, largest.path)} is ${largestMb.toFixed(2)} MB, budget ${budget.largestFileMbMax} MB`)

if (failures.length) {
  for (const line of failures) console.error(`Budget failed: ${line}`)
  process.exit(1)
}

console.log(`JavaScript (gzip): ${jsKb.toFixed(1)} KB of ${budget.initialJsGzipKbMax} KB`)
console.log(`dist/ total (gzip): ${distKb.toFixed(1)} KB of ${budget.distGzipKbMax} KB`)
console.log(
  `Largest file: ${largestMb.toFixed(2)} MB of ${budget.largestFileMbMax} MB (${relative(root, largest.path)})`,
)

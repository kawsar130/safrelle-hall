// @vitest-environment node
// The report and the limit check. These tests read files only, so they need no tool and also run on GitHub.
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { Document, NodeIO } from '@gltf-transform/core'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { makeManifest, writeManifest } from './manifest.mjs'
import { REPORT_FILE, assetRows, main, overLimits, reportMarkdown } from './report.mjs'

const limits = { trianglesMax: 30000, modelKbMax: 300, textureKbMax: 300, textureMaxPx: 2048, totalKbMax: 900 }
const model = { file: 'm.glb', kind: 'model', bytes: 100 * 1024, triangles: 12000 }
const texture = { file: 't.ktx2', kind: 'texture', bytes: 120 * 1024, width: 1024, height: 2048, levels: 12 }

describe('the limits', () => {
  it('passes assets inside the limits', () => expect(overLimits([model, texture], limits)).toEqual([]))

  it('passes assets exactly on the limits', () => {
    const onTheLine = [
      { ...model, triangles: 30000, bytes: 300 * 1024 },
      { ...texture, bytes: 300 * 1024 },
      { ...texture, bytes: 300 * 1024 },
    ]
    expect(overLimits(onTheLine, limits)).toEqual([])
  })

  it('reports each limit that is passed', () => {
    expect(overLimits([{ ...model, triangles: 30001 }], limits)).toEqual(['m.glb: 30001 triangles, limit 30000'])
    expect(overLimits([{ ...texture, height: 4096 }], limits)).toEqual(['t.ktx2: 4096 px, limit 2048'])
    expect(overLimits([{ ...texture, bytes: 301 * 1024 }], limits)).toEqual(['t.ktx2: 301.0 KB, limit 300'])
    expect(overLimits([{ ...model, bytes: 301 * 1024 }], limits)).toEqual(['m.glb: 301.0 KB, limit 300'])
    expect(overLimits([{ ...texture, width: 4096 }], limits)).toEqual(['t.ktx2: 4096 px, limit 2048'])
  })

  it('reports the total', () =>
    expect(overLimits([model, ...Array(7).fill(texture)], limits)).toEqual(['all hero assets: 940.0 KB, limit 900']))

  it('treats a missing limit as a failure', () =>
    expect(overLimits([model], { ...limits, modelKbMax: undefined })).toEqual([
      'budgets.json: heroAsset.modelKbMax is missing',
    ]))

  it('names all five limits when the block is missing', () =>
    expect(overLimits([model], undefined)).toEqual(
      Object.keys(limits).map((key) => `budgets.json: heroAsset.${key} is missing`),
    ))

  it('does not let a limit that is not a number pass everything', () =>
    expect(overLimits([model], { ...limits, trianglesMax: '3OOOO' })).toEqual([
      'budgets.json: heroAsset.trianglesMax is not a number',
    ]))
})

describe('the report', () => {
  it('writes one row per asset', () => {
    const report = reportMarkdown([model, texture], limits)
    expect(report).toContain('| `m.glb` | model | 100.0 KB | 12,000 | - | - |')
    expect(report).toContain('| `t.ktx2` | texture | 120.0 KB | - | 1024 x 2048 | 12 |')
  })

  it('sets the totals against the limits', () => {
    const larger = { ...texture, bytes: 150 * 1024, width: 512, height: 1024 }
    const report = reportMarkdown([model, texture, larger], limits)
    expect(report).toContain('| Triangles of one model, the most | 12,000 | 30,000 |')
    expect(report).toContain('| Size of one model, the largest | 100.0 KB | 300 KB |')
    expect(report).toContain('| Size of one texture, the largest | 150.0 KB | 300 KB |')
    expect(report).toContain('| Longest side of one texture | 2,048 px | 2,048 px |')
    expect(report).toContain('| Models and textures together | 370.0 KB | 900 KB |')
    expect(report).not.toContain('limit not set')
  })

  it('still writes a report when no limit is set, and says so', () => {
    const report = reportMarkdown([model, texture], undefined)
    expect(report).toContain('limit not set')
    expect(report.match(/limit not set/g)).toHaveLength(5)
    expect(report).toContain('| `m.glb` | model | 100.0 KB | 12,000 |')
  })

  it('shows no number for what could not be read', () => {
    const broken = [
      { file: 'b.glb', kind: 'model', bytes: 1024, error: 'broken' },
      { file: 'b.ktx2', kind: 'texture', bytes: 1024, error: 'broken' },
    ]
    const report = reportMarkdown(broken, limits)
    expect(report).toContain('| `b.glb` | model | 1.0 KB | - | - | - |')
    expect(report).toContain('| Triangles of one model, the most | - | 30,000 |')
    expect(report).toContain('| Longest side of one texture | - | 2,048 px |')
    expect(report).not.toContain('NaN')
  })

  it('says so for the one limit that is not set', () => {
    const report = reportMarkdown([model, texture], { ...limits, totalKbMax: undefined })
    expect(report).toContain('| Models and textures together | 220.0 KB | limit not set |')
    expect(report.match(/limit not set/g)).toHaveLength(1)
  })
})

const folders = []
afterEach(() => {
  vi.restoreAllMocks()
  for (const folder of folders.splice(0)) rmSync(folder, { recursive: true, force: true })
})

function put(root, file, bytes) {
  mkdirSync(dirname(join(root, file)), { recursive: true })
  writeFileSync(join(root, file), bytes)
}

/** The bytes of a model of three triangles: two that share four vertices by index, and one without indices. */
async function threeTriangles() {
  const doc = new Document()
  const buffer = doc.createBuffer()
  const accessor = (type, array) => doc.createAccessor().setType(type).setArray(array).setBuffer(buffer)
  const positions = (values) => accessor('VEC3', new Float32Array(values))
  const indexed = doc
    .createPrimitive()
    .setAttribute('POSITION', positions([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]))
    .setIndices(accessor('SCALAR', new Uint16Array([0, 1, 2, 0, 2, 3])))
  const plain = doc.createPrimitive().setAttribute('POSITION', positions([0, 0, 1, 1, 0, 1, 0, 1, 1]))
  const mesh = doc.createMesh('part').addPrimitive(indexed).addPrimitive(plain)
  doc.createScene().addChild(doc.createNode('part').setMesh(mesh))
  return new NodeIO().writeBinary(doc)
}

const MODEL = 'src/assets/models/m.glb'
const COLOR = 'src/assets/labels/a.color.ktx2'
const GRAIN = 'src/assets/labels/paper.normal.ktx2'

/** A small repository with one model, two textures, their sources, a manifest, the limits and the report. */
async function smallRepo(options) {
  // `{ heroAsset: undefined }` must leave the block out, so a default parameter would not do.
  const { heroAsset } = { heroAsset: limits, ...options }
  const root = mkdtempSync(join(tmpdir(), 'report-test-'))
  folders.push(root)
  put(root, MODEL, await threeTriangles())
  mkdirSync(dirname(join(root, COLOR)), { recursive: true })
  copyFileSync('src/assets/labels/olive-oil-early-harvest.color.ktx2', join(root, COLOR))
  copyFileSync('src/assets/labels/paper.normal.ktx2', join(root, GRAIN))
  put(root, 'source.txt', 'a source')
  put(root, 'docs/budgets.json', JSON.stringify({ heroAsset }))
  const assets = { [MODEL]: ['source.txt'], [COLOR]: ['source.txt'], [GRAIN]: ['source.txt'] }
  await writeManifest(root, makeManifest({ root, assets, tools: {} }))
  put(root, REPORT_FILE, reportMarkdown(await assetRows(root), heroAsset))
  return root
}

describe('the rows', () => {
  it('has one row for each model and texture under src/assets, by path', async () => {
    const root = await smallRepo()
    const bytes = (file) => statSync(join(root, file)).size
    expect(await assetRows(root)).toEqual([
      { file: COLOR, kind: 'texture', bytes: bytes(COLOR), width: 1024, height: 2048, levels: 12 },
      { file: GRAIN, kind: 'texture', bytes: bytes(GRAIN), width: 256, height: 256, levels: 9 },
      { file: MODEL, kind: 'model', bytes: bytes(MODEL), triangles: 3 },
    ])
  })
})

describe('the command line', () => {
  /** Runs the command on `root`, and returns its exit code and what it printed. */
  async function run(root, ...args) {
    const out = []
    const errors = []
    vi.spyOn(console, 'log').mockImplementation((text) => out.push(text))
    vi.spyOn(console, 'error').mockImplementation((text) => errors.push(text))
    const code = await main(args, root)
    vi.restoreAllMocks()
    return { code, out: out.join('\n'), errors }
  }

  const OUT_OF_DATE = 'docs/assets-report.md: out of date; run npm run assets:build'
  const reportOf = (root) => readFileSync(join(root, REPORT_FILE), 'utf8')

  it('prints the table and passes when nothing is stale or over a limit', async () => {
    const root = await smallRepo()
    const result = await run(root, '--check')
    expect(result.errors).toEqual([])
    expect(result.code).toBe(0)
    expect(result.out).toContain(`| \`${MODEL}\` | model |`)
  })

  it('fails with one line for each stale asset and each limit that is passed', async () => {
    const root = await smallRepo({ heroAsset: { ...limits, trianglesMax: 2 } })
    writeFileSync(join(root, 'source.txt'), 'changed')
    const result = await run(root, '--check')
    expect(result.code).toBe(1)
    expect(result.errors).toEqual([
      `${COLOR}: source.txt changed since the last build`,
      `${GRAIN}: source.txt changed since the last build`,
      `${MODEL}: source.txt changed since the last build`,
      `${MODEL}: 3 triangles, limit 2`,
    ])
  })

  it('fails when there is no manifest', async () => {
    const root = await smallRepo()
    rmSync(join(root, 'src/assets/manifest.json'))
    const result = await run(root, '--check')
    expect(result.code).toBe(1)
    expect(result.errors).toEqual(['src/assets/manifest.json: the file is missing; run npm run assets:build -- all'])
  })

  it('fails when a built file was replaced by another one', async () => {
    const root = await smallRepo()
    copyFileSync(join(root, COLOR), join(root, GRAIN))
    const result = await run(root, '--check')
    expect(result.code).toBe(1)
    expect(result.errors).toEqual([`${GRAIN}: the file is not the one the last build wrote`, OUT_OF_DATE])
  })

  it('fails when the report does not match the assets and the limits, and leaves it as it is', async () => {
    const root = await smallRepo()
    const old = reportOf(root).replace('| 3 |', '| 4 |')
    expect(old).not.toBe(reportOf(root))
    writeFileSync(join(root, REPORT_FILE), old)
    const result = await run(root, '--check')
    expect(result.code).toBe(1)
    expect(result.errors).toEqual([OUT_OF_DATE])
    expect(reportOf(root)).toBe(old)
  })

  it('fails when there is no report, or one from before the limits', async () => {
    const without = await smallRepo()
    rmSync(join(without, REPORT_FILE))
    expect((await run(without, '--check')).errors).toEqual([OUT_OF_DATE])

    const before = await smallRepo({ heroAsset: undefined })
    put(before, 'docs/budgets.json', JSON.stringify({ heroAsset: limits }))
    expect((await run(before, '--check')).errors).toEqual([OUT_OF_DATE])
  })

  it('names a file that cannot be read, and still prints the other lines', async () => {
    const root = await smallRepo({ heroAsset: { ...limits, trianglesMax: 2 } })
    writeFileSync(join(root, COLOR), readFileSync(join(root, COLOR)).subarray(0, 40))
    const result = await run(root, '--check')
    expect(result.code).toBe(1)
    expect(result.errors).toEqual([
      `${COLOR}: the file is not the one the last build wrote`,
      expect.stringMatching(/^src\/assets\/labels\/a\.color\.ktx2: cannot be read \(.+\)$/),
      `${MODEL}: 3 triangles, limit 2`,
    ])
    expect(result.out).toContain(`| \`${MODEL}\` | model |`)
  })

  it('names each file that cannot be read, a model too', async () => {
    const root = await smallRepo()
    writeFileSync(join(root, MODEL), 'not a model')
    writeFileSync(join(root, GRAIN), 'not a texture')
    const result = await run(root, '--check')
    expect(result.code).toBe(1)
    expect(result.errors).toContain(`${GRAIN}: cannot be read (Not a KTX2 file)`)
    expect(result.errors.filter((line) => line.startsWith(`${MODEL}: cannot be read (`))).toHaveLength(1)
  })

  it('does not write a report when a file cannot be read', async () => {
    const root = await smallRepo()
    const old = reportOf(root)
    writeFileSync(join(root, GRAIN), 'not a texture')
    const result = await run(root, '--write')
    expect(result.code).toBe(1)
    expect(result.errors).toEqual([`${GRAIN}: cannot be read (Not a KTX2 file)`])
    expect(reportOf(root)).toBe(old)
  })

  it('writes the report, and does not fail on a limit that is not set yet', async () => {
    const root = await smallRepo({ heroAsset: undefined })
    rmSync(join(root, REPORT_FILE))
    const result = await run(root, '--write')
    expect(result.code).toBe(0)
    const report = readFileSync(join(root, REPORT_FILE), 'utf8')
    expect(report).toBe(reportMarkdown(await assetRows(root), undefined))
    expect(report).toContain('limit not set')
  })

  it('writes and checks when asked for both', async () => {
    const root = await smallRepo({ heroAsset: undefined })
    rmSync(join(root, REPORT_FILE))
    const result = await run(root, '--write', '--check')
    expect(result.code).toBe(1)
    expect(result.errors).toHaveLength(5)
    expect(existsSync(join(root, REPORT_FILE))).toBe(true)
  })

  it('refuses an argument it does not know, and none at all', async () => {
    const root = await smallRepo()
    for (const args of [[], ['--chekc'], ['--check', 'extra']]) {
      const result = await run(root, ...args)
      expect(result.code, args.join(' ')).toBe(1)
      expect(result.errors[0]).toContain('Usage')
    }
  })
})

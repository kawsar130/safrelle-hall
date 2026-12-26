// @vitest-environment node
// Nothing here needs Inkscape, resvg, ktx or Blender, so these tests also run on GitHub.
// Where a tool has to run, `node` stands in for it.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { getCatalog } from '../../src/data/catalog'
import {
  LABEL_PAGE,
  TEXT_IDS,
  buildTextures,
  compareBounds,
  hasTextElement,
  masterProblems,
  masterTexts,
  outsideSafeArea,
  parseBounds,
  runTool,
  svgScale,
  textureSteps,
  toolWarnings,
  unseenText,
  wrapTexts,
} from './labels.mjs'

describe('label bounds', () => {
  it('parses the bounds resvg prints', () => {
    expect(parseBounds('paper,0,0,440,1190\nink,49.896,356.2,340.736,717.882\n')).toEqual({
      paper: { x: 0, y: 0, w: 440, h: 1190 },
      ink: { x: 49.896, y: 356.2, w: 340.736, h: 717.882 },
    })
  })

  it('turns resvg pixels into label units', () => {
    expect(parseBounds('foil,46,46,788,2288\n', 2)).toEqual({ foil: { x: 23, y: 23, w: 394, h: 1144 } })
  })

  it('reads the scale however the attributes are laid out', () => {
    expect(svgScale('<svg viewBox="0 0 440 1190" width="880" height="2380">')).toBe(2)
    expect(svgScale('<svg\n   width="880"\n   height="2380"\n   viewBox="0 0 440 1190"\n   version="1.1">')).toBe(2)
  })

  it('reports a text that moved, which means the wrong font was used', () => {
    const master = { fact: { x: 104, y: 1055, w: 232, h: 19 } }
    const outlined = { fact: { x: 100, y: 1055, w: 240, h: 19 } }
    expect(compareBounds(master, outlined, 1.5)).toEqual(['fact: bounds differ from the master by more than 1.5'])
  })

  it('reports a text that is missing from the outlined file', () => {
    expect(compareBounds({ number: { x: 174, y: 1108, w: 93, h: 12 } }, {}, 1.5)).toEqual(['number: missing'])
  })

  it('reports artwork outside the safe area', () => {
    expect(outsideSafeArea({ foil: { x: 10, y: 23, w: 394, h: 1144 } })).toEqual(['foil: outside the safe area'])
  })

  it('takes the safe area from the page', () => {
    expect(LABEL_PAGE).toEqual({ width: 440, height: 1190, scale: 2 })
    expect(outsideSafeArea({ foil: { x: 23, y: 23, w: 394, h: 1144 } })).toEqual([])
  })

  it('reports a frame of the old, wider page', () => {
    expect(outsideSafeArea({ foil: { x: 23, y: 23, w: 494, h: 1144 } })).toEqual(['foil: outside the safe area'])
  })
})

describe('label masters', () => {
  it('reads the text of each text element that has an id, without inner tags', () => {
    const svg = '<svg><text id="name"><tspan x="1">Koro</tspan><tspan>neiki</tspan></text><text>no id</text></svg>'
    expect(masterTexts(svg)).toEqual({ name: 'Koroneiki' })
  })

  it('wraps each text of the master in its own group', () => {
    const wrapped = wrapTexts(
      '<svg><g id="ink"><text id="fact" x="1">Cold-pressed</text><text id="other">x</text></g></svg>',
    )
    expect(wrapped).toContain('<g id="w-fact"><text id="fact" x="1">Cold-pressed</text></g>')
    expect(wrapped).toContain('<text id="other">x</text>')
    expect(wrapped).not.toContain('w-other')
  })
})

describe('comments in a label', () => {
  const comment = '<!-- once <text id="fact">Old</text> -->'

  it('does not count a text element that a comment mentions', () => {
    expect(hasTextElement(`<svg>${comment}<path/></svg>`)).toBe(false)
    expect(hasTextElement(`<svg>${comment}<text>new</text></svg>`)).toBe(true)
  })

  it('reads no text from a comment', () => {
    expect(masterTexts(`<svg>${comment}</svg>`)).toEqual({})
  })

  it('leaves a comment as it is when it wraps the texts', () => {
    expect(wrapTexts(`<svg>${comment}</svg>`)).toBe(`<svg>${comment}</svg>`)
  })
})

describe('a text that resvg lists no bounds for', () => {
  it('names the font as the likely cause when the master has the text', () => {
    expect(unseenText('volume', { volume: '500 ml' })).toBe('volume: resvg drew no text for it; check its font-family')
  })

  it('calls a text that is not there missing', () => {
    expect(unseenText('volume', {})).toBe('volume: missing from the master')
  })
})

describe('the rules of a label master', () => {
  const text = (id, family = 'Inter', weight = 400, style = 'normal') =>
    `<text id="${id}" font-family="${family}" font-weight="${weight}" font-style="${style}">x</text>`
  const texts = TEXT_IDS.map((id) => text(id)).join('')
  const group = (id, content = '') => `<g id="${id}">${content}</g>`
  const page = '<svg viewBox="0 0 440 1190" width="880" height="2380">'
  const good = `${page}${group('paper')}${group('foil')}${group('ink', texts)}${group('band')}</svg>`
  const change = (from, to) => masterProblems(good.replace(from, to))

  it('finds nothing wrong with a master that keeps them', () => {
    expect(masterProblems(good)).toEqual([])
  })

  it('reads the page however the attributes are laid out', () => {
    expect(change(page, '<svg\n   height="2380"\n   width="880px"\n   viewBox = "0, 0, 440, 1190">')).toEqual([])
  })

  it('reports a page of another size', () => {
    expect(change('0 0 440 1190', '0 0 540 1190')).toEqual(['page: the viewBox is not 0 0 440 1190'])
    expect(change('width="880"', 'width="1080"')).toEqual(['page: the width and height are not 880 by 2380'])
    expect(change(' height="2380"', '')).toEqual(['page: the width and height are not 880 by 2380'])
  })

  it('reports a group that is missing', () => {
    expect(change(group('band'), '')).toEqual(['band: group missing'])
  })

  it('reports groups in another order', () => {
    expect(change(group('paper') + group('foil'), group('foil') + group('paper'))).toEqual([
      'groups: not in the order paper, foil, ink, band',
    ])
  })

  it('reports a text that is missing or there twice', () => {
    expect(change(text('fact'), '')).toEqual(['fact: missing'])
    expect(change(text('fact'), text('fact') + text('fact'))).toEqual(['fact: appears more than once'])
  })

  it('reports a text that the build does not know', () => {
    expect(change(text('fact'), text('fact') + text('slogan'))).toEqual(['slogan: not one of the label texts'])
    expect(change(text('fact'), `${text('fact')}<text>x</text>`)).toEqual(['a text has no id'])
  })

  it('accepts both styles of the family that has two', () => {
    expect(change(text('fact'), text('fact', 'Cormorant Garamond Medium', 500, 'italic'))).toEqual([])
    expect(change(text('fact'), text('fact', 'Cormorant Garamond Medium', 500))).toEqual([])
  })

  it('reports a font that is not a brand font as the family, weight and style say', () => {
    const problem = ['fact: not a brand font with this family, weight and style']
    expect(change(text('fact'), text('fact', 'Arial'))).toEqual(problem)
    expect(change(text('fact'), text('fact', 'Inter', 600))).toEqual(problem)
    expect(change(text('fact'), text('fact', 'Inter', 400, 'italic'))).toEqual(problem)
    expect(change(text('fact'), '<text id="fact" font-family="Inter">x</text>')).toEqual(problem)
  })

  it('reports a font set a second time, which would win over the first', () => {
    const problem = ['fact: sets a font in a style attribute or on an inner element']
    expect(change(text('fact'), text('fact').replace('>x', ' style="font-family:Arial">x'))).toEqual(problem)
    expect(change(text('fact'), text('fact').replace('>x', '><tspan font-weight="700">x</tspan>'))).toEqual(problem)
  })

  it('reports pictures, filters, gradients and links', () => {
    const found = (element) => change(group('band'), group('band', element))
    expect(found('<image width="1"/>')).toEqual(['picture: not allowed on a label'])
    expect(found('<filter id="f"/>')).toEqual(['filter: not allowed on a label'])
    expect(found('<linearGradient id="g"/>')).toEqual(['gradient: not allowed on a label'])
    expect(found('<radialGradient id="g"/>')).toEqual(['gradient: not allowed on a label'])
    expect(found('<style>text { font-family: Arial }</style>')).toEqual(['style: not allowed on a label'])
    expect(found('<use/>')).toEqual(['use: not allowed on a label'])
    expect(found('<a xlink:href="x.svg"/>')).toEqual(['link: not allowed on a label'])
  })

  it('ignores what a comment mentions', () => {
    expect(change(group('band'), `${group('band')}<!-- <image/> <g id="paper"> <text>x</text> -->`)).toEqual([])
  })
})

describe('what a tool prints', () => {
  // What Blender 5.3.1 prints on a good run in background mode.
  const startUp = 'Blender 5.3.1 (hash 6dba84d904e6 built 2026-12-08 01:43:02)\n\nBlender quit\n'

  it('is no warning when it is only what Blender always says', () => {
    expect(toolWarnings('blender', startUp)).toEqual([])
  })

  it('finds the warnings and errors that Blender prints', () => {
    const lines = ['paper.py:3: DeprecationWarning: old', '00:00.120  blend | WARNING something', 'Error: no such file']
    expect(toolWarnings('blender', `${startUp}${lines.join('\n')}\n`)).toEqual(lines)
  })

  it('counts every line of resvg and ktx, which say nothing on a good run', () => {
    expect(toolWarnings('resvg', '')).toEqual([])
    expect(toolWarnings('ktx', '\n')).toEqual([])
    expect(toolWarnings('ktx', 'note: converted\n')).toEqual(['note: converted'])
    expect(toolWarnings('resvg', 'Warning: no font\n')).toEqual(['Warning: no font'])
  })
})

const SAMPLE_LABELS = ['art/one.svg', 'art/two.svg']

describe('the recipes of the textures', () => {
  const steps = textureSteps(SAMPLE_LABELS, 'work')
  const step = (name) => steps.find((s) => s.name === name)
  const small = ['--encode', 'uastc', '--uastc-quality', '2', '--uastc-rdo', '--uastc-rdo-m', '--zstd', '18']
  const scriptOrSheet = (end) => expect.stringMatching(new RegExp(`tools/assets/${end.replace('.', '\\.')}$`))

  it('makes a colour and a finish texture per label, then one paper grain', () => {
    expect(steps.map((s) => s.name)).toEqual(['one.color', 'one.orm', 'two.color', 'two.orm', 'paper.normal'])
  })

  it('draws and packs the colour texture', () => {
    const { picture, ktx } = step('one.color')
    expect(picture).toEqual({
      tool: 'resvg',
      args: ['--skip-system-fonts', '-w', '1024', 'art/one.svg', 'work/one.color.png'],
      out: 'work/one.color.png',
    })
    expect(ktx).toEqual({
      tool: 'ktx',
      args: [
        'create',
        ...['--format', 'R8G8B8A8_SRGB', '--assign-tf', 'srgb', '--width', '1024', '--height', '2048'],
        ...small,
        '--generate-mipmap',
        'work/one.color.png',
        'work/one.color.ktx2',
      ],
      out: 'work/one.color.ktx2',
    })
  })

  it('draws the finish texture with the stylesheet and packs it as data', () => {
    const { picture, ktx } = step('two.orm')
    expect(picture).toEqual({
      tool: 'resvg',
      args: [
        ...['--skip-system-fonts', '--stylesheet', scriptOrSheet('label-orm.css'), '-w', '512'],
        'art/two.svg',
        'work/two.orm.png',
      ],
      out: 'work/two.orm.png',
    })
    expect(ktx.args).toEqual([
      'create',
      ...['--format', 'R8G8B8A8_UNORM', '--assign-tf', 'linear', '--width', '512', '--height', '1024'],
      ...small,
      '--generate-mipmap',
      'work/two.orm.png',
      'work/two.orm.ktx2',
    ])
  })

  it('makes the paper grain in Blender and packs it so that it tiles', () => {
    const { picture, ktx } = step('paper.normal')
    expect(picture).toEqual({
      tool: 'blender',
      args: [
        ...['-b', '--factory-startup', '--python-exit-code', '1', '-P', scriptOrSheet('blender/paper_normal.py')],
        ...['--', '--out', 'work/paper.normal.png', '--size', '256', '--seed', '417'],
      ],
      out: 'work/paper.normal.png',
    })
    expect(ktx.args).toEqual([
      'create',
      ...['--format', 'R8G8B8A8_UNORM', '--assign-tf', 'linear', '--normalize', '--mipmap-wrap', 'wrap'],
      ...['--encode', 'uastc', '--uastc-quality', '2', '--zstd', '18'],
      '--generate-mipmap',
      'work/paper.normal.png',
      'work/paper.normal.ktx2',
    ])
  })
})

describe('tests that write files', () => {
  let dir
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'labels-test-'))
  })
  afterEach(() => rmSync(dir, { recursive: true, force: true }))

  describe('running a tool', () => {
    const node = process.execPath
    const run = (tool, script) => {
      const out = join(dir, 'out.txt')
      runTool(tool, ['-e', script, out], out)
      return out
    }
    const write = "require('node:fs').writeFileSync(process.argv[1], 'x')"

    it('passes a tool that says nothing and returns 0', () => {
      expect(existsSync(run(node, write))).toBe(true)
    })

    it('stops when the tool returns an error, and names it', () => {
      expect(() => run(node, 'process.exit(3)')).toThrow(`${node} failed on`)
    })

    it('stops when there is no such tool, and names it', () => {
      expect(() => run('no-such-tool', write)).toThrow('no-such-tool')
    })

    it('stops when the tool prints a warning', () => {
      expect(() => run(node, `${write}; console.error('warning: odd input')`)).toThrow(`${node} warned about`)
    })

    it('stops when the tool writes no file, even if one was there before', () => {
      writeFileSync(join(dir, 'out.txt'), 'old')
      expect(() => run(node, '')).toThrow('wrote no')
    })
  })

  describe('building the textures', () => {
    const names = ['one.color', 'one.orm', 'two.color', 'two.orm', 'paper.normal'].map((n) => `${n}.ktx2`)
    const contents = (folder) =>
      Object.fromEntries(readdirSync(folder).map((f) => [f, readFileSync(join(folder, f), 'utf8')]))
    const all = (text) => Object.fromEntries(names.map((name) => [name, text]))
    let outDir
    beforeEach(() => {
      outDir = join(dir, 'textures')
      mkdirSync(outDir)
      for (const name of names) writeFileSync(join(outDir, name), 'old')
    })
    // Stands in for the tools: writes the file that was asked for, and fails at `failing`.
    const fake = (failing) => (tool, args, out) => {
      writeFileSync(out, 'new')
      if (out.endsWith(failing)) throw new Error(`${tool} warned`)
    }

    it('replaces the textures when every one is built', () => {
      const built = buildTextures(SAMPLE_LABELS, outDir, join(dir, 'work'), fake('nothing'))
      expect(built).toEqual(names.map((name) => join(outDir, name)))
      expect(contents(outDir)).toEqual(all('new'))
    })

    for (const failing of ['two.color.ktx2', 'paper.normal.png'])
      it(`leaves the output folder as it was when ${failing} fails`, () => {
        expect(() => buildTextures(SAMPLE_LABELS, outDir, join(dir, 'work'), fake(failing))).toThrow('warned')
        expect(contents(outDir)).toEqual(all('old'))
      })
  })
})

// The masters against the catalog. This reads only files.
describe('label texts', () => {
  const hero = getCatalog().products.find((p) => p.hero)

  for (const variant of hero.variants)
    it(`prints the catalog's facts on the ${variant.id} label`, () => {
      const t = masterTexts(readFileSync(`docs/brand/assets/labels/masters/${variant.label}`, 'utf8'))
      expect(`${t.name} ${t.kind}`).toBe(hero.name)
      expect(t.origin).toBe(hero.origin.toUpperCase())
      expect([t.variant, t.volume, t.fact]).toEqual([variant.name, hero.volume, hero.fact])
      expect(t.wordmark).toBe('SAFRELLE HALL')
      expect(t.number).toMatch(/^No\. \d{4}$/)
    })
  for (const variant of hero.variants)
    it(`keeps the rules of a master on the ${variant.id} label`, () => {
      const svg = readFileSync(`docs/brand/assets/labels/masters/${variant.label}`, 'utf8')
      expect(masterProblems(svg)).toEqual([])
    })
})

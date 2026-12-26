// @vitest-environment node
// Only the parts that start no tool, so these tests also run on GitHub.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { getCatalog } from '../../src/data/catalog'
import {
  LABEL_PAGE,
  TEXT_IDS,
  compareBounds,
  hasTextElement,
  masterProblems,
  masterTexts,
  outsideSafeArea,
  parseBounds,
  svgScale,
  unseenText,
  wrapTexts,
} from './labels.mjs'

describe('label bounds', () => {
  it('parses the bounds resvg prints', () => {
    expect(parseBounds('paper,0,0,440,1190\nink,99.896,356.2,340.736,717.882\n')).toEqual({
      paper: { x: 0, y: 0, w: 440, h: 1190 },
      ink: { x: 99.896, y: 356.2, w: 340.736, h: 717.882 },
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
    const master = { fact: { x: 154, y: 1055, w: 232, h: 19 } }
    const outlined = { fact: { x: 150, y: 1055, w: 240, h: 19 } }
    expect(compareBounds(master, outlined, 1.5)).toEqual(['fact: bounds differ from the master by more than 1.5'])
  })

  it('reports a text that is missing from the outlined file', () => {
    expect(compareBounds({ number: { x: 224, y: 1108, w: 93, h: 12 } }, {}, 1.5)).toEqual(['number: missing'])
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

// Builds the label files from their masters and checks them.
// Inkscape and resvg are started only by the functions that need them, never on import.
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { BRAND_FONTS } from './fonts.mjs'

/** The work folder for fonts and in-between files. Git ignores it. */
export const WORK_DIR = fileURLToPath(new URL('../../.assets', import.meta.url))

/** The ids of the eight texts on a label. */
export const TEXT_IDS = ['wordmark', 'number', 'name', 'kind', 'origin', 'variant', 'volume', 'fact']

const GROUP_IDS = ['paper', 'foil', 'ink', 'band']
/** The page of a label: 44 by 119 mm in units of 0.1 mm, drawn at `scale` pixels per unit. */
export const LABEL_PAGE = { width: 440, height: 1190, scale: 2 }

// The inside of the frame, in label units.
const MARGIN = 23
const SAFE_AREA = { left: MARGIN, top: MARGIN, right: LABEL_PAGE.width - MARGIN, bottom: LABEL_PAGE.height - MARGIN }
// How far a text may move, in label units, when its letters are turned into shapes.
const TOLERANCE = 1.5

// A comment, or a whole text element. Comments are matched so that they are left alone.
const TEXT_ELEMENT = /<!--[\s\S]*?-->|<text\b[^>]*?(?:\/>|>[\s\S]*?<\/text>)/g

const textId = (element) => /^<text\b[^>]*?\sid\s*=\s*(["'])(.*?)\1/.exec(element)?.[2]

// Inkscape keeps comments, and a comment may well mention an element.
const withoutComments = (svgText) => svgText.replace(/<!--[\s\S]*?-->/g, '')

export const hasTextElement = (svgText) => /<text\b/.test(withoutComments(svgText))

const attribute = (tag, name) => new RegExp(`\\s${name}\\s*=\\s*(["'])(.*?)\\1`).exec(tag)?.[2]

// What a label may not hold.
const FORBIDDEN = [
  ['picture', /<image\b/],
  ['filter', /<filter\b/],
  // Its rules could override the font attributes that are checked on each text.
  ['style', /<style\b/],
  ['gradient', /<(?:linear|radial)Gradient\b/],
  ['use', /<use\b/],
  ['link', /\s(?:xlink:)?href\s*=/],
]

// A font set in a style attribute, or on an element inside a text, wins over the text's own attributes.
const FONT_IN_STYLE = /\sstyle\s*=\s*(["'])(?:(?!\1).)*?font/
const FONT_ATTRIBUTE = /\sfont(?:-family|-weight|-style)?\s*=/

function fontProblems(id, element) {
  const [tag] = /^<text\b[^>]*>/.exec(element)
  const inner = element.slice(tag.length)
  const problems = []
  const isBrandFont = BRAND_FONTS.some(
    (font) =>
      attribute(tag, 'font-family') === font.family &&
      attribute(tag, 'font-weight') === String(font.weight) &&
      attribute(tag, 'font-style') === font.style,
  )
  if (!isBrandFont) problems.push(`${id}: not a brand font with this family, weight and style`)
  if (FONT_IN_STYLE.test(tag) || FONT_IN_STYLE.test(inner) || FONT_ATTRIBUTE.test(inner))
    problems.push(`${id}: sets a font in a style attribute or on an inner element`)
  return problems
}

/** The width, height and viewBox written on the root element, in any order. */
function pageSize(svgText) {
  const root = /<svg\b[^>]*>/.exec(svgText)?.[0] ?? ''
  const pixels = (name) => Number(/^([\d.]+)(?:px)?$/.exec(attribute(root, name)?.trim() ?? '')?.[1])
  const viewBox =
    attribute(root, 'viewBox')
      ?.trim()
      .split(/[\s,]+/)
      .map(Number) ?? []
  return { width: pixels('width'), height: pixels('height'), viewBox }
}

function pageProblems(svgText) {
  const { width, height, scale } = LABEL_PAGE
  const page = pageSize(svgText)
  const problems = []
  if (page.viewBox.join(' ') !== `0 0 ${width} ${height}`)
    problems.push(`page: the viewBox is not 0 0 ${width} ${height}`)
  if (page.width !== width * scale || page.height !== height * scale)
    problems.push(`page: the width and height are not ${width * scale} by ${height * scale}`)
  return problems
}

/** The rules a master breaks, empty when all is well. This reads only the file. */
export function masterProblems(svgText) {
  const svg = withoutComments(svgText)
  const problems = pageProblems(svg)

  const groups = [...svg.matchAll(/<g\b[^>]*>/g)]
    .map(([tag]) => attribute(tag, 'id'))
    .filter((id) => GROUP_IDS.includes(id))
  const absent = GROUP_IDS.filter((id) => !groups.includes(id))
  problems.push(...absent.map((id) => `${id}: group missing`))
  if (!absent.length && groups.join() !== GROUP_IDS.join())
    problems.push(`groups: not in the order ${GROUP_IDS.join(', ')}`)

  const ids = []
  for (const [element] of svg.matchAll(TEXT_ELEMENT)) {
    const id = textId(element)
    if (!id) problems.push('a text has no id')
    else if (!TEXT_IDS.includes(id)) problems.push(`${id}: not one of the label texts`)
    else {
      ids.push(id)
      problems.push(...fontProblems(id, element))
    }
  }
  for (const id of TEXT_IDS) {
    const count = ids.filter((found) => found === id).length
    if (count === 0) problems.push(`${id}: missing`)
    if (count > 1) problems.push(`${id}: appears more than once`)
  }

  for (const [name, pattern] of FORBIDDEN) if (pattern.test(svg)) problems.push(`${name}: not allowed on a label`)
  return problems
}

/** Why resvg lists no bounds for a text of the master. `texts` is what masterTexts found in it. */
export function unseenText(id, texts) {
  return id in texts ? `${id}: resvg drew no text for it; check its font-family` : `${id}: missing from the master`
}

/** The text of each text element of a master that has an id. */
export function masterTexts(svgText) {
  const texts = {}
  for (const [element] of svgText.matchAll(TEXT_ELEMENT)) {
    const id = textId(element)
    if (id)
      texts[id] = element
        .replace(/<[^>]*>/g, '')
        .replace(/\s+/g, ' ')
        .trim()
  }
  return texts
}

/**
 * A copy of the master with each label text inside its own group. resvg answers with the ink box
 * for a group, but with the layout box for a text, and only ink boxes compare with shapes.
 */
export function wrapTexts(svgText) {
  return svgText.replace(TEXT_ELEMENT, (element) => {
    const id = textId(element)
    return TEXT_IDS.includes(id) ? `<g id="w-${id}">${element}</g>` : element
  })
}

/** Output pixels per label unit: the file's width divided by the width of its viewBox. */
export function svgScale(svgText) {
  const { width, viewBox } = pageSize(svgText)
  if (!width || !viewBox[2]) throw new Error('The SVG needs a width in pixels and a viewBox')
  return width / viewBox[2]
}

/** Reads the `id,x,y,w,h` lines that resvg prints, and divides every number by `scale`. */
export function parseBounds(text, scale = 1) {
  const bounds = {}
  for (const line of text.split('\n').filter((l) => l.trim())) {
    const [id, ...numbers] = line.trim().split(',')
    const [x, y, w, h] = numbers.map((n) => Number(n) / scale)
    bounds[id] = { x, y, w, h }
  }
  return bounds
}

/** The problems with `outlined`, for every id that `master` has bounds for. */
export function compareBounds(master, outlined, tolerance) {
  return Object.entries(master).flatMap(([id, expected]) => {
    const found = outlined[id]
    if (!found) return [`${id}: missing`]
    const moved = ['x', 'y', 'w', 'h'].some((key) => Math.abs(found[key] - expected[key]) > tolerance)
    return moved ? [`${id}: bounds differ from the master by more than ${tolerance}`] : []
  })
}

export function outsideSafeArea(bounds) {
  const { left, top, right, bottom } = SAFE_AREA
  return Object.entries(bounds)
    .filter(([, { x, y, w, h }]) => x < left || y < top || x + w > right || y + h > bottom)
    .map(([id]) => `${id}: outside the safe area`)
}

/** Writes a copy of the master with every text turned into shapes. */
export function outlineLabel(master, out, fontsConf) {
  if (!existsSync(master)) throw new Error(`No master at ${master}`)
  mkdirSync(dirname(out), { recursive: true })
  // A file left from an earlier run must not pass for this one.
  rmSync(out, { force: true })
  execFileSync(
    'inkscape',
    ['--export-text-to-path', '--export-plain-svg', `--export-filename=${resolve(out)}`, resolve(master)],
    { env: { ...process.env, FONTCONFIG_FILE: resolve(fontsConf) }, stdio: ['ignore', 'ignore', 'inherit'] },
  )
  if (hasTextElement(readFileSync(out, 'utf8'))) throw new Error(`${out} still has text that is not shapes`)
}

/** The bounds of every element with an id, in label units. */
export function labelBounds(svg, fontsDir) {
  const fonts = fontsDir ? ['--use-fonts-dir', fontsDir] : []
  const run = spawnSync('resvg', ['--skip-system-fonts', ...fonts, '--query-all', svg], { encoding: 'utf8' })
  if (run.error) throw run.error
  if (run.status !== 0) throw new Error(`resvg failed on ${svg}: ${run.stderr || run.stdout}`)
  // A warning means that a font was not found; it may arrive on either stream. When only querying,
  // resvg 0.51.0 can stay silent and leave the text out, which checkLabel reports.
  const warnings = `${run.stderr}\n${run.stdout}`.split('\n').filter((line) => /warn/i.test(line))
  if (warnings.length) throw new Error(`resvg warned about ${svg}:\n${warnings.join('\n')}`)
  return parseBounds(run.stdout, svgScale(readFileSync(svg, 'utf8')))
}

/** The problems found in an outlined label, empty when all is well. */
export function checkLabel(master, outlined, fontsDir) {
  mkdirSync(WORK_DIR, { recursive: true })
  const temp = mkdtempSync(join(WORK_DIR, 'check-'))
  const masterSvg = readFileSync(master, 'utf8')
  let expected
  try {
    const wrapped = join(temp, basename(master))
    writeFileSync(wrapped, wrapTexts(masterSvg))
    expected = labelBounds(wrapped, fontsDir)
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
  const found = labelBounds(outlined, fontsDir)

  const problems = masterProblems(masterSvg)
  const written = masterTexts(masterSvg)
  for (const id of GROUP_IDS) {
    if (!expected[id]) problems.push(`${id}: missing from the master`)
    if (!found[id]) problems.push(`${id}: missing`)
  }
  const texts = {}
  for (const id of TEXT_IDS) {
    if (expected[`w-${id}`]) texts[id] = expected[`w-${id}`]
    else problems.push(unseenText(id, written))
  }
  problems.push(...compareBounds(texts, found, TOLERANCE))
  const inside = ['foil', ...TEXT_IDS].filter((id) => found[id])
  problems.push(...outsideSafeArea(Object.fromEntries(inside.map((id) => [id, found[id]]))))
  return problems
}

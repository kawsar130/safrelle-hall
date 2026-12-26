// Unpacks the brand's font files into a work folder, so that Inkscape and resvg can read them.
// A WOFF file is an ordinary font file with each table compressed.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { inflateSync } from 'node:zlib'

const ROOT = fileURLToPath(new URL('../..', import.meta.url))

const font = (name, slug, family, weight, style = 'normal') => ({
  package: name,
  file: `${name}-latin-${slug}.woff`,
  family,
  weight,
  style,
})

// The family names are the ones resvg reports for these files.
export const BRAND_FONTS = [
  font('cormorant-garamond', '500-normal', 'Cormorant Garamond Medium', 500),
  font('cormorant-garamond', '500-italic', 'Cormorant Garamond Medium', 500, 'italic'),
  font('cormorant-garamond', '600-normal', 'Cormorant Garamond SemiBold', 600),
  font('inter', '400-normal', 'Inter', 400),
  font('inter', '500-normal', 'Inter Medium', 500),
  font('inter', '600-normal', 'Inter SemiBold', 600),
]

/** Turns a WOFF 1.0 file into the font file (TTF) it was made from. */
export function woffToSfnt(woff) {
  const input = Buffer.from(woff)
  if (input.length < 44 || input.toString('latin1', 0, 4) !== 'wOFF') throw new Error('Not a WOFF file')

  const count = input.readUInt16BE(12)
  const tables = Array.from({ length: count }, (_, i) => {
    const entry = 44 + i * 20
    const offset = input.readUInt32BE(entry + 4)
    const stored = input.readUInt32BE(entry + 8)
    const length = input.readUInt32BE(entry + 12)
    const bytes = input.subarray(offset, offset + stored)
    return {
      tag: input.subarray(entry, entry + 4),
      checksum: input.readUInt32BE(entry + 16),
      data: stored < length ? inflateSync(bytes) : bytes,
    }
  })

  const power = 2 ** Math.floor(Math.log2(count))
  const header = Buffer.alloc(12 + count * 16)
  input.copy(header, 0, 4, 8) // the font flavour
  header.writeUInt16BE(count, 4)
  header.writeUInt16BE(power * 16, 6)
  header.writeUInt16BE(Math.log2(power), 8)
  header.writeUInt16BE((count - power) * 16, 10)

  let offset = header.length
  const bodies = tables.map(({ tag, checksum, data }, i) => {
    const entry = 12 + i * 16
    tag.copy(header, entry)
    header.writeUInt32BE(checksum, entry + 4)
    header.writeUInt32BE(offset, entry + 8)
    header.writeUInt32BE(data.length, entry + 12)
    const padded = Buffer.alloc(Math.ceil(data.length / 4) * 4)
    data.copy(padded)
    offset += padded.length
    return padded
  })
  return Buffer.concat([header, ...bodies])
}

const escapeXml = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

/** Writes the brand fonts and a font settings file for Inkscape that lists only their folder. */
export function writeBrandFonts(outDir) {
  const fontsDir = resolve(outDir)
  mkdirSync(fontsDir, { recursive: true })
  for (const { package: name, file } of BRAND_FONTS) {
    const woff = readFileSync(join(ROOT, 'node_modules/@fontsource', name, 'files', file))
    writeFileSync(join(fontsDir, file.replace(/\.woff$/, '.ttf')), woffToSfnt(woff))
  }

  const fontsConf = join(fontsDir, 'fonts.conf')
  writeFileSync(
    fontsConf,
    `<?xml version="1.0"?>
<!DOCTYPE fontconfig SYSTEM "fonts.dtd">
<fontconfig>
  <dir>${escapeXml(fontsDir)}</dir>
  <cachedir>${escapeXml(join(fontsDir, 'cache'))}</cachedir>
</fontconfig>
`,
  )
  return { fontsDir, fontsConf }
}

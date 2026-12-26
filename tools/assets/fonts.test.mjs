// @vitest-environment node
import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { BRAND_FONTS, woffToSfnt } from './fonts.mjs'

const woff = readFileSync('node_modules/@fontsource/inter/files/inter-latin-400-normal.woff')

/** The tables of a font file whose contents do not match the checksum in the table directory. */
function badChecksums(font) {
  const bad = []
  for (let i = 0; i < font.readUInt16BE(4); i++) {
    const entry = 12 + i * 16
    const tag = font.toString('latin1', entry, entry + 4)
    // The checksum of 'head' is taken with one of its own fields set to zero.
    if (tag === 'head') continue
    const offset = font.readUInt32BE(entry + 8)
    const length = font.readUInt32BE(entry + 12)
    const table = Buffer.alloc(Math.ceil(length / 4) * 4)
    font.copy(table, 0, offset, offset + length)
    let sum = 0
    for (let at = 0; at < table.length; at += 4) sum = (sum + table.readUInt32BE(at)) >>> 0
    if (sum !== font.readUInt32BE(entry + 4)) bad.push(tag)
  }
  return bad
}

describe('brand fonts', () => {
  it('unpacks a WOFF file into a font file with the same tables', () => {
    const ttf = woffToSfnt(woff)
    expect(ttf.readUInt32BE(0)).toBe(woff.readUInt32BE(4)) // the same font flavour
    expect(ttf.readUInt16BE(4)).toBe(woff.readUInt16BE(12)) // the same number of tables
  })

  it('keeps every table whole', () => {
    expect(badChecksums(woffToSfnt(woff))).toEqual([])
  })

  it('refuses a file that is not WOFF', () => {
    expect(() => woffToSfnt(Buffer.from('wOF2....'))).toThrow('Not a WOFF file')
  })

  it('refuses a whole font file with another signature', () => {
    const other = Buffer.from(woff)
    other.write('wOF2', 0, 'latin1')
    expect(() => woffToSfnt(other)).toThrow('Not a WOFF file')
  })

  it('lists six brand fonts that exist', () => {
    expect(BRAND_FONTS).toHaveLength(6)
    BRAND_FONTS.forEach((f) => expect(existsSync(`node_modules/@fontsource/${f.package}/files/${f.file}`)).toBe(true))
  })
})

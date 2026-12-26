// @vitest-environment node
// The committed asset files against the catalog. This reads only files, so it runs on GitHub too.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { getCatalog } from '../../src/data/catalog'
import { readKtx2Header } from './ktx2.mjs'

const header = (file) => readKtx2Header(readFileSync(`src/assets/labels/${file}`))
const heroes = getCatalog().products.filter((p) => p.hero)

describe('label textures', () => {
  for (const product of heroes)
    for (const variant of product.variants) {
      const name = variant.label.replace(/\.svg$/, '')

      it(`has a colour texture for ${name}`, () => {
        expect(header(`${name}.color.ktx2`)).toEqual({
          width: 1024,
          height: 2048,
          levels: 12,
          supercompression: 'zstd',
          transfer: 'srgb',
        })
      })

      it(`has a finish texture for ${name}`, () => {
        expect(header(`${name}.orm.ktx2`)).toEqual({
          width: 512,
          height: 1024,
          levels: 11,
          supercompression: 'zstd',
          transfer: 'linear',
        })
      })
    }

  it('has the paper grain', () => {
    expect(header('paper.normal.ktx2')).toMatchObject({ width: 256, height: 256, transfer: 'linear' })
  })
})

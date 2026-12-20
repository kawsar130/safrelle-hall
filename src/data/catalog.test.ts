import { describe, expect, it } from 'vitest'
import {
  formatPrice,
  getCatalog,
  getHeroProduct,
  getProduct,
  getVariant,
  validateCatalog,
} from './catalog'

describe('catalog', () => {
  it('finds the hero product', () => expect(getHeroProduct().id).toBe('olive-oil-koroneiki'))

  it('has unique product ids and at least one variant each', () => {
    const ids = getCatalog().products.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
    getCatalog().products.forEach((p) => expect(p.variants.length).toBeGreaterThan(0))
  })

  it('reads variant colours', () =>
    expect(getVariant(getHeroProduct(), 'late-harvest').colors?.liquid).toBe('#C9A227'))

  it('rejects an unknown shape, naming the product', () => {
    const bad = structuredClone(getCatalog())
    bad.products[0].shape = 'teapot' as never
    expect(() => validateCatalog(bad)).toThrow(/saffron-threads.*shape/)
  })

  it('rejects a colour that is not a hex code', () => {
    const bad = structuredClone(getCatalog())
    bad.products.find((p) => p.hero)!.variants[0].colors = { liquid: 'green' }
    expect(() => validateCatalog(bad)).toThrow(/olive-oil-koroneiki.*colou?r/)
  })

  it('throws on unknown ids', () => {
    expect(() => getProduct('nope')).toThrow()
    expect(() => getVariant(getHeroProduct(), 'nope')).toThrow()
  })

  it('formats prices in US dollars', () => expect(formatPrice(38)).toBe('$38.00'))
})

import { beforeEach, describe, expect, it } from 'vitest'
import { cartStore, selectCount, selectSubtotalUsd } from './cart'

describe('cart store', () => {
  beforeEach(() => cartStore.getState().reset())

  it('adds one item per call and merges the same variant', () => {
    const { add } = cartStore.getState()
    add('olive-oil-koroneiki', 'early-harvest')
    add('olive-oil-koroneiki', 'early-harvest')
    const s = cartStore.getState()
    expect(s.lines).toEqual([{ productId: 'olive-oil-koroneiki', variantId: 'early-harvest', quantity: 2 }])
    expect(selectCount(s)).toBe(2)
    expect(s.addCount).toBe(2)
  })

  it('keeps variants on separate lines and totals the price', () => {
    const { add } = cartStore.getState()
    add('olive-oil-koroneiki', 'early-harvest')
    add('olive-oil-koroneiki', 'late-harvest')
    expect(cartStore.getState().lines).toHaveLength(2)
    expect(selectSubtotalUsd(cartStore.getState())).toBe(76)
  })

  it('rejects unknown products and leaves the cart unchanged', () => {
    expect(() => cartStore.getState().add('nope', 'x')).toThrow()
    expect(cartStore.getState()).toMatchObject({ lines: [], addCount: 0 })
  })

  it('rejects unknown variants and leaves the cart unchanged', () => {
    expect(() => cartStore.getState().add('olive-oil-koroneiki', 'nope')).toThrow()
    expect(cartStore.getState()).toMatchObject({ lines: [], addCount: 0 })
  })
})

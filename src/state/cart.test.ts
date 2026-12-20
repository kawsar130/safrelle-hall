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
  it('sets a quantity, and zero removes the line', () => {
    const s = cartStore.getState()
    s.add('olive-oil-koroneiki', 'early-harvest')
    s.setQuantity('olive-oil-koroneiki', 'early-harvest', 3)
    expect(selectCount(cartStore.getState())).toBe(3)
    expect(selectSubtotalUsd(cartStore.getState())).toBe(114)
    expect(cartStore.getState().addCount).toBe(1)
    s.setQuantity('olive-oil-koroneiki', 'early-harvest', 0)
    expect(cartStore.getState().lines).toEqual([])
  })

  it('caps a quantity at 99 and rejects bad numbers', () => {
    const s = cartStore.getState()
    s.add('olive-oil-koroneiki', 'early-harvest')
    s.setQuantity('olive-oil-koroneiki', 'early-harvest', 500)
    expect(selectCount(cartStore.getState())).toBe(99)
    expect(() => s.setQuantity('olive-oil-koroneiki', 'early-harvest', -1)).toThrow(RangeError)
    expect(() => s.setQuantity('olive-oil-koroneiki', 'early-harvest', 1.5)).toThrow(RangeError)
    expect(selectCount(cartStore.getState())).toBe(99)
  })

  it('leaves the cart alone for a line that is not in it, and removes one that is', () => {
    const s = cartStore.getState()
    s.add('olive-oil-koroneiki', 'early-harvest')
    s.setQuantity('olive-oil-koroneiki', 'late-harvest', 2)
    expect(cartStore.getState().lines).toHaveLength(1)
    s.remove('olive-oil-koroneiki', 'early-harvest')
    expect(cartStore.getState().lines).toEqual([])
    expect(cartStore.getState().addCount).toBe(1)
  })
})

import { beforeEach, describe, expect, it } from 'vitest'
import { selectionStore } from './selection'

describe('selection store', () => {
  const initial = selectionStore.getInitialState()
  beforeEach(() => selectionStore.setState(initial, true))

  it('starts on the hero product, first variant', () =>
    expect(selectionStore.getState()).toMatchObject({
      productId: 'olive-oil-koroneiki',
      variantId: 'early-harvest',
    }))

  it('switches variant and rejects unknown ones', () => {
    selectionStore.getState().selectVariant('late-harvest')
    expect(selectionStore.getState().variantId).toBe('late-harvest')
    expect(() => selectionStore.getState().selectVariant('nope')).toThrow()
    expect(selectionStore.getState().variantId).toBe('late-harvest')
  })
})

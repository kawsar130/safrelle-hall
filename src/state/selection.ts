import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'
import { getHeroProduct, getProduct, getVariant } from '../data/catalog'

export type SelectionState = {
  productId: string
  variantId: string
  selectVariant(variantId: string): void
}

const hero = getHeroProduct()

export const selectionStore = createStore<SelectionState>()((set, get) => ({
  productId: hero.id,
  variantId: hero.variants[0].id,
  selectVariant(variantId) {
    // Throws on an unknown variant of the current product, before state changes.
    getVariant(getProduct(get().productId), variantId)
    set({ variantId })
  },
}))

export function useSelection<T>(selector: (state: SelectionState) => T): T {
  return useStore(selectionStore, selector)
}

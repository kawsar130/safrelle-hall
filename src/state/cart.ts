import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'
import { getProduct, getVariant } from '../data/catalog'

export type CartLine = { productId: string; variantId: string; quantity: number }

export type CartState = {
  lines: CartLine[]
  /** Goes up by one on every successful add; the stage watches it to play the animation. */
  addCount: number
  add(productId: string, variantId: string): void
  /** Sets a line's quantity: 0 removes it, above 99 becomes 99, a line not in the cart is left alone. Throws RangeError unless the quantity is an integer of 0 or more. */
  setQuantity(productId: string, variantId: string, quantity: number): void
  remove(productId: string, variantId: string): void
  reset(): void
}

export const MAX_QUANTITY = 99

const isLine = (l: CartLine, productId: string, variantId: string): boolean =>
  l.productId === productId && l.variantId === variantId

export const cartStore = createStore<CartState>()((set, get) => ({
  lines: [],
  addCount: 0,
  add(productId, variantId) {
    // Throws on an unknown product or variant, before any state changes.
    getVariant(getProduct(productId), variantId)
    const { lines, addCount } = get()
    const exists = lines.some((l) => l.productId === productId && l.variantId === variantId)
    set({
      lines: exists
        ? lines.map((l) =>
            l.productId === productId && l.variantId === variantId ? { ...l, quantity: l.quantity + 1 } : l,
          )
        : [...lines, { productId, variantId, quantity: 1 }],
      addCount: addCount + 1,
    })
  },
  setQuantity(productId, variantId, quantity) {
    if (!Number.isInteger(quantity) || quantity < 0) {
      throw new RangeError(`Quantity must be a whole number of 0 or more, got ${quantity}`)
    }
    const capped = Math.min(quantity, MAX_QUANTITY)
    const { lines } = get()
    if (!lines.some((l) => isLine(l, productId, variantId))) return
    set({
      lines:
        capped === 0
          ? lines.filter((l) => !isLine(l, productId, variantId))
          : lines.map((l) => (isLine(l, productId, variantId) ? { ...l, quantity: capped } : l)),
    })
  },
  remove(productId, variantId) {
    const { lines } = get()
    if (!lines.some((l) => isLine(l, productId, variantId))) return
    set({ lines: lines.filter((l) => !isLine(l, productId, variantId)) })
  },
  reset() {
    set({ lines: [], addCount: 0 })
  },
}))

export const selectCount = (state: CartState): number => state.lines.reduce((n, l) => n + l.quantity, 0)

export const selectSubtotalUsd = (state: CartState): number =>
  state.lines.reduce((sum, l) => sum + getProduct(l.productId).price_usd * l.quantity, 0)

export function useCart<T>(selector: (state: CartState) => T): T {
  return useStore(cartStore, selector)
}

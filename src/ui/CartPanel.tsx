import { useEffect, useLayoutEffect, useRef } from 'react'
import { formatPrice, getProduct, getVariant } from '../data/catalog'
import { MAX_QUANTITY, type CartLine } from '../state/cart'

type Props = {
  lines: CartLine[]
  subtotalUsd: number
  onSetQuantity: (productId: string, variantId: string, quantity: number) => void
  onRemove: (productId: string, variantId: string) => void
  onClose: () => void
}

/** A non-modal dialog under the cart badge: no focus trap, so Tab can leave it. */
export function CartPanel({ lines, subtotalUsd, onSetQuantity, onRemove, onClose }: Props) {
  const close = useRef<HTMLButtonElement>(null)

  // Opening puts focus on "Close cart".
  useEffect(() => close.current?.focus(), [])

  // Removing a line removes the button that had focus; the browser then drops focus to the page.
  useLayoutEffect(() => {
    const active = document.activeElement
    if (!active || active === document.body || !document.contains(active)) close.current?.focus()
  }, [lines])

  return (
    <section id="cart-panel" className="cart-panel" role="dialog" aria-label="Cart">
      <div className="cart-head">
        <h2 className="cart-title">Cart</h2>
        <button ref={close} type="button" className="cart-close" aria-label="Close cart" onClick={onClose}>
          <svg
            viewBox="0 0 24 24"
            width="18"
            height="18"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
      {lines.length === 0 ? (
        <p className="cart-empty">Your cart is empty.</p>
      ) : (
        <>
          <ul className="cart-lines">
            {lines.map((line) => {
              const product = getProduct(line.productId)
              const variant = getVariant(product, line.variantId)
              return (
                <li key={`${line.productId}/${line.variantId}`} className="cart-line">
                  <p className="cart-line-name">{product.name}</p>
                  <p className="cart-line-variant">{variant.name}</p>
                  <div className="cart-line-row">
                    <div className="cart-stepper">
                      <button
                        type="button"
                        className="cart-step"
                        aria-label="Decrease quantity"
                        onClick={() => onSetQuantity(line.productId, line.variantId, line.quantity - 1)}
                      >
                        −
                      </button>
                      <span className="cart-quantity">{line.quantity}</span>
                      <button
                        type="button"
                        className="cart-step"
                        aria-label="Increase quantity"
                        disabled={line.quantity >= MAX_QUANTITY}
                        onClick={() => onSetQuantity(line.productId, line.variantId, line.quantity + 1)}
                      >
                        +
                      </button>
                    </div>
                    <span className="cart-line-total">{formatPrice(product.price_usd * line.quantity)}</span>
                    <button
                      type="button"
                      className="cart-remove"
                      onClick={() => onRemove(line.productId, line.variantId)}
                    >
                      Remove
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
          <div className="cart-subtotal">
            <span>Subtotal</span>
            <span className="cart-subtotal-value">{formatPrice(subtotalUsd)}</span>
          </div>
        </>
      )}
      <p className="cart-note">Checkout opens with the store.</p>
    </section>
  )
}

import type { Ref } from 'react'
import { cartLabel } from './cartLabel'

type Props = { count: number; open: boolean; onToggle: () => void; ref?: Ref<HTMLButtonElement> }

/** The button stays mounted when the count changes, so it keeps focus and the stage can aim at it. */
export function CartBadge({ count, open, onToggle, ref }: Props) {
  return (
    <button
      ref={ref}
      type="button"
      data-cart-target
      className="cart-badge"
      aria-label={cartLabel(count)}
      aria-expanded={open}
      aria-controls="cart-panel"
      onClick={onToggle}
    >
      {/* The key restarts the CSS bump on every change of the count. */}
      <span
        key={count}
        className={count > 0 ? 'cart-badge-face cart-badge-bump' : 'cart-badge-face'}
        aria-hidden="true"
      >
        {count}
      </span>
    </button>
  )
}

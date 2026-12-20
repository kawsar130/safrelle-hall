export function CartBadge({ count }: { count: number }) {
  // The key restarts the CSS bump on every change of the count.
  return (
    <div
      key={count}
      data-cart-target
      className={count > 0 ? 'cart-badge cart-badge-bump' : 'cart-badge'}
      aria-label={`Cart, ${count} ${count === 1 ? 'item' : 'items'}`}
    >
      <span aria-hidden="true">{count}</span>
    </div>
  )
}

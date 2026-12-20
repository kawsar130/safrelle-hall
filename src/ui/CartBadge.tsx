export function CartBadge({ count }: { count: number }) {
  return (
    <div className="cart-badge" aria-label={`Cart, ${count} ${count === 1 ? 'item' : 'items'}`}>
      <span aria-hidden="true">{count}</span>
    </div>
  )
}

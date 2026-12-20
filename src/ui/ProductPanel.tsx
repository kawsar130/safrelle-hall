import { formatPrice, type Product } from '../data/catalog'

type Props = {
  product: Product
  variantId: string
  onSelectVariant: (id: string) => void
  onAddToCart: () => void
}

/** Product details, variant choice and the add button. All values come from the catalog. */
export function ProductPanel({ product, variantId, onSelectVariant, onAddToCart }: Props) {
  const rows: [string, string][] = [
    ['Volume', product.volume ?? product.weight ?? ''],
    ['Origin', product.origin],
    ['Note', product.fact],
  ]
  return (
    <section className="panel" aria-label="Product details">
      <h1 className="panel-name">{product.name}</h1>
      <p className="panel-price">{formatPrice(product.price_usd)}</p>
      <dl className="panel-specs">
        {rows
          .filter(([, value]) => value)
          .map(([label, value]) => (
            <div className="panel-spec" key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
      </dl>
      <div className="panel-buy">
        <div className="panel-variants" role="radiogroup" aria-label="Variant">
          {product.variants.map((v) => (
            <label key={v.id} className="panel-variant">
              <input
                type="radio"
                name="variant"
                value={v.id}
                checked={v.id === variantId}
                onChange={() => onSelectVariant(v.id)}
              />
              <span>{v.name}</span>
            </label>
          ))}
        </div>
        <button type="button" className="panel-add" onClick={onAddToCart}>
          Add to cart
        </button>
      </div>
    </section>
  )
}

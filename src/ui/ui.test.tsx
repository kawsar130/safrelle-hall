import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { getHeroProduct } from '../data/catalog'
import { CartBadge } from './CartBadge'
import { CartPanel } from './CartPanel'
import { MuteButton } from './MuteButton'
import { ProductPanel } from './ProductPanel'
import { ZoomButton } from './ZoomButton'

const p = getHeroProduct()

describe('product panel', () => {
  it('shows the product facts from the catalog', () => {
    render(<ProductPanel product={p} variantId="early-harvest" onSelectVariant={vi.fn()} onAddToCart={vi.fn()} />)
    ;['Koroneiki Extra Virgin Olive Oil', '$38.00', '500 ml', 'Crete, Greece', 'Cold-pressed in October'].forEach((t) =>
      expect(screen.getByText(t)).toBeInTheDocument(),
    )
  })

  it('offers variants as a radio group', async () => {
    const onSelect = vi.fn()
    render(<ProductPanel product={p} variantId="early-harvest" onSelectVariant={onSelect} onAddToCart={vi.fn()} />)
    expect(screen.getByRole('radio', { name: 'Early Harvest' })).toBeChecked()
    await userEvent.click(screen.getByRole('radio', { name: 'Late Harvest' }))
    expect(onSelect).toHaveBeenCalledWith('late-harvest')
  })

  it('calls add once per click', async () => {
    const onAdd = vi.fn()
    render(<ProductPanel product={p} variantId="early-harvest" onSelectVariant={vi.fn()} onAddToCart={onAdd} />)
    const btn = screen.getByRole('button', { name: 'Add to cart' })
    await userEvent.click(btn)
    await userEvent.click(btn)
    expect(onAdd).toHaveBeenCalledTimes(2)
  })
})

describe('buy block', () => {
  it('keeps the variants and the add button in one buy block', () => {
    render(<ProductPanel product={p} variantId="early-harvest" onSelectVariant={vi.fn()} onAddToCart={vi.fn()} />)
    const block = screen.getByRole('radiogroup', { name: 'Variant' }).closest('.panel-buy')
    expect(block).not.toBeNull()
    expect(block).toContainElement(screen.getByRole('button', { name: 'Add to cart' }))
  })
})

describe('cart badge and mute button', () => {
  it('labels the cart badge', () => {
    render(<CartBadge count={1} open={false} onToggle={vi.fn()} />)
    expect(screen.getByLabelText('Cart, 1 item')).toHaveTextContent('1')
  })

  it('uses the plural label for other counts', () => {
    render(<CartBadge count={0} open={false} onToggle={vi.fn()} />)
    expect(screen.getByLabelText('Cart, 0 items')).toBeInTheDocument()
  })

  it('shows the mute state', async () => {
    const onToggle = vi.fn()
    render(<MuteButton muted={true} onToggle={onToggle} />)
    const b = screen.getByRole('button', { name: 'Mute sound' })
    expect(b).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(b)
    expect(onToggle).toHaveBeenCalledTimes(1)
  })
})

describe('zoom button', () => {
  it('shows whether the view is closer', async () => {
    const onToggle = vi.fn()
    render(<ZoomButton closer={true} onToggle={onToggle} />)
    const b = screen.getByRole('button', { name: 'Look closer' })
    expect(b).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(b)
    expect(onToggle).toHaveBeenCalledTimes(1)
  })
})

describe('cart panel', () => {
  const line = { productId: 'olive-oil-koroneiki', variantId: 'late-harvest', quantity: 2 }
  const none = () => ({ onSetQuantity: vi.fn(), onRemove: vi.fn(), onClose: vi.fn() })

  it('lists what is in the cart', () => {
    render(<CartPanel lines={[line]} subtotalUsd={76} {...none()} />)
    const dialog = screen.getByRole('dialog', { name: 'Cart' })
    ;['Koroneiki Extra Virgin Olive Oil', 'Late Harvest', 'Subtotal', 'Checkout opens with the store.'].forEach((t) =>
      expect(within(dialog).getByText(t)).toBeInTheDocument(),
    )
    expect(within(dialog).getAllByText('$76.00').length).toBeGreaterThan(0)
  })

  it('changes quantity and removes', async () => {
    const f = none()
    render(<CartPanel lines={[line]} subtotalUsd={76} {...f} />)
    await userEvent.click(screen.getByRole('button', { name: 'Increase quantity' }))
    expect(f.onSetQuantity).toHaveBeenCalledWith('olive-oil-koroneiki', 'late-harvest', 3)
    await userEvent.click(screen.getByRole('button', { name: 'Decrease quantity' }))
    expect(f.onSetQuantity).toHaveBeenLastCalledWith('olive-oil-koroneiki', 'late-harvest', 1)
    await userEvent.click(screen.getByRole('button', { name: 'Remove' }))
    expect(f.onRemove).toHaveBeenCalledWith('olive-oil-koroneiki', 'late-harvest')
  })

  it('removes the line when a quantity of 1 is decreased', async () => {
    const f = none()
    render(<CartPanel lines={[{ ...line, quantity: 1 }]} subtotalUsd={38} {...f} />)
    await userEvent.click(screen.getByRole('button', { name: 'Decrease quantity' }))
    expect(f.onSetQuantity).toHaveBeenCalledWith('olive-oil-koroneiki', 'late-harvest', 0)
  })

  it('disables increase at 99', () => {
    render(<CartPanel lines={[{ ...line, quantity: 99 }]} subtotalUsd={3762} {...none()} />)
    expect(screen.getByRole('button', { name: 'Increase quantity' })).toBeDisabled()
  })

  it('keeps two variants of one product on separate lines', () => {
    const other = { ...line, variantId: 'early-harvest', quantity: 1 }
    render(<CartPanel lines={[line, other]} subtotalUsd={114} {...none()} />)
    expect(screen.getByText('Late Harvest')).toBeInTheDocument()
    expect(screen.getByText('Early Harvest')).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Remove' })).toHaveLength(2)
  })

  it('says when the cart is empty', () => {
    render(<CartPanel lines={[]} subtotalUsd={0} {...none()} />)
    expect(screen.getByText('Your cart is empty.')).toBeInTheDocument()
    expect(screen.queryByText('Subtotal')).not.toBeInTheDocument()
    expect(screen.getByText('Checkout opens with the store.')).toBeInTheDocument()
  })
})

describe('cart badge button', () => {
  it('is a button that reports its state and toggles', async () => {
    const onToggle = vi.fn()
    render(<CartBadge count={2} open={true} onToggle={onToggle} />)
    const b = screen.getByRole('button', { name: 'Cart, 2 items' })
    expect(b).toHaveAttribute('aria-expanded', 'true')
    expect(b).toHaveAttribute('aria-controls', 'cart-panel')
    expect(b).toHaveAttribute('data-cart-target')
    await userEvent.click(b)
    expect(onToggle).toHaveBeenCalledTimes(1)
  })
})

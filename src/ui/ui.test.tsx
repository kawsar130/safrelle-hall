import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { getHeroProduct } from '../data/catalog'
import { CartBadge } from './CartBadge'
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
    render(<CartBadge count={1} />)
    expect(screen.getByLabelText('Cart, 1 item')).toHaveTextContent('1')
  })

  it('uses the plural label for other counts', () => {
    render(<CartBadge count={0} />)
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

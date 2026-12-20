import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { cartStore } from '../state/cart'

// The WebGL probe passes, but making the renderer fails (iOS under memory pressure, too many contexts).
vi.mock('../device/webgl', () => ({ isWebGLAvailable: () => true }))
vi.mock('./createStage', () => ({
  createStage: () => {
    throw new Error('Error creating WebGL context.')
  },
}))

beforeEach(() => {
  cartStore.getState().reset()
})

describe('stage canvas', () => {
  it('falls back, and keeps the panel working, when the renderer cannot be created', async () => {
    render(<App />)
    expect(screen.getByText('The 3D view needs WebGL. You can still add this product to your cart.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Add to cart' }))
    expect(screen.getByLabelText('Cart, 1 item')).toBeInTheDocument()
  })
})

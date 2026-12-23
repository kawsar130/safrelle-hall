import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { cartStore } from '../state/cart'

// The WebGL probe passes, but making the renderer fails (iOS under memory pressure, too many contexts).
vi.mock('../device/webgl', () => ({ isWebGLAvailable: () => true }))
const createStageMock = vi.hoisted(() => vi.fn())
vi.mock('./createStage', () => ({ createStage: createStageMock }))

const throwingStage = () => {
  throw new Error('Error creating WebGL context.')
}

afterEach(() => {
  vi.unstubAllGlobals()
})

beforeEach(() => {
  createStageMock.mockReset()
  createStageMock.mockImplementation(throwingStage)
  cartStore.getState().reset()
})

describe('stage canvas', () => {
  it('falls back, and keeps the panel working, when the renderer cannot be created', async () => {
    render(<App />)
    expect(
      screen.getByText('The 3D view needs WebGL. You can still add this product to your cart.'),
    ).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Add to cart' }))
    expect(screen.getByLabelText('Cart, 1 item')).toBeInTheDocument()
  })

  it('names the canvas and shows the hint', async () => {
    // jsdom has no ResizeObserver; the stub stage never needs one.
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect() {}
      },
    )
    const turnBy = vi.fn()
    createStageMock.mockImplementation(() => ({
      setVariant: vi.fn(),
      setFrame: vi.fn(),
      playAddToCart: vi.fn(),
      turnBy,
      setZoom: vi.fn(),
      zoomed: () => false,
      resize: vi.fn(),
      stats: vi.fn(),
      screenBounds: vi.fn(),
      dispose: vi.fn(),
    }))
    render(<App />)
    const canvas = screen.getByRole('application', { name: 'Koroneiki Extra Virgin Olive Oil, 3D view' })
    expect(screen.getByTestId('stage-hint')).toHaveTextContent('Drag to turn')
    canvas.focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(turnBy).toHaveBeenCalledWith(Math.PI / 12)
    expect(screen.queryByTestId('stage-hint')).not.toBeInTheDocument()
  })

  it('tells keyboard users what the keys do, and a held Enter or Space toggles only once', () => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect() {}
      },
    )
    const turnBy = vi.fn()
    const setZoom = vi.fn()
    createStageMock.mockImplementation(() => ({
      setVariant: vi.fn(),
      setFrame: vi.fn(),
      playAddToCart: vi.fn(),
      turnBy,
      setZoom,
      zoomed: () => false,
      resize: vi.fn(),
      stats: vi.fn(),
      screenBounds: vi.fn(),
      dispose: vi.fn(),
    }))
    render(<App />)
    const canvas = screen.getByRole('application', { name: 'Koroneiki Extra Virgin Olive Oil, 3D view' })
    expect(canvas).toHaveAccessibleDescription('Arrow keys turn the bottle. Enter or Space looks closer.')
    // Mounting the stage sets the starting view once.
    setZoom.mockClear()
    fireEvent.keyDown(canvas, { key: 'Enter' })
    expect(setZoom).toHaveBeenCalledTimes(1)
    fireEvent.keyDown(canvas, { key: 'Enter', repeat: true })
    fireEvent.keyDown(canvas, { key: ' ', repeat: true })
    expect(setZoom).toHaveBeenCalledTimes(1)
    // Arrow keys keep turning while held.
    fireEvent.keyDown(canvas, { key: 'ArrowRight' })
    fireEvent.keyDown(canvas, { key: 'ArrowRight', repeat: true })
    expect(turnBy).toHaveBeenCalledTimes(2)
  })
})

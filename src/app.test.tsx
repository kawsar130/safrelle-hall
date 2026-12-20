import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import gsap from 'gsap'
import * as THREE from 'three'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { cartStore } from './state/cart'
import { ARRIVAL_SCALE, createAddToCartAnimation } from './stage/addToCartAnimation'

// jsdom has no WebGL, so the 3D canvas is stubbed.
const webgl = vi.hoisted(() => ({ available: true }))
vi.mock('./stage/StageCanvas', () => ({
  StageCanvas: (props: { onContextLost(): void }) => (
    <button data-testid="stage" onClick={props.onContextLost} />
  ),
}))
vi.mock('./device/webgl', () => ({ isWebGLAvailable: () => webgl.available }))

beforeEach(() => {
  cartStore.getState().reset()
  webgl.available = true
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('add to cart in the app', () => {
  it('updates the badge at once on every click', async () => {
    render(<App />)
    const btn = screen.getByRole('button', { name: 'Add to cart' })
    await userEvent.click(btn)
    await userEvent.click(btn)
    expect(screen.getByLabelText('Cart, 2 items')).toBeInTheDocument()
  })
})

describe('the cart count for screen readers', () => {
  it('is silent at first, then announces every change of the count', async () => {
    render(<App />)
    const status = screen.getByRole('status')
    expect(status).toBeEmptyDOMElement()
    // The region is not part of the badge, so the badge's name stays its own.
    expect(screen.getByRole('button', { name: 'Cart, 0 items' })).not.toContainElement(status)
    await userEvent.click(screen.getByRole('button', { name: 'Add to cart' }))
    expect(status).toHaveTextContent(/^Cart, 1 item$/)
    await userEvent.click(screen.getByRole('button', { name: 'Add to cart' }))
    expect(status).toHaveTextContent(/^Cart, 2 items$/)
    await userEvent.click(screen.getByRole('button', { name: 'Cart, 2 items' }))
    await userEvent.click(screen.getByRole('button', { name: 'Decrease quantity' }))
    expect(status).toHaveTextContent(/^Cart, 1 item$/)
    await userEvent.click(screen.getByRole('button', { name: 'Remove' }))
    expect(status).toHaveTextContent(/^Cart, 0 items$/)
  })
})

const note = 'The 3D view needs WebGL. You can still add this product to your cart.'

describe('WebGL fallback in the app', () => {
  it('keeps the panel working without WebGL', async () => {
    webgl.available = false
    render(<App />)
    expect(screen.getByText(note)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Add to cart' }))
    expect(screen.getByLabelText('Cart, 1 item')).toBeInTheDocument()
  })

  it('falls back when the WebGL context is lost', async () => {
    render(<App />)
    await userEvent.click(screen.getByTestId('stage'))
    expect(screen.getByText(note)).toBeInTheDocument()
    expect(screen.queryByTestId('stage')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Add to cart' }))
    expect(screen.getByLabelText('Cart, 1 item')).toBeInTheDocument()
  })
})

const shadowMesh = () =>
  new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.5 }))

describe('add-to-cart animation', () => {
  it('does not animate when disabled', () => {
    const spy = vi.spyOn(gsap, 'timeline')
    createAddToCartAnimation(new THREE.Group(), shadowMesh(), false).play()
    expect(spy).not.toHaveBeenCalled()
  })

  it('restarts cleanly when played again mid-way', () => {
    const kill = vi.fn()
    const chain = { to: () => chain, kill }
    vi.spyOn(gsap, 'timeline').mockReturnValue(chain as never)
    const a = createAddToCartAnimation(new THREE.Group(), shadowMesh(), true)
    a.play()
    a.play()
    expect(kill).toHaveBeenCalledTimes(1)
  })

  it('puts the target back at its rest pose when it finishes', () => {
    const group = new THREE.Group()
    group.position.set(0.1, 0.2, 0.3)
    group.scale.setScalar(1.5)
    const a = createAddToCartAnimation(group, shadowMesh(), true)
    a.play()
    gsap.globalTimeline.getChildren().forEach((t) => t.progress(1))
    expect(group.position.toArray()).toEqual([0.1, 0.2, 0.3])
    expect(group.scale.toArray()).toEqual([1.5, 1.5, 1.5])
  })

  it('resets the pose when restarted mid-way and when killed', () => {
    const group = new THREE.Group()
    const a = createAddToCartAnimation(group, shadowMesh(), true)
    a.play()
    gsap.globalTimeline.getChildren().forEach((t) => t.progress(0.5))
    expect(group.position.y).not.toBe(0)
    a.kill()
    expect(group.position.toArray()).toEqual([0, 0, 0])
    expect(group.scale.toArray()).toEqual([1, 1, 1])
  })

  it('arrives at the size it is given, or at ARRIVAL_SCALE by default', () => {
    // The flight phase ends 0.53 s into the 0.99 s timeline, just before the drop into the cart.
    const arrivalProgress = 0.52 / 0.99
    for (const [given, expected] of [
      [undefined, ARRIVAL_SCALE],
      [0.07, 0.07],
    ] as const) {
      const group = new THREE.Group()
      const a = createAddToCartAnimation(group, shadowMesh(), true)
      a.play(new THREE.Vector3(0.3, 0.3, 0), given)
      // Top-level timelines only: seeking each nested tween on its own would mix the steps.
      gsap.globalTimeline.getChildren(false, false, true).forEach((t) => t.progress(arrivalProgress))
      expect(group.scale.x).toBeCloseTo(expected, 2)
      a.kill()
    }
  })

  it('restores the shadow when the flight is killed', () => {
    const group = new THREE.Group()
    const shadow = shadowMesh()
    const a = createAddToCartAnimation(group, shadow, true)
    a.play(new THREE.Vector3(0.3, 0.3, 0))
    // The timeline is 0.99 s long; about 0.3 s in, the bottle is in flight and the shadow fading.
    gsap.globalTimeline.getChildren().forEach((t) => t.progress(0.3))
    const material = shadow.material as THREE.MeshBasicMaterial
    expect(material.opacity).toBeLessThan(0.5)
    expect(group.position.x).toBeGreaterThan(0)
    a.kill()
    expect(material.opacity).toBe(0.5)
    expect(group.position.toArray()).toEqual([0, 0, 0])
    expect(group.scale.toArray()).toEqual([1, 1, 1])
  })
})

describe('the cart panel in the app', () => {
  it('opens and closes the cart, keeping focus', async () => {
    render(<App />)
    await userEvent.click(screen.getByRole('button', { name: 'Add to cart' }))
    const badge = screen.getByRole('button', { name: 'Cart, 1 item' })
    await userEvent.click(badge)
    expect(screen.getByRole('dialog', { name: 'Cart' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Close cart' })).toHaveFocus()
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog', { name: 'Cart' })).not.toBeInTheDocument()
    expect(badge).toHaveFocus()
  })

  it('closes from the close button, the badge and a press outside, but not a press inside', async () => {
    render(<App />)
    const badge = screen.getByRole('button', { name: 'Cart, 0 items' })
    await userEvent.click(badge)
    await userEvent.click(screen.getByText('Your cart is empty.'))
    expect(screen.getByRole('dialog', { name: 'Cart' })).toBeInTheDocument()
    await userEvent.click(badge)
    expect(screen.queryByRole('dialog', { name: 'Cart' })).not.toBeInTheDocument()
    expect(badge).toHaveFocus()
    await userEvent.click(badge)
    await userEvent.click(screen.getByRole('button', { name: 'Close cart' }))
    expect(screen.queryByRole('dialog', { name: 'Cart' })).not.toBeInTheDocument()
    expect(badge).toHaveFocus()
    await userEvent.click(badge)
    await userEvent.click(screen.getByTestId('stage'))
    expect(screen.queryByRole('dialog', { name: 'Cart' })).not.toBeInTheDocument()
  })

  it('removing the last item leaves an empty, open cart', async () => {
    render(<App />)
    await userEvent.click(screen.getByRole('button', { name: 'Add to cart' }))
    await userEvent.click(screen.getByRole('button', { name: 'Cart, 1 item' }))
    await userEvent.click(screen.getByRole('button', { name: 'Remove' }))
    expect(screen.getByText('Your cart is empty.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cart, 0 items' })).toBeInTheDocument()
    expect(document.activeElement).not.toBe(document.body)
    expect(screen.getByRole('button', { name: 'Close cart' })).toHaveFocus()
  })

  it('takes a quantity down to zero with the cart open', async () => {
    render(<App />)
    await userEvent.click(screen.getByRole('button', { name: 'Add to cart' }))
    await userEvent.click(screen.getByRole('button', { name: 'Cart, 1 item' }))
    await userEvent.click(screen.getByRole('button', { name: 'Decrease quantity' }))
    expect(screen.getByText('Your cart is empty.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Close cart' })).toHaveFocus()
  })

  it('returns focus to the badge after a press on non-focusable ground, but not after a press on a control', async () => {
    render(<App />)
    const badge = screen.getByRole('button', { name: 'Cart, 0 items' })
    await userEvent.click(badge)
    await userEvent.click(document.body)
    expect(screen.queryByRole('dialog', { name: 'Cart' })).not.toBeInTheDocument()
    await waitFor(() => expect(badge).toHaveFocus())

    await userEvent.click(badge)
    const late = screen.getByRole('radio', { name: 'Late Harvest' })
    await userEvent.click(late)
    expect(screen.queryByRole('dialog', { name: 'Cart' })).not.toBeInTheDocument()
    await new Promise((r) => setTimeout(r, 20))
    expect(late).toHaveFocus()
  })
})

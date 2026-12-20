import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import './App.css'
import { sound } from './audio/sound'
import { PALETTE } from './brand/theme'
import { getProduct } from './data/catalog'
import { isWebGLAvailable } from './device/webgl'
import { cartStore, selectCount, selectSubtotalUsd, useCart } from './state/cart'
import { selectionStore, useSelection } from './state/selection'
import { settingsStore, useSettings } from './state/settings'
import { StageCanvas } from './stage/StageCanvas'
import { CartBadge } from './ui/CartBadge'
import { cartLabel } from './ui/cartLabel'
import { CartPanel } from './ui/CartPanel'
import { MuteButton } from './ui/MuteButton'
import { NoWebGLFallback } from './ui/NoWebGLFallback'
import { ProductPanel } from './ui/ProductPanel'

// Brand colours reach the stylesheet as custom properties, so hex codes live only in theme.ts.
const themeVars = {
  '--parchment': PALETTE.parchment,
  '--saffron': PALETTE.saffron,
  '--charcoal': PALETTE.charcoal,
  '--stone': PALETTE.stone,
  '--brass': PALETTE.agedBrass,
  '--green': PALETTE.cellarGreen,
} as CSSProperties

export default function App() {
  const productId = useSelection((s) => s.productId)
  const variantId = useSelection((s) => s.variantId)
  const count = useCart(selectCount)
  const lines = useCart((s) => s.lines)
  const subtotalUsd = useCart(selectSubtotalUsd)
  const [cartOpen, setCartOpen] = useState(false)
  // What the status region says: empty on the first render, then the badge's name after each change of the count.
  const [cartStatus, setCartStatus] = useState('')
  const badge = useRef<HTMLButtonElement>(null)
  const muted = useSettings((s) => s.muted)
  // The check makes a throwaway WebGL context, so it runs once per page load.
  const [hasWebGL] = useState(isWebGLAvailable)
  const [contextLost, setContextLost] = useState(false)
  const product = getProduct(productId)

  useEffect(() => {
    // Browsers allow sound only after a gesture. A touch pointerdown does not count as one on every
    // browser (pointerup and click do), so every gesture tries until the context is running.
    const events = ['pointerdown', 'pointerup', 'click', 'keydown'] as const
    const stopListening = () => events.forEach((name) => document.removeEventListener(name, unlock))
    function unlock() {
      sound.unlock()
      if (sound.running()) stopListening()
    }
    events.forEach((name) => document.addEventListener(name, unlock))
    return stopListening
  }, [])

  // The delayed focus after a press outside must outlive the effect below, which ends when the cart closes.
  const pendingFocus = useRef<number>(undefined)
  useEffect(() => () => window.clearTimeout(pendingFocus.current), [])

  const closeCart = useCallback(() => {
    setCartOpen(false)
    badge.current?.focus()
  }, [])

  // Escape and a press outside close the cart. Both listeners exist only while it is open, and the
  // press listener neither prevents the default nor stops propagation: a press on the bottle still starts a drag.
  useEffect(() => {
    if (!cartOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeCart()
    }
    const onPress = (e: PointerEvent) => {
      if (e.target instanceof Element && e.target.closest('#cart-panel, [data-cart-target]')) return
      // Close at once. The browser's own focus change for this press runs after this handler, so the
      // badge gets focus afterwards, and only if the press left focus on the page itself.
      setCartOpen(false)
      window.clearTimeout(pendingFocus.current)
      pendingFocus.current = window.setTimeout(() => {
        if (!document.activeElement || document.activeElement === document.body) badge.current?.focus()
      }, 0)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPress)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPress)
    }
  }, [cartOpen, closeCart])

  // A button whose name changes is not announced, so a status region outside the badge says the new count.
  useEffect(
    () =>
      cartStore.subscribe((state, prev) => {
        const next = selectCount(state)
        if (next !== selectCount(prev)) setCartStatus(cartLabel(next))
      }),
    [],
  )

  useEffect(() => {
    sound.setMuted(settingsStore.getState().muted)
    return settingsStore.subscribe((state) => sound.setMuted(state.muted))
  }, [])

  return (
    <main className="app" style={themeVars}>
      {hasWebGL && !contextLost ? (
        <StageCanvas onContextLost={() => setContextLost(true)} />
      ) : (
        <NoWebGLFallback category={product.category} />
      )}
      <ProductPanel
        product={product}
        variantId={variantId}
        onSelectVariant={(id) => selectionStore.getState().selectVariant(id)}
        onAddToCart={() => {
          cartStore.getState().add(productId, variantId)
          sound.play('add')
        }}
      />
      <div className="top-right">
        <MuteButton muted={muted} onToggle={() => settingsStore.getState().toggleMuted()} />
        <CartBadge ref={badge} count={count} open={cartOpen} onToggle={() => (cartOpen ? closeCart() : setCartOpen(true))} />
        {cartOpen && (
          <CartPanel
            lines={lines}
            subtotalUsd={subtotalUsd}
            onSetQuantity={(p, v, q) => cartStore.getState().setQuantity(p, v, q)}
            onRemove={(p, v) => cartStore.getState().remove(p, v)}
            onClose={closeCart}
          />
        )}
      </div>
      <span role="status" className="visually-hidden">
        {cartStatus}
      </span>
      <footer className="credit">A concept store.</footer>
    </main>
  )
}

import { useEffect, useState, type CSSProperties } from 'react'
import './App.css'
import { sound } from './audio/sound'
import { PALETTE } from './brand/theme'
import { getProduct } from './data/catalog'
import { isWebGLAvailable } from './device/webgl'
import { cartStore, selectCount, useCart } from './state/cart'
import { selectionStore, useSelection } from './state/selection'
import { settingsStore, useSettings } from './state/settings'
import { StageCanvas } from './stage/StageCanvas'
import { CartBadge } from './ui/CartBadge'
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
  const muted = useSettings((s) => s.muted)
  // The check makes a throwaway WebGL context, so it runs once per page load.
  const [hasWebGL] = useState(isWebGLAvailable)
  const [contextLost, setContextLost] = useState(false)
  const product = getProduct(productId)

  useEffect(() => {
    // Browsers allow sound only after a gesture, so the first press or key unlocks it.
    const unlock = () => sound.unlock()
    document.addEventListener('pointerdown', unlock, { once: true })
    document.addEventListener('keydown', unlock, { once: true })
    return () => {
      document.removeEventListener('pointerdown', unlock)
      document.removeEventListener('keydown', unlock)
    }
  }, [])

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
        <CartBadge count={count} />
      </div>
      <footer className="credit">A concept store.</footer>
    </main>
  )
}

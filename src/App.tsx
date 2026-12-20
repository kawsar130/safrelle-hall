import type { CSSProperties } from 'react'
import './App.css'
import { PALETTE } from './brand/theme'
import { getProduct } from './data/catalog'
import { cartStore, selectCount, useCart } from './state/cart'
import { selectionStore, useSelection } from './state/selection'
import { settingsStore, useSettings } from './state/settings'
import { StageCanvas } from './stage/StageCanvas'
import { CartBadge } from './ui/CartBadge'
import { MuteButton } from './ui/MuteButton'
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

  return (
    <main className="app" style={themeVars}>
      <StageCanvas onContextLost={() => {}} />
      <ProductPanel
        product={getProduct(productId)}
        variantId={variantId}
        onSelectVariant={(id) => selectionStore.getState().selectVariant(id)}
        onAddToCart={() => cartStore.getState().add(productId, variantId)}
      />
      <div className="top-right">
        <MuteButton muted={muted} onToggle={() => settingsStore.getState().toggleMuted()} />
        <CartBadge count={count} />
      </div>
      <footer className="credit">A concept store.</footer>
    </main>
  )
}

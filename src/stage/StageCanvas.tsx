import { useEffect, useRef } from 'react'
import { stageBackground } from '../brand/theme'
import { getProduct, getVariant } from '../data/catalog'
import { readDeviceTier } from '../device/deviceTier'
import { usePrefersReducedMotion } from '../device/useReducedMotion'
import { sound } from '../audio/sound'
import { cartStore } from '../state/cart'
import { selectionStore, useSelection } from '../state/selection'
import { createStage } from './createStage'
import { parseTestMode } from './testMode'

/** Mounts the stage canvas and keeps the stage in step with the selection and the cart. */
export function StageCanvas({ onContextLost }: { onContextLost: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const onContextLostRef = useRef(onContextLost)
  const reducedMotion = usePrefersReducedMotion()
  const productId = useSelection((s) => s.productId)
  const { inner, outer } = stageBackground(getProduct(productId).category)

  useEffect(() => {
    onContextLostRef.current = onContextLost
  }, [onContextLost])

  useEffect(() => {
    const canvas = canvasRef.current!
    const test = parseTestMode(window.location.search)
    const product = getProduct(productId)
    if (test.variant && product.variants.some((v) => v.id === test.variant)) {
      selectionStore.getState().selectVariant(test.variant)
    }
    const stage = createStage(canvas, {
      product,
      variant: getVariant(product, selectionStore.getState().variantId),
      tier: readDeviceTier(),
      reducedMotion,
      test,
      onContextLost: () => onContextLostRef.current(),
      onGrab: () => sound.play('grab'),
      onRelease: () => sound.play('release'),
      onTick: () => sound.play('tick'),
    })
    const stopSelection = selectionStore.subscribe((state, prev) => {
      if (state.variantId !== prev.variantId) stage.setVariant(getVariant(product, state.variantId))
    })
    const stopCart = cartStore.subscribe((state, prev) => {
      if (state.addCount > prev.addCount) stage.playAddToCart()
    })
    return () => {
      stopSelection()
      stopCart()
      stage.dispose()
    }
  }, [productId, reducedMotion])

  return (
    <div
      className="stage"
      style={{ background: `radial-gradient(circle at 50% 45%, ${inner}, ${outer} 75%)` }}
    >
      <canvas ref={canvasRef} data-testid="stage-canvas" className="stage-canvas" />
    </div>
  )
}

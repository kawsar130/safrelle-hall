import { useEffect, useRef } from 'react'
import { stageBackgroundCss } from '../brand/theme'
import { getProduct, getVariant } from '../data/catalog'
import { readDeviceTier } from '../device/deviceTier'
import { usePrefersReducedMotion } from '../device/useReducedMotion'
import { sound } from '../audio/sound'
import { cartStore } from '../state/cart'
import { selectionStore, useSelection } from '../state/selection'
import { createStage, type Stage } from './createStage'
import { frameCenterX } from './framing'
import { parseTestMode } from './testMode'

// The gradient's centre comes from the layout, so the glow sits behind the bottle wherever it is framed.
const STAGE_CENTER_X = 'var(--stage-center-x, 50%)'

/**
 * Mounts the stage canvas and keeps the stage in step with the selection, the cart and the layout.
 * The layout (App.css) says how much of the stage the panel covers (`--stage-inset-left`) and how
 * much of the stage's height the bottle fills (`--stage-fill`).
 */
export function StageCanvas({ onContextLost }: { onContextLost: () => void }) {
  const stageRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const onContextLostRef = useRef(onContextLost)
  const reducedMotion = usePrefersReducedMotion()
  const productId = useSelection((s) => s.productId)
  const background = stageBackgroundCss(getProduct(productId).category, STAGE_CENTER_X)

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
    let stage: Stage
    try {
      stage = createStage(canvas, {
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
    } catch {
      // The probe passed but the renderer could not get a context (memory pressure, too many
      // contexts, a crashed GPU process). Show the same fallback as a lost context.
      onContextLostRef.current()
      return
    }
    const stopSelection = selectionStore.subscribe((state, prev) => {
      if (state.variantId !== prev.variantId) stage.setVariant(getVariant(product, state.variantId))
    })
    const stopCart = cartStore.subscribe((state, prev) => {
      if (state.addCount > prev.addCount) stage.playAddToCart()
    })
    const stageElement = stageRef.current!
    const applyFrame = () => {
      const style = getComputedStyle(stageElement)
      const insetLeft = parseFloat(style.getPropertyValue('--stage-inset-left')) || 0
      const fill = parseFloat(style.getPropertyValue('--stage-fill'))
      if (!(fill > 0 && fill <= 1)) return
      stage.setFrame({ centerX: frameCenterX(canvas.clientWidth, insetLeft), fill })
    }
    const layoutObserver = new ResizeObserver(applyFrame)
    layoutObserver.observe(stageElement)
    applyFrame()
    return () => {
      layoutObserver.disconnect()
      stopSelection()
      stopCart()
      stage.dispose()
    }
  }, [productId, reducedMotion])

  return (
    <div ref={stageRef} className="stage" style={{ background }}>
      <canvas ref={canvasRef} data-testid="stage-canvas" className="stage-canvas" />
    </div>
  )
}

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'
import { stageBackgroundCss } from '../brand/theme'
import { getProduct, getVariant } from '../data/catalog'
import { readDeviceTier } from '../device/deviceTier'
import { usePrefersReducedMotion } from '../device/useReducedMotion'
import { sound } from '../audio/sound'
import { cartStore } from '../state/cart'
import { selectionStore, useSelection } from '../state/selection'
import { StatsReadout } from '../ui/StatsReadout'
import { ZoomButton } from '../ui/ZoomButton'
import { createStage, type Stage } from './createStage'
import { flightPoint, frameCenterX } from './framing'
import { parseTestMode } from './testMode'

// The gradient's centre comes from the layout, so the glow sits behind the bottle wherever it is framed.
const STAGE_CENTER_X = 'var(--stage-center-x, 50%)'

const KEY_TURN_RAD = Math.PI / 12
const HINT_SHOWN_MS = 8000
const HINT_FADE_MS = 600

/** Where the add-to-cart flight ends on screen: the cart badge, kept inside the part of the stage on screen. */
const flightTarget = (canvas: HTMLCanvasElement) => {
  const badge = document.querySelector('[data-cart-target]')
  return flightPoint(badge ? badge.getBoundingClientRect() : null, canvas.getBoundingClientRect(), {
    width: window.innerWidth,
    height: window.innerHeight,
  })
}

const hintText = () =>
  typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches
    ? 'Swipe to turn'
    : 'Drag to turn'

/**
 * Mounts the stage canvas and keeps the stage in step with the selection, the cart and the layout.
 * The layout (App.css) says how much of the stage the panel covers (`--stage-inset-left`) and how
 * much of the stage's height the bottle fills (`--stage-fill`).
 */
export function StageCanvas({ onContextLost }: { onContextLost: () => void }) {
  const stageRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const onContextLostRef = useRef(onContextLost)
  const liveStage = useRef<Stage | null>(null)
  // The same stage in a store, so the stats readout (`stats=1`) follows a stage made again.
  const [stageStore] = useState(() => createStore<{ stage: Stage | null }>(() => ({ stage: null })))
  const statsStage = useStore(stageStore, (s) => s.stage)
  const [showStats] = useState(() => parseTestMode(window.location.search).stats === true)
  // Test mode can start in the closer view (`zoom=1`); the stage reads the same option.
  const [closer, setCloser] = useState(() => {
    const test = parseTestMode(window.location.search)
    return test.enabled && test.zoom === true
  })
  const closerRef = useRef(closer)
  const reducedMotion = usePrefersReducedMotion()
  // The hint says the bottle can be turned. It goes after the first grab, the first arrow key or 8 s.
  const [hint, setHint] = useState<'shown' | 'fading' | 'gone'>(() =>
    parseTestMode(window.location.search).enabled ? 'gone' : 'shown',
  )
  const [hintLabel] = useState(hintText)
  const dismissHint = useCallback(() => setHint('gone'), [])
  const dismissHintRef = useRef(dismissHint)
  const productId = useSelection((s) => s.productId)
  const background = stageBackgroundCss(getProduct(productId).category, STAGE_CENTER_X)

  useEffect(() => {
    onContextLostRef.current = onContextLost
  }, [onContextLost])

  useEffect(() => {
    closerRef.current = closer
  }, [closer])

  useEffect(() => {
    dismissHintRef.current = dismissHint
  }, [dismissHint])

  useEffect(() => {
    if (hint === 'gone') return
    // With reduced motion the hint simply disappears; otherwise it fades first.
    const timer =
      hint === 'shown'
        ? window.setTimeout(() => setHint(reducedMotion ? 'gone' : 'fading'), HINT_SHOWN_MS)
        : window.setTimeout(() => setHint('gone'), HINT_FADE_MS)
    return () => window.clearTimeout(timer)
  }, [hint, reducedMotion])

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
        onGrab: () => {
          dismissHintRef.current()
          sound.play('grab')
        },
        onRelease: () => sound.play('release'),
        onTick: () => sound.play('tick'),
        onZoomChange: setCloser,
      })
    } catch {
      // The probe passed but the renderer could not get a context (memory pressure, too many
      // contexts, a crashed GPU process). Show the same fallback as a lost context.
      onContextLostRef.current()
      return
    }
    liveStage.current = stage
    stageStore.setState({ stage })
    // A stage made again (new product, reduced motion switched) keeps the view the button shows.
    stage.setZoom(closerRef.current)
    const stopSelection = selectionStore.subscribe((state, prev) => {
      if (state.variantId !== prev.variantId) stage.setVariant(getVariant(product, state.variantId))
    })
    const stopCart = cartStore.subscribe((state, prev) => {
      if (state.addCount <= prev.addCount) return
      stage.playAddToCart(flightTarget(canvas))
    })
    const stageElement = stageRef.current!
    const applyFrame = () => {
      const style = getComputedStyle(stageElement)
      const insetLeft = parseFloat(style.getPropertyValue('--stage-inset-left')) || 0
      const fill = parseFloat(style.getPropertyValue('--stage-fill'))
      const closerInsetPx = parseFloat(style.getPropertyValue('--stage-closer-inset')) || 0
      if (!(fill > 0 && fill <= 1)) return
      stage.setFrame({ centerX: frameCenterX(canvas.clientWidth, insetLeft), fill, closerInsetPx })
    }
    const layoutObserver = new ResizeObserver(applyFrame)
    layoutObserver.observe(stageElement)
    applyFrame()
    return () => {
      layoutObserver.disconnect()
      stopSelection()
      stopCart()
      liveStage.current = null
      stageStore.setState({ stage: null })
      stage.dispose()
    }
  }, [productId, reducedMotion, stageStore])

  const toggleCloser = () => {
    const stage = liveStage.current
    if (stage) stage.setZoom(!stage.zoomed())
  }
  // Keys are handled on the canvas only, so keys typed elsewhere on the page are untouched.
  const onKeyDown = (e: KeyboardEvent<HTMLCanvasElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      liveStage.current?.turnBy(e.key === 'ArrowRight' ? KEY_TURN_RAD : -KEY_TURN_RAD)
      dismissHint()
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      // A held key toggles once; arrow keys, above, keep turning while held.
      if (e.repeat) return
      toggleCloser()
    }
  }

  return (
    <div ref={stageRef} className="stage" style={{ background }}>
      <canvas
        ref={canvasRef}
        data-testid="stage-canvas"
        className="stage-canvas"
        role="application"
        aria-label={`${getProduct(productId).name}, 3D view`}
        aria-describedby="stage-keys"
        tabIndex={0}
        onKeyDown={onKeyDown}
      />
      <p id="stage-keys" className="visually-hidden">
        Arrow keys turn the bottle. Enter or Space looks closer.
      </p>
      {hint !== 'gone' && (
        <p className="stage-hint" data-testid="stage-hint" data-fading={hint === 'fading' ? 'true' : undefined}>
          {hintLabel}
        </p>
      )}
      <ZoomButton closer={closer} onToggle={toggleCloser} />
      {showStats && <StatsReadout stage={statsStage} />}
    </div>
  )
}

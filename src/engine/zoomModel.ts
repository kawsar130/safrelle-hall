import { stepSpring, type SpringState } from './spring'

// Just over critical damping (2·√90 ≈ 19), so the view settles without overshooting.
export const ZOOM_SPRING = { stiffness: 90, damping: 19 }

/**
 * The closer view as a value from 0 (normal) to 1 (closer). The value follows the target through a
 * spring; with reduced motion it jumps. Time comes only from the dt passed to `update`.
 */
export function createZoomModel(opts: { reducedMotion: boolean }) {
  let target = 0
  let state: SpringState = { x: 0, v: 0 }

  return {
    set(closer: boolean): void {
      target = closer ? 1 : 0
    },
    toggle(): void {
      target = target === 1 ? 0 : 1
    },
    closer: () => target === 1,
    update(dt: number): number {
      if (opts.reducedMotion) {
        state = { x: target, v: 0 }
        return target
      }
      state = stepSpring(state, target, ZOOM_SPRING.stiffness, ZOOM_SPRING.damping, dt)
      return Math.min(1, Math.max(0, state.x))
    },
  }
}

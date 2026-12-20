import gsap from 'gsap'
import * as THREE from 'three'

export type AddToCartAnimation = {
  /** `arrivalScale` is the bottle's size at the cart, as a share of its rest scale (default ARRIVAL_SCALE). */
  play(to?: THREE.Vector3, arrivalScale?: number): void
  kill(): void
}

/** Where the flight goes when no target is given: up and to the right of the rest position. */
const DEFAULT_OFFSET = new THREE.Vector3(0.25, 0.3, 0)
/** The bottle's size, as a share of its rest scale, when it reaches the cart from the normal view. */
export const ARRIVAL_SCALE = 0.16
/** Length of the jump from the cart back to the rest position: one millisecond, so in effect a cut. */
const SNAP_S = 0.001

/**
 * The bottle lifts a little, then shrinks and arcs so that its origin ends at `to` (in the target's
 * parent space) while its shadow fades; then a bottle settles back in place and the shadow returns.
 * Only position and scale move: the frame loop owns the rotation.
 * The pose the target has, and the opacity the shadow has, when this is created are the rest values.
 */
export function createAddToCartAnimation(
  target: THREE.Object3D,
  shadow: THREE.Mesh,
  enabled: boolean,
): AddToCartAnimation {
  const rest = { position: target.position.clone(), scale: target.scale.clone() }
  const shadowMaterial = shadow.material as THREE.Material
  const restOpacity = shadowMaterial.opacity
  let timeline: gsap.core.Timeline | null = null

  function restore(): void {
    target.position.copy(rest.position)
    target.scale.copy(rest.scale)
    shadowMaterial.opacity = restOpacity
  }

  function stop(): void {
    timeline?.kill()
    timeline = null
  }

  const scaled = (k: number) => ({ x: rest.scale.x * k, y: rest.scale.y * k, z: rest.scale.z * k })

  return {
    play(to, arrivalScale = ARRIVAL_SCALE) {
      if (!enabled) return
      stop()
      restore()
      const end = to ?? rest.position.clone().add(DEFAULT_OFFSET)
      const { x, y, z } = rest.position
      const tl = gsap.timeline({
        onComplete: () => {
          restore()
          if (timeline === tl) timeline = null
        },
      })
      // Anticipation: a small lift.
      tl.to(target.position, { y: y + 0.01, duration: 0.08, ease: 'power1.out' })
      // The flight: the bottle shrinks early and rises late, so it stays in frame; x leads y, so the
      // path arcs across and then up into the cart.
      tl.to(target.position, { x: end.x, duration: 0.45, ease: 'power1.out' })
      tl.to(target.position, { y: end.y, duration: 0.45, ease: 'power2.in' }, '<')
      tl.to(target.position, { z: end.z, duration: 0.45, ease: 'power1.out' }, '<')
      tl.to(target.scale, { ...scaled(arrivalScale), duration: 0.45, ease: 'power2.out' }, '<')
      tl.to(shadowMaterial, { opacity: 0, duration: 0.45 }, '<')
      // Into the cart.
      tl.to(target.scale, { ...scaled(0.01), duration: 0.06 })
      // A bottle settles back in place, and its shadow with it. The jump back is a tween of SNAP_S rather
      // than a zero-length one: zero-length tweens record and restore their start values in ways that
      // depend on the direction of play, which breaks seeking.
      tl.to(target.position, { x, y, z, duration: SNAP_S, ease: 'none' })
      tl.to(target.scale, { ...scaled(0.86), duration: SNAP_S, ease: 'none' }, '<')
      tl.to(target.scale, { ...scaled(1), duration: 0.4, ease: 'back.out(1.6)' })
      tl.to(shadowMaterial, { opacity: restOpacity, duration: 0.4 }, '<')
      timeline = tl
    },
    kill() {
      stop()
      restore()
    },
  }
}

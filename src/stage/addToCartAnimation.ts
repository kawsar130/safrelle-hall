import gsap from 'gsap'
import type * as THREE from 'three'

export type AddToCartAnimation = { play(): void; kill(): void }

/**
 * The bottle lifts a little, drops out of frame, then rises back in.
 * Only position and scale move: the frame loop owns the rotation.
 * The pose the target has when this is created is its rest pose.
 */
export function createAddToCartAnimation(target: THREE.Object3D, enabled: boolean): AddToCartAnimation {
  const rest = { position: target.position.clone(), scale: target.scale.clone() }
  let timeline: gsap.core.Timeline | null = null

  function restore(): void {
    target.position.copy(rest.position)
    target.scale.copy(rest.scale)
  }

  function stop(): void {
    timeline?.kill()
    timeline = null
  }

  return {
    play() {
      if (!enabled) return
      stop()
      restore()
      const { x, y, z } = rest.position
      const s = rest.scale
      const tl = gsap.timeline({
        onComplete: () => {
          restore()
          if (timeline === tl) timeline = null
        },
      })
      // Anticipation: a small lift.
      tl.to(target.position, { y: y + 0.01, duration: 0.08, ease: 'power1.out' })
      // Drop, shrinking a little.
      tl.to(target.position, { y: y - 0.08, duration: 0.35, ease: 'power2.in' })
      tl.to(target.scale, { x: s.x * 0.9, y: s.y * 0.9, z: s.z * 0.9, duration: 0.35, ease: 'power2.in' }, '<')
      // Out of frame.
      tl.to(target.position, { y: y - 0.45, duration: 0.25, ease: 'power2.in' })
      // Rise back in with a slight overshoot.
      tl.to(target.position, { x, y, z, duration: 0.5, ease: 'back.out(1.4)' })
      tl.to(target.scale, { x: s.x, y: s.y, z: s.z, duration: 0.5, ease: 'back.out(1.4)' }, '<')
      timeline = tl
    },
    kill() {
      stop()
      restore()
    },
  }
}

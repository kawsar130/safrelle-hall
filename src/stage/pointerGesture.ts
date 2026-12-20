/** The parts of a PointerEvent the gesture needs. */
export type PointerInput = { pointerId: number; pointerType: string; button: number; x: number; y: number }

/** A touch must move this far sideways before it counts as a grab; less is a scroll or a tap. */
export const TOUCH_GRAB_PX = 6

/**
 * Decides which pointer holds the bottle and when the grab and release sounds play.
 * Only one pointer at a time, and only the primary mouse button. Mouse and pen grab on
 * press. A touch grabs on its first sideways move past TOUCH_GRAB_PX, so a vertical swipe
 * that the browser turns into a page scroll (pointerdown, then pointercancel) stays silent.
 * `accepted` says whether the rotation model should see the event.
 */
export function createPointerGesture() {
  let activeId: number | null = null
  let isTouch = false
  let downX = 0
  let grabbed = false

  const owns = (e: PointerInput) => activeId !== null && e.pointerId === activeId

  return {
    down(e: PointerInput): { accepted: boolean; grab: boolean } {
      if (activeId !== null) return { accepted: false, grab: false }
      if (e.pointerType === 'mouse' && e.button !== 0) return { accepted: false, grab: false }
      activeId = e.pointerId
      isTouch = e.pointerType === 'touch'
      downX = e.x
      grabbed = !isTouch
      return { accepted: true, grab: grabbed }
    },
    move(e: PointerInput): { accepted: boolean; grab: boolean } {
      if (!owns(e)) return { accepted: false, grab: false }
      if (grabbed || Math.abs(e.x - downX) <= TOUCH_GRAB_PX) return { accepted: true, grab: false }
      grabbed = true
      return { accepted: true, grab: true }
    },
    /** For pointerup and pointercancel. */
    end(e: PointerInput): { accepted: boolean; release: boolean } {
      if (!owns(e)) return { accepted: false, release: false }
      const release = grabbed
      activeId = null
      grabbed = false
      return { accepted: true, release }
    },
  }
}

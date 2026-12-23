import { describe, expect, it } from 'vitest'
import { createPointerGesture, type PointerInput } from './pointerGesture'

const touch = (pointerId: number, x: number, y: number): PointerInput => ({
  pointerId,
  pointerType: 'touch',
  button: 0,
  x,
  y,
})
const mouse = (x: number, y: number, button = 0): PointerInput => ({ pointerId: 1, pointerType: 'mouse', button, x, y })

/** Runs a gesture and counts the grab and release sounds it asks for. */
function sounds(steps: (g: ReturnType<typeof createPointerGesture>) => unknown[]) {
  const g = createPointerGesture()
  const results = steps(g) as { grab?: boolean; release?: boolean }[]
  return {
    grabs: results.filter((r) => r.grab).length,
    releases: results.filter((r) => r.release).length,
  }
}

describe('pointer gesture', () => {
  it('stays silent for a vertical touch swipe that the browser turns into a scroll', () => {
    expect(sounds((g) => [g.down(touch(1, 100, 300)), g.move(touch(1, 102, 290)), g.end(touch(1, 102, 290))])).toEqual({
      grabs: 0,
      releases: 0,
    })
  })

  it('grabs once on the first horizontal touch move past 6 px and releases once', () => {
    const g = createPointerGesture()
    const down = g.down(touch(1, 100, 300))
    expect(down).toEqual({ accepted: true, grab: false })
    expect(g.move(touch(1, 105, 300))).toEqual({ accepted: true, grab: false })
    expect(g.move(touch(1, 110, 300))).toEqual({ accepted: true, grab: true })
    expect(g.move(touch(1, 140, 300))).toEqual({ accepted: true, grab: false })
    expect(g.end(touch(1, 140, 300))).toEqual({ accepted: true, release: true })
  })

  it('ignores a second finger while the first one holds the bottle', () => {
    const g = createPointerGesture()
    g.down(touch(1, 100, 300))
    expect(g.down(touch(2, 300, 300)).accepted).toBe(false)
    expect(g.move(touch(2, 320, 300)).accepted).toBe(false)
    expect(g.end(touch(2, 320, 300)).accepted).toBe(false)
    expect(g.move(touch(1, 120, 300))).toEqual({ accepted: true, grab: true })
  })

  it('ignores the right mouse button', () => {
    const g = createPointerGesture()
    expect(g.down(mouse(100, 100, 2)).accepted).toBe(false)
    expect(g.move(mouse(140, 100)).accepted).toBe(false)
    expect(g.end(mouse(140, 100, 2)).accepted).toBe(false)
  })

  it('grabs on mouse down and releases on mouse up, even without moving', () => {
    const g = createPointerGesture()
    expect(g.down(mouse(100, 100))).toEqual({ accepted: true, grab: true })
    expect(g.end(mouse(100, 100))).toEqual({ accepted: true, release: true })
  })

  it('accepts a new pointer once the last gesture has ended', () => {
    const g = createPointerGesture()
    g.down(touch(1, 100, 300))
    g.end(touch(1, 100, 300))
    expect(g.down(touch(2, 50, 50)).accepted).toBe(true)
  })
})

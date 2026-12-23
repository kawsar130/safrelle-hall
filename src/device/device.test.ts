import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { getDeviceTier } from './deviceTier'
import { createQualityScaler, qualityLevels } from './qualityScaler'
import { usePrefersReducedMotion } from './useReducedMotion'
import { isWebGLAvailable } from './webgl'

describe('device checks', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('treats small touch screens and weak CPUs as low tier', () => {
    expect(getDeviceTier({ width: 390, maxTouchPoints: 5, hardwareConcurrency: 8 })).toBe('low')
    expect(getDeviceTier({ width: 1440, maxTouchPoints: 0, hardwareConcurrency: 4 })).toBe('low')
    expect(getDeviceTier({ width: 1440, maxTouchPoints: 0, hardwareConcurrency: 10 })).toBe('high')
    expect(getDeviceTier({ width: 1024, maxTouchPoints: 5, hardwareConcurrency: 8 })).toBe('high')
  })

  it('reports no WebGL when the context is missing', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    expect(isWebGLAvailable()).toBe(false)
  })

  it('follows the reduced-motion media query', () => {
    vi.stubGlobal('matchMedia', (q: string) => ({
      matches: q.includes('reduce'),
      addEventListener() {},
      removeEventListener() {},
    }))
    const { result } = renderHook(() => usePrefersReducedMotion())
    expect(result.current).toBe(true)
  })

  it('follows the reduced-motion setting when it changes', () => {
    type Listener = (event: { matches: boolean }) => void
    const listeners = new Set<Listener>()
    const query = {
      matches: false,
      addEventListener: (_: string, fn: Listener) => listeners.add(fn),
      removeEventListener: (_: string, fn: Listener) => listeners.delete(fn),
    }
    vi.stubGlobal('matchMedia', () => query)
    const { result, unmount } = renderHook(() => usePrefersReducedMotion())
    expect(result.current).toBe(false)
    act(() => {
      query.matches = true
      listeners.forEach((fn) => fn({ matches: query.matches }))
    })
    expect(result.current).toBe(true)
    unmount()
    expect(listeners.size).toBe(0)
  })

  it('lists quality levels per tier', () => {
    expect(qualityLevels('high')[0]).toEqual({ pixelRatio: 2, transmission: true })
    expect(qualityLevels('low')).toEqual([
      { pixelRatio: 2, transmission: false },
      { pixelRatio: 1.5, transmission: false },
      { pixelRatio: 1, transmission: false },
    ])
  })

  it('steps down on slow frames and recovers after sustained fast frames, at most twice', () => {
    const s = createQualityScaler(4)
    for (let i = 0; i < 270; i++) s.sample(30)
    expect(s.level()).toBe(3)
    for (let i = 0; i < 360; i++) s.sample(8)
    expect(s.level()).toBe(2)
    for (let i = 0; i < 360; i++) s.sample(8)
    expect(s.level()).toBe(1)
    for (let i = 0; i < 3600; i++) s.sample(8)
    expect(s.level()).toBe(1)
  })

  it('a slow window breaks the fast streak', () => {
    const s = createQualityScaler(4)
    for (let i = 0; i < 90; i++) s.sample(30)
    for (let i = 0; i < 270; i++) s.sample(8)
    for (let i = 0; i < 90; i++) s.sample(30)
    for (let i = 0; i < 270; i++) s.sample(8)
    expect(s.level()).toBe(2)
    for (let i = 0; i < 90; i++) s.sample(8)
    expect(s.level()).toBe(1)
  })

  it('frames that are neither slow nor fast change nothing', () => {
    const s = createQualityScaler(4)
    for (let i = 0; i < 90; i++) s.sample(30)
    for (let i = 0; i < 3600; i++) s.sample(17)
    expect(s.level()).toBe(1)
  })

  it('reset drops a half-collected window', () => {
    const s = createQualityScaler(4)
    for (let i = 0; i < 89; i++) s.sample(60)
    s.reset()
    for (let i = 0; i < 89; i++) s.sample(8)
    expect(s.level()).toBe(0)
  })

  it('ignores the long frame after a hidden tab', () => {
    const s = createQualityScaler(4)
    for (let i = 0; i < 89; i++) s.sample(10)
    s.sample(5000)
    s.sample(10)
    expect(s.level()).toBe(0)
  })
})

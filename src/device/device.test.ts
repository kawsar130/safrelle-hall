import { renderHook } from '@testing-library/react'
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

  it('lists quality levels per tier', () => {
    expect(qualityLevels('high')[0]).toEqual({ pixelRatio: 2, transmission: true })
    expect(qualityLevels('low')).toEqual([
      { pixelRatio: 1.5, transmission: false },
      { pixelRatio: 1, transmission: false },
    ])
  })

  it('steps quality down on slow frames and never back up', () => {
    const s = createQualityScaler(4)
    for (let i = 0; i < 90; i++) s.sample(30)
    expect(s.level()).toBe(1)
    for (let i = 0; i < 900; i++) s.sample(8)
    expect(s.level()).toBe(1)
    for (let i = 0; i < 900; i++) s.sample(40)
    expect(s.level()).toBe(3)
  })

  it('ignores the long frame after a hidden tab', () => {
    const s = createQualityScaler(4)
    for (let i = 0; i < 89; i++) s.sample(10)
    s.sample(5000)
    s.sample(10)
    expect(s.level()).toBe(0)
  })
})

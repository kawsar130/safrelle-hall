import { describe, expect, it } from 'vitest'
import { cameraDistanceForFill } from './framing'
import { buildStudioRig } from './studio'
import { parseTestMode } from './testMode'

describe('inspection stage', () => {
  it('frames a 275 mm bottle at 60% of a 30° view', () =>
    expect(cameraDistanceForFill(0.275, 30, 0.6)).toBeCloseTo(0.855, 3))
  it('builds the three studio lights', () => {
    const rig = buildStudioRig()
    expect(['key', 'rim', 'fill'].map((n) => !!rig.getObjectByName(n))).toEqual([true, true, true])
  })
  it('reads test options from the URL', () => {
    expect(parseTestMode('?test=1&variant=late-harvest&tone=neutral&quality=2')).toEqual({
      enabled: true,
      variant: 'late-harvest',
      tone: 'neutral',
      quality: 2,
    })
    expect(parseTestMode('?tone=sepia')).toEqual({ enabled: false, tone: 'agx' })
  })
})

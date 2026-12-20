import { describe, expect, it } from 'vitest'
import { PALETTE, stageBackgroundCss } from './theme'

describe('theme', () => {
  it('writes the stage gradient as CSS: category colour in the centre, Charcoal from 75%', () =>
    expect(stageBackgroundCss('Olive oil and vinegar')).toBe(
      `radial-gradient(circle at 50% 45%, ${PALETTE.oliveBand}, ${PALETTE.charcoal} 75%)`,
    ))
})

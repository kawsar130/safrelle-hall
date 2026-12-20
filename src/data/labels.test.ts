import { describe, expect, it } from 'vitest'
import { getHeroProduct } from './catalog'
import { labelUrl } from './labels'

describe('labels', () => {
  it('resolves a label for every hero variant', () =>
    getHeroProduct().variants.forEach((v) => expect(labelUrl(v.label)).toBeTruthy()))

  it('returns undefined for a missing label', () => expect(labelUrl('missing.svg')).toBeUndefined())
})

import { describe, expect, it } from 'vitest'
import { labelTextureUrls, modelUrl, paperNormalUrl } from './assets'
import { getHeroProduct } from './catalog'

describe('built assets', () => {
  it('finds the model of the hero product', () => expect(modelUrl(getHeroProduct().shape)).toBeTruthy())
  it('finds both textures of every hero label', () =>
    getHeroProduct().variants.forEach((v) => {
      const urls = labelTextureUrls(v.label)
      expect([!!urls.color, !!urls.orm]).toEqual([true, true])
    }))
  it('finds the paper grain', () => expect(paperNormalUrl()).toContain('paper.normal'))
  it('gives nothing for an unknown label or shape', () => {
    expect(labelTextureUrls('missing.svg')).toEqual({})
    expect(modelUrl('teapot' as never)).toBeUndefined()
  })
})

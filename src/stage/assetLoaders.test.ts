import type * as THREE from 'three'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createAssetLoaders } from './assetLoaders'

// The real texture loader needs a GPU and workers; this one only records what is asked of it.
const ktx2 = vi.hoisted(() => ({
  loads: [] as { resolve(): void; reject(error: Error): void }[],
  dispose: vi.fn(),
}))
vi.mock('three/addons/loaders/KTX2Loader.js', () => ({
  KTX2Loader: class {
    detectSupport() {
      return this
    }
    loadAsync() {
      return new Promise<void>((resolve, reject) => ktx2.loads.push({ resolve: () => resolve(), reject }))
    }
    dispose = ktx2.dispose
  },
}))

const settle = () => new Promise((r) => setTimeout(r, 0))
const create = () => createAssetLoaders({} as THREE.WebGLRenderer)

describe('the loaders of the built assets', () => {
  beforeEach(() => {
    ktx2.loads.length = 0
    ktx2.dispose.mockClear()
  })
  it('disposes the texture loader when nothing is loading', async () => {
    create().dispose()
    await settle()
    expect(ktx2.dispose).toHaveBeenCalledTimes(1)
  })
  it('disposes it only after the textures under way have arrived or failed', async () => {
    // Disposed earlier, it would start new workers for these textures and never end them.
    const loaders = create()
    const first = loaders.loadKtx2('a.ktx2')
    const second = loaders.loadKtx2('b.ktx2')
    const failure = second.catch((error: Error) => error.message)
    loaders.dispose()
    await settle()
    expect(ktx2.dispose).not.toHaveBeenCalled()
    ktx2.loads[0].resolve()
    await first
    await settle()
    expect(ktx2.dispose).not.toHaveBeenCalled()
    ktx2.loads[1].reject(new Error('404'))
    expect(await failure).toBe('404')
    await settle()
    expect(ktx2.dispose).toHaveBeenCalledTimes(1)
  })
})

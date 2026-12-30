import type * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'

export type AssetLoaders = {
  loadModel(url: string): Promise<THREE.Group>
  loadKtx2(url: string): Promise<THREE.CompressedTexture>
  dispose(): void
}

/**
 * The loaders of the built assets, one set per stage. The texture loader finds its decoder files by
 * itself, inside the `three` package, and picks the compressed format that this renderer's GPU reads.
 */
export function createAssetLoaders(renderer: THREE.WebGLRenderer): AssetLoaders {
  const ktx2 = new KTX2Loader().detectSupport(renderer)
  const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const textureLoads = new Set<Promise<unknown>>()
  return {
    loadModel: async (url) => (await gltf.loadAsync(url)).scene,
    loadKtx2(url) {
      const load = ktx2.loadAsync(url)
      textureLoads.add(load)
      const forget = () => void textureLoads.delete(load)
      load.then(forget, forget)
      return load
    },
    // A file that reaches the texture loader after `dispose` starts new workers that nothing ends, so
    // the loader is disposed once the loads under way have settled. The stage frees what arrives.
    dispose: () => void Promise.allSettled(textureLoads).then(() => ktx2.dispose()),
  }
}

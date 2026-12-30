import type * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'

// tsconfig.app.json only loads Vite's types, so declare the one Node global this file uses.
declare const process: { getBuiltinModule(name: 'node:fs'): { readFileSync(path: string): Uint8Array } }

/** The committed bottle model, read by the loader the app uses, for tests. The file holds no textures. */
export async function loadBottleModel(): Promise<THREE.Group> {
  const file = process.getBuiltinModule('node:fs').readFileSync('src/assets/models/bottle-oil-square.glb')
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(new Uint8Array(file).buffer, '')
  return gltf.scene
}

import type * as THREE from 'three'
import type { Stage } from './stage/createStage'

// Set by createStage in development and test mode, for devtools and browser tests.
declare global {
  interface Window {
    scene?: THREE.Scene
    __THREE_CAMERA__?: THREE.Camera
    __renderer__?: THREE.WebGLRenderer
    __stage?: Stage
  }
}

export {}

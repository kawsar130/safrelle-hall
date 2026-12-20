import * as THREE from 'three'

type Panel = { name: string; colour: string; intensity: number; width: number; height: number; at: [number, number, number] }

// Unlit panels around the origin. Their reflections are the studio lights.
const PANELS: Panel[] = [
  // Warm (3000 K) soft key, upper left. Tall, so the vertical glass edges catch it too.
  { name: 'key', colour: '#FFB46B', intensity: 3, width: 1.6, height: 3, at: [-1.8, 1, 2] },
  // Cool-neutral thin strip behind, to the right, to outline the glass edge.
  { name: 'rim', colour: '#E8F0FF', intensity: 2, width: 0.5, height: 4, at: [1.6, 0.4, -2] },
  // Low white fill from the front.
  { name: 'fill', colour: '#FFFFFF', intensity: 0.3, width: 4, height: 3, at: [0, 0.3, 2.6] },
]

/** The studio as a scene of three glowing panels, for baking into an environment map. */
export function buildStudioRig(): THREE.Scene {
  const rig = new THREE.Scene()
  rig.name = 'studio-rig'
  for (const p of PANELS) {
    const material = new THREE.MeshBasicMaterial({
      color: new THREE.Color(p.colour).multiplyScalar(p.intensity),
      side: THREE.DoubleSide,
      toneMapped: false,
    })
    material.name = p.name
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(p.width, p.height), material)
    panel.name = p.name
    panel.position.set(...p.at)
    panel.lookAt(0, 0, 0)
    rig.add(panel)
  }
  return rig
}

/** Bakes the studio rig into a prefiltered environment map. Disposing the texture frees its render target. */
export function createStudioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer)
  const rig = buildStudioRig()
  const target = pmrem.fromScene(rig, 0.04)
  pmrem.dispose()
  rig.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return
    object.geometry.dispose()
    ;(object.material as THREE.Material).dispose()
  })
  const texture = target.texture
  texture.name = 'studio-environment'
  texture.addEventListener('dispose', () => target.dispose())
  return texture
}

/** A soft round shadow on the floor: black at 50% in the centre, clear at the edge. */
export function createContactShadow(radiusM: number): THREE.Mesh {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  gradient.addColorStop(0, 'rgba(0, 0, 0, 0.5)')
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, size, size)

  const texture = new THREE.CanvasTexture(canvas)
  texture.name = 'contact-shadow'
  texture.colorSpace = THREE.SRGBColorSpace
  const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false })
  material.name = 'contact-shadow'
  const geometry = new THREE.CircleGeometry(radiusM, 64)
  geometry.rotateX(-Math.PI / 2)
  const shadow = new THREE.Mesh(geometry, material)
  shadow.name = 'contact-shadow'
  shadow.position.y = 0.0005
  return shadow
}

import * as THREE from 'three'

// Two more draws of the real bottle's glass, for what its own material cannot do: a skin that darkens its curved
// parts where they turn away from the eye, and a pass that lays down the plain glass's depth before it is drawn.

// The edge skin: real glass darkens where the eye looks along more of it, at its sides, round its neck and over
// its shoulders, and the clear glass alone does not, so it read flat. A matcap is looked up by the surface's
// normal as the eye sees it, so it works at every turn without a shader. Found by looking.
const EDGE_FROM = 0.4 // of the way to the rim: 0 faces the eye, 1 is seen edge on
const EDGE_POWER = 2 // keeps a side face seen at an angle only partly darkened
// What the glass is multiplied by at the very rim, on the left and on the right (sRGB). Lighter on the right, so
// that the cool line of the rim light stays bright.
const EDGE_LEFT = [95, 150, 90]
const EDGE_RIGHT = [175, 195, 150]
const EDGE_TEXELS = 64 // a smooth gradient, which this many texels hold

// The skin rises from nothing where a face ends to full this far round its corner, comes back up into the dome
// above the faces over this height, and in from the heel to the faces' foot, so that nothing darkened ends in a
// line. It leaves the bottom of the heel alone: the thick glass there shows a bright rim.
const SKIN_CORNER_M = 0.0026
const SKIN_DOME_M = 0.03
const SKIN_HEEL_M = 0.0015 // up to here the skin is off

/**
 * The glass's curved triangles alone, sharing its points and normals, with the skin's strength at each point as
 * the alpha of its colour. A flat face seen at an angle looks like an edge to the matcap, so with the skin on
 * it, a face turned away darkened into a solid block.
 */
function curvedParts(glass: THREE.BufferGeometry): THREE.BufferGeometry {
  const position = glass.getAttribute('position')
  const normal = glass.getAttribute('normal')
  const index = glass.index
  if (!normal || !index) return new THREE.BufferGeometry()
  const corners = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
  const point = new THREE.Vector3()
  // Where the upright flat faces are: their foot, their top, and how far from a face's middle they reach.
  const faces = { foot: Infinity, top: -Infinity, half: 0 }
  const kept: number[] = []
  for (let first = 0; first < index.count; first += 3) {
    corners.forEach((n, k) => n.fromBufferAttribute(normal, index.getX(first + k)).normalize())
    const [a, b, c] = corners
    if (a.dot(b) > 0.9999 && a.dot(c) > 0.9999 && b.dot(c) > 0.9999) {
      if (Math.abs(a.y) > 0.01) continue
      for (let k = 0; k < 3; k++) {
        point.fromBufferAttribute(position, index.getX(first + k))
        faces.foot = Math.min(faces.foot, point.y)
        faces.top = Math.max(faces.top, point.y)
        faces.half = Math.max(faces.half, Math.min(Math.abs(point.x), Math.abs(point.z)))
      }
      continue
    }
    for (let k = 0; k < 3; k++) kept.push(index.getX(first + k))
  }
  const curved = new THREE.BufferGeometry()
  curved.setAttribute('position', position)
  curved.setAttribute('normal', normal)
  curved.setAttribute('color', skinStrength(position, faces))
  curved.setIndex(kept)
  return curved
}

/** White, with the skin's strength at each point as alpha; full everywhere when there are no flat faces. */
function skinStrength(
  position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
  faces: { foot: number; top: number; half: number },
): THREE.Float32BufferAttribute {
  const { smoothstep, lerp } = THREE.MathUtils
  const colours = new Float32Array(position.count * 4).fill(1)
  if (faces.half > 0)
    for (let i = 0; i < position.count; i++) {
      const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)]
      const along = Math.min(Math.abs(x), Math.abs(z)) // how far round from a face's middle
      const corner = smoothstep(along, faces.half, faces.half + SKIN_CORNER_M)
      const body = lerp(corner, 1, smoothstep(y, faces.top, faces.top + SKIN_DOME_M))
      colours[4 * i + 3] = body * smoothstep(y, SKIN_HEEL_M, faces.foot)
    }
  return new THREE.Float32BufferAttribute(colours, 4)
}

/** A skin over the glass's curved parts that darkens where they turn away. Its matcap is the caller's to free. */
export function createGlassEdge(glass: THREE.BufferGeometry): THREE.Mesh {
  const data = new Uint8Array(EDGE_TEXELS * EDGE_TEXELS * 4)
  for (let y = 0; y < EDGE_TEXELS; y++)
    for (let x = 0; x < EDGE_TEXELS; x++) {
      const [u, v] = [(x + 0.5) / EDGE_TEXELS - 0.5, (y + 0.5) / EDGE_TEXELS - 0.5]
      // A matcap's picture of the sphere is a circle of radius 0.495.
      const out = THREE.MathUtils.clamp((Math.hypot(u, v) / 0.495 - EDGE_FROM) / (1 - EDGE_FROM), 0, 1)
      const dark = out ** EDGE_POWER
      const toRight = THREE.MathUtils.smoothstep(u, -0.2, 0.2)
      const at = 4 * (y * EDGE_TEXELS + x)
      for (let c = 0; c < 3; c++) {
        const rim = THREE.MathUtils.lerp(EDGE_LEFT[c], EDGE_RIGHT[c], toRight)
        data[at + c] = Math.round(255 + (rim - 255) * dark)
      }
      data[at + 3] = 255
    }
  const matcap = new THREE.DataTexture(data, EDGE_TEXELS, EDGE_TEXELS)
  matcap.name = 'glass-edge'
  matcap.colorSpace = THREE.SRGBColorSpace
  matcap.magFilter = THREE.LinearFilter
  matcap.minFilter = THREE.LinearFilter
  // The pixels are needed only until the GPU has them. A lost context takes the whole stage down, so nothing
  // uploads them a second time.
  matcap.onUpdate = () => {
    matcap.image.data = null
  }
  matcap.needsUpdate = true
  const material = new THREE.MeshMatcapMaterial({
    matcap,
    vertexColors: true,
    transparent: true,
    blending: THREE.MultiplyBlending,
    premultipliedAlpha: true, // three multiplies only with premultiplied colours
    depthWrite: false,
    toneMapped: false,
  })
  material.name = 'glass-edge'
  const edge = new THREE.Mesh(curvedParts(glass), material)
  edge.name = 'glass-edge'
  edge.renderOrder = 1 // after the plain glass; the clear glass is drawn before every see-through thing anyway
  return edge
}

/**
 * Writes the nearest depth of the plain glass before it is drawn, sharing its geometry. The plain glass is one
 * see-through mesh with nothing sorted inside it, so a far wall could be drawn first and show through the near
 * one as stray bright dots. The clear glass is solid to the depth test and needs none of this.
 */
export function createGlassDepth(glass: THREE.BufferGeometry): THREE.Mesh {
  const material = new THREE.MeshBasicMaterial({ colorWrite: false })
  material.name = 'glass-depth'
  const depth = new THREE.Mesh(glass, material)
  depth.name = 'glass-depth'
  depth.renderOrder = 10 // after the floor, the oil and the cap, so that none of them is hidden by it
  return depth
}

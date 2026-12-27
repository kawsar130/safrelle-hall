import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { loadBottleModel } from '../test/loadModel'
import { bottleDimensions, createCapGeometry, createGlassGeometry } from './bottleGeometry'
import {
  cameraDistanceForBottle,
  cameraDistanceForFill,
  cameraPose,
  clientToWorld,
  closerLabelFill,
  flightPoint,
  frameCenterX,
  projectBounds,
} from './framing'
import { lightOnFace, luminance } from '../test/lightBalance'
import {
  buildLabelRig,
  buildStudioRig,
  contactShadowAlpha,
  createContactShadow,
  createStudioLights,
  baseArcAt,
  floorShadowAt,
  KEY_WARM,
  LABEL_PANELS,
  lightFloor,
  PANELS,
  RIM_COOL,
} from './studio'
import { parseTestMode } from './testMode'

// Faces of the bottle by where they point, as the camera sees them: +x its right, +z toward it.
const FACES = {
  front: [0, 0, 1],
  'front-left': [-Math.SQRT1_2, 0, Math.SQRT1_2],
  left: [-1, 0, 0],
  right: [1, 0, 0],
} as const
/** The warm upper-left sources: the key panel, and a direct key light if there is one. */
const KEY_SIDE = ['key', 'key-light']
const total = (shares: Record<string, number>, names = Object.keys(shares)) =>
  names.reduce((sum, name) => sum + (shares[name] ?? 0), 0)
const panelNamed = (name: string) => PANELS.find((p) => p.name === name)!

/** A studio panel's brightness (0–1) at `u` of its width and `v` of its height; 1 when it has no shade. */
function panelBrightness(rig: THREE.Scene, name: string, u: number, v = 0.5): number {
  const panel = rig.getObjectByName(name) as THREE.Mesh
  const map = (panel.material as THREE.MeshBasicMaterial).map as THREE.DataTexture | null
  if (!map) return 1
  expect(map.name).not.toBe('')
  const { data, width, height } = map.image
  const column = Math.min(width - 1, Math.floor(u * width))
  const row = Math.min(height - 1, Math.floor(v * height))
  return data![4 * (row * width + column)] / 255
}

/** The light's share of the colour, and the shadow's, at a floor point in metres: x right, z toward the visitor. */
function floorOf(shadow: THREE.Mesh) {
  const { data, width } = ((shadow.material as THREE.MeshBasicMaterial).map as THREE.DataTexture).image
  const radius = (shadow.geometry as THREE.CircleGeometry).parameters.radius
  return (x: number, z: number) => {
    const column = Math.floor(((x / radius + 1) / 2) * width)
    const row = Math.floor(((-z / radius + 1) / 2) * width)
    const i = 4 * (row * width + column)
    return { light: (data![i] / 255) * (data![i + 3] / 255), shadow: data![i + 3] / 255 }
  }
}

describe('inspection stage', () => {
  it('frames a 275 mm bottle at 60% of a 30° view', () =>
    expect(cameraDistanceForFill(0.275, 30, 0.6)).toBeCloseTo(0.855, 3))
  it('builds the three studio lights', () => {
    const rig = buildStudioRig()
    expect(['key', 'rim', 'fill'].map((n) => !!rig.getObjectByName(n))).toEqual([true, true, true])
  })
  it('fades the rim strip to dark at its long edges, so it is not mirrored as a hard sheet', () => {
    const rig = buildStudioRig()
    expect(panelBrightness(rig, 'rim', 0.5)).toBe(1)
    expect(panelBrightness(rig, 'rim', 0)).toBeLessThan(0.1)
    expect(panelBrightness(rig, 'rim', 1)).toBeLessThan(0.1)
  })
  it('fades the key in from its lower end, which a face turned toward it would mirror as a gold sheet', () => {
    const rig = buildStudioRig()
    // The strip is 4.2 m long, its lower end forward and at eye level. The middle of its width:
    const along = (share: number) => panelBrightness(rig, 'key', 0.5, share)
    expect(along(0)).toBeLessThan(0.05)
    expect(along(0.13)).toBeLessThan(0.6)
    expect([along(0.3), along(0.6), along(1)]).toEqual([1, 1, 1])
  })
  it('lights the fill far to the sides, high up and along one narrow strip beside the camera line', () => {
    const rig = buildStudioRig()
    // Eye level: the fill hangs 0.3 m up on a panel 6 m high. It is 10 m wide, 2.6 m behind the camera's place.
    const level = 0.5 - 0.3 / 6
    // Degrees from straight behind the camera, to the visitor's right. The panel faces the bottle, so
    // its own right is the visitor's left.
    const at = (degrees: number) => 0.5 - (2.6 * Math.tan((degrees * Math.PI) / 180)) / 10
    const brightness = (degrees: number) => panelBrightness(rig, 'fill', at(degrees), level)
    // A face turned by up to 20°, as the idle sway turns it, mirrors up to 40° either way.
    expect([brightness(20), brightness(-20), brightness(40), brightness(-40)]).toEqual([0, 0, 0, 0])
    expect([brightness(52), brightness(-52)]).toEqual([1, 1])
    // Straight behind the camera only the narrow strip's edge is lit.
    expect(brightness(0)).toBeLessThan(0.3)
    // High up it is lit right across: an upright face never mirrors that, the shoulder does.
    expect(panelBrightness(rig, 'fill', at(0), 0.5 + (1.6 - 0.3) / 6)).toBe(1)
  })
  it('gives the high part of the fill a crisp lower edge and fades it upward, so the shoulder shows one highlight', () => {
    const rig = buildStudioRig()
    // 1 m off the camera line, clear of the narrow strip beside it and of the sides.
    const high = (y: number) => panelBrightness(rig, 'fill', 0.4, 0.5 + (y - 0.3) / 6)
    expect(high(0.9)).toBeLessThan(0.05)
    expect(high(1.15)).toBe(1)
    expect(high(2.6)).toBeGreaterThan(0.3)
    expect(high(2.6)).toBeLessThan(0.45)
  })
  it('darkens the sides of the fill at the height the neck mirrors, so it shows no closed tube', () => {
    const rig = buildStudioRig()
    // 52° either side of straight behind the camera, where the sides are full (see above).
    const side = (y: number) => [-1, 1].map((s) => panelBrightness(rig, 'fill', 0.5 - s * 0.33, 0.5 + (y - 0.3) / 6))
    expect(side(0.5)).toEqual([0, 0])
    expect(side(0)).toEqual([1, 1])
    expect(side(-0.3)).toEqual([1, 1])
  })
  it('shades the flat faces from the upper left with a soft strip just left of the camera', () => {
    const rig = buildStudioRig()
    // Metres right of the camera line and above the bottle's base, on the panel behind the camera.
    const brightness = (x: number, y: number) => panelBrightness(rig, 'fill', 0.5 - x / 10, 0.5 + (y - 0.3) / 6)
    const top = brightness(-0.09, 0.3)
    expect(top).toBeGreaterThan(0.6)
    expect(brightness(-0.09, -0.4)).toBeLessThan(top / 2)
    expect(brightness(0.08, 0.3)).toBeLessThan(0.05)
  })
  it('hangs the high box above what the flat faces mirror, so they stay clear of it', () => {
    const rig = buildStudioRig()
    const high = rig.getObjectByName('high') as THREE.Mesh
    expect(high).toBeDefined()
    rig.updateMatrixWorld(true)
    const lowest = new THREE.Box3().setFromObject(high).min.y
    // The flat faces, seen from a little above the bottle's middle, mirror nothing above about 4°.
    const degrees = (Math.atan2(lowest, Math.hypot(high.position.x, high.position.z)) * 180) / Math.PI
    expect(degrees).toBeGreaterThan(8)
  })
  it("adds one small patch low in front to the label's own studio, which the glass never mirrors", () => {
    const studio = buildStudioRig()
    const label = buildLabelRig()
    const names = (rig: THREE.Scene) => rig.children.map((c) => c.name)
    expect(names(label)).toEqual([...names(studio), 'label-fill'])
    label.updateMatrixWorld(true)
    const patch = label.getObjectByName('label-fill') as THREE.Mesh
    const position = patch.geometry.getAttribute('position')
    const points = Array.from({ length: position.count }, (_, i) =>
      new THREE.Vector3().fromBufferAttribute(position, i).applyMatrix4(patch.matrixWorld),
    )
    const degrees = (angle: number) => (angle * 180) / Math.PI
    const right = points.map((v) => degrees(Math.atan2(v.x, v.z)))
    const up = points.map((v) => degrees(Math.atan2(v.y, Math.hypot(v.x, v.z))))
    // Low in front: what the lower frame mirrors in the closer view, and no face mirrors at rest.
    expect(Math.max(...up)).toBeLessThan(-4)
    expect(Math.min(...up)).toBeLessThan(-9)
    expect(Math.abs(Math.min(...right) + Math.max(...right))).toBeLessThan(1)
  })
  // The most light the label's own patches may add to a face turned toward the visitor, as a share of what the
  // studio's panels give it. Without a limit, a strong patch would light the label apart from the bottle.
  const LABEL_LIGHT_SHARE = 0.05
  it('gives the label every studio panel, unchanged, and only a little light of its own', () => {
    const studio = buildStudioRig()
    const label = buildLabelRig()
    /** What a panel puts into the environment map: where it is, how large, how bright, and how it is drawn. */
    const drawn = (mesh: THREE.Mesh) => {
      const { color, map, blending, transparent, side } = mesh.material as THREE.MeshBasicMaterial
      const { width, height } = (mesh.geometry as THREE.PlaneGeometry).parameters
      const shade = map && (map as THREE.DataTexture).image.data
      const [position, turned] = [mesh.position.toArray(), mesh.quaternion.toArray()]
      return { position, turned, width, height, colour: color.toArray(), shade, blending, transparent, side }
    }
    for (const panel of studio.children as THREE.Mesh[])
      expect(drawn(label.getObjectByName(panel.name) as THREE.Mesh), panel.name).toEqual(drawn(panel))
    // The studio's panels, then the label's patches, and nothing else.
    const names = (rig: THREE.Scene) => rig.children.map((c) => c.name)
    expect(names(label)).toEqual([...names(studio), ...LABEL_PANELS.map((p) => p.name)])
    const noLights = new THREE.Group()
    for (const turn of [0, 20]) {
      const normal = [Math.sin((turn * Math.PI) / 180), 0, Math.cos((turn * Math.PI) / 180)] as const
      const added = total(lightOnFace(normal, LABEL_PANELS, noLights))
      expect(added / total(lightOnFace(normal, PANELS, noLights)), `turned ${turn}°`).toBeLessThan(LABEL_LIGHT_SHARE)
    }
  })
  it('has a low bounce behind and below, which the heel of the base mirrors', () => {
    const floor = buildStudioRig().getObjectByName('floor') as THREE.Mesh
    expect(floor).toBeDefined()
    expect(floor.position.y).toBeLessThan(-1)
    // Behind, so that it adds no light to the faces and the label turned to the visitor.
    expect(floor.position.z).toBeLessThan(0)
  })
  it('lets the bounce reach up behind, faintly, so the underside of the cap is not a black hole', () => {
    const rig = buildStudioRig()
    expect(panelBrightness(rig, 'floor', 0.25, 0.25)).toBe(1)
    const high = panelBrightness(rig, 'floor', 0.5, 0.75)
    expect(high).toBeGreaterThan(0.03)
    expect(high).toBeLessThan(0.15)
  })
  it("leaves a dark slot down the bounce's middle, so that the flat heel draws no line under the base", () => {
    const rig = buildStudioRig()
    // The middle of the panel, which the flat front of the heel mirrors, against its full side.
    expect(panelBrightness(rig, 'floor', 0.5, 0.25)).toBeLessThan(0.05)
    expect(panelBrightness(rig, 'floor', 0.75, 0.25)).toBe(1)
  })
  it('backs the studio with the cool rim only: a direct key drew a lone white pixel on the shoulder', () => {
    const lights = createStudioLights()
    expect(lights.children.map((light) => light.name)).toEqual(['rim-light'])
  })
  describe('the lighting design (docs/scene/lighting.md)', () => {
    it('has a warm key upper left of the bottle, as the camera sees it', () => {
      const sources = [...PANELS.map((p) => ({ name: p.name, colour: p.colour, at: p.at }))]
      for (const light of createStudioLights().children as THREE.DirectionalLight[])
        sources.push({
          name: light.name,
          colour: `#${light.color.getHexString().toUpperCase()}`,
          at: light.position.toArray(),
        })
      const keys = sources.filter((source) => KEY_SIDE.includes(source.name))
      expect(keys.map((key) => key.name)).toContain('key')
      for (const key of keys) {
        expect(key.colour, key.name).toBe(KEY_WARM)
        expect(key.at[0], key.name).toBeLessThan(0)
        expect(key.at[1], key.name).toBeGreaterThan(0)
      }
    })
    it("keeps the key warm: about 3400 K, the owner's choice, redder than green and green than blue", () => {
      expect(KEY_WARM).toBe('#FFC184')
      const [red, green, blue] = [1, 3, 5].map((at) => parseInt(KEY_WARM.slice(at, at + 2), 16))
      expect(red).toBeGreaterThan(green)
      expect(green).toBeGreaterThan(blue)
      const rim = PANELS.find((panel) => panel.name === 'rim')!.colour
      expect(parseInt(rim.slice(5, 7), 16), 'the rim is cool').toBeGreaterThanOrEqual(parseInt(rim.slice(1, 3), 16))
    })
    it.each(['front', 'front-left'] as const)(
      'lights the %s face more from the warm key than from any other source but the fill',
      (face) => {
        const shares = lightOnFace(FACES[face])
        const key = total(shares, KEY_SIDE)
        for (const [name, light] of Object.entries(shares))
          if (name !== 'fill' && !KEY_SIDE.includes(name)) expect(light, name).toBeLessThan(key)
      },
    )
    it('gives the left of the bottle at least as much light as its right', () => {
      expect(total(lightOnFace(FACES.left))).toBeGreaterThanOrEqual(total(lightOnFace(FACES.right)))
    })
    it('keeps the rim cool and behind the bottle', () => {
      const rim = panelNamed('rim')
      expect(rim.colour).toBe(RIM_COOL)
      expect(rim.at[2]).toBeLessThan(0)
      const direct = createStudioLights().getObjectByName('rim-light') as THREE.DirectionalLight
      expect(`#${direct.color.getHexString().toUpperCase()}`).toBe(RIM_COOL)
      expect(direct.position.z).toBeLessThan(0)
    })
    it('keeps the fill low: per unit of area it is the weakest light', () => {
      const radiance = (p: (typeof PANELS)[number]) => luminance(p.colour) * p.intensity
      for (const p of PANELS)
        if (p.name !== 'fill') expect(radiance(panelNamed('fill')), p.name).toBeLessThan(radiance(p))
    })
  })
  describe('the contact shadow', () => {
    // Shares of its radius, which is twice the bottle's footprint: the heel's edge is at about 0.36.
    it('has a darker core right under the heel, within the soft oval that fades to nothing at its edge', () => {
      const [heel, beside, edge] = [contactShadowAlpha(0.36), contactShadowAlpha(0.6), contactShadowAlpha(1)]
      expect(heel - beside).toBeGreaterThan(0.3)
      expect(edge).toBe(0)
      let last = contactShadowAlpha(0)
      for (let share = 0.05; share <= 1; share += 0.05) {
        expect(contactShadowAlpha(share)).toBeLessThanOrEqual(last)
        last = contactShadowAlpha(share)
      }
    })
  })
  it('reads test options from the URL', () => {
    expect(parseTestMode('?test=1&variant=late-harvest&tone=neutral&quality=2')).toEqual({
      enabled: true,
      variant: 'late-harvest',
      tone: 'neutral',
      quality: 2,
    })
    expect(parseTestMode('?tone=sepia')).toEqual({ enabled: false, tone: 'neutral' })
    expect(parseTestMode('?tone=agx').tone).toBe('agx')
  })
  it('reads a fixed yaw for test mode', () => {
    expect(parseTestMode('?test=1&yaw=90').yawDeg).toBe(90)
    expect(parseTestMode('?test=1&yaw=-45.5').yawDeg).toBe(-45.5)
    expect(parseTestMode('?test=1&yaw=abc').yawDeg).toBeUndefined()
  })
  it('reads the stats option with or without test mode', () => {
    expect(parseTestMode('?stats=1').stats).toBe(true)
    expect(parseTestMode('?test=1&stats=1')).toMatchObject({ enabled: true, stats: true })
    expect(parseTestMode('?stats=yes').stats).toBeUndefined()
  })
  it('reads the option for the stand-in bottle', () => {
    expect(parseTestMode('?model=standin').model).toBe('standin')
    expect(parseTestMode('?model=other').model).toBeUndefined()
  })
  it('finds the world point under a screen position', () => {
    const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 10)
    camera.position.set(0, 0.1375, 0.855)
    camera.lookAt(0, 0.1375, 0)
    camera.updateMatrixWorld()
    const rect = { left: 0, top: 0, width: 1000, height: 1000 }
    const mid = clientToWorld(camera, rect, 500, 500)
    expect(mid.x).toBeCloseTo(0, 5)
    expect(mid.y).toBeCloseTo(0.1375, 5)
    expect(mid.z).toBeCloseTo(0, 5)
    expect(clientToWorld(camera, rect, 500, 0).y).toBeCloseTo(0.1375 + 0.855 * Math.tan(Math.PI / 12), 4)
  })
  it('projects the bottle box to screen pixels', () => {
    const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 10)
    camera.position.set(0, 0.1375, cameraDistanceForFill(0.275, 30, 0.6))
    camera.lookAt(0, 0.1375, 0)
    camera.updateMatrixWorld()
    const box = new THREE.Box3(new THREE.Vector3(-0.029, 0, -0.029), new THREE.Vector3(0.029, 0.275, 0.029))
    const b = projectBounds(box, camera, { left: 0, top: 0, width: 1000, height: 1000 })
    expect((b.left + b.right) / 2).toBeCloseTo(500, 0)
    expect(b.bottom - b.top).toBeGreaterThan(590)
    expect(b.bottom - b.top).toBeLessThan(630)
  })
  it('centres the bottle in the space the panel leaves free', () => {
    expect(frameCenterX(1440, 444)).toBeCloseTo(0.654, 3)
    expect(frameCenterX(375, 0)).toBe(0.5)
    expect(frameCenterX(500, 444)).toBe(0.85)
  })
  it('frames the bottle as drawn at the asked share of the height, the real one and the stand-in', async () => {
    const dims = bottleDimensions({ height: 275, width: 58, depth: 58 })
    const standin = new THREE.Group().add(
      new THREE.Mesh(createGlassGeometry(dims)),
      new THREE.Mesh(createCapGeometry(dims)),
    )
    const bottles = { real: await loadBottleModel(), standin }
    // Side by side and stacked, the shares the layout asks for.
    for (const [fill, aspect] of [
      [0.62, 1.6],
      [0.84, 0.8],
    ]) {
      const pose = cameraPose(dims, 30, fill, 0.74, aspect, 0)
      const camera = new THREE.PerspectiveCamera(30, aspect, 0.01, 10)
      camera.position.set(0, pose.y, pose.z)
      camera.lookAt(0, pose.y, 0)
      camera.updateMatrixWorld()
      for (const [name, bottle] of Object.entries(bottles)) {
        bottle.updateMatrixWorld(true)
        let [low, high] = [Infinity, -Infinity]
        const point = new THREE.Vector3()
        bottle.traverse((o) => {
          const positions = (o as THREE.Mesh).geometry?.getAttribute('position')
          for (let i = 0; positions && i < positions.count; i++) {
            const { y } = point.fromBufferAttribute(positions, i).applyMatrix4(o.matrixWorld).project(camera)
            ;[low, high] = [Math.min(low, y), Math.max(high, y)]
          }
        })
        // Half a point of the height at most: the view is 2 high from -1 to 1.
        expect((high - low) / 2, `${name} at ${fill}`).toBeCloseTo(fill, 2)
      }
    }
  })
  it("lights the floor beside the foot with the oil's colour, away from the key, and only once lit", () => {
    const shadow = createContactShadow(0.082)
    const material = shadow.material as THREE.MeshBasicMaterial
    // Premultiplied: the colour adds light, and the alpha, the shadow alone, takes it away. So a black
    // colour leaves the plain shadow, and fading the material fades both.
    expect([material.premultipliedAlpha, material.color.getHex()]).toEqual([true, 0])
    const floor = floorOf(shadow)
    expect(floor(0.04, -0.004).light).toBeGreaterThan(0.1)
    expect(floor(-0.04, -0.004).light).toBe(0)
    expect(floor(0.04, -0.004).shadow).toBeCloseTo(floorShadowAt(0.04, -0.004, 0.082), 1)
    lightFloor(shadow, '#C9A227')
    const oil = new THREE.Color('#C9A227')
    // Light that has come through the oil: its own hue, brighter than it looks.
    expect(material.color.r).toBeGreaterThan(oil.r)
    expect(material.color.g / material.color.r).toBeCloseTo(oil.g / oil.r, 5)
  })
  it('casts a long, soft shadow away from the key, so that the floor reads as a surface', () => {
    // Well past the contact oval on the right, still shaded, and fading out; nothing there on the key's side.
    expect(floorShadowAt(0.12, 0.008, 0.082)).toBeGreaterThan(0.15)
    expect(floorShadowAt(0.17, 0.009, 0.082)).toBeLessThan(floorShadowAt(0.12, 0.008, 0.082))
    expect(floorShadowAt(0.2, 0.01, 0.082)).toBeCloseTo(0, 2)
    expect(floorShadowAt(-0.12, 0.008, 0.082)).toBe(0)
    // The floor's disk reaches as far as the shadow does.
    const disk = createContactShadow(0.082).geometry as THREE.CircleGeometry
    expect(disk.parameters.radius).toBeGreaterThanOrEqual(0.2)
  })
  it("throws a soft arc of the oil's light under the bottle, uneven along it, which the thick base shows", () => {
    // The crest of the light across the floor at x, and where it lies.
    const crest = (x: number) => {
      let best = { share: 0, z: 0 }
      for (let z = -0.04; z <= 0.04; z += 0.001) if (baseArcAt(x, z) > best.share) best = { share: baseArcAt(x, z), z }
      return best
    }
    // It bows toward the visitor at its ends, is brighter on the key's side, and fades out at its ends.
    expect(crest(0.02).z).toBeGreaterThan(crest(0).z + 0.003)
    expect(crest(-0.012).share).toBeGreaterThan(crest(0.012).share * 1.2)
    expect(crest(0.034).share).toBeLessThan(0.01)
    // Soft: no hard edge on either side, and a longer tail toward the visitor, up to the foot of the base.
    const { share, z } = crest(-0.006)
    for (let at = -0.04; at < 0.04; at += 0.002)
      expect(Math.abs(baseArcAt(-0.006, at + 0.002) - baseArcAt(-0.006, at))).toBeLessThan(0.25 * share)
    expect(baseArcAt(-0.006, z + 0.024)).toBeGreaterThan(2 * baseArcAt(-0.006, z - 0.024))
    // Its soft foot, which lifts the base's bottom edge, reaches further along it than the crest does.
    const along = (at: number) => baseArcAt(0.02, at) / baseArcAt(-0.006, at)
    expect(along(z + 0.024)).toBeGreaterThan(2 * along(z))
    // It ends at the heel's front edge (the footprint's half side is 31.5 mm): none spills onto the floor in front.
    expect(baseArcAt(-0.006, 0.0335)).toBeLessThan(0.01)
    // And it is on the floor's texture.
    const floor = floorOf(createContactShadow(0.082))
    expect(floor(-0.006, z).light).toBeGreaterThan(floor(-0.006, z - 0.025).light + 0.1)
  })
  it('lets go of the floor texture once the GPU has it', () => {
    const map = (createContactShadow(0.082).material as THREE.MeshBasicMaterial).map as THREE.DataTexture
    map.onUpdate!(map)
    expect(map.image.data).toBeNull()
  })
  it('lets the shadow fall away from the key, to the right, and lifts it at the left foot', () => {
    const floor = floorOf(createContactShadow(0.082))
    // Just outside the foot on each side, and further out.
    expect(floor(-0.036, 0).shadow).toBeLessThan(floor(0.036, 0).shadow - 0.1)
    expect(floor(-0.06, 0).shadow).toBeLessThan(floor(0.06, 0).shadow - 0.05)
    // The darkest is still under the heel.
    expect(floor(0, 0.022).shadow).toBeGreaterThan(floor(0.045, 0).shadow)
  })
  it('frames the label when zoomed', () => {
    const dims = { heightM: 0.275, labelCenterYM: 0.0891, labelHeightM: 0.1188, labelWidthM: 0.044, depthM: 0.058 }
    const far = cameraPose(dims, 30, 0.6, 0.74, 1.6, 0),
      near = cameraPose(dims, 30, 0.6, 0.74, 1.6, 1)
    expect(far.y).toBeCloseTo(0.1375, 6)
    expect(far.z).toBeCloseTo(cameraDistanceForBottle(0.275, 0.058, 30, 0.6), 6)
    expect(near.y).toBeCloseTo(0.0891, 6)
    expect(near.z).toBeCloseTo(0.029 + cameraDistanceForFill(0.1188, 30, 0.74), 6)
    // a tall narrow stage is limited by the label's width instead
    const narrow = cameraPose(dims, 30, 0.6, 0.74, 0.2, 1)
    expect(narrow.z).toBeGreaterThan(near.z)
    // a smaller closer fill, left by the inset for the top buttons, frames the label smaller
    expect(cameraPose(dims, 30, 0.6, 0.5, 1.6, 1).z).toBeCloseTo(0.029 + cameraDistanceForFill(0.1188, 30, 0.5), 6)
  })
  it('reads the zoom test option', () => {
    expect(parseTestMode('?test=1&zoom=1').zoom).toBe(true)
    expect(parseTestMode('?test=1').zoom).toBeUndefined()
  })
  it('keeps the closer label clear of the top buttons only where the stage has room', () => {
    expect(closerLabelFill(429, 68)).toBeCloseTo(293 / 429, 6)
    expect(closerLabelFill(217, 68)).toBe(0.74)
    expect(closerLabelFill(429, 0)).toBe(0.74)
    expect(closerLabelFill(0, 68)).toBeGreaterThan(0)
  })
  it('neither zooms nor pans when the closer view would not be closer', () => {
    const dims = { heightM: 0.275, labelCenterYM: 0.0891, labelHeightM: 0.1188, labelWidthM: 0.044, depthM: 0.058 }
    const far = cameraPose(dims, 30, 0.84, 0.05, 0.8, 0),
      near = cameraPose(dims, 30, 0.84, 0.05, 0.8, 1)
    expect(near.z).toBe(far.z)
    expect(near.y).toBe(far.y)
  })

  describe('where the add-to-cart flight ends on screen', () => {
    const phone = { width: 375, height: 812 }
    const badge = { left: 323, top: 0, width: 44, height: 44 }
    it('is the badge centre while the badge is over the visible stage', () => {
      expect(flightPoint(badge, { left: 0, top: 0, right: 375, bottom: 471 }, phone)).toEqual({ x: 345, y: 22 })
    })
    it('moves into the visible stage, 40 px from its edges, when the badge is above the screen', () => {
      const scrolled = { ...badge, top: -142 }
      const canvas = { left: 0, top: -136, right: 375, bottom: 335 }
      expect(flightPoint(scrolled, canvas, phone)).toEqual({ x: 335, y: 40 })
    })
    it('takes the middle of a visible part narrower than two margins', () => {
      const canvas = { left: 0, top: -400, right: 375, bottom: 30 }
      expect(flightPoint({ ...badge, top: -500 }, canvas, phone)).toEqual({ x: 335, y: 15 })
    })
    it('has no target for a hidden badge, no badge, or a stage wholly off screen', () => {
      const canvas = { left: 0, top: 0, right: 375, bottom: 471 }
      expect(flightPoint({ left: 0, top: 0, width: 0, height: 0 }, canvas, phone)).toBeUndefined()
      expect(flightPoint(null, canvas, phone)).toBeUndefined()
      expect(flightPoint(badge, { left: 0, top: -600, right: 375, bottom: -129 }, phone)).toBeUndefined()
    })
  })
})

import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import {
  cameraDistanceForFill,
  cameraPose,
  clientToWorld,
  closerLabelFill,
  flightPoint,
  frameCenterX,
  projectBounds,
} from './framing'
import { buildStudioRig } from './studio'
import { parseTestMode } from './testMode'

describe('inspection stage', () => {
  it('frames a 275 mm bottle at 60% of a 30° view', () =>
    expect(cameraDistanceForFill(0.275, 30, 0.6)).toBeCloseTo(0.855, 3))
  it('builds the three studio lights', () => {
    const rig = buildStudioRig()
    expect(['key', 'rim', 'fill'].map((n) => !!rig.getObjectByName(n))).toEqual([true, true, true])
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
  it('frames the label when zoomed', () => {
    const dims = { heightM: 0.275, labelCenterYM: 0.0891, labelHeightM: 0.1188, labelWidthM: 0.044, depthM: 0.058 }
    const far = cameraPose(dims, 30, 0.6, 0.74, 1.6, 0),
      near = cameraPose(dims, 30, 0.6, 0.74, 1.6, 1)
    expect(far.y).toBeCloseTo(0.1375, 6)
    expect(far.z).toBeCloseTo(cameraDistanceForFill(0.275, 30, 0.6), 6)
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

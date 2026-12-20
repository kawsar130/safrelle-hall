import { describe, expect, it } from 'vitest'
import { frozenClock } from './clock'
import { createLoop } from './loop'
import { createRotationModel } from './rotationModel'
import { stepSpring } from './spring'
import { createZoomModel } from './zoomModel'

const run = (m: ReturnType<typeof createRotationModel>, seconds: number) => {
  let out = m.update(0),
    ticks = 0
  for (let i = 0; i < seconds * 60; i++) {
    out = m.update(1 / 60)
    if (out.tick) ticks++
  }
  return { ...out, ticks }
}

describe('engine core', () => {
  it('ticks the loop with a clamped dt', () => {
    let t = 0
    const dts: number[] = []
    const loop = createLoop({ clock: { now: () => t }, update: (dt) => dts.push(dt), render() {} })
    loop.tick()
    t = 0.016
    loop.tick()
    t = 5
    loop.tick()
    expect(dts[1]).toBeCloseTo(0.016, 5)
    expect(dts[2]).toBe(0.1)
  })
  it('gives dt 0 on a frozen clock', () => {
    const dts: number[] = []
    const loop = createLoop({ clock: frozenClock(), update: (dt) => dts.push(dt), render() {} })
    loop.tick()
    loop.tick()
    expect(dts).toEqual([0, 0])
  })
  it('springs to the target with a small overshoot and settles', () => {
    let s = { x: 0, v: 0 },
      peak = 0
    for (let i = 0; i < 120; i++) {
      s = stepSpring(s, 1, 120, 14, 1 / 60)
      peak = Math.max(peak, s.x)
    }
    expect(peak).toBeGreaterThan(1)
    expect(peak).toBeLessThan(1.15)
    expect(s.x).toBeCloseTo(1, 2)
  })
  it('stays finite on a huge step and unchanged on a zero step', () => {
    expect(stepSpring({ x: 0, v: 0 }, 1, 120, 14, 0)).toEqual({ x: 0, v: 0 })
    const s = stepSpring({ x: 0, v: 0 }, 1, 120, 14, 1)
    expect(Math.abs(s.x - 1)).toBeLessThan(1)
  })
  it('follows a drag and holds the yaw after release', () => {
    const m = createRotationModel({ reducedMotion: false, idle: false })
    m.pointerDown(0, 0)
    m.pointerMove(100, 0)
    m.pointerUp()
    expect(run(m, 2).yaw).toBeCloseTo(0.8, 2)
  })
  it('limits pitch while held and returns it to level on release', () => {
    const m = createRotationModel({ reducedMotion: false, idle: false })
    m.pointerDown(0, 0)
    m.pointerMove(0, 100)
    expect(run(m, 2).pitch).toBeCloseTo(0.2, 2)
    m.pointerUp()
    expect(run(m, 2).pitch).toBeCloseTo(0, 2)
  })
  it('ticks once per 15 degrees of turn', () => {
    const m = createRotationModel({ reducedMotion: false, idle: false })
    m.pointerDown(0, 0)
    m.pointerMove(100, 0)
    m.pointerUp()
    expect(run(m, 2).ticks).toBeGreaterThanOrEqual(3)
    expect(run(m, 2).ticks).toBe(0)
  })
  it('turns by itself after 3 idle seconds, silently', () => {
    const m = createRotationModel({ reducedMotion: false, idle: true })
    expect(run(m, 2.5).yaw).toBeCloseTo(0, 6)
    const later = run(m, 2)
    expect(later.yaw).toBeGreaterThan(0.1)
    expect(later.ticks).toBe(0)
  })
  it('sways around its rest angle when idle, silently', () => {
    const m = createRotationModel({ reducedMotion: false, idle: true })
    run(m, 3)
    let max = -Infinity,
      min = Infinity,
      ticks = 0
    for (let i = 0; i < 8 * 60; i++) {
      const p = m.update(1 / 60)
      max = Math.max(max, p.yaw)
      min = Math.min(min, p.yaw)
      if (p.tick) ticks++
    }
    expect(max).toBeGreaterThan(0.3)
    expect(max).toBeLessThan(0.37)
    expect(min).toBeLessThan(-0.3)
    expect(min).toBeGreaterThan(-0.37)
    expect(ticks).toBe(0)
  })
  it('turns by a step and waits before swaying again', () => {
    const m = createRotationModel({ reducedMotion: false, idle: true })
    m.turnBy(Math.PI / 12)
    expect(run(m, 2).yaw).toBeCloseTo(Math.PI / 12, 2)
  })
  it('never turns by itself with reduced motion', () => {
    const m = createRotationModel({ reducedMotion: true, idle: true })
    expect(run(m, 6).yaw).toBeCloseTo(0, 6)
  })
  it('eases closer and back without overshoot', () => {
    const z = createZoomModel({ reducedMotion: false })
    z.set(true)
    let v = 0,
      peak = 0
    for (let i = 0; i < 120; i++) {
      v = z.update(1 / 60)
      peak = Math.max(peak, v)
    }
    expect(v).toBeCloseTo(1, 2)
    expect(peak).toBeLessThanOrEqual(1)
    z.toggle()
    for (let i = 0; i < 120; i++) v = z.update(1 / 60)
    expect(v).toBeCloseTo(0, 2)
    expect(z.closer()).toBe(false)
  })
  it('jumps when motion is reduced', () => {
    const z = createZoomModel({ reducedMotion: true })
    z.set(true)
    expect(z.update(0)).toBe(1)
  })

  it('spins a full turn quietly and settles', () => {
    const m = createRotationModel({ reducedMotion: false, idle: false })
    m.spin(Math.PI * 2)
    const out = run(m, 2)
    expect(out.yaw).toBeCloseTo(Math.PI * 2, 2)
    expect(out.ticks).toBe(0)
    expect(m.spinning()).toBe(false)
  })
  it('reports that it is spinning until it settles', () => {
    const m = createRotationModel({ reducedMotion: false, idle: false })
    expect(m.spinning()).toBe(false)
    m.spin(Math.PI * 2)
    m.update(1 / 60)
    expect(m.spinning()).toBe(true)
  })
  it('a drag after a spin ticks again', () => {
    const m = createRotationModel({ reducedMotion: false, idle: false })
    m.spin(Math.PI * 2)
    run(m, 2)
    m.pointerDown(0, 0)
    m.pointerMove(100, 0)
    m.pointerUp()
    expect(run(m, 2).ticks).toBeGreaterThanOrEqual(3)
  })
  it('a grab or a key turn ends the spin at once', () => {
    const grabbed = createRotationModel({ reducedMotion: false, idle: false })
    grabbed.spin(Math.PI * 2)
    grabbed.update(1 / 60)
    grabbed.pointerDown(0, 0)
    expect(grabbed.spinning()).toBe(false)
    const turned = createRotationModel({ reducedMotion: false, idle: false })
    turned.spin(Math.PI * 2)
    turned.update(1 / 60)
    turned.turnBy(0.1)
    expect(turned.spinning()).toBe(false)
  })
  it('a spin ends an idle sway without a jump', () => {
    const m = createRotationModel({ reducedMotion: false, idle: true })
    run(m, 5)
    const before = m.update(0).yaw
    m.spin(Math.PI * 2)
    const after = m.update(1 / 60).yaw
    expect(Math.abs(after - before)).toBeLessThan(0.2)
    expect(run(m, 2).yaw).toBeCloseTo(Math.PI * 2 + (before - 0), 0)
  })

  it('a slow drag still ticks', () => {
    const m = createRotationModel({ reducedMotion: false, idle: false })
    let ticks = 0
    m.pointerDown(0, 0)
    for (let i = 1; i <= 200; i++) {
      m.pointerMove(i, 0)
      if (m.update(1 / 60).tick) ticks++
    }
    m.pointerUp()
    ticks += run(m, 1).ticks
    expect(ticks).toBeGreaterThanOrEqual(5)
  })
  it('a slower drag still ticks', () => {
    const m = createRotationModel({ reducedMotion: false, idle: false })
    let ticks = 0
    m.pointerDown(0, 0)
    for (let i = 1; i <= 400; i++) {
      if (i % 4 === 0) m.pointerMove(i / 4, 0)
      if (m.update(1 / 60).tick) ticks++
    }
    m.pointerUp()
    ticks += run(m, 1).ticks
    expect(ticks).toBeGreaterThanOrEqual(2)
  })
  it('stays quiet after a spin until the next input', () => {
    const m = createRotationModel({ reducedMotion: false, idle: false })
    m.spin(Math.PI * 2)
    expect(run(m, 5).ticks).toBe(0)
    m.turnBy(Math.PI / 6)
    expect(run(m, 1).ticks).toBeGreaterThanOrEqual(1)
  })
})

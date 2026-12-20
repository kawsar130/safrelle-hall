import { describe, expect, it } from 'vitest'
import { createSound } from './sound'

const fake = () => {
  const counts = { osc: 0, noise: 0 }
  const node = () => ({
    connect: (n: unknown) => n,
    start() {},
    stop() {},
    frequency: { value: 0 },
    Q: { value: 0 },
    type: '',
    gain: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} },
    buffer: null,
  })
  const ctx = {
    currentTime: 0,
    sampleRate: 48000,
    destination: {},
    state: 'running',
    resume: async () => {},
    createOscillator: () => {
      counts.osc++
      return node()
    },
    createBufferSource: () => {
      counts.noise++
      return node()
    },
    createGain: node,
    createBiquadFilter: node,
    createBuffer: () => ({ getChannelData: () => new Float32Array(600) }),
  }
  return { ctx: ctx as unknown as AudioContext, counts }
}

describe('sound', () => {
  it('is silent before the first gesture', () => {
    const f = fake()
    const s = createSound(() => f.ctx)
    s.play('grab')
    expect(f.counts.osc).toBe(0)
  })
  it('plays two glass partials on grab once unlocked', () => {
    const f = fake()
    const s = createSound(() => f.ctx)
    s.unlock()
    s.play('grab')
    expect(f.counts.osc).toBe(2)
  })
  it('plays a noise burst for the tick and three tones for add', () => {
    const f = fake()
    const s = createSound(() => f.ctx)
    s.unlock()
    s.play('tick')
    expect([f.counts.osc, f.counts.noise]).toEqual([0, 1])
    s.play('add')
    expect(f.counts.osc).toBe(3)
  })
  it('plays nothing when muted', () => {
    const f = fake()
    const s = createSound(() => f.ctx)
    s.unlock()
    s.setMuted(true)
    s.play('add')
    expect(f.counts.osc).toBe(0)
  })
  it('never throws when Web Audio is missing', () => {
    const s = createSound(() => {
      throw new Error('no audio')
    })
    expect(() => {
      s.unlock()
      s.play('grab')
    }).not.toThrow()
    expect(s.unlocked()).toBe(false)
  })
  it('creates the context once however often unlock is called', () => {
    let made = 0
    const f = fake()
    const s = createSound(() => {
      made++
      return f.ctx
    })
    s.unlock()
    s.unlock()
    expect(made).toBe(1)
    expect(s.unlocked()).toBe(true)
  })
  it('survives a rejected resume without an unhandled rejection', async () => {
    const f = fake()
    const c = f.ctx as unknown as { state: string; resume: () => Promise<void> }
    c.state = 'suspended'
    let resumes = 0
    c.resume = () => {
      resumes++
      return Promise.reject(new Error('blocked'))
    }
    const s = createSound(() => f.ctx)
    expect(() => s.unlock()).not.toThrow()
    expect(resumes).toBe(1)
    await new Promise((r) => setTimeout(r, 0))
  })
  it('retries resume on play while the context is not running', async () => {
    const f = fake()
    const c = f.ctx as unknown as { state: string; resume: () => Promise<void> }
    c.state = 'suspended'
    let resumes = 0
    c.resume = () => {
      resumes++
      return Promise.reject(new Error('blocked'))
    }
    const s = createSound(() => f.ctx)
    s.unlock()
    expect(() => s.play('grab')).not.toThrow()
    expect(resumes).toBe(2)
    await new Promise((r) => setTimeout(r, 0))
  })
  it('reports a running context only once the browser has resumed it', () => {
    const f = fake()
    const c = f.ctx as unknown as { state: string }
    c.state = 'suspended'
    const s = createSound(() => f.ctx)
    expect(s.running()).toBe(false)
    s.unlock()
    expect(s.running()).toBe(false)
    c.state = 'running'
    expect(s.running()).toBe(true)
  })
})

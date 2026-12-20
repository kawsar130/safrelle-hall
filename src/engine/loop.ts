import type { Clock } from './clock'

const MAX_DT_S = 0.1

export interface LoopOptions {
  clock: Clock
  update(dt: number): void
  render(): void
  raf?: (cb: () => void) => number
  caf?: (id: number) => void
}

export function createLoop(opts: LoopOptions) {
  const raf = opts.raf ?? ((cb: () => void) => requestAnimationFrame(cb))
  const caf = opts.caf ?? ((id: number) => cancelAnimationFrame(id))
  let last: number | null = null
  let handle: number | null = null

  function tick(): void {
    const now = opts.clock.now()
    // The first tick has no previous tick, so dt is 0. A long pause is clamped.
    const dt = last === null ? 0 : Math.min(Math.max(now - last, 0), MAX_DT_S)
    last = now
    opts.update(dt)
    opts.render()
  }

  function frame(): void {
    tick()
    if (handle !== null) handle = raf(frame)
  }

  return {
    start(): void {
      if (handle !== null) return
      last = null
      handle = raf(frame)
    },
    stop(): void {
      if (handle === null) return
      caf(handle)
      handle = null
    },
    tick,
  }
}

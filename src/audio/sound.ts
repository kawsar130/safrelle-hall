export type SoundName = 'grab' | 'release' | 'tick' | 'add'

export type Sound = {
  unlock(): void
  play(name: SoundName): void
  setMuted(muted: boolean): void
  unlocked(): boolean
  /** True once the browser lets the context play; until then, gestures keep trying to unlock it. */
  running(): boolean
}

const MASTER_GAIN = 0.8
const SILENCE = 0.0001

type Tone = { freq: number; gain: number; decay: number; delay?: number }

// Placeholder recipes, made in code. Recorded sounds replace them behind the same names.
const TONES: Record<Exclude<SoundName, 'tick'>, Tone[]> = {
  grab: [
    { freq: 2100, gain: 0.12, decay: 0.18 },
    { freq: 5300, gain: 0.05, decay: 0.18 },
  ],
  release: [
    { freq: 1500, gain: 0.08, decay: 0.14 },
    { freq: 3900, gain: 0.03, decay: 0.14 },
  ],
  add: [
    { freq: 110, gain: 0.2, decay: 0.25 },
    { freq: 880, gain: 0.06, decay: 0.3 },
    { freq: 1320, gain: 0.06, decay: 0.3, delay: 0.12 },
  ],
}

export function createSound(makeContext: () => AudioContext = () => new AudioContext()): Sound {
  let ctx: AudioContext | null = null
  let master: GainNode | null = null
  let muted = false

  function envelope(level: number, start: number, decay: number): GainNode {
    const gain = ctx!.createGain()
    gain.gain.setValueAtTime(level, start)
    gain.gain.exponentialRampToValueAtTime(SILENCE, start + decay)
    gain.connect(master!)
    return gain
  }

  function tone({ freq, gain, decay, delay = 0 }: Tone): void {
    const start = ctx!.currentTime + delay
    const osc = ctx!.createOscillator()
    osc.type = 'sine'
    osc.frequency.value = freq
    osc.connect(envelope(gain, start, decay))
    osc.start(start)
    osc.stop(start + decay)
  }

  function noiseBurst(): void {
    const length = Math.max(1, Math.round(ctx!.sampleRate * 0.012))
    const buffer = ctx!.createBuffer(1, length, ctx!.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    const source = ctx!.createBufferSource()
    source.buffer = buffer
    const filter = ctx!.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = 3500
    filter.Q.value = 2
    const start = ctx!.currentTime
    source.connect(filter)
    filter.connect(envelope(0.04, start, 0.012))
    source.start(start)
    source.stop(start + 0.012)
  }

  // Touch browsers may refuse the first resume, so every play tries again.
  function resumeIfNeeded(): void {
    if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {})
  }

  return {
    unlock() {
      try {
        if (!ctx) {
          const created = makeContext()
          const out = created.createGain()
          out.gain.value = MASTER_GAIN
          out.connect(created.destination)
          ctx = created
          master = out
        }
        // Browsers keep a new context suspended until a gesture; a refusal just leaves it silent.
        resumeIfNeeded()
      } catch {
        ctx = null
        master = null
      }
    },
    play(name) {
      if (!ctx || muted) return
      try {
        resumeIfNeeded()
        if (name === 'tick') noiseBurst()
        else TONES[name].forEach(tone)
      } catch {
        // A failed voice must never break the page.
      }
    },
    setMuted(value) {
      muted = value
    },
    unlocked() {
      return ctx !== null
    },
    running() {
      return ctx?.state === 'running'
    },
  }
}

export const sound = createSound()

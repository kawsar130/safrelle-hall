import type { DeviceTier } from './deviceTier'

export type QualityLevel = { pixelRatio: number; transmission: boolean }

const HIGH: QualityLevel[] = [
  { pixelRatio: 2, transmission: true },
  { pixelRatio: 1.5, transmission: true },
  { pixelRatio: 1.5, transmission: false },
  { pixelRatio: 1, transmission: false },
]
const LOW: QualityLevel[] = [
  { pixelRatio: 2, transmission: false },
  { pixelRatio: 1.5, transmission: false },
  { pixelRatio: 1, transmission: false },
]

/** Quality levels from best (index 0) to cheapest. */
export function qualityLevels(tier: DeviceTier): QualityLevel[] {
  return (tier === 'high' ? HIGH : LOW).map((level) => ({ ...level }))
}

export type QualityScalerOptions = {
  slowMs?: number
  fastMs?: number
  window?: number
  recoverWindows?: number
  maxRecoveries?: number
  ignoreAboveMs?: number
}

/**
 * Steps the quality level down (index up) when a full window of frames is slow, and one step back up
 * after `recoverWindows` fast windows in a row, at most `maxRecoveries` times.
 */
export function createQualityScaler(levelCount: number, opts: QualityScalerOptions = {}) {
  const { slowMs = 22, fastMs = 14, window = 90, recoverWindows = 4, maxRecoveries = 2, ignoreAboveMs = 250 } = opts
  let level = 0
  let count = 0
  let total = 0
  let fastStreak = 0
  let recoveries = 0

  return {
    sample(frameMs: number): number {
      // A very long frame means the tab was hidden or paused, not that the GPU is slow.
      if (frameMs > ignoreAboveMs) return level
      count += 1
      total += frameMs
      if (count >= window) {
        const average = total / count
        if (average > slowMs) {
          level = Math.min(level + 1, levelCount - 1)
          fastStreak = 0
        } else if (average < fastMs) {
          fastStreak += 1
          if (fastStreak >= recoverWindows) {
            fastStreak = 0
            if (level > 0 && recoveries < maxRecoveries) {
              level -= 1
              recoveries += 1
            }
          }
        } else {
          fastStreak = 0
        }
        count = 0
        total = 0
      }
      return level
    },
    level: () => level,
    /** Drops the partly collected window and the fast streak; keeps the level. */
    reset(): void {
      count = 0
      total = 0
      fastStreak = 0
    },
  }
}

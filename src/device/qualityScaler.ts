import type { DeviceTier } from './deviceTier'

export type QualityLevel = { pixelRatio: number; transmission: boolean }

const HIGH: QualityLevel[] = [
  { pixelRatio: 2, transmission: true },
  { pixelRatio: 1.5, transmission: true },
  { pixelRatio: 1.5, transmission: false },
  { pixelRatio: 1, transmission: false },
]
const LOW: QualityLevel[] = [
  { pixelRatio: 1.5, transmission: false },
  { pixelRatio: 1, transmission: false },
]

/** Quality levels from best (index 0) to cheapest. */
export function qualityLevels(tier: DeviceTier): QualityLevel[] {
  return (tier === 'high' ? HIGH : LOW).map((level) => ({ ...level }))
}

export type QualityScalerOptions = { slowMs?: number; window?: number; ignoreAboveMs?: number }

/** Steps the quality level down (index up) when a full window of frames is slow. Never steps back up. */
export function createQualityScaler(levelCount: number, opts: QualityScalerOptions = {}) {
  const { slowMs = 22, window = 90, ignoreAboveMs = 250 } = opts
  let level = 0
  let count = 0
  let total = 0

  return {
    sample(frameMs: number): number {
      // A very long frame means the tab was hidden or paused, not that the GPU is slow.
      if (frameMs > ignoreAboveMs) return level
      count += 1
      total += frameMs
      if (count >= window) {
        if (total / count > slowMs) level = Math.min(level + 1, levelCount - 1)
        count = 0
        total = 0
      }
      return level
    },
    level: () => level,
  }
}

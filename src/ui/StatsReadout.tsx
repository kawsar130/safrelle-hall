import { useEffect, useState } from 'react'
import type { Stage } from '../stage/createStage'
import { formatStats } from './formatStats'

const REFRESH_MS = 500
const MEASURE_AFTER_MS = 2000

/**
 * The stage's numbers, for checks on phones, where there are no developer tools. The cost of a frame
 * is measured once, a while after the first complete render, so an empty stage is never timed.
 */
export function StatsReadout({ stage }: { stage: Stage | null }) {
  const [text, setText] = useState('')

  useEffect(() => {
    if (!stage) return
    let measureTimer: number | undefined
    const refresh = window.setInterval(() => {
      if (measureTimer === undefined && stage.rendered()) {
        measureTimer = window.setTimeout(() => stage.measureRenderCost(), MEASURE_AFTER_MS)
      }
      setText(formatStats(stage.stats()))
    }, REFRESH_MS)
    return () => {
      window.clearInterval(refresh)
      window.clearTimeout(measureTimer)
    }
  }, [stage])

  return (
    <div className="stats-readout" data-testid="stats-readout" aria-hidden="true">
      {stage ? text : ''}
    </div>
  )
}

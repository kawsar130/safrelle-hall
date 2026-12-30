import { act, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import type { Stage } from '../stage/createStage'
import { formatStats } from './formatStats'
import { StatsReadout } from './StatsReadout'

it('formats the stats on one line', () =>
  expect(
    formatStats({
      calls: 10,
      triangles: 3400,
      frameMs: 16.66,
      renderMs: 3.2,
      level: 0,
      renderer: 'Apple M3',
      source: 'model',
      labelFormat: 'astc',
    }),
  ).toBe('frame 16.7 ms · render 3.2 ms · level 0 · calls 10 · tris 3400 · model · astc · Apple M3'))
it('shows nothing without a stage', () => {
  render(<StatsReadout stage={null} />)
  expect(screen.getByTestId('stats-readout')).toHaveTextContent('')
})
it('measures the render cost only after the first complete render', () => {
  vi.useFakeTimers()
  let ready = false
  const s = { calls: 10, triangles: 3400, frameMs: 16.66, renderMs: 0, level: 0, renderer: 'Apple M3' }
  const stage = { stats: () => s, rendered: () => ready, measureRenderCost: vi.fn(() => 3.2) } as unknown as Stage
  render(<StatsReadout stage={stage} />)
  act(() => void vi.advanceTimersByTime(5000))
  expect(stage.measureRenderCost).not.toHaveBeenCalled()
  ready = true
  act(() => void vi.advanceTimersByTime(1500))
  expect(stage.measureRenderCost).not.toHaveBeenCalled()
  act(() => void vi.advanceTimersByTime(3000))
  expect(stage.measureRenderCost).toHaveBeenCalledTimes(1)
  vi.useRealTimers()
})

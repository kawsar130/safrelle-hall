import type { StageStats } from '../stage/createStage'

/** The one line of text in the stats readout. */
export const formatStats = (s: StageStats): string =>
  [
    `frame ${s.frameMs.toFixed(1)} ms`,
    `render ${s.renderMs.toFixed(1)} ms`,
    `level ${s.level}`,
    `calls ${s.calls}`,
    `tris ${s.triangles}`,
    s.renderer,
  ].join(' · ')

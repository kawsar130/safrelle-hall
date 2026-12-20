export type SpringState = { x: number; v: number }

const MAX_SUBSTEP_S = 1 / 120

/** Semi-implicit Euler, in sub-steps of at most 1/120 s so big frames stay stable. */
export function stepSpring(
  s: SpringState,
  target: number,
  stiffness: number,
  damping: number,
  dt: number,
): SpringState {
  if (dt <= 0) return { x: s.x, v: s.v }
  const n = Math.ceil(dt / MAX_SUBSTEP_S)
  const h = dt / n
  let { x, v } = s
  for (let i = 0; i < n; i++) {
    v += (stiffness * (target - x) - damping * v) * h
    x += v * h
  }
  return { x, v }
}

/** A source of time in seconds. */
export interface Clock {
  now(): number
}

/** Real time from the browser's high-resolution timer. */
export function realClock(): Clock {
  return { now: () => performance.now() / 1000 }
}

/** A clock that never moves. Used by test mode so every frame is identical. */
export function frozenClock(t = 0): Clock {
  return { now: () => t }
}

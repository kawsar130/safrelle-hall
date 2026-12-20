import { stepSpring, type SpringState } from './spring'

export const ROTATE = {
  radPerPx: 0.008,
  pitchLimit: 0.2,
  stiffness: 120,
  damping: 14,
  idleDelayS: 3,
  idleSwayRad: 0.35,
  idleSwayPeriodS: 8,
  tickStep: Math.PI / 12,
  tickMinGapS: 0.04,
}

/**
 * How a held object turns. Dragging moves a target; the shown angles follow the
 * target through a spring. Time comes only from the dt passed to `update`.
 */
export function createRotationModel(opts: { reducedMotion: boolean; idle: boolean }) {
  let targetYaw = 0
  let targetPitch = 0
  let yaw: SpringState = { x: 0, v: 0 }
  let pitch: SpringState = { x: 0, v: 0 }
  let isDragging = false
  let lastX = 0
  let lastY = 0
  let sinceInputS = 0
  // Set while the idle sway runs: where the target rested when it began, and the time since.
  let swayRest: number | null = null
  let swayT = 0
  let sinceTickS = Infinity
  let tickIndex = 0

  const canIdle = opts.idle && !opts.reducedMotion
  // Any input ends the sway and leaves the target exactly where it is.
  const touch = () => {
    sinceInputS = 0
    swayRest = null
  }

  return {
    pointerDown(x: number, y: number): void {
      isDragging = true
      lastX = x
      lastY = y
      touch()
    },
    pointerMove(x: number, y: number): void {
      if (!isDragging) return
      targetYaw += (x - lastX) * ROTATE.radPerPx
      targetPitch += (y - lastY) * ROTATE.radPerPx
      targetPitch = Math.max(-ROTATE.pitchLimit, Math.min(ROTATE.pitchLimit, targetPitch))
      lastX = x
      lastY = y
      touch()
    },
    pointerUp(): void {
      if (!isDragging) return
      isDragging = false
      targetPitch = 0
      touch()
    },
    turnBy(rad: number): void {
      targetYaw += rad
      touch()
    },
    update(dt: number): { yaw: number; pitch: number; tick: boolean } {
      sinceInputS += dt
      sinceTickS += dt
      const idling = canIdle && !isDragging && sinceInputS >= ROTATE.idleDelayS
      if (idling) {
        if (swayRest === null) {
          swayRest = targetYaw
          swayT = 0
        }
        swayT += dt
        targetYaw = swayRest + ROTATE.idleSwayRad * Math.sin((2 * Math.PI * swayT) / ROTATE.idleSwayPeriodS)
      }

      yaw = stepSpring(yaw, targetYaw, ROTATE.stiffness, ROTATE.damping, dt)
      pitch = stepSpring(pitch, targetPitch, ROTATE.stiffness, ROTATE.damping, dt)

      const index = Math.floor(yaw.x / ROTATE.tickStep)
      let tick = false
      if (index !== tickIndex) {
        tickIndex = index
        if (!idling && sinceTickS >= ROTATE.tickMinGapS) {
          tick = true
          sinceTickS = 0
        }
      }
      return { yaw: yaw.x, pitch: pitch.x, tick }
    },
    dragging: () => isDragging,
  }
}

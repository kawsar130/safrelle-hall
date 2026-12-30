import * as THREE from 'three'

/** Camera distance at which an object of `objectHeightM` fills `fill` (0–1) of the view's height. */
export function cameraDistanceForFill(objectHeightM: number, fovDeg: number, fill: number): number {
  const halfFov = (fovDeg * Math.PI) / 180 / 2
  return objectHeightM / fill / 2 / Math.tan(halfFov)
}

// How far toward the camera, from the bottle's upright axis, its highest and lowest points as drawn reach: the
// front edge of the cap (13 mm on the stand-in, 15.75 mm on the model) and the front of the rounded foot, about
// 4 mm inside the front face. Both are nearer than the axis, so they are drawn larger than it.
const CAP_FRONT_M = 0.015
const FOOT_INSET_M = 0.004

/**
 * Camera distance, level with the bottle's middle, at which the bottle as drawn fills `fill` (0–1) of the
 * view's height.
 */
export function cameraDistanceForBottle(heightM: number, depthM: number, fovDeg: number, fill: number): number {
  // fill = (height / 2 / (d - top) + height / 2 / (d - foot)) / (2 tan(fov / 2)), solved for the larger d.
  const k = 2 * fill * Math.tan((fovDeg * Math.PI) / 180 / 2)
  const [top, foot] = [CAP_FRONT_M, depthM / 2 - FOOT_INSET_M]
  const b = k * (top + foot) + heightM
  const c = k * top * foot + (heightM / 2) * (top + foot)
  return (b + Math.sqrt(b * b - 4 * k * c)) / (2 * k)
}

/** In the closer view the label fills at most this share of the stage's height… */
export const CLOSER_LABEL_FILL = 0.74
/** …unless that would make it wider than this share of the stage's width. */
export const CLOSER_LABEL_WIDTH_FILL = 0.85

/**
 * Where the camera sits for a zoom value from 0 (normal) to 1 (closer). Normal: far enough for the
 * bottle to fill `fill` of the view, level with its middle. Closer: level with the label's centre and
 * near enough for the label to fill `closerFill` of the height (see `closerLabelFill`), or
 * CLOSER_LABEL_WIDTH_FILL of the width on a tall narrow stage, whichever is farther. `aspect` is the
 * stage's width over its height. Both move linearly in `zoom`; the camera looks straight ahead at
 * (0, y, 0). If that would not be closer than the normal view, the camera stays at the normal view for
 * every `zoom`: no zoom, so no pan either.
 */
export function cameraPose(
  dims: { heightM: number; labelCenterYM: number; labelHeightM: number; labelWidthM: number; depthM: number },
  fovDeg: number,
  fill: number,
  closerFill: number,
  aspect: number,
  zoom: number,
): { y: number; z: number } {
  const far = cameraDistanceForBottle(dims.heightM, dims.depthM, fovDeg, fill)
  const tanHalfFov = Math.tan((fovDeg * Math.PI) / 180 / 2)
  const byHeight = cameraDistanceForFill(dims.labelHeightM, fovDeg, closerFill)
  const byWidth = dims.labelWidthM / CLOSER_LABEL_WIDTH_FILL / 2 / (tanHalfFov * aspect)
  // Distances are measured from the label, which sits on the bottle's front face.
  const near = dims.depthM / 2 + Math.max(byHeight, byWidth)
  const midY = dims.heightM / 2
  if (near >= far) return { y: midY, z: far }
  return { y: midY + (dims.labelCenterYM - midY) * zoom, z: far + (near - far) * zoom }
}

/**
 * How much of the stage's height the label may fill in the closer view: CLOSER_LABEL_FILL, less when
 * `closerInsetPx` at the top and bottom (kept clear for the buttons over the stage) leaves less room.
 * The label is centred, so it then ends exactly `closerInsetPx` from each edge. The inset applies only
 * while it leaves the label at least half the stage: a stage that short is a wide landscape one,
 * where the buttons sit far to the side of the label.
 */
export function closerLabelFill(stageHeightPx: number, closerInsetPx: number): number {
  if (stageHeightPx <= 0) return CLOSER_LABEL_FILL
  const room = (stageHeightPx - 2 * closerInsetPx) / stageHeightPx
  if (room < 0.5) return CLOSER_LABEL_FILL
  // A stage too short for the inset still gets a small label rather than a camera behind the bottle.
  return Math.max(0.05, Math.min(CLOSER_LABEL_FILL, room))
}

/**
 * Where the bottle's centre goes, as a share (0–1) of the canvas width: halfway across the part
 * the panel leaves free. `insetLeftPx` is how much of the canvas the panel covers from the left.
 * Kept between 0.5 and 0.85 so the bottle never leaves the right side of a narrow canvas.
 */
export function frameCenterX(canvasWidthPx: number, insetLeftPx: number): number {
  if (canvasWidthPx <= 0) return 0.5
  const centre = (insetLeftPx + canvasWidthPx) / 2 / canvasWidthPx
  return Math.min(0.85, Math.max(0.5, centre))
}

export type ScreenRect = { left: number; top: number; right: number; bottom: number }

/** Projects the eight corners of `box` through `camera` and returns their bounds in the pixel space of `rect`. */
export function projectBounds(
  box: THREE.Box3,
  camera: THREE.Camera,
  rect: { left: number; top: number; width: number; height: number },
): ScreenRect {
  const out: ScreenRect = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity }
  const corner = new THREE.Vector3()
  for (const x of [box.min.x, box.max.x])
    for (const y of [box.min.y, box.max.y])
      for (const z of [box.min.z, box.max.z]) {
        corner.set(x, y, z).project(camera)
        const px = rect.left + ((corner.x + 1) / 2) * rect.width
        const py = rect.top + ((1 - corner.y) / 2) * rect.height
        out.left = Math.min(out.left, px)
        out.right = Math.max(out.right, px)
        out.top = Math.min(out.top, py)
        out.bottom = Math.max(out.bottom, py)
      }
  return out
}

/**
 * The point on the plane `z = planeZ` under a client position, through the camera's real projection
 * (so a view offset is included). The camera's world matrix must be current. If the ray from the
 * camera through that position is parallel to the plane or points away from it, returns `fallback`
 * (by default 0.25 m right of and 0.3 m above the origin on the plane: the flight's default target
 * for a bottle resting at the origin).
 */
export function clientToWorld(
  camera: THREE.PerspectiveCamera,
  rect: { left: number; top: number; width: number; height: number },
  clientX: number,
  clientY: number,
  planeZ = 0,
  fallback: THREE.Vector3 = new THREE.Vector3(0.25, 0.3, planeZ),
): THREE.Vector3 {
  const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1
  const ndcY = 1 - ((clientY - rect.top) / rect.height) * 2
  const toWorld = (ndcZ: number) =>
    new THREE.Vector3(ndcX, ndcY, ndcZ).applyMatrix4(camera.projectionMatrixInverse).applyMatrix4(camera.matrixWorld)
  const near = toWorld(-1)
  const direction = toWorld(1).sub(near)
  if (Math.abs(direction.z) < 1e-9) return fallback.clone()
  const t = (planeZ - near.z) / direction.z
  if (!(t >= 0) || !Number.isFinite(t)) return fallback.clone()
  return near.addScaledVector(direction, t)
}

/** How far inside the visible stage, in CSS pixels, the flight ends when the badge is out of view. */
export const FLIGHT_MARGIN_PX = 40

/**
 * Where on screen (client CSS pixels) the add-to-cart flight should end. Normally the badge's centre.
 * If the badge has no size (hidden), or no part of the canvas is on screen, there is no target: the
 * caller plays the flight without one. If the badge's centre is outside the part of the canvas that
 * is on screen (a phone scrolled down, say), the point is moved into that part, `FLIGHT_MARGIN_PX`
 * from its edges, so the bottle never flies off the screen.
 */
export function flightPoint(
  badge: { left: number; top: number; width: number; height: number } | null,
  canvas: { left: number; top: number; right: number; bottom: number },
  viewport: { width: number; height: number },
): { x: number; y: number } | undefined {
  if (!badge || (badge.width === 0 && badge.height === 0)) return undefined
  const left = Math.max(canvas.left, 0)
  const right = Math.min(canvas.right, viewport.width)
  const top = Math.max(canvas.top, 0)
  const bottom = Math.min(canvas.bottom, viewport.height)
  if (right <= left || bottom <= top) return undefined
  const x = badge.left + badge.width / 2
  const y = badge.top + badge.height / 2
  if (x >= left && x <= right && y >= top && y <= bottom) return { x, y }
  // A visible part narrower than two margins gets its middle.
  const clamp = (v: number, lo: number, hi: number) => {
    const m = Math.min(FLIGHT_MARGIN_PX, (hi - lo) / 2)
    return Math.min(hi - m, Math.max(lo + m, v))
  }
  return { x: clamp(x, left, right), y: clamp(y, top, bottom) }
}

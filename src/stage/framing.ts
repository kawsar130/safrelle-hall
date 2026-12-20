import * as THREE from 'three'

/** Camera distance at which an object of `objectHeightM` fills `fill` (0–1) of the view's height. */
export function cameraDistanceForFill(objectHeightM: number, fovDeg: number, fill: number): number {
  const halfFov = (fovDeg * Math.PI) / 180 / 2
  return objectHeightM / fill / 2 / Math.tan(halfFov)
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
  const far = cameraDistanceForFill(dims.heightM, fovDeg, fill)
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

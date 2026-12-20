import * as THREE from 'three'

/** Camera distance at which an object of `objectHeightM` fills `fill` (0–1) of the view's height. */
export function cameraDistanceForFill(objectHeightM: number, fovDeg: number, fill: number): number {
  const halfFov = (fovDeg * Math.PI) / 180 / 2
  return objectHeightM / fill / 2 / Math.tan(halfFov)
}

/** How many times closer the camera is in the closer view. */
export const ZOOM_FACTOR = 2.4

/**
 * Where the camera sits for a zoom value from 0 (normal) to 1 (closer). Normal: far enough for the
 * bottle to fill `fill` of the view, level with its middle. Closer: `ZOOM_FACTOR` times nearer,
 * level with the label's centre. Both move linearly in `zoom`; the camera looks straight ahead at (0, y, 0).
 */
export function cameraPose(
  dims: { heightM: number; labelCenterYM: number },
  fovDeg: number,
  fill: number,
  zoom: number,
): { y: number; z: number } {
  const far = cameraDistanceForFill(dims.heightM, fovDeg, fill)
  const near = far / ZOOM_FACTOR
  const midY = dims.heightM / 2
  return { y: midY + (dims.labelCenterYM - midY) * zoom, z: far + (near - far) * zoom }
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

/** Camera distance at which an object of `objectHeightM` fills `fill` (0–1) of the view's height. */
export function cameraDistanceForFill(objectHeightM: number, fovDeg: number, fill: number): number {
  const halfFov = (fovDeg * Math.PI) / 180 / 2
  return objectHeightM / fill / 2 / Math.tan(halfFov)
}

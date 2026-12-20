export function isWebGLAvailable(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    // Give the probe context back at once; browsers cap how many contexts a page may hold.
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return gl !== null
  } catch {
    return false
  }
}

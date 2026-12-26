export type TestMode = {
  enabled: boolean
  variant?: string
  tone: 'agx' | 'neutral'
  quality?: number
  yawDeg?: number
  zoom?: boolean
  stats?: boolean
  model?: 'standin'
}

/**
 * Reads `?test=1&variant=…&tone=agx|neutral&quality=N&yaw=DEG&zoom=0|1&stats=1&model=standin`. Unknown or
 * missing tone is 'neutral'. `stats=1` shows the stats readout and `model=standin` shows the stand-in bottle,
 * both with or without test mode.
 */
export function parseTestMode(search: string): TestMode {
  const params = new URLSearchParams(search)
  const mode: TestMode = {
    enabled: params.get('test') === '1',
    tone: params.get('tone') === 'agx' ? 'agx' : 'neutral',
  }
  const variant = params.get('variant')
  if (variant) mode.variant = variant
  const quality = params.get('quality')
  if (quality !== null && /^\d+$/.test(quality)) mode.quality = Number(quality)
  const yaw = params.get('yaw')
  if (yaw !== null && yaw.trim() !== '' && Number.isFinite(Number(yaw))) mode.yawDeg = Number(yaw)
  const zoom = params.get('zoom')
  if (zoom === '1' || zoom === '0') mode.zoom = zoom === '1'
  if (params.get('stats') === '1') mode.stats = true
  if (params.get('model') === 'standin') mode.model = 'standin'
  return mode
}

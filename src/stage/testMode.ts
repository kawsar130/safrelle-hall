export type TestMode = { enabled: boolean; variant?: string; tone: 'agx' | 'neutral'; quality?: number }

/** Reads `?test=1&variant=…&tone=agx|neutral&quality=N`. Unknown or missing tone is 'agx'. */
export function parseTestMode(search: string): TestMode {
  const params = new URLSearchParams(search)
  const mode: TestMode = {
    enabled: params.get('test') === '1',
    tone: params.get('tone') === 'neutral' ? 'neutral' : 'agx',
  }
  const variant = params.get('variant')
  if (variant) mode.variant = variant
  const quality = params.get('quality')
  if (quality !== null && /^\d+$/.test(quality)) mode.quality = Number(quality)
  return mode
}

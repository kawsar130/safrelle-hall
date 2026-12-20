// Brand colours, exactly as docs/brand/brand-bible.md.
export const PALETTE = {
  cellarGreen: '#1F3A2E',
  parchment: '#F4EEE2',
  saffron: '#E08A1E',
  agedBrass: '#B08D57',
  oxblood: '#6B1E2A',
  charcoal: '#1E1E1C',
  stone: '#8A857C',
  oliveBand: '#5B6B2F',
} as const

// Category colour bands from the brand bible's "Packaging and label system" table.
const CATEGORY_BANDS: Record<string, string> = {
  'Spices (saffron)': PALETTE.saffron,
  'Wine and sparkling': PALETTE.oxblood,
  'Olive oil and vinegar': PALETTE.oliveBand,
  'Tea and coffee': PALETTE.cellarGreen,
  Chocolate: '#4A2C21',
  'Honey and preserves': '#D6BE7A',
  Gifts: PALETTE.agedBrass,
}

/** Band colour for a category. Unknown categories use Cellar Green. */
export function categoryBand(category: string): string {
  return CATEGORY_BANDS[category] ?? PALETTE.cellarGreen
}

/** Stage background gradient: category colour in the centre, Charcoal at the edge. */
export function stageBackground(category: string): { inner: string; outer: string } {
  return { inner: categoryBand(category), outer: PALETTE.charcoal }
}

/**
 * The stage background as a CSS gradient, for the stage container and the no-WebGL fallback.
 * `createBackgroundGradient` in src/stage/studio.ts draws the same gradient for the 3D scene; keep them in step.
 * `centerX` is any CSS length or percentage; the stage passes `var(--stage-center-x, 50%)` so the glow follows the bottle.
 */
export function stageBackgroundCss(category: string, centerX = '50%'): string {
  const { inner, outer } = stageBackground(category)
  return `radial-gradient(circle at ${centerX} 45%, ${inner}, ${outer} 75%)`
}

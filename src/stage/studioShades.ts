// The brightness across the studio's panels: soft edges, and the shapes of the fill and the floor bounce.

/**
 * Brightness (0–1) across a panel, by metres right of its middle and above it, as seen from the bottle, on a
 * panel `widthM` wide and `heightM` high.
 */
export type Shade = (rightM: number, upM: number, widthM: number, heightM: number) => number

/** 0 below `from`, 1 above `to`, and a smooth curve between. */
function smoothstep(from: number, to: number, value: number): number {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

/** 1 in the middle of a length `sizeM`, falling to 0 at both ends over `share` of it. */
function fadedEnds(fromMiddleM: number, sizeM: number, share: number): number {
  return smoothstep(0, share, 0.5 - Math.abs(fromMiddleM) / sizeM)
}

/** A strip: only the long edges fade to dark, each over `share` of the panel's width. */
export const softEdges =
  (share: number): Shade =>
  (rightM, _upM, widthM) =>
    fadedEnds(rightM, widthM, share)

/**
 * A strip with soft long edges, as `softEdges`, whose lower end fades out too: dark at the very end and full
 * `footM` metres further up.
 */
export const softStrip =
  (share: number, footM: number): Shade =>
  (rightM, upM, widthM, heightM) =>
    fadedEnds(rightM, widthM, share) * smoothstep(0, footM, upM + heightM / 2)

/** A soft box: the side edges fade over `sideShare` of the width, the ends over `endShare` of the height. */
export const softBox =
  (sideShare: number, endShare = sideShare): Shade =>
  (rightM, upM, widthM, heightM) =>
    fadedEnds(rightM, widthM, sideShare) * fadedEnds(upM, heightM, endShare)

// The fill hangs behind the camera. It is lit far to the two sides and high up, where the flat face turned to
// the visitor does not look (the idle sway turns a face by 20°, which mirrors 40°; an upright face mirrors
// nothing high up), and along one narrow strip beside the camera line (below), which that face does mirror.
// The shoulder mirrors the high part as a soft box, and the paper takes its light, while the brass foil (a
// rough metal that mirrors a broad patch) sees mostly the dark middle and reads as brass on the paper.
export const FILL_Y = 0.3 // how high the panel's middle hangs, in metres
const FILL_SIDES = [2.4, 3] as const // metres from the camera line, dark to full: about 43° to 49°
// The sides are dark between these heights (metres above the bottle's base), about 6° above level: the round
// neck mirrors the sides there, and drew them as two streaks closing into a tube inside it. A flat face turned
// about 25° or 65° mirrors some of these heights too and is a little dimmer near the shoulder there; starting
// the gap higher brought the streaks back.
const FILL_NECK_GAP = { from: 0.2, to: 0.95, inFade: 0.06, outFade: 0.1 }
// The high part starts crisply and fades upward: the shoulder mirrors it as one highlight, bright where it
// begins, like a soft box, and not as a wide cloud in the oil.
const FILL_HIGH = [0.95, 1.08] as const // metres above the bottle's base, dark to full
const FILL_HIGH_FADE = [1.6, 2.3] as const // metres above the bottle's base, over which it fades
const FILL_HIGH_TOP = 0.35 // the share of its light left above that
// A narrow upright strip just left of the camera line, brightest high up: the faces turned to the visitor
// mirror its right half, so a soft sheen runs down them from the upper left. Metres; `level` is a share of
// the fill's light, `from`, `full` and `until` are heights above the bottle's base, and the strip fades out
// over `fadeOut` below `until`.
const FILL_SHEEN = { at: -0.09, half: 0.12, level: 0.8, from: -0.7, full: 0.3, until: 1, fadeOut: 0.3 }
export const fillShade: Shade = (rightM, upM) => {
  const x = -rightM // the panel faces the bottle, so its own right is the visitor's left
  const height = upM + FILL_Y // above the bottle's base
  const { from: gapFrom, to: gapTo, inFade, outFade } = FILL_NECK_GAP
  const gap = smoothstep(gapFrom, gapFrom + inFade, height) * (1 - smoothstep(gapTo - outFade, gapTo, height))
  const sides = smoothstep(...FILL_SIDES, Math.abs(x)) * (1 - gap)
  const high = smoothstep(...FILL_HIGH, height) * (1 - (1 - FILL_HIGH_TOP) * smoothstep(...FILL_HIGH_FADE, height))
  const { at, half, level, from, full, until, fadeOut } = FILL_SHEEN
  const across = 1 - smoothstep(0, half, Math.abs(x - at))
  const along = smoothstep(from, full, height) * (1 - smoothstep(until - fadeOut, until, height))
  return Math.max(sides, high, level * across * along)
}

// The floor bounce is full low down, past the slot below, and faint where it reaches up behind: the cap's
// underside mirrors just below eye level there, and was a black hole.
const FLOOR_EDGES = softBox(0.25, 0.15) // the shares of the width and the height that fade at the edges
const FLOOR_UP = [-0.52, 0.38] as const // metres above the panel's middle: full light below, faint above
const FLOOR_FALL = 0.93 // the share of its light the bounce has lost above that
// A dark slot down the middle of its lower part, which the heel's bottom edge mirrors: without it the bounce
// drew a pale line under the whole base, like an outline. What is left of that line is the clear glass itself,
// which blurs what it shows far and wide at that sharp edge. The upper part keeps its light, for the cap's
// underside. Metres from the panel's middle.
const FLOOR_SLOT = { half: 0.475, fullAt: 0.3, depth: 1, upTo: [0.3, 0.45] as const }
export const floorShade: Shade = (rightM, upM, widthM, heightM) => {
  const across = 1 - smoothstep(FLOOR_SLOT.fullAt, FLOOR_SLOT.half, Math.abs(rightM))
  const slot = 1 - FLOOR_SLOT.depth * across * (1 - smoothstep(...FLOOR_SLOT.upTo, upM))
  return (1 - FLOOR_FALL * smoothstep(...FLOOR_UP, upM)) * FLOOR_EDGES(rightM, upM, widthM, heightM) * slot
}

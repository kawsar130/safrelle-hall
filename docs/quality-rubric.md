# The look rubric

This page says how screenshots of the olive oil bottle are scored, and when they pass. The `look-critic` agent scores with it, and the owner uses it to check the result.

## Views

Each is a 1440 × 900 desktop picture in test mode unless it says phone (375 × 812).

| View | URL options |
| --- | --- |
| `front-early`, `front-late` | `variant=early-harvest`, `variant=late-harvest` |
| `front-early-phone`, `front-late-phone` | The same, phone |
| `side`, `back` | `yaw=90`, `yaw=180` |
| `turned` | `yaw=20` (the foil must change against `front-early`) |
| `closer`, `closer-phone` | `zoom=1` |
| `plain-glass` | `quality=3` (the cheaper glass, without transmission) |

## Criteria

Each gets a score from 0 to 10.

| # | Criterion | What a 10 looks like | Where the values are |
| --- | --- | --- | --- |
| 1 | Glass reads as glass | Highlights flow along the shoulders and the vertical edges. The thick base is see-through glass, in the glass's own tint. No flat face is a white or grey sheet | [`docs/scene/lighting.md`](scene/lighting.md), "Materials that sell luxury" |
| 2 | Oil reads as a liquid inside | Green-gold for Early Harvest, golden yellow for Late Harvest, clearly different. A level fill line at the shoulders. The oil sits inside the glass, not on it | `variants[].colors` in [the catalog](products/catalog.json) |
| 3 | Label paper | Parchment, matt, with fine grain when close. It follows the glass and does not float | [Brand bible](brand/brand-bible.md), "Packaging and label system" |
| 4 | Label print | Cormorant Garamond and Inter. Sharp in `closer`. Nothing clipped. The band is Olive on Early Harvest and Aged Brass on Late Harvest | [Brand bible](brand/brand-bible.md), "Typography" and the band table |
| 5 | Foil | The wordmark, the frame and the number are metal: they are brighter or darker in `turned` than in `front-early`, while the paper stays the same | [Brand bible](brand/brand-bible.md), "Aged Brass" |
| 6 | Cap | Brushed brass, a metal. Never yellow paint. The grip grooves read at normal distance | [Brand bible](brand/brand-bible.md), colour rules |
| 7 | Light and framing | Warm key from the upper left, cool rim behind, low fill, soft contact shadow. The bottle fills 62% of the stage height on desktop and 84% on the phone | [`docs/scene/lighting.md`](scene/lighting.md), "Product inspection stage" |
| 8 | Shape | Rounded shoulders, believable for 500 ml. No visible facets on curves in `closer`. No flicker where the label meets the glass | [The Phase 1B plan](plans/2026-12-24-real-bottle.md), Task 6 |
| 9 | Phone | `front-early-phone`, `closer-phone` and `plain-glass` still read as a glass bottle of oil | [`docs/decisions.md`](decisions.md), rows on phones |
| 10 | Photograph test | At a glance, `front-early` could be a product photograph | [Research](research/2026-12-20-aaa-web-game-quality.md), Phase 1 exit gate |

## Blockers

Any of these fails the review whatever the scores:

- A label, cap or background colour that is in neither the brand bible nor the catalog (the glass tint and the colours of the lights are exempt).
- Saffron anywhere in the 3D scene of this stage (this rule is for the olive oil stage only: the saffron product arrives in a later phase).
- Text that cannot be read in `closer`.
- A maker's credit anywhere.
- A part missing or see-through where it should be solid.

## Pass rule

No blocker, every criterion at 7 or more, and the average at 8 or more.

## Report

For each criterion: the score, the view it was judged on, what matches, what does not (naming the document and the value), and the one change that would raise the score most. The critic says whether it built any part of what it is shown; if it did, it stops.

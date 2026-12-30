# Visual Targets

A target is an image a milestone must match. When a feature is built, an agent takes a browser screenshot at the same camera position and compares it with the target. The work is done when the differences are ones we accept.

## How targets are made

1. **Before building:** a reference image from [../references/](../references/README.md) stands in as the target, with notes on what must match.
2. **Once it looks right:** save a screenshot of the approved build here. It becomes the target that later changes are checked against, so nothing drifts.

## Naming

`<milestone>-<view>.png`, for example `inspection-hero-desktop.png` or `inspection-hero-phone.png`. Record each one in the table below with its camera position and viewport size, so the screenshot can be repeated exactly.

## Targets

The owner approved these five pictures on 2026-12-27, on the real bottle. Each is taken in test mode, so the full address is `/?test=1&` followed by the URL options in the table. `npx playwright test e2e/look.spec.ts --grep @look` takes them again, into `test-results/look/`.

| Target | File | Viewport | URL options | Must match | Status |
| --- | --- | --- | --- | --- | --- |
| Inspection stage, hero product | `inspection-hero-desktop.png` | 1440 × 900 | `variant=early-harvest` | Composition and layout of `reels/ciao-product-stage.jpg`; buy panel content of `reels/ambar-buy-panel.jpg`; lighting from [../scene/lighting.md](../scene/lighting.md) | Approved 2026-12-27 |
| Hero product on a phone | `inspection-hero-phone.png` | 375 × 812 | `variant=early-harvest` | The same bottle and light as the desktop hero, in the phone layout | Approved 2026-12-27 |
| Hero product, late harvest | `inspection-hero-late-desktop.png` | 1440 × 900 | `variant=late-harvest` | The desktop hero, with the late harvest's oil and band | Approved 2026-12-27 |
| Side view | `inspection-side-desktop.png` | 1440 × 900 | `variant=early-harvest&yaw=90` | The bottle turned 90°: the narrow side and the edge of the label | Approved 2026-12-27 |
| Closer view | `inspection-closer-desktop.png` | 1440 × 900 | `variant=early-harvest&zoom=1` | The closer view: sharp label print, foil and paper grain | Approved 2026-12-27 |

The look is scored against [../quality-rubric.md](../quality-rubric.md). The four review rounds and the check on a real phone are in [../plans/2026-12-24-real-bottle-review-notes.md](../plans/2026-12-24-real-bottle-review-notes.md).

## Regression baselines

Separate from the targets above. Regression baselines live in `e2e/baselines/` and are compared by `e2e/visual.spec.ts` (run with `npx playwright test e2e/visual.spec.ts --grep @visual`). They are taken in test mode (`?test=1`), on this Mac's GPU, so they are valid on this Mac only. They catch unwanted change; they do not say the look is right.

The same five views are kept of two bottles. The real bottle is what the stage shows. The stand-in (`model=standin`) is the fallback a visitor gets when the model cannot load. Each picture exists for the `desktop` (1440 × 900) and `phone` (375 × 812) projects, as `<name>-desktop.png` and `<name>-phone.png`:

| Real bottle | Stand-in | View |
| --- | --- | --- |
| `inspection-real-early-harvest` | `inspection-standin-early-harvest` | Front, early harvest |
| `inspection-real-late-harvest` | `inspection-standin-late-harvest` | Front, late harvest |
| `inspection-real-side` | `inspection-standin-side` | Early harvest, turned 90° (`yaw=90`) |
| `inspection-real-back` | `inspection-standin-back` | Early harvest, turned 180° (`yaw=180`) |
| `inspection-real-closer` | `inspection-standin-closer` | Early harvest, the closer view (`zoom=1`) |

All twenty were made on 2026-12-27, after the owner had seen and approved both sets. The stand-in's pictures changed then because it shares the light, the glass and the tone mapper with the real bottle.

## Tools

- Screenshots: Playwright (the parallax-threejs plugin's browser) or Chrome DevTools.
- Comparison and regression checks: the parallax-threejs plugin's `checkpoint` and `diff` skills.

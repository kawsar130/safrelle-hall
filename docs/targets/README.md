# Visual Targets

A target is an image a milestone must match. When a feature is built, an agent takes a browser screenshot at the same camera position and compares it with the target. The work is done when the differences are ones we accept.

## How targets are made

1. **Before building:** a reference image from [../references/](../references/README.md) stands in as the target, with notes on what must match.
2. **Once it looks right:** save a screenshot of the approved build here. It becomes the target that later changes are checked against, so nothing drifts.

## Naming

`<milestone>-<view>.png`, for example `inspection-hero-desktop.png` or `inspection-hero-phone.png`. Record each one in the table below with its camera position and viewport size, so the screenshot can be repeated exactly.

## Targets

| Target | Viewport | Camera / state | Must match | Status |
| --- | --- | --- | --- | --- |
| Inspection stage, hero product | 1440 × 900 | `olive-oil-koroneiki`, variant `early-harvest`, front view | Composition and layout of [ciao-product-stage.jpg](../references/moodboard/reels/ciao-product-stage.jpg); buy panel content of [ambar-buy-panel.jpg](../references/moodboard/reels/ambar-buy-panel.jpg); lighting from [../scene/lighting.md](../scene/lighting.md) | Reference only, no screenshot yet |

## Regression baselines

Separate from the targets above. Regression baselines live in `e2e/baselines/` and are compared by `e2e/visual.spec.ts` (run with `npx playwright test e2e/visual.spec.ts --grep @visual`). They are taken in test mode (`?test=1`), on this Mac's GPU, so they are valid on this Mac only. They catch unwanted change; they do not say the look is right. The current baselines show the stand-in bottle. Approved look targets are saved to this folder in plan 1B, on the Blender bottle.

## Tools

- Screenshots: Playwright (the parallax-threejs plugin's browser) or Chrome DevTools.
- Comparison and regression checks: the parallax-threejs plugin's `checkpoint` and `diff` skills.

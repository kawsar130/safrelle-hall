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

## Tools

- Screenshots: Playwright (the parallax-threejs plugin's browser) or Chrome DevTools.
- Comparison and regression checks: the parallax-threejs plugin's `checkpoint` and `diff` skills.

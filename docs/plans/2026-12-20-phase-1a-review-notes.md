# Phase 1A Review Notes

As of 2026-12-20. What was decided on the owner's behalf while [the inspection-stage plan](2026-12-06-inspection-stage.md) was built, and what is left over. Read this before writing plan 1B.

Phase 1A was built on branch `worktree-inspection-stage-1a` by one implementer agent per task, each followed by a reviewer, then one whole-branch review and one fix pass.

## Result

| Check | Result on the final commit |
| --- | --- |
| Unit tests | 75 pass |
| Type check | Clean |
| Browser tests (real GPU, desktop and phone) | 23 pass |
| Regression screenshots | 4 match their baselines |
| Draw calls / triangles | 10 / about 3,400 (limits 20 / 100,000) |
| Frame time | About 16.7 ms on this Mac (60 fps; capped by the screen, so headroom is not measured) |
| JavaScript, compressed | 234 KB (limit 500 KB) |
| Whole build, compressed | 506 KB (limit 2,000 KB) |

## Rulings made during the build

Each one was a place where the plan was silent, wrong, or could not be followed. Change any you disagree with.

| # | Ruling | Why | Cost if wrong |
| --- | --- | --- | --- |
| R1 | Node 24 is used through a path prefix and `.nvmrc`; your default Node was not changed | You asked for Node 24 for this project only | None |
| R2 | Playwright's Chromium was installed in Task 1 instead of Task 12 | The agents needed a browser for screenshots from Task 7 on | One earlier download |
| R3 | The first regression baselines exist in `e2e/baselines/` but are **not committed** | You have not looked at them yet | None |
| R4 | Nobody has listened to the sounds | An agent cannot hear | A wrong-sounding recipe is found late; cheap to change |
| R5 | The studio lighting was tuned beyond the plan's numbers: brighter panels, two extra lights, an exposure setting, a slight glow in the oil | The plan's numbers gave a flat, unlit bottle with a tan label | The plan's lighting numbers are out of date; `decisions.md` has the real ones |
| R6 | The background gradient is also drawn inside the 3D scene | Glass over a transparent canvas looked milky | One small texture |
| R7 | Tilting pivots at the bottle's base | It reads as tipping a bottle that stands on a surface, and matches the shadow | Change to a centre pivot if it feels wrong in the hand |
| R8 | The contact shadow is twice the bottle's footprint | At the planned size it was almost invisible from this camera | Revisit with the real bottle |
| R9 | Browser tests run one at a time | One GPU, 8 GB of memory, and a frame-time test | Slower test runs |
| R10 | The plugin setup step was done by the lead session; the real-phone check is left to you | As planned | None |
| R11 | No project `.mcp.json` was added | The plugin already provides the same servers; a copy would duplicate them and include one that fails | None; add one later if wanted |
| R12 | On touch screens the grab sound plays on the first sideways move, not on touch-down. Only one finger, and only the main mouse button, can hold the bottle | Scrolling past the bottle played two glass sounds every time, and a second finger made the bottle jump | The very first grab on a phone may be silent |
| R13 | The stacked layout (bottle on top, panel below) is used below 1024 px wide and in portrait. The side panel can scroll | With the plan's single 768 px breakpoint the panel covered the bottle on portrait tablets and was cut off on landscape phones | Replaces the plan's breakpoint |
| R14 | Six small review items were fixed in the final pass; the rest are listed below | They were cheap, and one broke a plan rule (a colour typed twice) | None |

## What you still need to do

- [ ] Look at the provisional screenshots and decide whether `e2e/baselines/` may be committed.
- [ ] Listen to the four sounds: grab, release, the ticks while turning, and "Add to cart". Check mute, and mute after a reload.
- [ ] Open the page on a real phone (`npm run dev -- --host`): frame rate, swipe to rotate, scroll past the bottle, sound after the first tap.
- [ ] Decide the tone mapper (in plan 1B, on the real bottle). First evidence from the stand-in: **Neutral** gives a parchment label and green-gold oil; **AgX**, the current default, makes the label grey and the oil pale. One reviewer found Neutral's label slightly peach.
- [ ] Decide what happens to the branch: merge into `main`, or keep it as it is.

## Left for later

None of these blocks the merge. Each was judged "fix later" by the whole-branch review.

**Look and feel (your call)**

- "Add to cart" is below the first screen on a 375 × 812 phone; you scroll to it.
- On phones the cart badge and mute button stay fixed and float over the light panel while scrolling.
- The small row labels (VOLUME, ORIGIN, NOTE) are Stone on Parchment at about 3.2:1 contrast, below the 4.5:1 guideline.
- During the add-to-cart drop, the bottle's cap passes behind the credit line.
- The colour of the plain (non-transmission) glass, `#2F4A26`, was the implementer's choice.
- The favicon is still the Vite template's logo.

**Robustness**

- If a pointer-up event is ever lost, the bottle cannot be grabbed again until reload (`src/stage/pointerGesture.ts`).
- If the stage fails half-way through starting, the part that was built is not cleaned up, and the error is not logged (`src/stage/StageCanvas.tsx`).
- The cart badge does not announce its count to screen readers; it needs `role="status"` (`src/ui/CartBadge.tsx`).
- In iPhone Low Power Mode the screen runs at 30 frames a second, and the quality scaler will read that as "slow" and lower the resolution.
- `validateCatalog` does not check that name, origin, fact and sizes exist.
- The variant listener in `StageCanvas` assumes the product never changes; guard it when product switching arrives.
- Mute does not cut a sound that is already playing (at most 0.4 s).

**Tests and tooling**

- The frame-time test cannot see below 16.7 ms. Plan 1B should measure GPU time to show headroom.
- The browser-test files, the Playwright config and `tools/` are not type-checked.
- The switch that includes or excludes the screenshot tests reads the command line for `@visual`; an environment variable would be sturdier.
- `tools/check-budgets.mjs` breaks on a folder path with spaces, and passes silently if a budget is missing from the file.
- The budget named `initialJsGzipKbMax` measures all JavaScript, not only the first chunk.
- Missing unit tests: settings read from storage; device checks at their exact limits; loop start and stop; the label loading race and `disposeBottle`; catalog duplicate ids and the hero rule.
- Two animation tests are weaker than their names (`src/app.test.tsx`).
- Small leftovers: an unused `--green` CSS variable; `gpuName()` runs on every stage start; `Sound.unlocked()` has no caller.
- `deno task checkpoint -- <label>` records the label as `--`; use `deno task checkpoint <label>`.

**Dropped** (judged not worth doing): the lint config from the template; float arithmetic on whole-dollar prices; a shadowed `window` option name; a looser assertion in the labels test; a possible tick stutter exactly on a 15° boundary; error text for a geometry merge that plan 1B replaces; a texture loader that throws synchronously (the real one never does); a unit test for the background gradient (the screenshots guard it); asserting the placeholder sound numbers (recordings replace them).

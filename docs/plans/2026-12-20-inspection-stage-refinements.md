# Inspection Stage Refinements Implementation Plan (Phase 1A, second pass)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Status:** implemented and merged into `main` on 2026-12-21. Written 2026-12-20 after the owner and the lead session both tried the Phase 1A build on desktop and phone sizes.

**Goal:** Make the inspection stage feel finished to use: truer colour, a sharper label, a balanced layout, a way to look closer, clear hints that the bottle can be turned, an add-to-cart motion that goes to the cart, a cart you can open, and a phone layout that fits one screen.

**Architecture:** No new libraries and no new architecture. The plain three.js stage in `src/stage/` gains a few methods (`setFrame`, `setZoom`, `screenBounds`); pure helpers for zoom, framing and screen-to-world maths go in `src/engine/` and `src/stage/framing.ts` where they can be unit-tested without a GPU. Layout stays in CSS, which tells the stage where to put the bottle through two custom properties. The cart view is React, reading the existing cart store.

**Tech Stack:** As Phase 1A: Node 24, TypeScript, Vite, three 0.187.0 (`WebGLRenderer`), React 19 (interface only), Zustand, GSAP (authored timelines only), Vitest + Testing Library, Playwright on the real GPU.

**Spec:** The twelve findings in the table below, plus the documents Phase 1A was built from: [the Phase 1A plan](2026-12-06-inspection-stage.md) (its Global Constraints still bind), [the Phase 1A review notes](2026-12-20-phase-1a-review-notes.md), [decisions.md](../decisions.md), [brand-bible.md](../brand/brand-bible.md), [lighting.md](../scene/lighting.md) and sections 1.5 and 1.6 of [the game-quality research](../research/2026-12-20-aaa-web-game-quality.md).

## As built: differences from this plan

The tasks below are kept as they were written. These are the places where the build differs from them (rulings Q4 to Q13 in the progress ledger).

- Q4: the white-face test uses a channel threshold of 235 (not 250) and yaws 0, 70, 110, 160, 250 and 340. The plan's test could not fail on the defect.
- Q5: the rim panel is at × 2 (it was × 8). A pale band on one side face near 160° and 340°, and a fainter front rim, are accepted until plan 1B.
- Q6: the closer view is not "2.4 ×". It frames the label: 74% of the stage height and at most 85% of its width. Its tests check ratios of the canvas height, not a fixed factor.
- Q7: in the stacked layout a 68 px inset (`--stage-closer-inset`) keeps the label clear of the top buttons. Tests check a gap of at least 6 px.
- Q8: the smallest print on the label stays unreadable on a phone, even in the closer view. Pinch zoom is out of scope.
- Q9: the inset is ignored when it would leave the label less than half the stage height. The camera then does not pan either.
- Q10: on low battery the full browser ran even a blank page at about 33.3 ms per frame (most likely its battery saver; likely, not proven). The frame-rate test used to fail then. Since the final review's fix wave, it compares the stage with the display's own frame interval, so it passes there with a "display capped" note. One run on mains power is still wanted, to confirm the stage holds the 33 ms budget at a full 60 frames per second.
- Q11: a variant turn is quiet (no ticks) until the visitor's next input. The plan's speed gate was removed.
- Q12: in "Add to cart" the bottle's centre is aimed at the badge. It shrinks early and rises late (scale `power2.out`, y `power2.in`, x `power1.out`). A test requires it to stay in frame.
- Q13: a press outside the cart returns focus to the badge only when focus would otherwise be lost.

## What this plan fixes

| # | Finding from using the page | Task |
| --- | --- | --- |
| 1 | The default colour treatment (AgX) makes the label grey and the oil pale; Neutral looks right | 2 |
| 2 | The bottle reads as a painted block, not glass with oil | Not here: needs the Blender model (plan 1B) |
| 3 | A white stripe covers the side face when the bottle is turned | 2 |
| 4 | The label is soft, and unreadable at phone size | 2, 3 |
| 5 | The bottle sits in the window's centre while the panel is on the left; on phones it is small | 4 |
| 6 | You cannot get closer to read the label | 6 |
| 7 | "Add to cart" sinks the bottle through its own shadow; it does not go to a cart | 9 |
| 8 | Nothing tells you the bottle can be dragged; it cannot be turned from the keyboard | 7 |
| 9 | Switching variant is an instant swap | 8 |
| 10 | The cart badge does nothing when clicked | 10 |
| 11 | The phone page is 160 px taller than the screen; some touch targets are under 44 px | 5 |
| 12 | Quality drops after a slow moment and never recovers | 3 |

## Choices made in this plan (owner: change any before work starts)

- **Neutral becomes the default tone mapper now.** It stays provisional until plan 1B confirms it on the real bottle. `?tone=agx` still shows AgX.
- **Looking closer** is a toggle, not free zoom: a "Look closer" button on the stage, a double-click or double-tap on the bottle, and the mouse wheel where the page itself cannot scroll. The camera moves 2.4 times closer and centres on the label. (As built it frames the label instead; see "As built" above.)
- **When idle, the bottle sways** about 20° each way around where you left it, instead of spinning all the way round. The stand-in has nothing on its back.
- **Switching variant gives the bottle one quick full turn,** and the label and oil change while its back faces you.
- **"Add to cart" flies the bottle to the cart badge:** it lifts, shrinks and arcs to the badge; then a bottle settles back in place.
- **The cart opens as a small panel** under the badge: lines, quantity, remove, subtotal. There is no checkout yet; the panel says so.
- **Phones (stacked layout):** the stage takes 58% of the screen height, and the variant buttons and "Add to cart" stay fixed at the bottom of the screen. The details scroll under them.
- **Phones may render at up to twice the screen's base resolution** (was 1.5 times), and quality can step back up, at most twice per visit.

## Before Task 1

- Work continues on branch `worktree-inspection-stage-1a`. Node 24 through the path prefix, as before.
- No new dependency is needed.
- The four provisional baseline screenshots in `e2e/baselines/` (never committed) show the old look. Task 11 replaces them. Until then, do not run `e2e/visual.spec.ts` and do not pass `--update-snapshots`.

## Global Constraints

- Every Global Constraint of [the Phase 1A plan](2026-12-06-inspection-stage.md) still binds: no React Three Fiber or drei; `three` 0.187.0 exact; built-in materials only, no custom GLSL; product data only from `catalog.json`; colours only from `PALETTE` or the CSS custom properties set from it, never typed twice; every mesh, group, material and texture named; no runtime requests to external hosts; no `Math.random` in `src/engine/` or `src/stage/`; sound never before a gesture and never throwing; our own scripts in `tools/`; the top-level `lib/`, `scripts/` and `test/` folders and `deno.json` are not edited.
- No new npm dependency.
- The rulings recorded in `decisions.md` on 2026-12-20 stand, in particular: stacked layout when `(max-width: 1023px), (orientation: portrait)`; touch grabs sound on the first sideways move; one pointer and the primary mouse button only.
- Test mode (`?test=1`) still renders the same pixels every time. In test mode: frozen clock, no idle motion, no variant turn, no add-to-cart motion, no drag hint, pixel ratio 1, fixed quality level, and the zoom and yaw are exactly what the URL says.
- Reduced motion (`prefers-reduced-motion: reduce`): no idle sway, no variant turn, no add-to-cart motion, no zoom easing (it jumps), no CSS animation. Everything still works.
- Tests are never edited or deleted to make a run pass. The only test changes allowed are the ones this plan names, each of which replaces an old rule with a new one. If any other test and this plan disagree, stop and report it.
- Touch targets are at least 44 × 44 CSS pixels.
- Copy voice: short sentences, concrete facts, no "premium" or "best quality".
- Budgets in `docs/budgets.json` are not raised.
- Commit with explicit paths, never `git add -A`. `e2e/baselines/` is committed only in the step that says the owner approved.

## Review Focus

1. **Variant changed twice quickly, or changed while the bottle is turning:** the bottle ends on the last variant chosen and is never left waiting to swap. Tests in Task 8.
2. **"Add to cart" pressed while looking closer, during a variant turn, or several times fast:** the count is right every time and the bottle ends at its rest position and size. Tests in Task 9.
3. **Last item removed, or quantity taken to zero, with the cart open:** the cart shows its empty line, the badge shows 0, nothing crashes, and focus is not lost. Tests in Task 10.
4. **Window resized or phone rotated between the side-by-side and stacked layouts, also while looking closer:** the bottle is re-framed and stays fully inside the stage. Tests in Tasks 4 and 6.
5. **Tab hidden and shown again:** the pause does not lower quality. Tests in Task 3.

---

## File Structure

| Path | Change | Responsibility |
| --- | --- | --- |
| `src/stage/testMode.ts` | Modify | URL options: adds `yaw` and `zoom`; default tone becomes Neutral |
| `src/stage/framing.ts` | Modify | Adds `projectBounds`, `frameCenterX`, `cameraPose`, `clientToWorld` |
| `src/stage/createStage.ts` | Modify | Adds `screenBounds`, `setFrame`, `setZoom`, keyboard turn, variant turn, fly-to-cart, visibility handling |
| `src/stage/studio.ts` | Modify | Rim retune; gradient centre |
| `src/stage/addToCartAnimation.ts` | Modify | Flight to a world point; shadow fade |
| `src/stage/StageCanvas.tsx` | Modify | Reads layout properties; hint; zoom button; canvas role, label and keys |
| `src/engine/rotationModel.ts` | Modify | Idle sway, `turnBy`, `spin` |
| `src/engine/zoomModel.ts` | Create | Eased 0-to-1 zoom value |
| `src/device/qualityScaler.ts` | Modify | Phone levels; recovery; `reset` |
| `src/state/cart.ts` | Modify | `setQuantity`, `remove` |
| `src/ui/CartBadge.tsx` | Modify | Becomes a button that opens the cart |
| `src/ui/CartPanel.tsx` | Create | The cart view |
| `src/ui/ZoomButton.tsx` | Create | "Look closer" toggle |
| `src/ui/ProductPanel.tsx` | Modify | Wraps variants and "Add to cart" in a buy block |
| `src/App.tsx`, `src/App.css` | Modify | Layout properties, sticky buy block, cart open state, target sizes |
| `public/favicon.svg` | Replace | The SH monogram |
| `e2e/inspection.spec.ts`, `e2e/visual.spec.ts`, `e2e/helpers.ts` | Modify / Create | New browser tests; shared helpers |
| `docs/decisions.md`, `docs/scene/lighting.md`, `docs/targets/README.md`, `docs/plans/2026-12-20-phase-1a-review-notes.md` | Modify | Record what changed |

Unit tests sit next to their files as `*.test.ts(x)`.

---

### Task 1: Test hooks (fixed yaw, screen bounds)

Later tasks need to look at the bottle from the side in a repeatable way and to know where it is on screen.

**Files:**
- Modify: `src/stage/testMode.ts`, `src/stage/framing.ts`, `src/stage/createStage.ts`, `src/stage/stage.test.ts`
- Create: `e2e/helpers.ts`

**Interfaces:**
- Consumes: `cameraDistanceForFill` (`framing.ts`), `Stage` (`createStage.ts`)
- Produces:
  - `TestMode` gains `yawDeg?: number` (from `yaw=`, any finite number, negative allowed; anything else is ignored)
  - `type ScreenRect = { left: number; top: number; right: number; bottom: number }`
  - `projectBounds(box: THREE.Box3, camera: THREE.Camera, rect: { left: number; top: number; width: number; height: number }): ScreenRect` — projects the box's eight corners and returns their bounds in the same pixel space as `rect`
  - `Stage.screenBounds(objectName?: string): ScreenRect` — bounds of the named object (default `'product'`) in client CSS pixels, from `new THREE.Box3().setFromObject(object)` and the canvas's `getBoundingClientRect()`
  - In test mode the stage shows the bottle at exactly `yawDeg` degrees of yaw (0 when absent) and 0 pitch
  - `e2e/helpers.ts`: `openStage(page, query: string): Promise<void>` (goes to `/?test=1&${query}` and waits for `canvas[data-rendered="true"]`) and `bounds(page, objectName?: string): Promise<ScreenRect>`

- [ ] **Step 1: Write the failing tests** (added to `src/stage/stage.test.ts`)

```ts
it('reads a fixed yaw for test mode', () => {
  expect(parseTestMode('?test=1&yaw=90').yawDeg).toBe(90);
  expect(parseTestMode('?test=1&yaw=-45.5').yawDeg).toBe(-45.5);
  expect(parseTestMode('?test=1&yaw=abc').yawDeg).toBeUndefined();
});
it('projects the bottle box to screen pixels', () => {
  const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 10);
  camera.position.set(0, 0.1375, cameraDistanceForFill(0.275, 30, 0.6));
  camera.lookAt(0, 0.1375, 0); camera.updateMatrixWorld();
  const box = new THREE.Box3(new THREE.Vector3(-0.029, 0, -0.029), new THREE.Vector3(0.029, 0.275, 0.029));
  const b = projectBounds(box, camera, { left: 0, top: 0, width: 1000, height: 1000 });
  expect((b.left + b.right) / 2).toBeCloseTo(500, 0);
  expect(b.bottom - b.top).toBeGreaterThan(590);
  expect(b.bottom - b.top).toBeLessThan(630);
});
```

- [ ] **Step 2: Run to verify they fail** — `npx vitest run src/stage/stage.test.ts` — Expected: FAIL (`yawDeg` undefined for 90; `projectBounds` not exported).
- [ ] **Step 3: Implement** the three source changes and `e2e/helpers.ts`. Move the two existing helpers the spec files share (if any) into `e2e/helpers.ts` without changing what they do.
- [ ] **Step 4: Add a browser test** to `e2e/inspection.spec.ts`: `a fixed yaw turns the bottle` — `openStage(page, 'yaw=90')`, then `window.scene.getObjectByName('product').rotation.y` is within 0.001 of `Math.PI / 2`, and `bounds(page)` has `right > left` and `bottom > top` inside the canvas's box.
- [ ] **Step 5: Run** — `npx vitest run && npm run typecheck && npm run test:e2e` — Expected: all PASS.
- [ ] **Step 6: Commit** — `git add src/stage e2e/helpers.ts e2e/inspection.spec.ts && git commit -m "test: add fixed-yaw test mode and screen bounds"`

---

### Task 2: Truer colour, sharper label, no white side stripe

**Files:**
- Modify: `src/stage/testMode.ts`, `src/stage/createStage.ts`, `src/stage/studio.ts`, `src/stage/stage.test.ts`, `e2e/inspection.spec.ts`, `e2e/helpers.ts`

**Interfaces:**
- Consumes: `openStage`, `bounds` (Task 1)
- Produces:
  - `parseTestMode` returns `tone: 'neutral'` unless the URL says `tone=agx`
  - Label textures get `anisotropy = renderer.capabilities.getMaxAnisotropy()` before they are used
  - `e2e/helpers.ts`: `blownFraction(page): Promise<number>` — renders one frame, reads the pixels inside `bounds(page)` straight from the WebGL context, and returns the share whose red, green and blue are all 250 or more

- [ ] **Step 1: Change the tone test.** In `src/stage/stage.test.ts`, the test `reads test options from the URL` currently expects `parseTestMode('?tone=sepia')` to equal `{ enabled: false, tone: 'agx' }`. This plan replaces that rule: change the expected tone to `'neutral'`, and add `expect(parseTestMode('?tone=agx').tone).toBe('agx')`.
- [ ] **Step 2: Run to verify it fails** — `npx vitest run src/stage/stage.test.ts` — Expected: FAIL on the tone.
- [ ] **Step 3: Implement the default tone and the anisotropy.** For anisotropy, wrap the loader in `createStage` so the texture is set up before `oilBottle` receives it: `loader.loadAsync(url).then((t) => { t.anisotropy = max; return t })`, keeping the pending-label counting as it is.

- [ ] **Step 4: Write the failing browser tests** (`e2e/inspection.spec.ts`, desktop project only)

- `the label is filtered for sharp angles`: `openStage(page, '')`, then `window.scene.getObjectByName('label').material.map.anisotropy` is greater than 1.
- `no face of the bottle is blown out to white`: for each variant in `early-harvest`, `late-harvest` and each yaw in `0, 60, 110, 180, 250, 300`: `openStage(page, 'variant=<v>&yaw=<y>')` and `expect(await blownFraction(page)).toBeLessThan(0.03)`.

`blownFraction` body, in `page.evaluate`: call `renderer.render(scene, camera)`, then `gl.readPixels` on the bounds rectangle converted to buffer pixels (multiply by `renderer.getPixelRatio()`, flip y against the canvas's height), count pixels with all three channels ≥ 250, divide by the pixel count.

- [ ] **Step 5: Run to verify the white-stripe test fails** — `npx playwright test e2e/inspection.spec.ts -g "blown out"` — Expected: FAIL for at least one side view (the report from using the page saw it near yaw 110 on Late Harvest). If every case already passes, report that with the measured fractions before changing any light.
- [ ] **Step 6: Retune the rim.** Lower or re-aim `rim-light` and, if needed, the `rim` panel in `src/stage/studio.ts` until the test passes, keeping a thin cool rim visible on the right edge in the front view. Check by screenshot at yaw 0 and yaw 110 for both variants (throwaway script and screenshots under the plan workspace, as in Phase 1A). Report the old and new values.
- [ ] **Step 7: Run** — `npx vitest run && npm run typecheck && npm run test:e2e` — Expected: all PASS.
- [ ] **Step 8: Commit** — `git add src/stage e2e && git commit -m "fix: default to the Neutral tone mapper, filter the label, tame the rim light"`

---

### Task 3: Quality that recovers, sharper phones

**Files:**
- Modify: `src/device/qualityScaler.ts`, `src/device/device.test.ts`, `src/stage/createStage.ts`

**Interfaces:**
- Produces:
  - `qualityLevels('low')` → `[{ pixelRatio: 2, transmission: false }, { pixelRatio: 1.5, transmission: false }, { pixelRatio: 1, transmission: false }]`; `'high'` is unchanged
  - `type QualityScalerOptions = { slowMs?: number; fastMs?: number; window?: number; recoverWindows?: number; maxRecoveries?: number; ignoreAboveMs?: number }` — defaults 22, 14, 90, 4, 2, 250
  - `createQualityScaler(levelCount, opts?)` returns `{ sample(frameMs: number): number; level(): number; reset(): void }`. After each full window: an average above `slowMs` moves one level cheaper and clears the fast streak; an average below `fastMs` adds one to the fast streak, and when the streak reaches `recoverWindows` the level moves one step better, if it is not already best and fewer than `maxRecoveries` recoveries have happened; any other average clears the streak. `reset()` drops the partial window and the fast streak, and keeps the level.
  - The stage stops sampling while `document.hidden` is true and, when the page becomes visible again, calls `scaler.reset()` and skips the first frame interval. The `visibilitychange` listener is removed in `dispose()`.

- [ ] **Step 1: Replace two tests and add three** in `src/device/device.test.ts`. This plan replaces the old rules "low tier has two levels" and "quality never steps back up".

```ts
it('lists quality levels per tier', () => {
  expect(qualityLevels('high')[0]).toEqual({ pixelRatio: 2, transmission: true });
  expect(qualityLevels('low')).toEqual([
    { pixelRatio: 2, transmission: false }, { pixelRatio: 1.5, transmission: false }, { pixelRatio: 1, transmission: false },
  ]);
});
it('steps down on slow frames and recovers after sustained fast frames, at most twice', () => {
  const s = createQualityScaler(4);
  for (let i = 0; i < 270; i++) s.sample(30);
  expect(s.level()).toBe(3);
  for (let i = 0; i < 360; i++) s.sample(8);
  expect(s.level()).toBe(2);
  for (let i = 0; i < 360; i++) s.sample(8);
  expect(s.level()).toBe(1);
  for (let i = 0; i < 3600; i++) s.sample(8);
  expect(s.level()).toBe(1);
});
it('a slow window breaks the fast streak', () => {
  const s = createQualityScaler(4);
  for (let i = 0; i < 90; i++) s.sample(30);
  for (let i = 0; i < 270; i++) s.sample(8);
  for (let i = 0; i < 90; i++) s.sample(30);
  for (let i = 0; i < 270; i++) s.sample(8);
  expect(s.level()).toBe(2);
  for (let i = 0; i < 90; i++) s.sample(8);
  expect(s.level()).toBe(1);
});
it('frames that are neither slow nor fast change nothing', () => {
  const s = createQualityScaler(4);
  for (let i = 0; i < 90; i++) s.sample(30);
  for (let i = 0; i < 3600; i++) s.sample(17);
  expect(s.level()).toBe(1);
});
it('reset drops a half-collected window', () => {
  const s = createQualityScaler(4);
  for (let i = 0; i < 89; i++) s.sample(60);
  s.reset();
  for (let i = 0; i < 89; i++) s.sample(8);
  expect(s.level()).toBe(0);
});
```

The existing test `ignores the long frame after a hidden tab` stays as it is.

- [ ] **Step 2: Run to verify they fail** — `npx vitest run src/device` — Expected: FAIL.
- [ ] **Step 3: Implement** the scaler and the stage's visibility handling.
- [ ] **Step 4: Add a browser test** (`e2e/inspection.spec.ts`): `a hidden tab does not lower quality` — on `/`, wait 1 s, dispatch a `visibilitychange` with `document.hidden` overridden to `true`, wait 500 ms, override back to `false` and dispatch again, wait 2 s, expect `window.__stage.stats().level` to be 0.
- [ ] **Step 5: Run** — `npx vitest run && npm run typecheck && npm run test:e2e` — Expected: all PASS.
- [ ] **Step 6: Commit** — `git add src/device src/stage/createStage.ts e2e/inspection.spec.ts && git commit -m "feat: let quality recover and render phones at up to 2x"`

---

### Task 4: Frame the bottle in the free space

**Files:**
- Modify: `src/stage/framing.ts`, `src/stage/studio.ts`, `src/stage/createStage.ts`, `src/stage/StageCanvas.tsx`, `src/brand/theme.ts`, `src/ui/NoWebGLFallback.tsx`, `src/App.css`, `src/stage/stage.test.ts`, `e2e/inspection.spec.ts`

**Interfaces:**
- Consumes: `bounds` (Task 1)
- Produces:
  - CSS on `.stage`: side-by-side layout `--stage-inset-left: 444px; --stage-fill: 0.62; --stage-center-x: calc((444px + 100%) / 2)`; stacked layout `--stage-inset-left: 0px; --stage-fill: 0.84; --stage-center-x: 50%`. (444 = panel left 32 + panel width 380 + gap 32.)
  - `frameCenterX(canvasWidthPx: number, insetLeftPx: number): number` — `(insetLeft + width) / 2 / width`, clamped to 0.5–0.85
  - `Stage.setFrame(frame: { centerX: number; fill: number }): void` — sets the camera distance from `fill` and shifts the picture with `camera.setViewOffset(w, h, (0.5 - centerX) * w, 0, w, h)` so the bottle's centre lands at `centerX` of the canvas width; redraws the background gradient centred at the same x. `resize()` re-applies the current frame.
  - `createBackgroundGradient(colours, aspect, centerX = 0.5)`
  - `stageBackgroundCss(category: string, centerX = '50%'): string` — the default keeps today's string; `StageCanvas` and `NoWebGLFallback` pass `'var(--stage-center-x, 50%)'`
  - `StageCanvas` reads `--stage-inset-left` and `--stage-fill` from the `.stage` element with `getComputedStyle` on mount and whenever that element resizes, and calls `stage.setFrame`

- [ ] **Step 1: Write the failing unit test**

```ts
it('centres the bottle in the space the panel leaves free', () => {
  expect(frameCenterX(1440, 444)).toBeCloseTo(0.654, 3);
  expect(frameCenterX(375, 0)).toBe(0.5);
  expect(frameCenterX(500, 444)).toBe(0.85);
});
```

- [ ] **Step 2: Run to verify it fails** — `npx vitest run src/stage/stage.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement.**

- [ ] **Step 4: Write the browser tests**

- `the bottle sits in the middle of the free space` (desktop project): `openStage(page, '')`; with `b = bounds(page)`: `(b.left + b.right) / 2` is within 12 px of 942, and `(b.bottom - b.top) / 900` is between 0.60 and 0.67.
- `the bottle fills the phone stage` (phone project): `(b.bottom - b.top)` divided by the canvas height is between 0.80 and 0.90; `b` lies fully inside the canvas's box; the centre is within 6 px of the canvas's centre.
- `re-frames when the layout changes` (desktop project): `openStage`, `page.setViewportSize({ width: 800, height: 1000 })`, wait for the next frame, `bounds` lies fully inside the canvas's box and its centre is within 8 px of the canvas's centre; set the viewport back to 1440 × 900 and expect the centre within 12 px of 942 again.

- [ ] **Step 5: Run** — `npx vitest run && npm run typecheck && npm run test:e2e` — Expected: all PASS.
- [ ] **Step 6: Visual check** — screenshots at 1440 × 900 and 375 × 812 (throwaway script, saved under the plan workspace): the green glow is centred behind the bottle in both, and there is no seam where the panel ends. Report what the images show.
- [ ] **Step 7: Commit** — `git add src e2e/inspection.spec.ts && git commit -m "feat: frame the bottle in the space beside the panel"`

---

### Task 5: Phone layout that fits one screen

**Files:**
- Modify: `src/ui/ProductPanel.tsx`, `src/App.css`, `src/ui/ui.test.tsx`, `e2e/inspection.spec.ts`
- Replace: `public/favicon.svg` (copy of `docs/brand/assets/monogram.svg`)

**Interfaces:**
- Produces:
  - `ProductPanel` wraps the variant radio group and the "Add to cart" button in `<div className="panel-buy">`. Roles, names and order of everything inside are unchanged.
  - Stacked layout: `.stage` is `58svh` tall; `.panel-buy` is `position: sticky; bottom: 0` with the panel's Parchment background, a hairline on top, and bottom padding of `max(16px, env(safe-area-inset-bottom))`; `.top-right` is `position: absolute` (it scrolls away with the stage instead of floating over the panel)
  - `.mute-button` and `.cart-badge` are 44 × 44; each variant option is at least 44 px tall, in every layout

- [ ] **Step 1: Write the failing tests**

Unit (`src/ui/ui.test.tsx`): `keeps the variants and the add button in one buy block` — render `ProductPanel`; the "Add to cart" button and the "Variant" radio group share an ancestor with class `panel-buy`.

Browser (`e2e/inspection.spec.ts`, phone project): `everything needed to buy is on the first phone screen` — `openStage(page, '')` at scroll 0: the "Add to cart" button's box has `bottom ≤ 812` and `top ≥` the canvas's bottom; `bounds(page)` lies fully inside the viewport; the "Mute sound" button, the cart badge and each variant option measure at least 44 px in both directions.

- [ ] **Step 2: Run to verify they fail** — Expected: FAIL (no `panel-buy`; the button is below 812).
- [ ] **Step 3: Implement.** The existing phone tests (`phone layout does not cover the bottle`, the swipe scroll) must pass unchanged: the page still scrolls, because the details are taller than the space above the buy block.
- [ ] **Step 4: Run** — `npx vitest run && npm run typecheck && npm run test:e2e` — Expected: all PASS.
- [ ] **Step 5: Visual check** — screenshots at 375 × 812 at scroll 0 and scrolled to the end, and at 768 × 1024: nothing overlaps the bottle, the buy block has a clear top edge, and the details are readable when scrolled. Report what the images show.
- [ ] **Step 6: Commit** — `git add src public/favicon.svg e2e/inspection.spec.ts && git commit -m "feat: fit the phone layout on one screen with a fixed buy block"`

---

### Task 6: Look closer

**Files:**
- Create: `src/engine/zoomModel.ts`, `src/ui/ZoomButton.tsx`
- Modify: `src/stage/framing.ts`, `src/stage/testMode.ts`, `src/stage/createStage.ts`, `src/stage/StageCanvas.tsx`, `src/App.css`, `src/engine/engine.test.ts`, `src/stage/stage.test.ts`, `src/ui/ui.test.tsx`, `e2e/inspection.spec.ts`

**Interfaces:**
- Consumes: `stepSpring` (`src/engine/spring.ts`), `setFrame` (Task 4), `bounds` (Task 1)
- Produces:
  - `createZoomModel(opts: { reducedMotion: boolean }): { set(closer: boolean): void; toggle(): void; closer(): boolean; update(dt: number): number }` — `update` returns a value from 0 (normal) to 1 (closer) that follows the target through `stepSpring` with stiffness 90 and damping 19, clamped to 0–1. With `reducedMotion` it returns the target at once.
  - `const ZOOM_FACTOR = 2.4`
  - `cameraPose(dims: { heightM: number; labelCenterYM: number }, fovDeg: number, fill: number, zoom: number): { y: number; z: number }` — `z` goes from `d = cameraDistanceForFill(heightM, fovDeg, fill)` to `d / ZOOM_FACTOR`, and `y` from `heightM / 2` to `labelCenterYM`, both linearly in `zoom`. The camera looks straight ahead at `(0, y, 0)`.
  - `TestMode` gains `zoom?: boolean` (true for `zoom=1`). In test mode the zoom value is exactly 0 or 1.
  - `StageOptions.onZoomChange?(closer: boolean): void`; `Stage.setZoom(closer: boolean): void`; `Stage.zoomed(): boolean`
  - Inputs on the canvas: `dblclick` toggles; `wheel` moves closer (deltaY < 0) or back (deltaY > 0) only when `ctrlKey` is set or the page cannot scroll (`document.scrollingElement.scrollHeight <= window.innerHeight`), and only then calls `preventDefault()`
  - `<ZoomButton closer={boolean} onToggle={() => void} />` — a 44 × 44 button with accessible name `Look closer` and `aria-pressed={closer}`, placed at the bottom right of the stage by `StageCanvas`, which keeps the `closer` state in step with `onZoomChange`

- [ ] **Step 1: Write the failing unit tests**

```ts
// src/engine/engine.test.ts
it('eases closer and back without overshoot', () => {
  const z = createZoomModel({ reducedMotion: false });
  z.set(true); let v = 0, peak = 0;
  for (let i = 0; i < 120; i++) { v = z.update(1 / 60); peak = Math.max(peak, v); }
  expect(v).toBeCloseTo(1, 2); expect(peak).toBeLessThanOrEqual(1);
  z.toggle();
  for (let i = 0; i < 120; i++) v = z.update(1 / 60);
  expect(v).toBeCloseTo(0, 2); expect(z.closer()).toBe(false);
});
it('jumps when motion is reduced', () => {
  const z = createZoomModel({ reducedMotion: true });
  z.set(true);
  expect(z.update(0)).toBe(1);
});
// src/stage/stage.test.ts
it('moves the camera closer and to the label when zoomed', () => {
  const dims = { heightM: 0.275, labelCenterYM: 0.0891 };
  const far = cameraPose(dims, 30, 0.6, 0), near = cameraPose(dims, 30, 0.6, 1);
  expect(far.y).toBeCloseTo(0.1375, 6);
  expect(far.z).toBeCloseTo(cameraDistanceForFill(0.275, 30, 0.6), 6);
  expect(near.z).toBeCloseTo(far.z / 2.4, 6);
  expect(near.y).toBeCloseTo(0.0891, 6);
});
it('reads the zoom test option', () => {
  expect(parseTestMode('?test=1&zoom=1').zoom).toBe(true);
  expect(parseTestMode('?test=1').zoom).toBeUndefined();
});
// src/ui/ui.test.tsx
it('shows whether the view is closer', async () => {
  const onToggle = vi.fn();
  render(<ZoomButton closer={true} onToggle={onToggle} />);
  const b = screen.getByRole('button', { name: 'Look closer' });
  expect(b).toHaveAttribute('aria-pressed', 'true');
  await userEvent.click(b);
  expect(onToggle).toHaveBeenCalledTimes(1);
});
```

- [ ] **Step 2: Run to verify they fail** — `npx vitest run` — Expected: FAIL in the three files.
- [ ] **Step 3: Implement.** The stage uses `cameraPose` every frame with the current fill and zoom value, then re-applies the view offset from Task 4.

- [ ] **Step 4: Write the browser tests**

- `looking closer enlarges the label` (both projects): on `/`, read `bounds(page, 'label')`; click "Look closer"; after 1.2 s the label's on-screen height is at least 2 times what it was and "Look closer" has `aria-pressed="true"`; click again; after 1.2 s the height is within 2 px of the first value.
- `double-click toggles the closer view` (desktop project): double-click the canvas → "Look closer" is pressed.
- `the closer view survives a layout change` (desktop project): `openStage(page, 'zoom=1')`, set the viewport to 800 × 1000, wait a frame: `bounds(page, 'label')` lies fully inside the canvas's box.
- `reduced motion jumps to the closer view` (desktop project): with `reducedMotion: 'reduce'`, click "Look closer"; within 100 ms the label's height is already at least 2 times.

- [ ] **Step 5: Run** — `npx vitest run && npm run typecheck && npm run test:e2e` — Expected: all PASS.
- [ ] **Step 6: Visual check** — screenshots of `?test=1&zoom=1` at 1440 × 900 and 375 × 812: the label fills most of the stage and its text can be read; the button does not cover the label. Report what the images show, including how sharp the small text is.
- [ ] **Step 7: Commit** — `git add src e2e/inspection.spec.ts && git commit -m "feat: add a closer view of the label"`

---

### Task 7: Show that the bottle turns; keyboard; idle sway

**Files:**
- Modify: `src/engine/rotationModel.ts`, `src/engine/engine.test.ts`, `src/stage/createStage.ts`, `src/stage/StageCanvas.tsx`, `src/App.css`, `src/stage/stageCanvas.test.tsx`, `e2e/inspection.spec.ts`

**Interfaces:**
- Consumes: `Stage.setZoom`, `Stage.zoomed` (Task 6)
- Produces:
  - `ROTATE` replaces `idleSpeed` with `idleSwayRad: 0.35` and `idleSwayPeriodS: 8`
  - Idle motion: `idleDelayS` after the last input, the target yaw becomes `rest + idleSwayRad * sin(2π * t / idleSwayPeriodS)`, where `rest` is the target yaw at the moment idling began and `t` counts from that moment. Any input ends it and leaves the target where it is.
  - `createRotationModel(...)` also returns `turnBy(rad: number): void` — moves the target yaw, counts as input, is not a drag
  - `Stage.turnBy(rad: number): void`
  - The stage sets `canvas.dataset.dragging = 'true'` while a pointer holds the bottle and removes it on release; CSS gives the canvas `cursor: grab`, and `cursor: grabbing` while dragging
  - `StageCanvas` renders the canvas with `role="application"` (it takes arrow keys), `aria-label="<product name>, 3D view"`, `tabIndex={0}` and a visible focus ring. Keys on the focused canvas: ArrowLeft and ArrowRight call `stage.turnBy(∓Math.PI / 12)`; Enter and Space toggle the closer view. Each handled key calls `preventDefault()`.
  - `StageCanvas` renders `<p className="stage-hint" data-testid="stage-hint">` with `Drag to turn`, or `Swipe to turn` when `matchMedia('(pointer: coarse)')` matches. It is removed after the first grab, the first arrow key, or 8 seconds; it is never rendered in test mode.

- [ ] **Step 1: Write the failing unit tests** (`src/engine/engine.test.ts`; `run` is the helper already in that file)

```ts
it('sways around its rest angle when idle, silently', () => {
  const m = createRotationModel({ reducedMotion: false, idle: true });
  run(m, 3);
  let max = -Infinity, min = Infinity, ticks = 0;
  for (let i = 0; i < 8 * 60; i++) {
    const p = m.update(1 / 60);
    max = Math.max(max, p.yaw); min = Math.min(min, p.yaw); if (p.tick) ticks++;
  }
  expect(max).toBeGreaterThan(0.3); expect(max).toBeLessThan(0.37);
  expect(min).toBeLessThan(-0.3); expect(min).toBeGreaterThan(-0.37);
  expect(ticks).toBe(0);
});
it('turns by a step and waits before swaying again', () => {
  const m = createRotationModel({ reducedMotion: false, idle: true });
  m.turnBy(Math.PI / 12);
  expect(run(m, 2).yaw).toBeCloseTo(Math.PI / 12, 2);
});
```

The existing tests `turns by itself after 3 idle seconds, silently` and `never turns by itself with reduced motion` stay as they are and must still pass.

Component test (`src/stage/stageCanvas.test.tsx`; that file already mocks `createStage` to throw for one test — for this test make the mock return a stub stage whose methods are `vi.fn()`): `names the canvas and shows the hint` — the canvas has role `application` and the name `Koroneiki Extra Virgin Olive Oil, 3D view`; the hint reads `Drag to turn`; pressing ArrowRight on the focused canvas calls the mocked stage's `turnBy` with `Math.PI / 12` and removes the hint.

- [ ] **Step 2: Run to verify they fail** — `npx vitest run src/engine src/stage` — Expected: FAIL.
- [ ] **Step 3: Implement.**

- [ ] **Step 4: Write the browser tests** (desktop project)

- `the cursor shows the bottle can be grabbed`: on `/`, the canvas's computed cursor is `grab`; during a `page.mouse` drag (after `mouse.down()`), it is `grabbing`; after `mouse.up()`, `grab` again.
- `the hint goes away after the first drag`: the hint is visible on `/`; after a drag across the canvas it is gone; on `/?test=1` it is never there.
- `arrow keys turn the bottle`: focus the canvas, press ArrowRight three times, wait 1 s: the `product` group's `rotation.y` is within 0.05 of `Math.PI / 4`.
- `idle motion keeps the label in view`: on `/`, sample `rotation.y` every 500 ms for 12 s: every sample is between −0.4 and 0.4, and the largest minus the smallest is more than 0.3.

- [ ] **Step 5: Run** — `npx vitest run && npm run typecheck && npm run test:e2e` — Expected: all PASS.
- [ ] **Step 6: Commit** — `git add src e2e/inspection.spec.ts && git commit -m "feat: hint that the bottle turns, add keyboard turning and an idle sway"`

---

### Task 8: A turn when the variant changes

**Files:**
- Modify: `src/engine/rotationModel.ts`, `src/engine/engine.test.ts`, `src/stage/createStage.ts`, `e2e/inspection.spec.ts`

**Interfaces:**
- Produces:
  - `createRotationModel(...)` also returns `spin(rad: number): void` — adds `rad` to the target yaw and counts as input. From the call until the shown yaw has settled on the target (within 0.02 rad and slower than 0.05 rad/s), `tick` stays false. A `pointerDown` or `turnBy` ends that quiet period at once. `spinning(): boolean` is true during the quiet period.
  - `Stage.setVariant(v)`: when motion is allowed (not reduced motion, not test mode), it calls `rotation.spin(2 * Math.PI)`, remembers `v` as pending, and applies it with `setBottleVariant` on the first frame where the shown yaw has passed half of that turn. If `setVariant` is called again while `rotation.spinning()` is still true, no second spin starts: before the swap the newer variant replaces the pending one, and after the swap it is applied at once. When motion is not allowed, it applies the variant at once, as today.

- [ ] **Step 1: Write the failing unit tests**

```ts
it('spins a full turn quietly and settles', () => {
  const m = createRotationModel({ reducedMotion: false, idle: false });
  m.spin(Math.PI * 2);
  const out = run(m, 2);
  expect(out.yaw).toBeCloseTo(Math.PI * 2, 2);
  expect(out.ticks).toBe(0);
  expect(m.spinning()).toBe(false);
});
it('reports that it is spinning until it settles', () => {
  const m = createRotationModel({ reducedMotion: false, idle: false });
  expect(m.spinning()).toBe(false);
  m.spin(Math.PI * 2); m.update(1 / 60);
  expect(m.spinning()).toBe(true);
});
it('a drag after a spin ticks again', () => {
  const m = createRotationModel({ reducedMotion: false, idle: false });
  m.spin(Math.PI * 2); run(m, 2);
  m.pointerDown(0, 0); m.pointerMove(100, 0); m.pointerUp();
  expect(run(m, 2).ticks).toBeGreaterThanOrEqual(3);
});
```

- [ ] **Step 2: Run to verify they fail** — `npx vitest run src/engine` — Expected: FAIL (`spin` is not a function).
- [ ] **Step 3: Implement.**

- [ ] **Step 4: Write the browser tests** (desktop project; `liquidHex` reads `window.scene.getObjectByName('liquid').material.color.getHexString()`)

- `changing variant turns the bottle once and swaps the oil`: on `/`, click "Late Harvest"; within 2 s `liquidHex` is `c9a227` and `rotation.y` is within 0.1 of `2 * Math.PI`.
- `two quick changes end on the last one`: click "Late Harvest" then, 100 ms later, "Early Harvest"; after 2.5 s `liquidHex` is `8fa02a`, the "Early Harvest" radio is checked, and `rotation.y` is within 0.1 of `2 * Math.PI`.
- `reduced motion swaps without turning`: with `reducedMotion: 'reduce'`, click "Late Harvest"; within 300 ms `liquidHex` is `c9a227` and `rotation.y` is within 0.01 of 0.

- [ ] **Step 5: Run** — `npx vitest run && npm run typecheck && npm run test:e2e` — Expected: all PASS. The existing test `switches variant and adds twice` must still pass unchanged.
- [ ] **Step 6: Commit** — `git add src e2e/inspection.spec.ts && git commit -m "feat: turn the bottle once when the variant changes"`

---

### Task 9: "Add to cart" goes to the cart

**Files:**
- Modify: `src/stage/framing.ts`, `src/stage/addToCartAnimation.ts`, `src/stage/createStage.ts`, `src/stage/StageCanvas.tsx`, `src/ui/CartBadge.tsx`, `src/App.css`, `src/stage/stage.test.ts`, `src/app.test.tsx`, `e2e/inspection.spec.ts`

**Interfaces:**
- Consumes: the view offset from Task 4 (the screen-to-world maths must use the camera's current projection)
- Produces:
  - `clientToWorld(camera: THREE.PerspectiveCamera, rect: { left: number; top: number; width: number; height: number }, clientX: number, clientY: number, planeZ = 0): THREE.Vector3` — the point on the plane `z = planeZ` under that screen position
  - `createAddToCartAnimation(target: THREE.Object3D, shadow: THREE.Mesh, enabled: boolean): { play(to?: THREE.Vector3): void; kill(): void }`
    - `play`: kill any running timeline and restore the rest pose and the shadow's opacity. Then: 0.08 s up by 0.01 m (`power1.out`); 0.45 s to `to`, with x on `power1.in` and y on `power2.out` so the path arcs, scale to 0.16 of rest (`power2.in`), shadow opacity to 0; 0.06 s scale to 0.01; then set the position back to rest with scale 0.86 of rest, and 0.4 s to rest scale (`back.out(1.6)`) with the shadow's opacity back to its rest value.
    - With no `to`, the flight goes to rest + (0.25, 0.3, 0).
    - `kill` stops and restores position, scale and shadow opacity.
  - `Stage.playAddToCart(toClient?: { x: number; y: number }): void` — converts with `clientToWorld` and the canvas's box
  - `CartBadge`'s root element carries `data-cart-target`. `StageCanvas`, when `addCount` goes up, passes the centre of `document.querySelector('[data-cart-target]')` to `playAddToCart`, or nothing if there is no such element.
  - `.cart-badge-bump` gets `animation-delay: 0.45s`, so the badge bumps as the bottle arrives. The number itself still changes at once.

- [ ] **Step 1: Update the animation's existing tests and add new ones.** In `src/app.test.tsx`, the calls to `createAddToCartAnimation(target, enabled)` gain a shadow mesh as the second argument (`new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.5 }))`). Their assertions are not changed. Add:

```ts
// src/stage/stage.test.ts
it('finds the world point under a screen position', () => {
  const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 10);
  camera.position.set(0, 0.1375, 0.855); camera.lookAt(0, 0.1375, 0); camera.updateMatrixWorld();
  const rect = { left: 0, top: 0, width: 1000, height: 1000 };
  const mid = clientToWorld(camera, rect, 500, 500);
  expect(mid.x).toBeCloseTo(0, 5); expect(mid.y).toBeCloseTo(0.1375, 5); expect(mid.z).toBeCloseTo(0, 5);
  expect(clientToWorld(camera, rect, 500, 0).y).toBeCloseTo(0.1375 + 0.855 * Math.tan(Math.PI / 12), 4);
});
```

And in `src/app.test.tsx`, `restores the shadow when the flight is killed`: build a group and the shadow mesh above, create the animation enabled, `play(new THREE.Vector3(0.3, 0.3, 0))`, then advance the timeline to about 0.3 s the same way the existing mid-way kill test in that file advances it. Expect, at that point, the shadow's opacity to be below 0.5 and the group's `position.x` to be above 0 (so the test cannot pass without the flight running). Then `kill()` and expect the opacity to be exactly 0.5, the position `[0, 0, 0]` and the scale `[1, 1, 1]`.

- [ ] **Step 2: Run to verify they fail** — `npx vitest run` — Expected: FAIL (`clientToWorld` missing; the shadow is not restored).
- [ ] **Step 3: Implement.**

- [ ] **Step 4: Write the browser tests** (`sample` reads the `product` group's position and scale and the `contact-shadow` material's opacity)

- `the bottle flies toward the cart and comes back` (desktop project): on `/`, note `sample`; click "Add to cart"; sampling every 50 ms for 600 ms, the largest x and the largest y are both more than 0.05 above rest and the smallest scale is under 0.3; at 1.6 s position, scale and shadow opacity equal the first sample (within 0.001).
- `adding while looking closer still ends at rest` (desktop project): click "Look closer", wait 1.2 s, click "Add to cart" three times 150 ms apart; at 2 s the badge reads `Cart, 3 items` and position and scale are at rest.
- `adding during a variant turn still ends at rest` (desktop project): click "Late Harvest" and, 100 ms later, "Add to cart"; at 2.5 s the badge reads `Cart, 1 item`, `liquidHex` is `c9a227`, and position and scale are at rest.
- `the add motion is visible on a phone` (phone project): at scroll 0, click "Add to cart"; over the next 600 ms the smallest scale sampled is under 0.3, and the canvas's box is fully inside the viewport the whole time.

The existing test `works with reduced motion` must still pass unchanged.

- [ ] **Step 5: Run** — `npx vitest run && npm run typecheck && npm run test:e2e` — Expected: all PASS.
- [ ] **Step 6: Commit** — `git add src e2e/inspection.spec.ts && git commit -m "feat: fly the bottle to the cart badge on add"`

---

### Task 10: A cart you can open

**Files:**
- Create: `src/ui/CartPanel.tsx`
- Modify: `src/state/cart.ts`, `src/state/cart.test.ts`, `src/ui/CartBadge.tsx`, `src/ui/ui.test.tsx`, `src/App.tsx`, `src/App.css`, `src/app.test.tsx`, `e2e/inspection.spec.ts`

**Interfaces:**
- Consumes: `cartStore`, `selectCount`, `selectSubtotalUsd`, `CartLine` (`src/state/cart.ts`); `getProduct`, `getVariant`, `formatPrice` (`src/data/catalog.ts`)
- Produces:
  - `cartStore` actions `setQuantity(productId: string, variantId: string, quantity: number): void` and `remove(productId: string, variantId: string): void`. `setQuantity` throws `RangeError` unless `quantity` is an integer ≥ 0; values above 99 become 99; 0 removes the line; a line that is not in the cart is left alone. Neither action changes `addCount`.
  - `<CartBadge count={number} open={boolean} onToggle={() => void} />` — a `<button type="button">` with `aria-label="Cart, {n} items"` (`1 item` when n = 1), `aria-expanded={open}`, `aria-controls="cart-panel"`, and `data-cart-target`
  - `<CartPanel lines={CartLine[]} subtotalUsd={number} onSetQuantity={(productId: string, variantId: string, quantity: number) => void} onRemove={(productId: string, variantId: string) => void} onClose={() => void} />` — `<section id="cart-panel" role="dialog" aria-label="Cart">`. Per line: the product name, the variant name, buttons named `Decrease quantity` and `Increase quantity` around the quantity, the line total, and a button named `Remove`. Then a row `Subtotal` with the total. With no lines it shows exactly `Your cart is empty.` and no subtotal. Last line of the panel, always: `Checkout opens with the store.` A button named `Close cart`.
  - `App` holds `cartOpen`. Opening moves focus to "Close cart"; closing (the close button, Escape, a click outside the panel and the badge, or clicking the badge again) returns focus to the badge. If the focused control disappears because its line was removed, focus moves to "Close cart".
  - CSS: fixed below the top-right buttons; `width: min(360px, calc(100vw - 24px))`; Parchment; `max-height: calc(100svh - 96px)` with scrolling

- [ ] **Step 1: Write the failing tests**

```ts
// src/state/cart.test.ts
it('sets a quantity, and zero removes the line', () => {
  const s = cartStore.getState();
  s.add('olive-oil-koroneiki', 'early-harvest');
  s.setQuantity('olive-oil-koroneiki', 'early-harvest', 3);
  expect(selectCount(cartStore.getState())).toBe(3);
  expect(selectSubtotalUsd(cartStore.getState())).toBe(114);
  expect(cartStore.getState().addCount).toBe(1);
  s.setQuantity('olive-oil-koroneiki', 'early-harvest', 0);
  expect(cartStore.getState().lines).toEqual([]);
});
it('caps a quantity at 99 and rejects bad numbers', () => {
  const s = cartStore.getState();
  s.add('olive-oil-koroneiki', 'early-harvest');
  s.setQuantity('olive-oil-koroneiki', 'early-harvest', 500);
  expect(selectCount(cartStore.getState())).toBe(99);
  expect(() => s.setQuantity('olive-oil-koroneiki', 'early-harvest', -1)).toThrow(RangeError);
  expect(() => s.setQuantity('olive-oil-koroneiki', 'early-harvest', 1.5)).toThrow(RangeError);
  expect(selectCount(cartStore.getState())).toBe(99);
});
it('leaves the cart alone for a line that is not in it, and removes one that is', () => {
  const s = cartStore.getState();
  s.add('olive-oil-koroneiki', 'early-harvest');
  s.setQuantity('olive-oil-koroneiki', 'late-harvest', 2);
  expect(cartStore.getState().lines).toHaveLength(1);
  s.remove('olive-oil-koroneiki', 'early-harvest');
  expect(cartStore.getState().lines).toEqual([]);
});
```

```tsx
// src/ui/ui.test.tsx
const line = { productId: 'olive-oil-koroneiki', variantId: 'late-harvest', quantity: 2 };
it('lists what is in the cart', () => {
  render(<CartPanel lines={[line]} subtotalUsd={76} onSetQuantity={vi.fn()} onRemove={vi.fn()} onClose={vi.fn()} />);
  const dialog = screen.getByRole('dialog', { name: 'Cart' });
  ['Koroneiki Extra Virgin Olive Oil', 'Late Harvest', 'Subtotal', 'Checkout opens with the store.']
    .forEach(t => expect(within(dialog).getByText(t)).toBeInTheDocument());
  expect(within(dialog).getAllByText('$76.00').length).toBeGreaterThan(0);
});
it('changes quantity and removes', async () => {
  const onSet = vi.fn(), onRemove = vi.fn();
  render(<CartPanel lines={[line]} subtotalUsd={76} onSetQuantity={onSet} onRemove={onRemove} onClose={vi.fn()} />);
  await userEvent.click(screen.getByRole('button', { name: 'Increase quantity' }));
  expect(onSet).toHaveBeenCalledWith('olive-oil-koroneiki', 'late-harvest', 3);
  await userEvent.click(screen.getByRole('button', { name: 'Decrease quantity' }));
  expect(onSet).toHaveBeenLastCalledWith('olive-oil-koroneiki', 'late-harvest', 1);
  await userEvent.click(screen.getByRole('button', { name: 'Remove' }));
  expect(onRemove).toHaveBeenCalledWith('olive-oil-koroneiki', 'late-harvest');
});
it('says when the cart is empty', () => {
  render(<CartPanel lines={[]} subtotalUsd={0} onSetQuantity={vi.fn()} onRemove={vi.fn()} onClose={vi.fn()} />);
  expect(screen.getByText('Your cart is empty.')).toBeInTheDocument();
  expect(screen.queryByText('Subtotal')).not.toBeInTheDocument();
});
```

```tsx
// src/app.test.tsx
it('opens and closes the cart, keeping focus', async () => {
  render(<App />);
  await userEvent.click(screen.getByRole('button', { name: 'Add to cart' }));
  const badge = screen.getByRole('button', { name: 'Cart, 1 item' });
  await userEvent.click(badge);
  expect(screen.getByRole('dialog', { name: 'Cart' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Close cart' })).toHaveFocus();
  await userEvent.keyboard('{Escape}');
  expect(screen.queryByRole('dialog', { name: 'Cart' })).not.toBeInTheDocument();
  expect(badge).toHaveFocus();
});
it('removing the last item leaves an empty, open cart', async () => {
  render(<App />);
  await userEvent.click(screen.getByRole('button', { name: 'Add to cart' }));
  await userEvent.click(screen.getByRole('button', { name: 'Cart, 1 item' }));
  await userEvent.click(screen.getByRole('button', { name: 'Remove' }));
  expect(screen.getByText('Your cart is empty.')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Cart, 0 items' })).toBeInTheDocument();
  expect(document.activeElement).not.toBe(document.body);
});
```

The existing badge test `labels the cart badge` renders `<CartBadge count={1} />`; add `open={false} onToggle={vi.fn()}` to that call and leave its assertions as they are.

- [ ] **Step 2: Run to verify they fail** — `npx vitest run` — Expected: FAIL.
- [ ] **Step 3: Implement.**

- [ ] **Step 4: Write the browser test** (both projects): `the cart shows, changes and empties` — on `/`, add twice; click the badge; the dialog shows `$76.00`; click "Increase quantity" → the dialog shows `$114.00` and the badge reads `Cart, 3 items`; click "Remove" → `Your cart is empty.` and `Cart, 0 items`; press Escape → the dialog is gone. On the phone project also check the dialog's box lies inside the viewport.
- [ ] **Step 5: Run** — `npx vitest run && npm run typecheck && npm run test:e2e` — Expected: all PASS.
- [ ] **Step 6: Visual check** — screenshots of the open cart with one line at 1440 × 900 and 375 × 812: it reads as part of the same design as the product panel (fonts, Parchment, hairlines, Saffron only where the brand rules allow), and nothing is clipped. Report what the images show.
- [ ] **Step 7: Commit** — `git add src e2e/inspection.spec.ts && git commit -m "feat: open the cart from the badge"`

---

### Task 11: New baselines, budgets, docs, owner's look

**Files:**
- Modify: `e2e/visual.spec.ts`, `docs/decisions.md`, `docs/scene/lighting.md`, `docs/targets/README.md`, `docs/plans/2026-12-20-phase-1a-review-notes.md`, this plan's status line
- Replace (after the owner looks): `e2e/baselines/*.png`

**Interfaces:**
- Consumes: everything from Tasks 1–10

- [ ] **Step 1: Extend the regression spec.** Keep the two variant front views. Add, for `early-harvest`: `yaw=90` (side), `yaw=180` (back) and `zoom=1` (closer). Names: `inspection-standin-<variant>.png`, `inspection-side.png`, `inspection-back.png`, `inspection-closer.png`. The tone-preview test stays.
- [ ] **Step 2: Create the new baselines once.** Run: `npx playwright test e2e/visual.spec.ts --grep @visual --update-snapshots`. This replaces the four old provisional baselines, which were never committed and show the old look. Then run the same command without `--update-snapshots` twice — Expected: PASS both times. If a second run differs, report which image and by how much; do not update again.
- [ ] **Step 3: Check the budgets** — `npm run build && npm run budgets` — Expected: exit code 0. Report the three numbers and `stats()` draw calls and triangles for the front view and the closer view.
- [ ] **Step 4: Update docs.**
  - `docs/decisions.md` (newest first, dated with the day the work is done): Neutral is the default tone mapper, provisional until plan 1B; phones render at up to 2× and quality can recover twice; the bottle is framed in the space beside the panel, 62% of the stage height side by side and 84% stacked; the stacked stage is 58svh with a fixed buy block; the idle motion is a sway of about 20°; a variant change turns the bottle once; "Add to cart" flies the bottle to the badge; the closer view (2.4×, centred on the label); the cart panel, with no checkout yet.
  - `docs/scene/lighting.md`: in the inspection table, change "Product size on screen" to the two framing values above, and note the rim values after the retune.
  - `docs/targets/README.md`: list the new baseline names.
  - `docs/plans/2026-12-20-phase-1a-review-notes.md`: under "Left for later", remove the items this plan fixed (the add button below the first phone screen; the floating badge and mute button; the favicon; the cart badge's missing role, now a button) and add any new leftovers the reviews of this plan produce.
  - This plan: change the status line to "implemented, awaiting the owner's review".
- [ ] **Step 5: Final check** — Run: `npx vitest run && npm run typecheck && npm run test:e2e && npm run build && npm run budgets` — Expected: all PASS.
- [ ] **Step 6: Commit the code and docs, not the baselines**

```bash
git add e2e/visual.spec.ts docs
git commit -m "test: extend the regression views; docs: record the refinement decisions"
```

- [ ] **Step 7: Owner's look.** Show the owner the new baselines (front for both variants, side, back, closer; desktop and phone) and the AgX/Neutral previews. Ask them to try the page: turn, look closer, change variant, add to cart, open the cart, on desktop and on a real phone, with sound. Commit `e2e/baselines/` only after they have looked.

---

## Out of Scope

- The Blender bottle, real label finishes, the asset pipeline and target approval: plan 1B.
- Free zoom by pinch or drag-to-pan; a label on the back of the stand-in; recorded sounds.
- Checkout, saving the cart between visits, other products, the store.
- The "left for later" items in [the review notes](2026-12-20-phase-1a-review-notes.md) that this plan does not name.

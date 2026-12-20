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
| R3 | The first regression baselines exist in `e2e/baselines/` but are **not committed** (replaced and committed on 2026-12-20, `ed873bc`) | You have not looked at them yet | None |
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
- [ ] Decide the tone mapper (in plan 1B, on the real bottle). Neutral is now the default, provisionally (changed in the 2026-12-20 refinement pass); `?tone=agx` still shows AgX. First evidence from the stand-in: **Neutral** gives a parchment label and green-gold oil; **AgX**, the earlier default, makes the label grey and the oil pale. One reviewer found Neutral's label slightly peach.
- [ ] Decide what happens to the branch: merge into `main`, or keep it as it is.

## Left for later

Items fixed by the [refinement pass](2026-12-20-inspection-stage-refinements.md) were removed from this list: the add button below the first phone screen, the floating badge and mute button, the favicon, the cart badge's missing role (it is now a button; since the final review, a hidden status region also announces each change of the count, which the button alone did not), and the cap passing behind the credit line (the old drop was replaced by the flight to the badge). New leftovers are in the section "Refinement pass (2026-12-20)" below.

None of these blocks the merge. Each was judged "fix later" by the whole-branch review.

**Look and feel (your call)**

- The small row labels (VOLUME, ORIGIN, NOTE) are Stone on Parchment at about 3.2:1 contrast, below the 4.5:1 guideline.
- The colour of the plain (non-transmission) glass, `#2F4A26`, was the implementer's choice.

**Robustness**

- If a pointer-up event is ever lost, the bottle cannot be grabbed again until reload (`src/stage/pointerGesture.ts`).
- If the stage fails half-way through starting, the part that was built is not cleaned up, and the error is not logged (`src/stage/StageCanvas.tsx`).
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

## Refinement pass (2026-12-20)

The [refinement plan](2026-12-20-inspection-stage-refinements.md) changed colour, label sharpness, layout, the closer view, hints, the variant turn, the add-to-cart flight, the cart panel and the phone layout. Each of its 11 tasks was built by one implementer agent and checked by a reviewer.

### Rulings Q1 to Q13

| # | What was decided | Why | Cost if wrong |
| --- | --- | --- | --- |
| Q1 | Node 24 through the path prefix, as in Phase 1A | You asked for Node 24 for this project only | None |
| Q2 | Visual checks use a throwaway Playwright script and screenshots in the work folder | The implementer agents have no browser window | None |
| Q3 | Nobody listens to the sounds; you do, at the end | An agent cannot hear | A wrong-sounding change is found late; it is cheap to fix |
| Q4 | The white-face test uses a channel threshold of 235 (not 250) and yaws 0, 70, 110, 160, 250 and 340 | The plan's version could not fail on the defect it was written for. The limit stays at 3% | None |
| Q5 | The rim panel stays at × 2. The pale band that remains near 160° and 340° is accepted until plan 1B | It is a soft light reflected in a flat glass face. The real bottle's shape will change it. Dimming more loses the rim | The stand-in still flashes pale on one face. The front rim is fainter |
| Q6 | The closer view frames the label (74% of the stage height, at most 85% of its width), not a fixed 2.4 × | A fixed factor over-zooms on phones, where the bottle already fills 84% | The plan's text is out of date; the docs record the real rule |
| Q7 | In the stacked layout a 68 px inset keeps the label clear of the top buttons. Tests check a gap of at least 6 px | A gap of under one pixel would fail on smaller phones | The label is slightly smaller in the phone closer view |
| Q8 | The smallest print on the label stays unreadable on a phone, even in the closer view | A toggle cannot fix it. Free pinch zoom is out of scope | You may want pinch zoom or a second zoom step later |
| Q9 | The inset is ignored when it would leave the label under half the stage height. The camera then does not pan either | The inset exists to clear the top buttons, which sit far to the side on a short, wide stage | None known |
| Q10 | The frame-rate failure was the machine, not the code | The Mac was on low battery. Full Chromium ran even a blank page at about 33.3 ms per frame; the headless shell ran it at 16.7 ms. The test also failed with Task 8's changes reverted. Most likely the browser's battery saver; likely, not proven. Since the final review's fix wave, the test compares the stage with the display's own frame interval. On low battery it now passes with a "display capped" note | On a capped display the test cannot show whether the stage holds 33 ms at 60 frames per second. One run on mains power is still wanted to confirm it |
| Q11 | A variant turn is quiet (no ticks) until the visitor's next input. The plan's speed gate was removed | The gate also dropped ticks for slow drags. The fix stays inside the spin path | A spring still settling after a spin never ticks. That is intended |
| Q12 | The flight aims the bottle's centre at the badge. It shrinks early and rises late (scale `power2.out`, y `power2.in`, x `power1.out`). A test keeps it in frame and within 80 px of the badge | The plan's easing raised a full-size bottle out of the window | The plan's easing text is out of date; the docs record the real values |
| Q13 | A press outside the cart returns focus to the badge only when focus would be lost (it is on `body`) | A browser test first proved the loss. A press on another control keeps focus there | None known |

### Left for later

The final review of the whole branch fixed some of these items. They were removed from this list (see "Final review" below).

**Rotation and sound**

- The yaw option in the URL accepts forms such as `0x10` and `1e2`, and there is no test that a missing yaw leaves the key absent.
- A grab followed by a variant change starts a second turn while the bottle is held.
- The browser test for a grab during a turn leaves the pointer held and does not check the variant afterwards.
- The browser test for a fixed yaw does not check that the bottle's screen bounds change with the yaw.
- On a touch screen the compatibility mouse-down event may arrive after the zero timeout, so a tap on plain ground could still leave focus on `body`. This is unverified, because the browser tests run on desktop only.

**Closer view**

- `applyFrame` falls back silently when the CSS custom properties are missing or invalid.
- No test checks that the in-scene gradient and the CSS gradient share a centre, and there is no unit test for the `centerX` arguments.
- The footer credit line is still centred on the window, not on the free space. In the desktop closer view it touches the bottle's edge.
- The mouse wheel rule has no test. Ctrl + wheel over the canvas also blocks the browser's page zoom there.
- Touch double-tap depends on the browser sending `dblclick`. The button is the fallback.
- A new stage starts at zoom 0 for one frame before a carried-over closer view applies.
- A mouse double-click plays the grab and release sounds twice.
- The label's share of the stage jumps from 0.5 to 0.74 at a stage height of about 272 px (by ruling Q9).
- Escape does not leave the closer view.
- No test goes from the stacked layout to side by side while looking closer.

**Hint and keyboard**

- The `dismissHintRef` indirection is awkward, and the hint timer restarts if reduced motion flips.
- No tests cover the modifier-key guard, or `data-dragging` clearing on pointer cancel and on dispose. No failing test was run first for this task.

**Add to cart**

- The 0.45 s badge bump delay also applies when nothing flies (fallback page, test mode).
- `clientToWorld`'s default fallback only suits a bottle at the origin.
- The `SNAP_S` comment should say it exists so the timeline can be seeked.
- A resize or zoom during the flight leaves it aimed at the old point.
- The in-frame test's sampling window is narrow and could be flaky on a slow machine.
- No unit test plays two real `play` calls in a row.

**Cart**

- `add` is not capped at 99, and "Increase quantity" becomes disabled while it has focus at 99.
- Escape ignores `defaultPrevented`.
- No tests cover listener removal, focus staying put when the count changes with the panel open, or a `NaN` in the store.
- `aria-controls` names an id that is absent while the panel is closed.

**Phone layout**

- The fixed buy block's last 8 px of padding sit below the fold on an 812 × 375 screen. The button is still reachable.
- The favicon's "SH" falls back to Georgia, because favicons cannot load web fonts. Convert it to paths when the labels are done.
- `index.html` has no `viewport-fit=cover`, so the safe-area padding is always 16 px.

**Tests**

- The white-face test runs 12 cases in one test and stops at the first failure.
- The quality scaler has no unit test for a fast streak that completes at level 0, or for `reset()` clearing the fast streak.
- The hidden-tab browser test could be flaky on a very slow machine.
- The two slow-drag tests move faster than the removed speed gate, so they would not catch it coming back.
- A second test call in `ui.test.tsx` gained the new required props. No assertion changed, but the implementer did not report it.
- A unit test uses a 20 ms time-based wait.
- No test covers a variant change after the swap but before the spin settles, or a sway after a turn. One test uses a loose `toBeCloseTo` and one has `before - 0` noise.

### For the owner to check

Look items the reviews marked for your look:

- The front rim of the stand-in is fainter than before (ruling Q5), and one side face still shows a pale band near 160° and 340°.
- The fixed buy block on a phone is opaque Parchment, while the panel is 92%, so it reads as a slightly lighter band.
- On a phone the drag hint overlaps the bottle's base and its shadow slightly.
- The add-to-cart flight goes sideways first and then up, an L-shaped curve. Is it what you want?
- On a phone the cart panel is 92% Parchment, so the bottle shows through faintly and the panel covers the top half of it.
- Pressing "Add to cart" with the mouse while the cart is open closes the cart. It counts as a press outside the panel.
- On a phone scrolled down, the badge is out of view, so the flight ends at the top of the visible stage. A short confirmation inside the fixed buy block (for example, the button reads "Added" for a second) is a possible design choice. It is not built.

Things nobody could check:

- The sounds. Nobody has heard them: grab, release, the ticks while turning, "Add to cart". Check mute, and mute after a reload.
- A real phone: frame rate, swipe to rotate, scroll past the bottle, double-tap, the closer view, the cart panel, sound after the first tap.
- Neutral is the default tone mapper only provisionally. Plan 1B confirms it on the real bottle.
- The smallest print on the label (about 4 CSS px tall on a phone) stays unreadable even in the closer view (ruling Q8). Decide if you want pinch zoom or a second zoom step.
- Run the tests once on mains power. On low battery the full browser ran even a blank page at about 33.3 ms per frame. Most likely this is the browser's battery saver; likely, not proven (ruling Q10). The test `keeps a playable frame rate` used to fail then. Since the final review's fix wave, it first measures the display's own frame interval on a blank page. It allows the stage up to 5% above that interval when it is more than the budget, and it adds a "display capped" note. So it passes on low battery. One run on mains power is still wanted, to confirm the stage holds the 33 ms budget at a full 60 frames per second.
- The regression baselines in `e2e/baselines/` were committed on 2026-12-20 (`ed873bc`), at the owner's request after seeing them. They show the stand-in bottle and are valid on this Mac only.

### Final review (2026-12-20)

A final review looked at the whole branch. It found two important problems:

- On a phone scrolled to the end, "Add to cart" flew the bottle off the screen. The badge was above the screen, and the flight aimed at it. Now the flight ends inside the part of the stage that is on screen. With a hidden badge, or no stage on screen, it plays without a target.
- Screen readers did not hear the new cart count. A button whose name changes is not announced. Now a hidden status region says "Cart, N items" after each change.

It also found smaller items. In the closer view the arriving bottle was too large (about 250 px tall) and half cut off; its size now follows the camera distance. The canvas now tells keyboard users what the keys do, and a held Enter or Space toggles the closer view only once. The arrow-key test now measures a difference, so the idle sway cannot break it. The frame-rate test now compares with the display's own frame interval. Two docs lines were corrected, and three small code tidy-ups were made. All of these are fixed in this wave, with tests.

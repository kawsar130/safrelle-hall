# Real bottle: review notes (Phase 1B)

This file holds the notes for [the Real Bottle plan](2026-12-24-real-bottle.md): the numbers from Task 1, rulings made during the build, the look critic's reports and the phone results.

## Known state

Measured before any work on the real bottle, so that later tasks can be compared with it. The code at this commit was the same as `main`; only documents had uncommitted changes.

| What | Desktop | Phone |
| --- | --- | --- |
| Date | 2026-12-24 | 2026-12-24 |
| Commit | `1f77859` | `1f77859` |
| Frame time | 16.67 ms | 16.67 ms |
| Blank-page frame time | 16.70 ms | 16.70 ms |
| Quality level | 0 | 0 |
| Draw calls | 10 | 6 |
| Triangles | 3420 | 2300 |
| Cost of one render (approximate) | about 1.7 to 1.8 ms | about 0.2 to 0.3 ms |

The "Desktop" and "Phone" columns are the two browser test projects, both run on this Mac.

`npm run build && npm run budgets` printed:

- JavaScript (gzip): 237.5 KB of 500 KB
- dist/ total (gzip): 509.9 KB of 2000 KB
- Largest file: 0.83 MB of 25 MB (`dist/assets/index-B43q-tVN.js`)

### How it was measured

- Node `v24.18.0`, TypeScript `Version 7.1.2`.
- Fast checks (format check, lint, type check, unit tests, guard): all passed. Unit tests: 228 passed in 20 files.
- `npm run test:e2e` (both projects together): 63 passed, 27 skipped, 0 failed. "keeps a playable frame rate" passed on both projects, but this run does not print its numbers.
- Second run, only the frame rate and render budget tests (the frame times, draw calls and triangles in the table come from this run): 4 passed, 0 skipped, 0 failed.
- `npx playwright test e2e/visual.spec.ts --grep @visual`: 12 passed, 0 skipped, 0 failed (10 baseline pictures and 2 tone preview tests).
- State of the Mac: charger in. Chrome was closed, but three idle windowless Chrome processes started by other tools were left running.
- Load average (`uptime`) just before `npm run test:e2e`: 13.05, 5.49, 3.19. This is high. The cause was not checked; `npm ci` and the unit tests had run about a minute before, which is the likely reason. Every test still passed in that run, the frame-rate test too.
- Load average just before the second run (the one in the table): 1.97, 3.81, 2.96.
- Other work on this Mac at the same time: the look critic agent (see the next section) was reading the ten baseline pictures while `npm ci` ran, and it had finished before the browser tests started. No agent of this project worked during the browser tests or the screenshot comparison.
- Cost of one render: added on 2026-12-26, with the code of the stats readout (Task 3) on top of `3b3ba42`. It is the stand-in bottle, measured by `measureRenderCost(60)` in the test "reports the cost of one frame", run three times on each project. Desktop: 1.83, 1.73 and 1.71 ms. Phone: 0.20, 0.25 and 0.26 ms.
- These numbers are approximate. Test mode draws at pixel ratio 1, both projects run on this Mac's graphics chip and not on a real phone, and readings taken on a busy Mac two days earlier went from 0.3 to 3.6 ms. Use them to compare the real bottle with the stand-in on this Mac, not as the cost on a phone.
- State of the Mac on 2026-12-26: charger in, Chrome closed, load average 1.89 before the full browser run. Two idle windowless Chrome processes started by other tools were left running. That run, with the stats readout: 71 passed, 27 skipped, 0 failed. The screenshot comparison after it: 12 passed, so the ten baseline pictures still match.

## Look review of the stand-in: proof that the rubric can fail

Date: 2026-12-24. Task 2 Step 2 of [the plan](2026-12-24-real-bottle.md). The `look-critic` agent was given the ten stand-in baselines in `e2e/baselines/` and [the rubric](../quality-rubric.md), and nothing else. The plan expects the stand-in to fail, at least on criteria 1 and 8. It failed: criterion 1 got 3, criterion 8 got 2, and the average is 3.8. So the rubric is not too soft, and its wording was not changed because of this run. (One sentence was made clearer later; see the end of this section.)

When this review ran, the agent file `.claude/agents/look-critic.md` still said that the rubric does not exist yet. The critic was told in its task that this sentence is out of date, and it used the rubric. The sentence was removed from the agent file afterwards, in the same commit as this report.

The critic's report follows, whole. Only the heading levels were changed, so that it fits into this file.

### Look review: inspection stage, ten baseline screenshots

**Did I build any of this?** No. I built no part of what I was shown, and I changed nothing in the project. A few enlarged crops are in my scratchpad folder.

**Scored with:** `docs/quality-rubric.md`, then the brand bible, `docs/scene/lighting.md`, the catalog, `docs/decisions.md` and the Phase 1B plan.

**What the pictures show:** the stand-in bottle, not the real Blender bottle (`docs/targets/README.md`, "Regression baselines"). A low result is expected. It measures the stand-in and is not a verdict on the Phase 1B work.

**Missing views:** `turned` and `plain-glass`. This affects criteria 5 and 9. I looked at all ten pictures. The colours below are single pixels read from the image files, after lighting and tone mapping, so they are not the material settings.

### Criteria

#### 1. Glass reads as glass: 3/10

- **Judged on:** `front-early`, `side`, `back`, `closer`.
- **Matches:** There is a warm line on the left edge and a thin cool line on the right edge. The neck looks hollow and see-through. No face is white or grey.
- **Does not match:**
  - The body is one flat sheet of green. All five points I sampled on the `side` face, from top to bottom and left to right, are exactly `#9AA54A`. `lighting.md`, "Materials that sell luxury", asks for `transmission` 1, `ior` 1.5 and low roughness; none of that can be seen on the flat faces.
  - There is no thick clear base. The oil runs almost to the floor, with only a dark green line about 6 px high under it. The catalog asks for "slight thickness at the base".
  - The catalog asks for "dark green tinted glass". The body reads as light lime green.
  - No highlight flows along the shoulder. It stops at a hard seam.
- **Best change:** Give the glass real wall thickness and a clear, thick base, with a soft gradient reflection running down the faces.

#### 2. Oil reads as a liquid inside: 4/10

- **Judged on:** `front-early`, `front-late`, `side`.
- **Matches:** The two variants are clearly different: `#9AA54A` for Early and `#D0A748` for Late on desktop, against `#8FA02A` and `#C9A227` in the catalog's `variants[].colors`. The hues are right, but paler than the catalog on desktop. The phone is closer for Early (`#818E32`).
- **Does not match:**
  - There is no believable fill line. The colour stops at the join between the shoulder and the neck, so it looks like a painted part and not a liquid surface.
  - The oil has no depth, no darker edges from thickness and no bending of light. It reads as a solid block.
  - On desktop it reaches almost to the outline, so it seems to be on the glass and not inside it.
- **Best change:** Inset the oil behind a visible glass wall and end it in a level surface with a thin bright line at the shoulders.

#### 3. Label paper: 4/10

- **Judged on:** `closer`, `closer-phone`.
- **Matches:** The paper is matt, with no shine. It sits straight and covers the front face.
- **Does not match:**
  - No grain. A full row of 250 pixels across the paper in `closer` is one single colour. The brand bible asks for "slightly textured", and `lighting.md` for a "normal map with fine paper grain".
  - The colour is peach-pink, `#F0DCC9`, not Parchment `#F4EEE2`.
  - The label is a flat card. It does not follow the glass round the corners (Phase 1B plan, choice 2: it wraps 4 mm into each front corner). In `closer-phone` its edges stick out past the oil and it seems to float.
- **Best change:** Add the paper grain and wrap the label into the corners. Correcting the pink cast comes next.

#### 4. Label print: 4/10

- **Judged on:** `closer`, `front-late`.
- **Matches:** Nothing is clipped. All the text can be read in `closer`. The band is right in both variants: olive `#5B641D` (brand value `#5B6B2F`) and brass `#B48547` (brand value `#B08D57`), both allowing for the lighting. The order of the content follows the label system.
- **Does not match:**
  - The serif is not Cormorant Garamond (brand bible, "Typography"). It is a heavier, wider fallback that looks like Georgia. The page's own panel title shows the right font next to it, so the difference is easy to see.
  - The small text looks like Helvetica or Arial, not Inter.
  - "Koroneiki" is so wide that it almost touches the frame.
  - The bottle number is missing. The brand bible's finish for olive oil is "Brass foil, numbered bottle".
  - The print is slightly soft in `closer`.
- **Best change:** Use the label art with its text converted to shapes in the brand fonts, and add the number line.

#### 5. Foil: 2/10

- **Judged on:** `closer` and `front-early` only. **The `turned` view is missing**, so the rubric's real test, whether the metal changes while the paper stays the same, could not be made. This score is provisional.
- **Matches:** The wordmark, short rule and frame are in a brass colour close to `#B08D57`.
- **Does not match:** They look like flat tan ink, with no highlight or change of brightness. `lighting.md` asks for a "metalness map, low roughness". The number is missing, so one of the three foil parts is not there.
- **Best change:** Add a metal mask for the wordmark, frame and number, then take the `turned` picture.

#### 6. Cap: 5/10

- **Judged on:** `front-early`, `front-early-phone`.
- **Matches:** It reads as metal, with clear bright and dark vertical bands. It is not yellow paint. The middle is about `#BB914D`, near Aged Brass `#B08D57`.
- **Does not match:**
  - There are no grip grooves at any distance, and the rubric asks for them at normal distance.
  - No brushed grain. The catalog says "Brushed brass screw cap".
  - The left third is strong orange (`#CA7213` at one point), so it leans to copper.
  - It is a plain cylinder with hard edges.
- **Best change:** Add the grip grooves and a small rounded edge. They will also break up the orange band.

#### 7. Light and framing: 7/10

- **Judged on:** `front-early`, `front-early-phone`.
- **Matches:**
  - The bottle measures about 63% of the stage height on desktop (target 62%) and about 87% on the phone (target 84%). Both are close.
  - Warm light comes from the left and a thin cool rim shows on the right.
  - The background is a soft gradient in the category's olive colour, and the shadow is soft.
- **Does not match:**
  - The key light can be seen on the cap and the edge only. The body and the label are evenly lit, so there is no feeling of light from the _upper_ left.
  - On desktop the shadow is a wide, faint oval with no darker line where the bottle touches the floor, so the bottle floats slightly. On the phone the shadow almost disappears into the dark background.
- **Best change:** Make the shadow smaller and darker at the contact line. After that, let the key light fall off across the body.

#### 8. Shape: 2/10

- **Judged on:** `front-early`, `side`, `closer`.
- **Matches:** The tall square body is believable for 500 ml, and the vertical corners are rounded. I see no facets in `closer`, but that view shows no strong curves. The pictures show no broken pixels where the label meets the glass; flicker itself cannot be judged from still pictures.
- **Does not match:**
  - The shoulders are a straight-sided, sloping cone, not rounded. The Phase 1B plan asks for "shoulders that curve softly into a short round neck".
  - The shoulder's lower corners stick out past the body, with a dark gap under them.
  - The neck is wider than the top of the shoulder and overhangs it. The parts look stacked, not made as one piece.
- **Best change:** Replace it with one continuous bottle shape with curved shoulders, as Task 6 plans.

#### 9. Phone: 5/10

- **Judged on:** `front-early-phone`, `closer-phone`. **The `plain-glass` view is missing**, so the cheaper glass was not judged as its own view. This score is provisional.
- **Matches:** It reads at once as a bottle of olive oil. The glass is a little better than on desktop: a darker wall shows round the oil and a dark base shows under it. The framing is good and the main text is clear.
- **Does not match:** The oil is still a flat block, and the stepped shoulder is just as visible. In `closer-phone` the label looks like a card in front of the bottle. "CRETE, GREECE" and "Cold-pressed in October" can hardly be read there; `docs/decisions.md` (2026-12-20, the closer view row) already accepts this.
- **Best change:** The new bottle shape with the oil set inside the glass.

#### 10. Photograph test: 2/10

- **Judged on:** `front-early`.
- **Matches:** The composition, the background and the calm mood suit a product picture.
- **Does not match:** At a glance it is clearly computer-made: flat body colour, cone shoulder, overlapping parts, flat label. The research's Phase 1 row asks for "One product you would believe is a photo".
- **Best change:** The real bottle shape, with glass and oil that show depth.

### Blockers

**None found.**

| Blocker | Result |
| --- | --- |
| Colour in neither document | Not a blocker, by my judgement. The paper shows as `#F0DCC9`, but the label file uses Parchment `#F4EEE2`, so I read the pink as the effect of the light and tone mapping. A stricter reader could disagree. The cap's orange is the same case |
| Saffron in the 3D scene | None. The orange on the cap is a warm reflection. The saffron "Add to cart" button is page interface, which the brand bible allows |
| Text unreadable in `closer` | None on desktop. I applied this to `closer` as written, not to `closer-phone`, where two small lines nearly fail. The rubric does not say whether the phone view counts |
| Maker's credit | None |
| Part missing or see-through | None of the four main parts is missing. The bottle number is absent; I counted that under criteria 4 and 5 |

### Scores

| # | Criterion | Score |
| --- | --- | --- |
| 1 | Glass reads as glass | 3 |
| 2 | Oil reads as a liquid inside | 4 |
| 3 | Label paper | 4 |
| 4 | Label print | 4 |
| 5 | Foil (provisional, no `turned`) | 2 |
| 6 | Cap | 5 |
| 7 | Light and framing | 7 |
| 8 | Shape | 2 |
| 9 | Phone (provisional, no `plain-glass`) | 5 |
| 10 | Photograph test | 2 |

**Average: 3.8** (38 out of 100)

| Pass rule | Needed | Result |
| --- | --- | --- |
| Blockers | None | None: met |
| Every criterion | 7 or more | Only criterion 7 reaches 7: not met |
| Average | 8 or more | 3.8: not met |

The two missing views do not change the result: even with 10 for criteria 5 and 9, the average would be 5.1 and seven other criteria would still be under 7.

**The single most useful change overall:** the real bottle shape, with curved shoulders, a glass wall, a thick clear base and the oil set inside. It would raise criteria 1, 2, 8, 9 and 10 together.

**Result: FAIL**

### What the lead takes from this review

These are notes for later tasks. The review did not lead to a softer rubric. One sentence of it was made clearer afterwards, as the second point says.

- The rubric's blocker "text that cannot be read in `closer`" names the desktop view only. The critic applied it to `closer` and not to `closer-phone`. Ruling Q8 of plan 1A already accepts that the smallest print is too small on a phone, so this reading agrees with the plan.
- Criterion 1 said "the thick base is clear glass". "Clear" was meant as see-through, not as without tint: the catalog asks for dark green tinted glass. The owner asked the lead to decide, and on 2026-12-24 the sentence became "the thick base is see-through glass, in the glass's own tint". The standard is the same. The owner chooses the tint at gate G4.
- The critic read the pink cast on the paper as an effect of the light and the tone mapper, not as a wrong colour. Tasks 9 and 10 measure the paper colour under both tone mappers.
- The agent file `.claude/agents/look-critic.md` asked for a score for each screenshot, while the rubric scores each criterion. On the same day, also by the owner's wish, its last paragraph was changed to ask for the rubric's form of report.
- The critic's best change was to wrap the label into the corners, as choice 2 of the plan then said. On 2026-12-26 the owner looked at the new label on the stand-in, saw it float at the edges and corners, compared both ways in a rough preview, and chose a label of 44 × 119 mm on the flat part of the front face. So the label is not wrapped. [decisions.md](../decisions.md) has the row, and the plan's Tasks 4, 5, 6 and 8 are updated. The stand-in's label is 44 mm wide from Task 4 on, so its sides no longer hang over the rounded corners.

## Label artwork (Task 4)

- `npm run assets:build -- labels` builds the labels of the hero product only. The plan said "every label in the catalog", but the catalog lists label files for ten products and only the olive oil has masters. When a second product gets masters, the build must be told to include it.
- The build checks each master before it outlines it: the page size, the four groups and their order, the eight text ids, one of the six brand fonts with its weight and style on every line, and no picture, filter, gradient, link or style sheet. It then checks that every line of the outlined file sits where the master puts it, and that the foil and all text are inside the safe area. It does not check that a line uses the font the design means for it: two brand fonts swapped between two lines would pass. The owner's look at the pictures covers that.
- `resvg --query-all` prints no warning when a font is not found; it leaves the text out. The build then reports "resvg drew no text for it; check its font-family".

## The bottle model (Task 6)

### The install (Step 1)

On 2026-12-26 the four packages of gate G2 were installed with the plan's command: `@gltf-transform/core`, `@gltf-transform/extensions` and `@gltf-transform/functions` at 4.5.1, and `meshoptimizer` at 1.3.0, as development packages.

- On this Mac it added 20 packages (139 installed, 119 before). The lock file got 46 new entries, because it also lists the builds of `sharp` for other computers; only the one for this Mac is installed here, and GitHub's Linux computer fetches its own.
- Licences of everything added: MIT, Apache-2.0 (`sharp` 0.35.6), LGPL-3.0-or-later (the ready-built libvips, `@img/sharp-libvips-*` 1.3.5, as the plan says), ISC (`semver`) and 0BSD (`tslib`). None of the added packages has an install script.
- `meshoptimizer` was already in `node_modules` at 1.1.1, brought by `@types/three`. The project now has 1.3.0 of its own, and `@types/three` keeps its 1.1.1 in its own folder. The app does not load either.
- After a clean `npm ci`: 293 unit tests pass and the type check passes.

### The trial of the steps (Step 2)

A throwaway script made a box of 0.058 × 0.275 × 0.058 with float positions, ran the plan's steps (`dedup`, `prune`, `weld`, `reorder`, `quantize` without the positions, then the two extensions by hand), wrote the file and read it back. It printed:

```
scale [ 1, 1, 1 ] translation [ 0, 0, 0 ]
POSITION Float32Array
NORMAL Int16Array TEXCOORD_0 Uint16Array
extensions [ 'EXT_meshopt_compression', 'KHR_mesh_quantization' ]
required [ 'EXT_meshopt_compression', 'KHR_mesh_quantization' ]
```

This is what the plan expects, so the fallback of Step 2 is not needed. The script is deleted.

### The built model

| Part | Triangles |
| --- | --- |
| `glass` | 11,136 |
| `liquid` | 4,800 |
| `label` | 2 |
| `cap` | 4,032 |
| All four | 19,970 (limit 30,000) |

The file `src/assets/models/bottle-oil-square.glb` is 223,512 bytes (limit 300 KB). Uncompressed it is 551,032 bytes. Three builds gave the same bytes.

### One test of the plan was changed

The plan's test "is the size in the catalog, standing on y = 0" took the bounds of the whole model and expected a depth of exactly 58 mm. The label stands 0.15 mm in front of the glass, so that could never pass. The lead ruled that the test measures the glass and the cap only; the label has its own test. The plan's text of the test is changed to match.

### Notes for the look tasks (9 to 11)

- Where a flat side meets a rounded corner, the curve of the surface changes at once. This is the shape of a square with corners of radius 6, not a crease, but glossy glass will show a line there, as on a real square bottle.
- Seen on the corner, the dome of the shoulder is flatter near the neck than lower down. Three numbers in `tools/assets/blender/bottle_profile.py` set it: `TURN`, `RISE` and `REACH`.
- The cap's bottom edge is a sharp right angle, as the shape table gives it. It may look hard under the stage lights.
- The cap's underside is a closed disc at y = 251, and the neck passes through it. It may show through the glass inside the neck.
- The cap's two flat ends use the same part of the texture space as its side. A picture on the cap would need new texture coordinates for the ends first.
- The oil's top edge is cut by 1 mm and both edges of the cut are hard, although each turns less than 40°. The plan names the oil's top edge as hard, and this keeps the top flat.

## The asset report and its limits (Task 7)

### Gate G3

On 2026-12-26 the owner confirmed the five limits as the plan proposed them. They are the `heroAsset` block of [budgets.json](../budgets.json). The values on that day:

| Limit | Value | The files |
| --- | --- | --- |
| Triangles of one model | 30,000 | 19,970 |
| Size of one model | 300 KB | 218.3 KB |
| Size of one texture | 300 KB | 109.1 KB |
| Longest side of one texture | 2,048 px | 2,048 px |
| Models and textures together | 900 KB | 515.1 KB |

The longest side of the colour textures is exactly at its limit. That is intended: 2,048 px is the size the plan chose.

### What the check covers

`npm run budgets` now also runs `node tools/assets/report.mjs --check`. It fails when:

- a built model or texture is missing, or is not the file the last build wrote;
- a file that a built asset was made from has changed since the last build;
- a model or texture under `src/assets/` is not in the list `src/assets/manifest.json`;
- an asset is over a limit, or a limit is missing from the budgets file;
- `docs/assets-report.md` is not what the report would say today.

It starts none of the build's tools, so it also runs on GitHub.

### Two changes to the plan

- The plan's list held only the hashes of each asset's sources. The review showed that this lets a wrong built file pass: one texture copied over another passed the check. Each entry now also holds the built file's own hash. The plan had avoided this for fear that a build does not give the same bytes twice. The check does not need that: it compares the committed file with what the build wrote at the time, not with a new build. (The build did give the same bytes on every run here, for the labels, the textures and the model.)
- `npm run assets:build` with no word builds everything. The brand bible and the notes inside the label files already said this command, and it was a usage error before.

### The whole chain, tried once (Step 7)

`npm run assets:check` passed. Then one character of the Early Harvest master was changed (the bottle number). The check failed and named the two textures of that label. After `git restore` it passed again.

### Left as it is

- If the model build fails during a full build, the new textures stay beside the old list. The check then fails, which is the safe direction.
- A built file that cannot be opened at all (no read permission, or a broken link) still gives a raw error. The check fails and the error names the path.
- When only the limits change, `node tools/assets/report.mjs --write` is enough to bring the report up to date, although the check's message names the full build.

## The real bottle on the stage (Task 8)

### The numbers, beside the known state

Measured on 2026-12-26 on this Mac: charger in, Chrome closed, no other heavy program, load average 2.18 before the full browser run and 3.23 after it. The "before" column is the known state at the top of this file (the stand-in).

| What | Desktop, real bottle | Desktop, before | Phone, real bottle | Phone, before |
| --- | --- | --- | --- | --- |
| Frame time | 16.67 ms | 16.67 ms | 16.66 ms | 16.67 ms |
| Blank-page frame time | 16.70 ms | 16.70 ms | 16.70 ms | 16.70 ms |
| Quality level | 0 | 0 | 0 | 0 |
| Draw calls | 10 | 10 | 6 | 6 |
| Triangles | 28,872 | 3,420 | 20,036 | 2,300 |
| Cost of one render (approximate) | about 1.8 ms | about 1.7 to 1.8 ms | about 0.2 to 0.3 ms | about 0.2 to 0.3 ms |

| What | With the real bottle | Before | Limit |
| --- | --- | --- | --- |
| JavaScript (gzip) | 305.4 KB | 237.5 KB | 500 KB |
| dist/ total (gzip) | 1,211.9 KB | 509.9 KB | 2,000 KB |
| Largest file | 1.00 MB | 0.83 MB | 25 MB |

- `npm run test:e2e`: 89 passed, 27 skipped, 0 failed. No existing test fails on the real bottle; the only existing test that was changed is "survives a missing label", as the plan says.
- The texture decoder that three.js needs for the label textures is in the build as two files: `basis_transcoder` as `.js` (57,529 bytes) and as `.wasm` (527,333 bytes, about 249 KB gzip). It is about a third of the growth of the build.
- A first full browser run on the same day is void: another program was rendering a film on the Mac (load average 5 to 9), and one timing test failed in it. It passed in the run above.
- The stand-in did not change: its ten baseline pictures match pixel for pixel after the five views were pointed at `model=standin` and six files were renamed.

### Rulings on the way

- **A label without its colour texture is plain.** If only the colour texture fails, the finish texture is not put on, because foil shapes on a blank label look wrong. A failed label is asked for again the next time its variant is chosen. Each failed file is written to the console once.
- **The bottle does not wait for ever.** If the first label textures have not arrived 10 seconds after they were asked for, the bottle appears with a plain label, and the textures go on when they come. three.js sets no time limit on its texture workers, so without this a worker that never answers would have left the stage empty.
- **Add to cart before the bottle has arrived** adds to the cart but plays no flight. The flight would have run on an empty stage.
- **The loaders are freed late on purpose.** A stage that is thrown away while a texture is loading frees its texture loader only when that load has ended. In three 0.187.0 a file that arrives at a freed loader starts new workers that nothing ends.

### To watch in the phone check (Task 12)

- A plain label with no warning in the console means that the 10-second limit passed without an answer: the limit itself writes nothing.
- A texture load that never ends keeps the loader and its workers of a thrown-away stage alive.
- The contact shadow is on screen before the bottle arrives.

### For the notices and the release (Task 14)

- `THIRD_PARTY_NOTICES.md` now names four pieces of code that ship to visitors with three's loaders: the Basis Universal texture decoder (Apache 2.0), the Meshopt decoder (MIT), the Zstandard decoder `zstddec` (its file states no licence; the names BSD 3-Clause and MIT come from its project's page) and `ktx-parse` (MIT).
- The label textures are Basis textures packed with Zstandard, and the Basis decoder unpacks them itself. So the Basis decoder very likely holds its own copy of a Zstandard unpacker. The licence text that ships with the built site should cover that copy too. This was not checked inside the decoder's file.

## The look pass (Task 9)

The changes to the studio, the materials and the exposure, in the order they were made. All were judged on screenshots of the real bottle on 2026-12-26. Panel places are in metres around the bottle; "×" is a light's strength.

| # | What | From | To | Why |
| --- | --- | --- | --- | --- |
| 1 | Rim panel (`studio.ts`) | 1 × 4 m, ×2, at 141° from the camera | 0.8 × 4 m with soft long edges, ×4, at 124° | Side faces turned by 70° mirrored it as a white sheet (the pale band at 160° and 340° of plan 1A). They are clean now, and the shoulder has a crisp highlight |
| 2 | Fill panel behind the camera | Evenly lit, ×1.1 | Dark straight behind the camera, more lit high up on the left, ×1.35 | Faces turned to the camera mirrored it as a grey veil that washed out the oil |
| 3 | Fill panel | Lit out to its edges, ×1.35 | Lit sides fade out between 20° and 36°, ×2.1 | A face turned by 20° mirrors 40° and was still veiled |
| 4 | Warm key panel | At [-1.34, 0.88, 0.1], running along [0.19, 0.42, -0.88] | At [-1.34, 0.88, -0.6], along [0.1, 0.55, -0.83] | Its light fell on the front and the paper read pink. Its line now runs down the whole left edge |
| 5 | High soft box, upper right | None | 1.2 × 1.2 m, ×12, at [1.65, 1.2, 1.96] | The shoulder catches it and the brass foil brightens when turned, while upright faces never mirror it |
| 6 | Floor bounce | None | 1.6 × 1.6 m, warm white, ×4, behind and below (row 11 has its final place) | A bright line along the heel, so that the thick base reads as glass |
| 7 | Exposure (`createStage.ts`) | Neutral 1.15, AgX 1.6 | Neutral 1.3, AgX 1.8 | The paper reads nearer parchment |
| 8 | Glass `attenuationDistance` (colour `#3F5A2C` kept) | 0.05 m | 0.03 m | A medium dark green. Together with the exposure, the oil keeps its colour |
| 9 | Paper grain (`realBottle.ts`) | Repeat [4, 9], strength 0.35 | Repeat [1, 2.7], strength 3 | The grain could not be seen at all up close (0.08 grey levels on bare paper). The one assertion for it in `realBottle.test.ts` was changed with the lead's ruling |
| 10 | Plain glass colour (phones, and a desktop at quality levels 2 and 3) | `#2F4A26` | `#4F6E3E` | It matches the desktop's tint. On phones the oil looked darker, and the walls and the base nearly disappeared |
| 11 | Floor bounce | 1.6 × 1.6 m, behind and below | 1.9 × 2.4 m at [0, -1.05, -1.1], warm white `#FFF2E0`, ×4, reaching up behind at 7% strength | The cap's underside, seen through the neck, mirrored nothing and was a black hole |
| 12 | Fill panel | Leaning dark middle, ×2.1 | Dark middle wide at eye level, closing high up, ×2.5 | The foil was faint on the paper, and the shoulder wanted a crisper highlight |
| 13 | Paper grain strength | 3 | 2.5 | At 3 the thin brass rule showed dark specks |
| 14 | Direct key light | Warm, 0.3, at [-1, 1.5, 0.8] | Removed | Its mirror spot was a lone white pixel on the left shoulder, at any strength. It added almost nothing else |
| 15 | Fill panel | Dark middle | A narrow upright strip in it (at 0.8 of the fill's strength), just left of the camera line | The faces were one flat colour, the first fault of the stand-in review. A soft sheen now runs down them |
| 16 | Fill panel | Wide dark middle that closes high up, ×2.5 | Lit only past 43° to 49° at the sides and above 0.85 to 1.35 m, with the strip of row 15, ×2.3 | Faces turned by 9° to 18°, which the idle sway passes, turned milky. They stay clean now, and the foil changes between straight and turned |
| 17 | Warm key panel (fix round 1 starts here) | At [-1.34, 0.88, -0.6] (114° from the camera), 0.35 m wide, ×8, evenly lit | At [-1.45, 0.88, -0.25] (100°), 0.5 m with soft long edges, ×10, along the same line | The review of the first pass: the white box of row 5 had become the main light on the label, and the right got more light than the left. The warm key is again the main directional light on the lit faces |
| 18 | Rim panel width | 0.8 m | 0.55 m | So that the right got no more light than the left |
| 19 | Fill panel | ×2.3 | ×3 | Keeps the paper bright without the big box, and keeps the warm key from turning it pink |
| 20 | High soft box | 1.2 × 1.2 m, ×12 | 0.55 × 0.55 m, ×8, same place | It gave the front of the bottle more light than the key did |
| 21 | Direct rim light (`rim-light`) | 2 | 1 | At 2 the right got more light than the left. `lighting.md` said 2 until Task 10 updated it |
| 22 | Warm key panel | ×10, lit to both ends | ×12, its lower end fading in over 1.1 m | A face turned by 30° mirrored the forward end as a gold sheet |
| 23 | High soft box | 0.55 × 0.55 m, ×8, at [1.65, 1.2, 1.96] (25° up) | 0.4 × 0.4 m, ×18, at [1.91, 0.61, 1.85] (46° right, 13° up) | The foil no longer changed in `turned` (rubric criterion 5). Lower and brighter, the shoulder has a crisp highlight again and the wordmark changes a little, and the front still gets less light from it than from the key |
| 24 | Rim panel width | 0.55 m | 0.8 m, as after row 1 | Narrow, it had made the thin line down the right edge faint again. The stronger key of row 22 holds the balance without it |

**The balance.** The first pass had made the white box upper right the main light on the label (0.71, against 0.06 from the warm key), and the review caught it: the design has the warm key upper left as the main light. The estimate is `lightOnFace` in `src/stage/lightBalance.ts`: the light each source gives a flat face, diffuse only, in luminance, with no reflections, tone or blocking. Tests in `stage.test.ts` now hold the design with it: a warm key upper left, stronger on the front and front-left faces than every source but the fill; at least as much light on the left as on the right; the rim cool and behind; the fill the weakest per unit of area.

| Face | At the start (Task 8) | First pass, as reviewed | Now |
| --- | --- | --- | --- |
| Front (label) | 2.80: key 0.38 | 2.79: key 0.06, box 0.71, fill 2.03 | 2.92: key 0.14, box 0.13, fill 2.64 |
| Left | 1.89: key 1.19 | 1.96: key 0.96 | 2.68: key 1.43 |
| Right | 2.21: direct rim 1.06, rim 0.46 | 3.36: direct rim 1.06, rim 0.71, box 0.60 | 2.62: rim 0.71, direct rim 0.53, box 0.13 |
| Front-left 45° | 2.74: key 0.97 | 2.12: key 0.48 | 2.85: key 0.83 |
| Front-right 45° | 1.78 | 2.63: box 0.92 | 2.36: box 0.18, rim 0.16 |

The key's share of the label is still lower than at the start: with more of it on the front, the paper turned pink.

**Colours.** The oil now shows `#8EA12A` (Early Harvest) and `#C7A328` (Late Harvest), against the catalog's `#8FA02A` and `#C9A227`, and the paper `#F2E7D9`, against Parchment `#F4EEE2`. At the start they were `#9AA54A`, `#D0A748` and `#F0DCC9`.

**Tried and kept.** The contact shadow stays at 2 times the bottle's footprint (ruling R8): at 1.25 to 3 times, a larger one read as a pool on the floor and a smaller one as a faint halo.

**The leftovers of plan 1A.** The pale band on a side face near 160° and 340° is gone (row 1). The faint front rim, the thin line down the right edge of the front view: its brightest pixel, averaged down the body, was 131 of 255 at the start, 147 after row 1 and is 146 now. The rim panel draws it; the direct rim light adds almost nothing to it.

**Still not right.** Under AgX the oil turns a pale sage and the paper grey (it did at the start too), so the look is at its best under Neutral. Between about 20° and 30° either way, a flat face catches the lit side of the fill or the rim and pales for that part of the turn, as real glass does. Turned so that the label faces left, toward the key, by 30° to 50°, the paper warms to peach (`#F6D7BD` at 40°) and the foil turns pale; the first pass did the same, on slightly darker paper. The idle sway is 20° around wherever the visitor left the bottle: from the starting angle it stops short of these angles, but after a drag of about 10° or more either way it can pass through them. The label's edge has a soft light fringe about a pixel wide, because the glass shows a slightly blurred copy of what is behind it, and its roughness cannot sharpen that (three.js does not go below 0.045). The foil changes less between `front-early` and `turned` than after the first pass: the wordmark gains about 7 or 8 levels of 255 on the paper (14 or 15 then), because the box that lit it now has to stay small. The warm key gives the cap's left side a copper orange. Anisotropy on the cap was tried and not used: it flattened the brass, or lit the cap's underside, whose ends share the side's texture space.

## The tone mapper and the glass tint (Task 10)

Measured and pictured on 2026-12-26, for the two choices of gate G4. The tint pictures were taken under both tone mappers, so that the owner could make both choices in one sitting (the plan took them only under the chosen one). `npx playwright test e2e/look.spec.ts --grep @look` saves the tone pairs again, in `test-results/look/tone/`.

### The same paper white

- **Patch:** plain paper on the label in `front-early` (1440 × 900), 54 × 22 pixels from (915, 476), between the thin rule under the wordmark and the name.
- **Method:** render one frame, read the pixels with `gl.readPixels` as `blownFraction` does, and average them: sRGB luma (0.2126 R + 0.7152 G + 0.0722 B) and linear luminance. The AgX exposure was tried in the page, then set in the source and measured again on a fresh load.
- **Change:** `EXPOSURE.agx` 1.8 to 3.8. Neutral stays at 1.3.

| | Paper | Luma (0 to 255) | Linear luminance |
| --- | --- | --- | --- |
| Neutral 1.3 | `#F3E7D9` | 232.58 | 0.8124 |
| AgX 1.8, before | `#D8D4D0` | 212.73 (-8.5%) | 0.6636 (-18.3%) |
| AgX 3.8 | `#EBE8E5` | 232.58 (0.00%) | 0.8116 (-0.11%) |

### The brand colours

In brackets, the difference from the brand or catalog value on the CIEDE2000 scale: 0 is the same, about 1 is just visible, above 10 is plainly another colour.

| Patch | Value | Neutral | AgX |
| --- | --- | --- | --- |
| Plain paper, `closer` | Parchment `#F4EEE2` | `#F3E7D9` (2.7) | `#EBE8E5` (4.3) |
| Olive band, `closer` | Olive `#5B6B2F` | `#5E6D23` (2.8) | `#A9AF81` (25.8) |
| Oil at the shoulder, `front-early` | `#8FA02A` | `#90A332` (1.1) | `#C9CD9B` (18.0) |
| Oil at the shoulder, `front-late` | `#C9A227` | `#C8A530` (1.2) | `#DFCFA2` (17.2) |

The patches: paper 144 × 61 pixels from (870, 246) and band 178 × 7 pixels from (853, 562) in `closer`; oil 40 × 25 pixels from (922, 345) in the front views. (Task 9 read the oil at another spot.)

### Reading the label

Contrast of each line against the plain paper in `closer`, from the darkest 2% of the pixels around the line. The two small lines are printed in Stone, a light grey, so they are faint under either.

| Line | Neutral | AgX |
| --- | --- | --- |
| "Koroneiki" | 13.6 : 1 | 4.2 : 1 |
| "CRETE, GREECE" | 2.0 : 1 | 1.26 : 1 |
| "Cold-pressed in October" | 2.1 : 1 | 1.27 : 1 |

### The three tints

Light is `#3F5A2C` at 0.09 m, medium `#3F5A2C` at 0.03 m, dark `#2A3F1F` at 0.025 m. In brackets, the difference from the catalog's oil colour. The neck patch is glass above the oil (6 × 28 pixels from (945, 240)), the base patch is glass below it (74 × 8 pixels from (905, 723)).

| Tone mapper | Tint | Early Harvest oil | Late Harvest oil | Early against late | Neck | Base |
| --- | --- | --- | --- | --- | --- | --- |
| Neutral | Light | `#9EAE3A` (4.4) | `#DBB037` (4.3) | 16.4 | `#495A0F` | `#3C4911` |
| Neutral | Medium | `#90A332` (1.1) | `#C8A530` (1.2) | 15.4 | `#42540A` | `#36440D` |
| Neutral | Dark | `#86992E` (2.7) | `#BB9B2C` (3.2) | 14.9 | `#3D4F07` | `#32400B` |
| AgX | Light | `#D0D2A2` (19.3) | `#E5D4A9` (18.3) | 7.4 | `#949D67` | `#878F64` |
| AgX | Medium | `#C9CD9B` (18.0) | `#DFCFA2` (17.2) | 7.5 | `#8B965D` | `#7F885C` |
| AgX | Dark | `#C4C996` (17.0) | `#DBCA9C` (16.4) | 7.5 | `#849057` | `#798357` |

### What the pictures showed

- **Neutral** kept the brand's colours and the print.
- **AgX**, with the same paper white, faded the bottle: a pale, milky oil, a grey-white label whose small print nearly disappeared, a pale champagne cap, and two harvests that looked much more alike. At its old 1.8 it was already pale, with grey paper. The AgX in three.js has no contrast "look" (that step is left out of its shader), and adding one needs custom shader code, which this project does not use.
- **The dark background** was the same under both, pixel for pixel: it is drawn without tone mapping.
- **The tints, under Neutral:** light made the oil brighter and more yellow than the catalog, dark made it deeper and duller, and medium showed the catalog's colours. The two harvests stayed clearly different at all three. Under AgX the three could hardly be told apart.
- **Phones** draw the plain glass `#4F6E3E`, which the tint values do not change. Its oil under Neutral is `#8A9F2D` and `#B9A12B`, close to the medium and dark tints.

### Gate G4

On 2026-12-26 the owner chose **Neutral and the medium tint**. No code changed for the choice: both were already in place. `?tone=agx` still shows AgX for comparison, at its exposure of 3.8. See [decisions.md](../decisions.md).

## Look review, round 1

The `look-critic` agent scored the ten views of the rubric on 2026-12-26, from the code of the commit "feat: set the tone mapper and the glass tint the owner chose". It was a fresh agent. It was given only the ten pictures, the rubric and the form of the report, and it was told not to read the plans, the code, the tests or the history. Its report follows whole; only the heading levels are changed to fit this file.

Date: 2026-12-26. I built no part of what I was shown.

**Result: not passed.** Average 6.6. No blocker, with one close call for the owner (see "Blockers").

| # | Criterion | Score |
| --- | --- | --- |
| 1 | Glass reads as glass | 7 |
| 2 | Oil reads as a liquid inside | 6 |
| 3 | Label paper | 7 |
| 4 | Label print | 8 |
| 5 | Foil | 5 |
| 6 | Cap | 7 |
| 7 | Light and framing | 7 |
| 8 | Shape | 8 |
| 9 | Phone | 6 |
| 10 | Photograph test | 5 |

### How it was judged

- From the ten pictures in the ten pictures it was given, against `docs/quality-rubric.md`. Values come from the brand bible, `docs/scene/lighting.md`, the catalog and `docs/decisions.md`.
- Colours are pixel values read from the PNG files. "ΔE" is the CIEDE2000 colour difference; about 1 is just visible. "L*" is lightness, from 0 (black) to 100 (white). Positions are in the pixels of the picture named.
- Two documents that the rubric names were outside my reading list: the Phase 1B plan (criterion 8) and the research page (criterion 10). I judged those two on the rubric's own words and the catalog's sizes.
- The pictures have one pixel per screen point. `docs/decisions.md` (2026-12-20) says phones draw at up to 2 ×, so fine print and the cap's grooves should look better on a real phone than they do here.

### Criteria

#### 1. Glass reads as glass: 7

**Views:** `front-early`, `turned`, `closer`.

**Matches**
- A warm highlight runs unbroken along the left shoulder and down the left edge (brightest `#FBC484`). A cool one sits on the right shoulder (`#F6F9FE`) and goes on as a thin line down the right edge.
- The base has the same tint as the neck (`#36440E` and `#425309`), with a bright line along the heel.
- No face is a white or grey sheet. The front face has only a faint pale veil on its left half (`#92A438` against `#8DA025` on the right).

**Does not match**
- The base reads as a solid dark green strip, not as the see-through glass the rubric asks for. It is one even colour, and nothing is seen bent through it.
- In the neck, the pale reflection closes into a rectangle with a flat bottom (`front-early`, x 929 to 956, down to y 282). It looks like a test tube standing inside the neck.
- On the shoulder there is a wide, milky arch with soft edges (`front-early`, y 303 to 330). It looks like a cloud in the oil, not a highlight on glass.
- In `turned`, the left face shows no reflection at all below the shoulder.

**The one change:** soften the inner edges of the `fill` panel's dark window (`docs/scene/lighting.md`, "Fill"), so that the neck shows open streaks and the shoulder gets a narrower, cleaner highlight. That both shapes come from this panel is my inference from the document; I did not look at the code.

#### 2. Oil reads as a liquid inside: 6

**Views:** `front-early`, `front-late`, `turned`, `back`, and the two phone fronts.

**Matches**
- Early Harvest is `#8A9D15`, ΔE 1.7 from the catalog's `#8FA02A`. Late Harvest is `#C4A013`, ΔE 1.6 from `#C9A227`.
- The two are clearly different: ΔE 15.7 on desktop, 12.6 on the phone.
- The fill line is level to within a pixel (y 296), at the shoulders.
- A strip of glass wall at each side and the thick base below show that the oil is inside.

**Does not match**
- It reads as a solid block. Below the label it is one even colour (L* 61.2 to 61.7), with no glow and nothing seen through it.
- The fill line is only a change of colour. There is no thin line of light where a liquid meets glass.
- In `turned`, the left face goes mustard (`#848303`, ΔE 10 from the catalog's `#8FA02A`) and meets the green front face at a hard border. It looks like a block with one side painted another colour.
- On the phone, Late Harvest is darker and greener: `#B49D18`, ΔE 5.2 from `#C9A227`.

**The one change:** paint depth into the oil: deeper towards the edges and lower corners, lighter in the middle, the same hue on every face. The liquid is opaque by decision (`docs/decisions.md`, 2026-12-20), so the depth has to be imitated.

#### 3. Label paper: 7

**Views:** `closer`, `front-early`, `turned`.

**Matches**
- Close to Parchment `#F4EEE2`: `#F3E7D9` in the front views (ΔE 2.7, slightly pinker) and `#EFE8DC` in `turned` (ΔE 1.2).
- Matt, with no shine. A faint diagonal grain shows when `closer` is enlarged.
- It lies flat on the front face, and its perspective is right in `turned`.

**Does not match**
- In `closer` the label's edges are blurred. The step from paper to oil takes 4 to 5 pixels (0.7 to 0.9 mm on the label) and leaves a pale green halo, while the print beside it is sharp. In `plain-glass` and `closer-phone` the same edge is crisp, so the blur belongs to the main glass.
- The paper has no visible thickness and casts no shadow on the glass.
- It is lit perfectly evenly: L* 92.2 to 92.3 at all six places I measured in `closer`. With a key light at the upper left, that makes it look like a flat graphic.
- At actual size the grain can hardly be seen.

**The one change:** give the label a crisp cut edge with a thin, soft shadow on the glass.

#### 4. Label print: 8

**Views:** `closer`, `front-early`, `front-late`, `turned`.

**Matches**
- Cormorant Garamond and Inter, as the brand bible's "Typography" asks.
- In `closer` every line is sharp and can be read. Nothing is clipped.
- The band is `#5E6D23` on Early Harvest (ΔE 2.7 from Olive `#5B6B2F`) and `#BD9254` on Late Harvest (ΔE 3.1 from Aged Brass `#B08D57`).

**Does not match**
- At normal distance the thin strokes drop out. The bar of the "e" disappears, so the name reads "Koronciki" in `front-early` and `turned`, and the letters of the wordmark break up.
- "CRETE, GREECE" and "Cold-pressed in October" are faint even in `closer`, at a contrast of about 2.2:1. They are in Stone `#8A857C`, which reaches only 3.2:1 on Parchment at full strength. The brand bible's palette gives fine print to Charcoal `#1E1E1C`, and its colour rules ask for 4.5:1 for body text on screens.

**The one change:** keep the thin strokes at normal distance, with a slightly heavier weight or better filtering of the label texture, so that the name reads "Koroneiki" in `front-early`.

#### 5. Foil: 5

**Views:** `turned` against `front-early`; `closer`.

**Matches**
- In `closer` it looks like metal. Inside the wordmark the foil runs from dark bronze (`#826A47`) to light gold (`#CCB698`), and the bottom of the frame (`#8C7451`) is darker than the top (`#BEA17A`).

**Does not match**
- The rubric's own test fails: the foil does not get brighter or darker in `turned`. I measured how much light it takes away from the paper and allowed for the label being 6% narrower when turned. The frame is unchanged, the wordmark is about 6% weaker and the number about 5% stronger. The eye cannot see that.
- The paper, which should stay the same, changes about as much as the foil does (ΔE 2.2).
- At normal distance the foil is pale tan ink, not Aged Brass `#B08D57`: the wordmark's strongest pixels average `#D7C2A8`, at a contrast of 1.4:1 on the paper.

**The one change:** make the foil clearly darker than the paper in `front-early`, and let it catch a light in `turned`. `docs/scene/lighting.md` already gives the `high` soft box part of this job.

#### 6. Cap: 7

**Views:** `front-early`, `turned`, `front-early-phone`.

**Matches**
- It is a metal at first sight, with strong bands from dark (`#5A4313`) to light (`#F3C479`). It is not yellow paint.
- On average it is `#B48342`, ΔE 4.6 from Aged Brass `#B08D57`.
- The grip grooves read at normal distance, on desktop and on the phone.

**Does not match**
- The ends of the grooves make two rows of dark dots (`front-early`, y 174 and y 206), like a perforated line. The grooves are uneven in width, like a barcode.
- The left quarter is strongly orange (`#EA841C`), nearer to copper than to brass.
- No brushing can be seen. The smooth bands above and below the grip look polished; the catalog says "Brushed brass screw cap".

**The one change:** make the grooves wide enough to be drawn evenly at this size, and let them fade out at their ends, so that the dotted rows go away.

#### 7. Light and framing: 7

**Views:** `front-early`, `turned`, `front-early-phone`, `closer`.

**Matches**
- A warm key from the upper left, a cool rim on the right and a low fill, as `docs/scene/lighting.md` asks.
- The backdrop goes smoothly from Olive to Charcoal. At the six places I sampled it is within ΔE 0.4 of a straight mix of the two.
- In `closer` the label fills 74% of the stage height, as the document says.

**Does not match**
- The bottle is slightly larger than asked: 572 of 900 pixels, 63.6% instead of 62%, and on the phone about 410 of 471 pixels, 87% instead of 84%.
- The shadow is an even oval. It is no darker under the heel than beside it (L* 21 in both places, against 27 for the backdrop), so the bottle seems to hover a little.
- On the phone the shadow almost disappears (L* 8 against 11).

**The one change:** add a small, dark core of shadow right under the heel, inside the soft oval.

#### 8. Shape: 8

**Views:** `front-early`, `turned`, `closer`.

**Matches**
- The shoulders are round and even. Height to width is 4.69 in the picture and 4.74 in the catalog (275 × 58 mm), which is believable for a square 500 ml bottle.
- I traced the shoulders in `front-early` and the oil's lower corners in `closer`. Both turn evenly, with no facets.
- Nothing in the ten pictures suggests flicker where the label meets the glass.

**Does not match**
- In `turned` the base shows faint, hard upright lines where the flat faces meet the rounded corner (the clearest is at x 901).

**Not proven:** still pictures cannot rule out flicker in motion, and no view shows the shoulders, neck or cap close up.

**The one change:** smooth the shading across that corner of the base.

#### 9. Phone: 6

**Views:** `front-early-phone`, `closer-phone`, `plain-glass`.

**Matches**
- All three still read as a bottle of oil at a glance, with the cap, neck, shoulders, fill line and label in place.
- The label's edges are crisp.
- The smallest print is hard to read in `closer-phone`. `docs/decisions.md` (2026-12-20) accepts that, so I did not mark it down.

**Does not match**
- The glass fades away. The wall differs from the backdrop by ΔE 2.2 in `plain-glass`, against 8.2 in `front-early`; the neck by 2.3 against 5.7.
- The highlights weaken too. The right shoulder falls from L* 98 in `front-early` to 83 in `plain-glass` and 78 on the phone. The neck's brightest line falls from 74 to 49 and 44.
- On the phone the heel is nearly black on black.
- What remains is a bright green block with a hard pale outline in a faint shell, and the cap seems to hover above it.

**The one change:** give the plain glass much stronger highlights along the neck, the shoulders and the heel.

#### 10. Photograph test: 5

**View:** `front-early`.

**Matches**
- The shoulders, the neck, the cap and the backdrop come close to a studio picture.

**Does not match**
- The body is the largest area, and it is one flat lime green.
- The label is lit as evenly as the panel beside it.
- The bottle does not stand firmly on anything, and no green light from the oil falls around it.
- At a glance it is a clean 3D render, not a photograph.

**The one change:** depth in the oil, as in criterion 2.

### Blockers

None counted. Each one was checked:

- **Colours outside the brand:** none. The paper, print, band, cap and backdrop all trace back to the brand bible or the catalog.
- **Saffron in the scene:** no surface is Saffron. **This is the close call.** On the left of the cap, the warm key's reflection in the brass comes near to Saffron `#E08A1E`: the nearest pixel is `#E28C38` (ΔE 3.2), and 79 of the 3,038 cap pixels I sampled are within ΔE 5. I read this as the colour of a light. The rubric exempts light colours in its first blocker, but does not repeat that in the Saffron one. If the owner reads the Saffron rule strictly, this is a blocker.
- **Text that cannot be read in `closer`:** none. All eight lines can be read.
- **A maker's credit:** none in any picture.
- **A part missing, or see-through where it should be solid:** none.

### Pass rule

**Not met.**

- No blocker: yes, with the close call above.
- Every criterion at 7 or more: no. Oil (6), foil (5), phone (6) and the photograph test (5) are below.
- Average at 8 or more: no. The total is 66, so the average is 6.6.

Lifting only those four to 7 would give an average of 7.2. To pass, several of the 7s must rise as well.

### What most holds it back from looking like a photograph

1. The oil is a flat, opaque block, and its side face turns mustard when the bottle is turned.
2. The label is lit perfectly evenly, and its edge is blurred, with no thickness and no shadow.
3. The bottle does not touch the ground: there is no dark contact under the heel.
4. The foil looks like pale tan ink at normal distance and does not flash when the bottle turns.
5. The reflections in the neck (a closed rectangle) and on the shoulder (a milky arch) do not look like light on glass.
6. The cap has dotted rows at the ends of its grooves and an orange left side.
7. On phones, and with the cheaper glass, the shell of the bottle fades into the backdrop.

### What was changed after round 1

Made on 2026-12-26, each judged on screenshots of the real bottle and, where it mattered, enlarged. The lead's rulings R23 to R26 widened Task 9's limits for the oil, the label's drawing order, the shadow and the plain glass.

| # | What | From | To | Why (criterion) |
| --- | --- | --- | --- | --- |
| 1 | Label drawing (R24, `materials.ts`) | Opaque, so the glass sampled a blurred copy of it | Drawn in the pass after the glass; its colour replaces what is behind and the canvas keeps its alpha, so the half-clear bottom row of its textures lets nothing through | 3: the edge was blurred over 4 to 5 pixels |
| 2 | The oil's depth (R23, `oilShade.ts`) | One flat colour, lit by the studio | Two grey textures on the liquid's own coordinates: 15% of its colour lit by the studio and 90% its own glow, darker by 40% towards each face's corners and by 22% at the foot, a bright line at the fill line and a fainter one at the floor; no reflection of its own | 2 and 10: a flat block, a mustard side face, no line of light |
| 3 | Contact shadow (R25, `studio.ts`) | A soft oval, black at 50% in the middle | The same, with a core of 50% right under the heel (36% to 53% of its radius), drawn as a data texture | 7 and 10: the bottle seemed to hover |
| 4 | Plain glass (R26, `materials.ts`) | Blended at 0.3, its reflections cut to 30%; colour `#4F6E3E`; `ior` 1.5 | Reflections added in full, what is behind fading by 0.3; colour `#282915`; `ior` 1.3; opacity still 0.3 | 9: the glass faded into the backdrop; 2: late harvest greener on phones |
| 5 | Oil's glow behind the plain glass | As behind the clear glass | 92% of it | 2: the catalog's colours on phones |
| 6 | Fill's high part (`studioShades.ts`) | Fading in from 0.85 to 1.35 m, full above; fill ×3 | In crisply from 0.95 to 1.08 m, fading from 1.6 m to 35% at 2.3 m; fill ×3.4, still the weakest light per area | 1: the shoulder's milky arch |
| 7 | Cap grooves (model rebuilt) | 45° ends as long as the grooves are deep; flat sides, ridges 2.6° | Ends over 3 mm, coming to a point; sides 32° so the grip is shaded smoothly, at 65% of their lean; count, depth, band and size unchanged. The model is 193.4 KB (was 218.3), still 19,970 triangles | 6: two rows of dark dots, a barcode look |
| 8 | Label shadow (new mesh `label-shadow` on the glass) | None | A hairline below and right of the label (0.15 mm offset, 0.35 mm soft, 32%), away from the key; one draw call | 3: no thickness at the edge |
| 9 | Fill's sides (`studioShades.ts`) | Lit at every height | Dark from 0.2 to 0.95 m, the height the neck mirrors | 1: the neck's reflection closed into a tube |

One shape test changed with row 7, as asked: the heights the groove ends start and stop at (255.35 and 270.65 before, 258 and 268 now). One new shape test keeps every texture coordinate inside the picture, after the new grip's wrap came out at -0.0000000000000002 and the build left the cap uncompressed. The assertion that the label is opaque became: drawn after the glass, and written solid (R24).

**Measured, before and after** (the critic's points; before is its pictures, which match the code at the start):

| Point | Before | After |
| --- | --- | --- |
| Oil's L\* below the label | 61.2 to 61.7 | 50.0 to 58.5 |
| Turned side face | `#848303`, ΔE 10.1 to the catalog, hue 102° | `#809106`, ΔE 5.2, hue 110° (catalog 111°) |
| Side face against front face, ΔE | 8.8 | 3.9 |
| Fill line | A change of colour only | A bright line, L\* 74 |
| Shoulder patch ΔE, desktop (early, late) | 0.5, 0.9 | 1.3, 2.0 |
| Shoulder patch ΔE, phone (early, late) | 1.1, 4.4 | 2.0, 2.6 |
| Label edge in `closer`, mixed pixels (left, right, bottom) | 3, 3, 3 | 1, 3, 2 (right and bottom include the new shadow line) |
| Paper's L\* at six places | 92.1 to 92.2 | 91.4 to 91.5 |
| Shadow's L\*: under heel, beside, backdrop | 21.3, 22.2, 27.8 | 14.6, 20.4, 27.8 |
| The same on the phone | 7.7, 8.2, 11.2 | 3.9, 7.2, 11.2 |
| Plain glass wall ΔE to backdrop (left, right) | 2.5, 2.5 | 7.1, 4.0 |
| Plain glass neck ΔE to backdrop | 1.9 | 7.1 |
| Right shoulder's brightest L\* (plain glass, phone) | 83, 78 | 100, 100 |
| Neck line's brightest L\* (plain glass, phone) | 49, 44 | 84, 76 |
| Neck's pale bars, L\* at y 252 (left, right; the glass between is 33) | 50, 53 | none, 41 |
| Shoulder arch at x 942: rise over the oil, width at half of it, lower edge | +17 L\*, 14 rows, 5 rows | +10 L\*, 10 rows, 2 rows |
| Draw calls (desktop, phone) | 10, 6 | 10, 7 |

The bottle's share of the stage was measured from its own points: 63.5% on desktop against 62% asked, and 86.9% on the phone against 84%, as the critic found. The camera's distance is worked out from the bottle's height at its middle, and the front face, 29 mm nearer, draws larger. The shares are not changed.

**Still not right.** The foil changes between `front-early` and `turned` about as little as before (+6 to +7 levels against the paper); its strokes are half a pixel at normal distance, and the owner has been asked. The print's thin strokes still drop out there ("Koroneiki" reads with a "c"): the "e"'s bar is under half a pixel, and picking the nearest mip level did not keep it. The neck's left bar is gone and the right one is a faint line, but the bottom line stays: the hollow curve at the neck's foot squeezes every height into a few pixels, so any light there draws a line. The left face in `turned` has depth but still no reflection: seen at a grazing angle, a flat face mirrors almost one direction, so any light there floods it as a sheet. The base shows the backdrop through it, but nothing bends in it: the glass samples only solid things, and behind it is a smooth gradient. The faint upright line near x 901 is the corner's curvature starting at once (the radius-6 corner), along the whole height, not a heel normal. On phones the base is olive-brown where the desktop's is green. The orange of the cap's left side is the key's colour, the owner's choice. The price of row 9 shows only when the bottle is turned about 25° or 65°, which no view in the list does: the face that mirrors the fill's side is dimmer near the shoulder (L\* 62 against an even 72), fading out over its upper third. Starting the gap higher brought the neck's bars back.

### The foil after round 1

The critic scored the foil 5: at normal distance it read as pale tan ink and did not change when the bottle turned. The builder had found the cause in the look pass: the foil's lines were 0.2 to 0.3 mm, under half a pixel on screen at that distance, so no light could make them read as metal. No change to the light or the materials could cure that, and the artwork was approved by the owner at gate G1, so the question went to the owner.

On 2026-12-26 the owner chose to thicken the foil, and approved the new artwork from pictures: the frame is a 0.4 mm line (it was 0.2 mm), the rule under the wordmark is 0.35 mm, the wordmark is size 30 with a fine outline, and the bottle number is in Inter SemiBold at size 17. Nothing else on the label changed. The labels and their four textures were rebuilt; the label checks of the build pass. The textures grew a little: colour 111.9 KB and 109.4 KB, finish 11.8 KB each.

One question to the owner was open then: the key light's colour. The critic named a close call, not a blocker: on the cap's left side the warm key's reflection in the brass comes near to Saffron. The key stayed at the design's 3000 K until the owner answered (see "The key light's colour" below).


### More changes before round 2

The code review approved round 1's changes, and the lead asked for these before a fresh critic scores again. Made on 2026-12-26, each judged on screenshots of the real bottle with the heavier foil.

| # | What | From | To | Why |
| --- | --- | --- | --- | --- |
| 1 | Camera distance (`framing.ts`, ruling R27) | Worked out at the bottle's upright axis | Solved from the two points that set the drawn height: the cap's front edge and the front of the foot | The bottle drew at 63.5% of the stage (62% asked) and 86.9% stacked (84% asked) |
| 2 | The oil's flat top (`oilShade.ts`) | Glowing all over at the fill line's strength | The oil's calm colour, with the line's ring where it meets the glass | Tilted toward the visitor, the whole top was a bright lime or yellow ellipse |
| 3 | Draw order of the floor shadow (`studio.ts`) | By the depth of each mesh's middle | Always before the plain glass (`renderOrder` −1); the clear glass keeps its own earlier pass | With the top tilted away, the plain glass was drawn first and the shadow vanished from view through its base |
| 4 | Light from the oil on the floor (`studio.ts`, `createStage.ts`, ruling R28) | None | A faint light of the oil's colour at the foot, away from the key, in the shadow's own draw call; it follows the variant and fades with the shadow in the flight | No light from the oil fell on the floor |
| 5 | The oil's textures (`oilShade.ts`) | 256 × 512, 1024 KiB kept in memory | 128 × 512, 512 KiB, freed once the GPU has them; painted about 3 times faster | Time on the main thread when the model arrives, and memory |
| 6 | The model's arrival (`productBottle.ts`) | The parts moved onto the stage first | Moved last, so that a failure leaves the stand-in alone | A failure would have drawn both bottles at once |
| 7 | Tuning leftovers (`oilShade.ts`, `materials.ts`) | Unused settings and exports | Removed; `LIQUID_GLOW` says the real bottle overrides it | Nothing used them |

The plain glass got its own blown-out test, at the lower desktop quality and on the phone. One existing test changed: "frames the label when zoomed" in `stage.test.ts` pinned the old camera distance (0.8553 m) and now expects the new one (0.8753 m). It calls the function it tests, so it checks the wiring only; the real check of the framing is the new test that projects every point of the model and of the stand-in.

**Measured**

| Point | Before | After |
| --- | --- | --- |
| Share of the stage height, model: desktop, phone | 63.53%, 86.85% | 62.00%, 84.00% |
| The same, stand-in | 63.40%, 86.61% | 61.86%, 83.77% |
| Label's share in the closer view: desktop, phone | 74%, 71.2% | The same |
| Wordmark's darkest tenth against the paper, `front-early` | 1.45:1 (critic's pictures, thin foil) | 2.03:1 with the heavier foil alone, 1.95:1 now |
| The same, `turned` and `closer` | 1.30:1, 1.97:1 | 1.48:1, 2.62:1 |
| Light the foil takes from the paper, `turned` against `front-early`: frame, wordmark, number | −7%, −4%, +18% (my measure on the critic's pictures; the critic read unchanged, −6%, +5%) | −49%, −15%, 0% |
| Blown-out share at most, plain glass (six turns, both harvests) | Not tested | 0.05% |
| Right edge line, front view (of 255) | 140 | 143 |
| Painting the oil's textures in the browser: this Mac, processor slowed 4 times | 19.7 ms, 78 ms | 6.3 ms, 23.9 ms |

**Still not right.** A flat face turned about 25° or 65° is still dimmer near the shoulder: starting the gap in the fill higher brings the neck's bars back, more roughness changes little, and a material for the neck alone would cost a draw call and dim its edge lines too. With the top dragged fully away, the front face mirrors the fill's upper part and turns pale, as it did before this batch. The foil now changes when the bottle turns, and reads as brass rather than ink, but it stays lighter than Aged Brass at normal distance; moving the small bright box (`high`) toward the angle the label mirrors changed its figures by three points at most, so the light is as it was.

**From the code review of this batch** (approved, no serious finding). The framing is on target in the front view; turned 45°, the stacked layout draws the bottle at 84.68%. The framing uses two fixed depths that suit these two bottles; a bottle of another shape needs its own. The oil's calm top is found on the committed model's flat top; a rebuilt model with a domed top would need the search checked again.

### The key light's colour

On 2026-12-26 the owner chose **about 3400 K** for the key light (`#FFC184`; it was 3000 K, `#FFB46B`), from side-by-side pictures of the same views at both values. Measured in those pictures, from 3000 K to 3400 K:

| Place | 3000 K | About 3400 K |
| --- | --- | --- |
| Cap, left side | `#DE8837` | `#DE8E3E` |
| Cap, middle | `#A77E3C` | `#A77E3C` |
| Label paper | `#F1E5D6` | `#F1E6D7` |
| Oil | `#8A9F26` | `#8A9F26` |

The change is small. The cap's left side is a little less orange and still close to Saffron (`#E08A1E`); the paper and the oil do not change visibly. The second look review scored pictures taken at 3000 K.

## Look review, round 2

A new `look-critic` agent scored the ten views of the rubric on 2026-12-26, from the code of the commit "fix: frame the bottle as drawn and light the floor after look review round 1", with the heavier foil and with the key light still at 3000 K. It was a fresh agent. It was given only the ten pictures, the rubric and the brand bible, and it was told not to read the plans, the code, the tests or the git history. Its report follows whole, as it wrote it.

Date: 2026-12-26. I built no part of what I was shown.

**Result: not passed.** The average is 7.5 (8 is needed), and criterion 10, the photograph test, is at 6 (7 is needed). No blocker is present. One is a close call: the left quarter of the cap looks nearly Saffron.

### Scores

| # | Criterion | Score | Judged on |
| --- | --- | --- | --- |
| 1 | Glass reads as glass | 7 | `front-early`, `turned`, `closer` |
| 2 | Oil reads as a liquid inside | 7 | `front-early`, `front-late`, `back` |
| 3 | Label paper | 8 | `closer` |
| 4 | Label print | 9 | `closer`, `front-early`, `front-late` |
| 5 | Foil | 7 | `front-early` against `turned`, `closer` |
| 6 | Cap | 7 | `front-early` |
| 7 | Light and framing | 8 | `front-early`, `front-early-phone` |
| 8 | Shape | 8 | `front-early`, `turned`, `closer` |
| 9 | Phone | 8 | `front-early-phone`, `closer-phone`, `plain-glass` |
| 10 | Photograph test | 6 | `front-early` |
| | **Average** | **7.5** | |

How I used the scale: 10 is what the rubric describes; 9 has only a trifling miss; 8 has small weaknesses you have to look for; 7 works, but a visitor may notice a weakness; 6 is close but not there.

### Criteria one by one

#### 1. Glass reads as glass: 7

- **View:** `front-early`, `turned`, `closer`.
- **Matches:** A warm line runs down the left shoulder and a cool white one down the right. A soft band of light crosses the front of the shoulder, and in `turned` it is quite convincing. Thin lines follow the vertical edges. In `closer` the dark gap between the oil and the outline reads as thick glass. No flat face is a white or grey sheet, in any view.
- **Does not match:**
  - The rubric asks for a thick base of "see-through glass, in the glass's own tint". On desktop it is an even dark green band: between x 900 and 984 it only moves from `#36440B` to `#384611`. On the floor in the same row, the shadow (`#1F2413`) and the glow (`#505B25`) lie on either side of it, and neither shows through. In `plain-glass` they do.
  - The base's average, `#37450D`, is yellower and darker than the tint `#3F5A2C` in `docs/scene/lighting.md` (colour difference 11.7).
  - The neck is one flat colour too (`#44560D`), crossed by ruler-straight lines, so it looks solid rather than empty.
  - In `front-late` the neck and the base are strongly green, but the oil behind the same glass is not tinted at all. The green looks painted on where there is no oil.
  - The left outline of the body is as light as the backdrop (lightness 40 to 42 against 40), so that edge nearly disappears.
- **One change:** Let the base and the neck show what is behind them, slightly bent, as `plain-glass` already does.

#### 2. Oil reads as a liquid inside: 7

- **View:** `front-early`, `front-late`, `back`.
- **Matches:** The colours are right: `#8BA026` against the catalog's `#8FA02A` for Early Harvest (difference 2.4), and `#C3A224` against `#C9A227` for Late Harvest (2.7). The two are clearly different (25.5). The fill line is level (its brightest row is y 303 from x 913 to 977) and sits at the shoulders. The oil sits inside the glass. Darker sides and lower corners give it some depth.
- **Does not match:**
  - It reads as a solid, glowing block more than a liquid. Nothing can be seen through it: `side` and `back` are the same picture to within 2 of 255, with no trace of the back of the label.
  - The fill line (`#ACC716`, lightness 76 against 62 for the oil below it) and the oil's lower edge glow like thin light strips, at the same strength across the whole width.
- **One change:** Let the eye go into the oil. The clearest sign would be the back of the label showing as a soft darker shape in `back`. Bring the two bright strips down by about half at the same time.

#### 3. Label paper: 8

- **View:** `closer`.
- **Matches:** The paper is `#F1E5D6` against Parchment `#F4EEE2` (difference 3.9, from the warm light). It is matt, with no shine. A fine grain is there when close. The edge is crisp, with a hairline of shadow below and to the right, so the label sits on the glass and does not float.
- **Does not match:** The brand bible asks for "slightly textured" paper. At normal size the grain is almost invisible (about 1 step of lightness either way). The paper is equally bright at all nine places I measured, from corner to corner (0.794 to 0.796), so no light seems to fall across it.
- **One change:** Let the light fall off across the paper by 10 to 15%, from upper left to lower right. That would also bring out the grain.

#### 4. Label print: 9

- **View:** `closer`; the bands also in `front-early` and `front-late`.
- **Matches:** Cormorant Garamond and Inter are used as the brand bible says. The print is sharp: the stem of the K goes from paper to ink within one or two pixels. Nothing is clipped. The band is `#5C6A24` on Early Harvest against Olive `#5B6B2F` (difference 4.8), and `#B78D50` on Late Harvest against Aged Brass `#B08D57` (5.1).
- **Does not match:** "CRETE, GREECE" and "Cold-pressed in October" are pale: 2.3:1 and 2.4:1 against the paper. They can be read, but they are faint.
- **One change:** Print those two lines in a darker ink.
- **Not shown:** There is no closer view of the Late Harvest label. I judged only its band and its larger print, at normal distance.

#### 5. Foil: 7

- **View:** `front-early` against `turned`; `closer` for the material.
- **Matches:** All three foil parts change while the paper does not. The darkest strokes of the wordmark go from 40% to 62% of the paper's brightness, and the number's from 53% to 66%. The frame is about a third less dark against the paper. The paper stays within 1%, and the black ink hardly moves. In `closer` the wordmark and the upper frame look like real gold foil.
- **Does not match:**
  - At normal distance the change is from brown ink to tan ink. It never catches the light, and it stays darker than the paper in both views, so a visitor would not call it metal.
  - In `closer` the lower part of the frame turns dark brown. Its bottom line averages `#664F26`, far from Aged Brass `#B08D57` (difference 26.6).
  - The speckle in the foil is closer to glitter than to a smooth stamp.
- **One change:** Give the foil one clear glint that passes over the wordmark as the bottle turns, so that it is brighter than the paper at some angle.

#### 6. Cap: 7

- **View:** `front-early`. It looks the same in every view that shows the whole bottle.
- **Matches:** It is plainly a metal, with strong light and dark bands, and never yellow paint. The grip grooves read at normal distance. The right three quarters are good brass, 4.7 to 11.0 from Aged Brass `#B08D57`.
- **Does not match:**
  - The left quarter is orange. It averages `#D68434`: 27.8 from Aged Brass, but only 11.1 from Saffron `#E08A1E`. It is as strong a colour as the oil, at the very top of the bottle, and it draws the eye away from the label.
  - The catalog says "brushed brass". I see no brushing, only smooth metal between the grooves.
  - The grooves are uneven in width, and some blur together.
- **One change:** Make the key light's reflection on the cap paler, so that the left quarter stays brass.
- **Not shown:** No picture shows the cap close up.

#### 7. Light and framing: 8

- **View:** `front-early`, `front-early-phone`.
- **Matches:** The framing is exact. On desktop the bottle runs from y 172.5 to 730.5, which is 558 of 900 px, or 62.0%. On the phone it is 395.5 of 471 px, or 84.0%. The warm key shows on the left of the cap, neck and shoulder, and the cool rim on the right (`#E8F3F7`). The contact shadow is soft, with a dark core at the heel, so the bottle stands on something.
- **Does not match:**
  - The key can only be seen as thin lines. The front of the bottle is lit evenly, so the fill does not feel "low", as `docs/scene/lighting.md` asks.
  - The shadow falls on the wrong side for a key from the upper left. The dark core shows at the left foot (about 17 steps darker than the backdrop), while the right foot has a bright patch (up to 9 steps lighter).
- **One change:** Lighten the shadow at the left foot, and let it fall to the right, around the glow.

#### 8. Shape: 8

- **View:** `front-early` and `turned`; `closer` for the straight edges.
- **Matches:** The shoulders are rounded and smooth, with no facets that I can find. The proportions are right: width to height is 0.21, the same as 58 × 275 mm. By a rough estimate from the picture, the oil comes to about 500 ml. The neck, ring and cap are in believable proportion.
- **Does not match:**
  - In `turned` the label's lower edge is a row of small steps with dark dashes under them (y 669 to 673). It can be seen at normal size, and it is the kind of edge that crawls when the bottle moves.
  - The highlight on the right shoulder breaks into beads (near x 990 to 998, y 310 to 335 in `front-early`).
- **One change:** Smooth the label's edge and its shadow line when the bottle is turned.
- **Not shown:** `closer` frames the label, so it shows none of the shoulders. Still pictures cannot show flicker; I can only say that I see no broken pattern on the label.

#### 9. Phone: 8

- **View:** `front-early-phone`, `closer-phone`, `plain-glass`.
- **Matches:** All three read at once as a glass bottle of oil. The neck and the base are see-through, and the shadow and the glow show through the base. The warm and cool lines hold the outline against the dark backdrop. The oil is close to the catalog (difference 5.5 for Early Harvest and 5.2 for Late Harvest), and the two are still clearly different (20.8).
- **Does not match:**
  - The oil has a hard, bright outline and rounded lower corners, so it looks a little like a block of jelly in a clear case.
  - The left wall of the glass is brown (`#696A20` in `plain-glass`), while the right wall is green.
  - There are a few stray light pixels on the neck (near x 196 to 198, y 89 in `front-early-phone`) and one in the base of `plain-glass` (x 943, y 717).
- **One change:** Soften and darken the oil where it meets the glass, so that it no longer has an outline of its own.
- **Note:** The smallest print cannot be read in `closer-phone`. A decision of 2026-12-20 accepts that, so I did not mark it down.

#### 10. Photograph test: 6

- **View:** `front-early`.
- **Matches:** The composition, the backdrop, the shape, the shoulder highlight and the label's artwork are those of a good product picture. The paper and the print in `closer` could be a photograph.
- **Does not match:** The research document asks for "one product you would believe is a photo". At a glance I see a good 3D render. The reasons are in the last section.
- **One change:** Give the oil and the empty glass real depth, so that something can be seen through them. This would do more than any other single step.

### Blockers

| Blocker | Present? | What I found |
| --- | --- | --- |
| A label, cap or background colour outside the brand bible and the catalog | No | The background is an exact mix of Olive `#5B6B2F` and Charcoal `#1E1E1C` (never more than 0.2 off, on desktop and phone). The paper and the bands are within 6 of their documented colours in every desktop picture. The cap averages `#B88542`, a brass; its orange part is the key light's reflection, and light colours are exempt |
| Saffron anywhere in the 3D scene | **No, but a close call** | The left quarter of the cap, x 912 to 927, y 173 to 227 in `front-early`, and the same place in every view that shows the whole bottle. 149 pixels (4.2% of the cap) are within 10 of Saffron `#E08A1E`; the closest is 6.7 away. On the phone it is 3.2% of the cap, and the closest is 5.7 away |
| Text that cannot be read in `closer` | No | All eight lines can be read at normal size. The two palest are "CRETE, GREECE" (2.3:1) and "Cold-pressed in October" (2.4:1) |
| A maker's credit anywhere | No | None in any of the ten pictures. The part of the phone page hidden behind the buy buttons is not shown |
| A part missing, or see-through where it should be solid | No | The cap, neck, ring, body, oil and label are all there and solid where they should be |

**Why I do not count the Saffron case as a blocker:** nothing in the scene is coloured Saffron. The orange is the warm key light reflected in brass, and the rest of the same cap is brass. But the rubric exempts light colours only in the first blocker, not in this one, and to the eye the patch is close to the "Add to cart" button. The owner should say which reading is meant. The result is "not passed" either way.

### Pass rule

| Condition | Met? |
| --- | --- |
| No blocker | Yes, with one close call |
| Every criterion at 7 or more | No: criterion 10 is at 6 |
| Average at 8 or more | No: 7.5 |

**The pass rule is not met.** It needs 5 more points in total, at least one of them on criterion 10.

### What most holds it back from looking like a photograph

1. **The oil is a glowing block.** Nothing shows through it, and its top and bottom edges are lit like strips. A photograph of oil shows depth: bent edges behind it, and the back of the label.
2. **The light does not fall across the front.** The label is equally bright from corner to corner. In a photograph with a soft key from the upper left, the far corner would be darker.
3. **The empty glass is flat.** On desktop the neck and the base are single colours with nothing behind them. The highlights on the body are thin lines of almost constant width, so they look drawn.
4. **The cap is orange while the paper beside it is nearly neutral.** A camera set for this light would show the whole cap as brass.
5. **The floor gives mixed signals.** The dark side of the shadow is on the key's side, the glow is a separate soft patch, and the floor shows no reflection of the bottle.
6. **Small edges give it away.** There are steps under the label in `turned`, and beads in the highlight on the right shoulder.

### How I measured

- I opened all ten pictures at full size and enlarged the details from cut-outs. I read pixel values from the picture files.
- "Difference" between two colours is the distance in CIE Lab (the 1976 formula). About 2 can just be seen side by side; 10 is plainly different. "Lightness" and "steps" are its L value, from 0 to 100.
- Contrast is the usual web ratio, taken from the darkest pixels of each line of print. Thin strokes therefore measure paler than their ink.
- For the bottle's height I took the first and last rows that belong to the bottle, and counted partly covered rows as half. The phone's stage is 471 px tall.
- When I looked up the phone rows in `docs/decisions.md`, two rows also mentioned an earlier look review and three of its scores. I set them aside; every score here comes from these pictures.

### What was changed after round 2

Made on 2026-12-26 and 27, each judged on screenshots of the real bottle, enlarged where it mattered. The lead's rulings R29 to R33 widened Task 9's limits for the cap, the light across the label, the oil's painted depth, the floor shadow and the foil; after the code review, R34 withdrew R33's target of a foil brighter than the paper, and R35 set terms for the label's own studio. The key light stays at about 3400 K, as the owner chose, and the main glass and its tint are unchanged. The model was not rebuilt.

| # | What | From | To | Why (criterion) |
| --- | --- | --- | --- | --- |
| 1 | Floor shadow's shape (`studio.ts`, R32) | A soft oval centred under the bottle, its core equal all round | Its middle 18 mm to the right, 65% of the reach on the key's side, the core 45% as strong at the left foot | 7 and 10: the dark side lay on the key's side |
| 2 | Floor shadow's drawing (`studio.ts`, R32) | With the see-through meshes, which the clear glass's own view of the scene leaves out | With the solid ones, with its own alpha blending, drawn first; the flight still fades it | 1: the floor did not show through the clear glass's base |
| 3 | Light across the label (`label-fall` map, R30) | Even | Painted as ambient occlusion from the upper left to the lower right: 22% painted, about 11% drawn | 3 and 10: equally bright at nine places |
| 4 | Oil's painted depth (`oilShade.ts`, R31) | Fill line 1.4 over 1.8 mm, floor line 0.7 | Fill line 0.85 over 3 mm, floor line 0.35; the far corners as faint lines with a light band outside them; from behind, the label's shape, 22% darker | 1, 2 and 10: a glowing block with two hard strips, and an outline of its own on phones |
| 5 | Edge skin (new mesh `glass-edge`) | None | A matcap that darkens the glass where it turns away, more on the left than the right, on the curved parts only. It fades into the flat faces and the shoulder's dome and leaves the bottom of the heel, whose thick glass shows a bright rim. One draw call | 1 and 10: the left outline matched the backdrop, and the neck was flat |
| 6 | Plain glass depth (new mesh `glass-depth`) | The far wall could be drawn over the near one | The nearest depth written first. One draw call, on phones and at low quality | 9: stray light pixels on the neck and the base |
| 7 | Plain glass colour (`materials.ts`) | `#282915` | `#2b2b21` | 2 and 9: the catalog's colours on phones with the edge skin |
| 8 | The label's own studio (`studio.ts`, R33 and R35) | The scene's | The label mirrors its own copy of the studio: the scene's panels, unchanged, and one small patch low in front (strength 3.5; the fill panel hides its top quarter). One more environment map, a 256 px cube of 4.0 MiB (three allocates no smaller), and no draw call | 5: the lower frame line in `closer` read dark brown, and a patch in the studio itself would show on the glass behind the label too |
| 9 | The foil's surface (`realBottle.ts`, R33): a shader patch through `onBeforeCompile`, one chunk of three's own shader changed (program cache key `label-foil`); an exception the owner allowed on 2026-12-27 | The paper's grain on the foil too, at its built roughness of 0.30 | No grain where the finish is metal, and roughness 15% lower there only (0.255); the paper keeps 0.85 | 5: the speckle read as glitter. The lower roughness, on its own, makes the frame's lower line in `closer` a lighter brass and the foil change a little more when turned |
| 10 | Paper grain | Strength 2.5 | Strength 3 | 3: the grain was almost invisible |
| 11 | Cap colour (R29); an exception the owner allowed on 2026-12-27: a colour outside `PALETTE` | Aged Brass `#B08D57` | `#A69874` | 6: the left quarter was near Saffron |
| 12 | Cap brushing (R29); an exception the owner allowed on 2026-12-27: not the fixed roughness 0.35 | Roughness 0.35 all over | Fine streaks of 0.25 to 0.55 on the 4 mm smooth bands above and below the grip, generated in the browser (the material's `roughness` is 0.55, which the map scales) | 6: no brushing could be seen |
| 13 | Label shadow | 32% dark, 0.15 mm offset, 0.35 mm soft | 20%, 0.1 mm, 0.9 mm soft | 8: dark dashes under the label when turned |
| 14 | Environment blur | 0.04 rad | 0.05 rad | 8: the highlight on the right shoulder broke into beads (at 0.07 the oil moved past 4 from the catalog) |

Three existing tests changed with these rows: the floor light test reads the shadow's expected value from `floorShadowAt` (row 1), the label shadow test asks for a soft shadow instead of a dark hairline (row 13), and the grain strength in the label test is 3 (row 10). The other tests of this batch are new, four of them in the browser: the light across the label, the foil's frame line without speckle, the floor seen through the base, and the label's studio freed with the stage.

Rows 9, 11 and 12 go past the plan's Global Constraints: row 9 is a shader patch (`onBeforeCompile`), and rows 11 and 12 change the brass's base colour and roughness, which the plan says stay. The owner allowed all three on 2026-12-27 (`docs/decisions.md`).

**Measured** (before is the code at the start of this round)

| Point | Before | After |
| --- | --- | --- |
| Base, L\* at five places across it (row 719) | 27 at all five | 18 to 24, the shadow and the glow showing through |
| Left outline: the glass's L\* against the backdrop beside it (rows 350 to 650) | 42 to 49 against 35 to 41 | 25 to 28 against 33 to 40 |
| Fill line's L\* over the oil just below it | 76 over 64 | 69 over 65 |
| `back`: L\* through the label's place against above it | 62.2 against 62.6 | 55.7 against 62.4 |
| Label paper | Nine places the same within 0.5% | About 11% darker at the lower right than at the upper left; brightest `#F2E7D8` (Parchment `#F4EEE2`) |
| Lower frame line in `closer` (darkest pixel of each column) | `#4A350A` | `#9B7D4F` |
| Top frame line, spread of its darkest pixels (standard deviation of L\*) | 8.0 | 2.4 |
| Cap's left quarter, desktop (ΔE to Saffron, to Aged Brass) | `#C68339` (17.7, 20.1) | `#BE8E4D` (28.3, 8.7) |
| The same, phone | `#D98F42` (14.8, 23.2) | `#D19C59` (26.3, 13.0) |
| Pixels within 10 of Saffron | 57 to 132 in eight of the ten views | None in any view |
| Floor beside the left foot against the backdrop, L\* | −15.5 | −3.3 |
| Oil against the catalog, ΔE (desktop early, late; phone early, late) | 2.3, 2.7, 5.5, 5.2 | 3.0, 3.0, 3.7, 3.8 |
| Draw calls (desktop, phone), of 20 | 10, 7 | 12, 9 |
| Frame time at quality level 0 (desktop, phone) | 16.66 ms, 16.66 ms | 16.64 ms, 16.66 ms |

**Still not right.**
- The foil is not brighter than the paper at any turn (R34 withdrew that target). Its thin strokes are part paper on each pixel, and a patch strong enough to lift them above the paper made the wordmark vanish into it (at strength 60 the rule read L\* 91 against the paper's 94). Turned, the wordmark goes from L\* 69 to 77, a brown gold to a lighter one. A second patch for a glint added only 2 L\* more and was taken out again.
- The cap's 72 grooves, fixed by the shape table, are under 3 px each in these one-pixel-per-point pictures, and under 2 px on the phone, so some read uneven. At two pixels per point, as real phones draw, they are even.
- On desktop the neck is darker than the backdrop and reads as a dark tube: that is the tint the owner chose. The plain glass's neck reads as empty glass.
- The desktop base is darker than before, because the floor's shadow now shows through it.
- The shoulder's beads are a little smoother, not gone.
- The plain glass's left wall is still warmer than its right: the warm key from the upper left.
- From the front the oil still reads smooth; the far corners are faint.
- AgX (not used) is washed out, as it was before.

## Look review, round 3

The third and last round that the plan allows. A fresh critic (the agent `look-critic`) scored the ten pictures of commit `0fdce13` on 2026-12-27. It saw only the pictures, the rubric, the brand bible and the catalog entry. Its report follows whole, with its headings one level lower.

I built no part of what is shown. I read only the look rubric, the brand bible and the olive oil's catalog entry, and I changed no project file.

**Limits of this review**

- For criteria 1, 7, 8, 9 and 10 the rubric points to `lighting.md`, the Phase 1B plan, `decisions.md` and the research page. I was told not to read those, so I scored these criteria on the rubric's own words, the brand bible and the catalog.
- The rubric gives no method for colour distance. I used CIEDE2000 (written "distance" below) on the average colour of a flat area. As a guide, about 2 is just visible and under 5 is close. "L" is lightness from 0 to 100, and "hue" is in degrees.
- Still pictures cannot show flicker over time.

### 1. Verdict

**NOT PASSED. Average 7.6.**

| Part of the pass rule | Result |
| --- | --- |
| No blocker | Met |
| Every criterion at 7 or more | Met |
| Average at 8 or more | Missed: 76 points of the 80 needed |

### 2. Scores

| # | Criterion | Score | Pictures it rests on |
| --- | --- | --- | --- |
| 1 | Glass reads as glass | 7 | `front-early`, `turned`, `closer`, `plain-glass` |
| 2 | Oil reads as a liquid inside | 8 | `front-early`, `front-late`, `turned`, `back` |
| 3 | Label paper | 8 | `closer`, `turned`, `front-early` |
| 4 | Label print | 8 | `closer`, `front-early`, `front-late` |
| 5 | Foil | 7 | `front-early` against `turned`, `closer` |
| 6 | Cap | 7 | `front-early`, enlarged ten times |
| 7 | Light and framing | 8 | `front-early`, `front-early-phone`, `closer` |
| 8 | Shape | 8 | `front-early`, `turned`, `closer` |
| 9 | Phone | 8 | `front-early-phone`, `closer-phone`, `plain-glass` |
| 10 | Photograph test | 7 | `front-early` |
| | **Average** | **7.6** | |

### 3. Blockers

**Label, cap or background colour in neither the brand bible nor the catalog: not present.**

| Part | Measured | Target | Distance |
| --- | --- | --- | --- |
| Paper, `front-early` | `#ECE1D2` to `#EFE4D5` | Parchment `#F4EEE2` | 3.0 to 3.5 |
| Paper, `turned` | `#E3DCD0` to `#E8E2D6` | Parchment `#F4EEE2` | 2.7 to 3.8 |
| Band, Early Harvest | `#556320` | Olive `#5B6B2F` | 3.3 |
| Band, Late Harvest | `#AD854B` | Aged Brass `#B08D57` | 2.7 |
| Cap, whole | `#AB9060` | Aged Brass `#B08D57` | 2.8 |
| Background | `#1E1E1C` to `#55632D` | A straight blend of Charcoal and Olive | 1.1 at most |

**Saffron in the 3D scene: not present, but a close call.**

- The left edge of the brass cap (`front-early`, x 911 to 930, y 174 to 221) shines orange.
- The closest pixel is `#DB9540`, 4.1 from Saffron `#E08A1E`. No pixel is nearer than 4.
- Of 2,976 cap pixels, 27 are within 5 of Saffron and 214 (7%) are within 8.
- The hue is almost Saffron's (70 to 73 against 68.5), but the colour is weaker (strength 45 to 58 against 70).
- The left third averages `#C89756`, which is nearer to Aged Brass (5.7) than to Saffron (8.8).
- It falls on the safe side because it is a warm light reflected in brass, not a Saffron surface. The rubric writes its exemption for light colours under the first blocker, not this one, so the owner may want to confirm that reading.
- Nothing else in the scene comes near: the closest pixel in `closer` is 12.4 away. The orange "Add to cart" button belongs to the page, not the scene.

**Text that cannot be read in `closer`: not present.** All eight lines read. The faintest are "CRETE, GREECE" and "Cold-pressed in October", at about 2.3:1 contrast.

**A maker's credit: not present.** The only name shown is the brand's.

**A part missing, or see-through where it should be solid: not present.** Cap and label are solid and complete in every view that shows them.

### 4. Evidence for each criterion

**1. Glass reads as glass: 7.** Highlights run from the neck over both shoulders and down both vertical edges, the walls darken at the outline, and no face is a white or grey sheet. The base is see-through and in the glass's own tint: in `front-late` the golden light on the floor shows through its right end. But in `front-early` the base reads as a flat, nearly black band (L 18 to 25, y 712 to 728), and the main glass looks satin rather than clear, with the fill line blurred over 3.4 rows against 0.9 in `plain-glass`. In `turned`, the flat part of the left face has no reflection at all. Best change: make the main glass as clear as `plain-glass`, so that edges behind it are crisp.

**2. Oil reads as a liquid inside: 8.** The colours are nearly exact above the label: `#8AA024` is 1.1 from the catalog's `#8FA02A`, and `#C3A222` is 1.8 from `#C9A227`. The two oils are clearly different (15.3 apart), the fill line is level at y 300 to 301, and the oil sits inside visible glass walls with an empty neck above it. What is missing is depth. In `front-early` the strip beside the label stays at L 50.8 at every row I sampled from 365 to 645, and in `turned` the left face stays at L 57.2 from 350 to 650, so the oil looks like an evenly lit block. Best change: let the oil get darker or lighter over its height and towards its edges.

**3. Label paper: 8.** The paper is Parchment within 3.0 to 3.5, matt with no hot spot, and shows fine grain in `closer` and `turned`. It sits flat on the glass, with a thin lit edge at the top left and a soft shadow of 3 to 6 pixels at the right and bottom, so it does not float. The grain almost disappears in the upper left of `closer`, and in `front-early` the light changes by only 3 L across the whole label, which makes it look a little pasted on. In `turned`, the label's top and bottom edges show small stair-steps. Best change: a stronger fall of light across the paper.

**4. Label print: 8.** The fonts are right, the text is sharp in `closer`, nothing is clipped, and both bands have the right colour (3.3 and 2.7 from their targets). "Koroneiki" and "500 ml" are strong at about 14:1. The two grey lines are weak at about 2.3:1, against the brand bible's 4.5:1 for body text on screens; its own Stone on Parchment can reach only 3.2:1. Best change: print those two lines darker or slightly heavier.

**5. Foil: 7.** The foil does change while the paper holds. From `front-early` to `turned` the wordmark goes from L 65 to 76 and the number from L 68 to 74, and the frame also gets clearly lighter, while the paper moves by only 2.1 to 2.4. In `closer` the right frame line runs from L 37 to 53, which is a real metal sheen. But no part of the foil glints: its brightest part is L 60 against paper at about 91, so from the front it reads as brown-gold ink. In `turned` the wordmark is so pale (1.5:1) that the brand name nearly vanishes. Best change: one bright glint that crosses the foil as the bottle turns.

**6. Cap: 7.** It is clearly metal, never yellow paint, and the grooves read at normal size (L 44 to 85 from groove to groove). The whole cap averages 2.8 from Aged Brass. But it splits into three colours: orange on the left (`#C89756`), khaki in the middle (`#9E8C61`) and off-white at the right edge. The change from orange to khaki takes only about 12 pixels, so the left side looks like copper or a coloured lamp. No brushed lines can be seen. Best change: make the warm reflection more golden and blend it further round the cap.

**7. Light and framing: 8.** The framing is right: 559 of 900 rows (62.1%) on desktop and 396 of 471 (84.1%) on the phone. The warm key shows on the left of the cap and the left shoulder (hue 94 to 99), a thin cool rim runs down the right edge (hue about 138 in `closer`), and the contact shadow is soft and dark under the base. Lower down the direction is lost: in `closer`, from y 500 to 800, the left and right edge highlights have the same lightness (L 61 to 63) and the same hue. The floor is suggested only by a shadow that ends about 95 pixels to the right of the bottle. Best change: keep the left side warmer and brighter than the right all the way down.

**8. Shape: 8.** The body is 4.78 times as tall as it is wide, against 4.74 in the catalog, and the label measures 44.6 x 119.5 mm against 44 x 119 in the brand bible. The shoulders are smooth and rounded, I found no facets in `closer` or along the outlines, and there is no speckle where the label meets the glass. The neck meets the shoulder in a rather hard crease, and the base corners are tight. Best change: a softer curve where the neck joins the shoulder.

**9. Phone: 8.** All three pictures still read as a glass bottle of oil. The plainer glass is even crisper at the fill line and clearer in the neck and base. In `closer-phone` the two grey lines are very faint (about 1.6:1), and the round sound button covers part of the bottle's right edge (x 259 to 267). Best change: darker small print, which would help here most of all.

**10. Photograph test: 7.** At a quick glance `front-early` could be a studio product shot: the label, proportions, soft shadow and calm background all help. A second look shows a computer image, because of the even oil, the orange patch on the cap, the satin glass and the drawn-looking edge lines. Best change: give the oil depth, since it fills most of the bottle.

### 5. What most keeps it from looking like a product photograph

1. **The oil is flat.** `front-early`, the strip left of the label: L 50.8 from y 365 to 645. `turned`, the whole left face: L 57.2 from y 350 to 650. It looks like a lit green block.
2. **The orange patch on the cap.** `front-early`, x 911 to 930, y 174 to 221. It changes suddenly to khaki and is as close as 4.1 to Saffron.
3. **The main glass looks satin, not clear.** `front-early`: the fill line (y 298 to 302) is blurred, and the pale band across the shoulders (y 310 to 330) is soft and milky.
4. **The edge lines look drawn.** `closer`, x 799 and x 1084, y 500 to 800: straight, even and equal on both sides. `front-early`, y 729: a thin pale line runs under the whole base like an outline.
5. **The bottom of the picture is weak.** `front-early`, y 712 to 750: the thick base is a dark, flat band with no bright bends of light, and a small ring-shaped shadow is the only sign of a floor.

### 6. What is good and must not be lost

- The framing on both screen sizes.
- The oil colours, and the clear difference between the two harvests.
- The label in `closer`: sharp type, paper grain, lit edge and soft shadow.
- The foil changing while the paper stays the same.
- The cap's grooves and its overall match to Aged Brass.
- The coloured light on the floor, green for Early Harvest and golden for Late Harvest.
- The background as an exact blend of Charcoal and Olive.
- The crisp fill line and clear base of `plain-glass`.

### What would reach a pass

Four more points are needed. The nearest are criteria 1, 5, 6 and 10, each one step from 8.

### The three rounds side by side

| # | Criterion | Round 1 | Round 2 | Round 3 |
| --- | --- | --- | --- | --- |
| 1 | Glass reads as glass | 7 | 7 | 7 |
| 2 | Oil reads as a liquid inside | 6 | 7 | 8 |
| 3 | Label paper | 7 | 8 | 8 |
| 4 | Label print | 8 | 9 | 8 |
| 5 | Foil | 5 | 7 | 7 |
| 6 | Cap | 7 | 7 | 7 |
| 7 | Light and framing | 7 | 8 | 8 |
| 8 | Shape | 8 | 8 | 8 |
| 9 | Phone | 6 | 8 | 8 |
| 10 | Photograph test | 5 | 6 | 7 |
| | Average | 6.6 | 7.5 | 7.6 |

No round had a blocker. In round 3 every criterion is at 7 or more for the first time; only the average is short, by four points of eighty. Each round had a different critic, so a difference of one point in one criterion between rounds can be the critic and not the picture.

After three rounds without a pass the plan says: stop, and the owner decides whether to go on, to accept, or to change the rubric. An agent does not lower the bar.

### What was changed after round 3

Made on 2026-12-27: the owner chose one more round on three points only (the cap's orange patch, the clearer main glass, the base with the floor), judged on screenshots of the real bottle. The lead's rulings R36 to R38 set what may change, and R39 to R42 came after the code review; the numbers are the final code's. Colour distances are CIEDE2000, as the critic measures, unless said.

| # | What | From | To | Why (criterion) |
| --- | --- | --- | --- | --- |
| 1 | The real bottle's cap colour (`realBottle.ts`, R36 and R41); the owner's exception | `#A69874` | `#AB966E`; the stand-in's cap keeps `#A69874` | 6: an orange patch on the left |
| 2 | Cap brushing (`realBottle.ts`, R36 and R42); the owner's exception | Streaks 0.25 to 0.55, grip 0.35 | Streaks 0.22 to 0.5, grip 0.35 (0.31 was tried) | 6: keeps the cap's metal look with row 3 |
| 3 | Cap anisotropy (`realBottle.ts`; the plan's Task 9 table and R29) | None | 0.35, turned −54° from around the cap | 6: orange turned to khaki within about 12 pixels |
| 4 | Studio floor panel (`studioShades.ts`, R38) | Even across | A dark slot down the middle of its lower part | 7 and 10: a thin pale line under the base read as an outline |
| 5 | Floor shadow (`studio.ts`, R38) | A soft oval ending about 95 pixels right of the bottle | Also a long soft shadow to the right, on a disk 2.6 times as wide | 7 and 10: the floor did not read as a surface |
| 6 | The oil's light under the base (`studio.ts`, R38) | None | A soft curved pool on the floor, brighter left of the middle, seen through the glass | 1 and 10: the thick base was a flat, dark band; and it lifts the bottom of the base beside the line |

No studio light was moved or made stronger, and no draw call was added. The main glass is unchanged: no value the plan allows sharpens what is seen through it (three.js raises its roughness to 0.045). One setting would (`transmissionResolutionScale` 2 at one pixel per point); it goes past the brief, so it was only tried and pictured, for the owner to decide.

**Measured** (before is `c9c9046`, the pictures round 3 scored)

| Point | Before | After |
| --- | --- | --- |
| Cap's closest pixel to Saffron, desktop and phone | 4.1 and 4.2 | 8.7 and 9.2 |
| Cap pixels within 8 of Saffron | 7.3% desktop | 0.0% |
| Whole cap from Aged Brass, in every view with the cap | 2.6 to 3.0 | 2.8 to 3.1 |
| Warm side to the middle of the cap, `front-early` | Over 16 pixels | Over 33 pixels |
| Groove contrast (step in L\* between neighbouring columns) | 11.6 | 7.8 |
| Fill line's blur, `front-early` | 3.62 rows | 3.62 rows (1.89 with the setting that was only tried) |
| Base, L\* from row to row (`front-early`) | 17.7 to 20.6 | 18.6 to 33.2 |
| The line under the base over the row just above it, at most, every column of the flat base | 35.2 L\* (plain glass 33.1) | 6.9 L\* (late harvest 6.4, plain glass 4.1) |
| Frame time, desktop and phone | 16.64 and 16.66 ms | 16.67 and 16.68 ms, quality level 0 |

The stand-in's cap, shown when the model cannot load, stays as before the round: about 4.0 from Saffron at its closest (row 1; R41).

The line's earlier figure (11.5 L\*) compared it with a row the light under the base had lit; the figures above compare it with the row just above it (the code review found this).

Tests: the cap's colour test holds both brasses and the finish; a stand-in cap test; the floor tests are the slot, the long shadow, the pool's shape and the freed texture, and the floor bounce is read beside the slot.

## Look review, round 4

The plan allows three critic rounds. After the third did not pass, the owner chose one more round on three points (see "What was changed after round 3"), and a fourth critic. A fresh critic (the agent `look-critic`) scored the ten pictures of commit `b12f0ed` on 2026-12-27. It saw only the pictures, the rubric, the brand bible and the catalog entry. Its report follows whole, with its headings one level lower.

I built no part of what I was shown. I judged only the ten pictures in `look-round4/`, against `docs/quality-rubric.md`, `docs/brand/brand-bible.md` and the olive oil entry of `docs/products/catalog.json`.

**Limits**

- As instructed, I did not open the other documents the rubric links to (lighting, plan, decisions, research). Criteria 1, 7, 8, 9 and 10 are judged on the rubric's own words.
- These are still pictures, so flicker in motion cannot be judged.
- The phone pictures are 375 px wide. A real phone shows more detail.

**How I measured**

- The rubric names no method for colour distance, so I used CIEDE2000 (written ΔE). I checked the formula against published test pairs first.
- The pictures carry no colour profile, and the page's own button reads exactly `#E08A1E`, so the pixel values can be trusted.
- L is lightness from 0 to 100. Places are picture pixels (x, y).

**The scale I used**

The rubric describes a 10 and sets the pass marks, but nothing between. I applied this to every criterion:

| Score | Meaning |
| --- | --- |
| 10 | The rubric's description is fully true, and no fault shows even when enlarged |
| 9 | All true; faults show only when enlarged |
| 8 | All true; a fault shows at natural size to a careful eye |
| 7 | True in substance, but one part is weak or any visitor would notice a fault |
| 6 or less | Part of the description is not true |

### 1. Verdict

**PASS. Average 8.1, lowest score 7, no blocker.**

The pass is narrow: 81 points, and the line is 80. Two points fewer would fail it. The cap (6) and the photograph test (10) are both at the lowest allowed score.

### 2. Scores

| # | Criterion | Score | Pictures |
| --- | --- | --- | --- |
| 1 | Glass reads as glass | 8 | `front-early`, `turned`, `side`, `closer` |
| 2 | Oil reads as a liquid inside | 8 | `front-early`, `front-late`, `back`, `plain-glass` |
| 3 | Label paper | 9 | `closer`, `front-early`, `turned` |
| 4 | Label print | 9 | `closer`, `front-early`, `front-late` |
| 5 | Foil | 8 | `front-early` against `turned`, `closer` |
| 6 | Cap | 7 | `front-early`, `turned`, `side`, `front-early-phone` |
| 7 | Light and framing | 8 | `front-early`, `front-early-phone`, `closer` |
| 8 | Shape | 9 | `front-early`, `turned`, `closer` |
| 9 | Phone | 8 | `front-early-phone`, `closer-phone`, `plain-glass` |
| 10 | Photograph test | 7 | `front-early` |
| | **Average** | **8.1** | |

### 3. Blockers

**Off-brand label, cap or background colour: not present, with one close call.**

- Label paper: ΔE 2.4 to 3.9 from Parchment `#F4EEE2` in every view.
- Bands: ΔE 2.9 to 3.6 from Olive `#5B6B2F`, and 2.6 from Aged Brass `#B08D57`.
- Inks: ΔE 3.5 to 3.8 from Charcoal, and 3.2 to 4.0 from Stone.
- Cap, average colour: `#B39769`, ΔE 3.9 from Aged Brass.
- Backdrop: a mix of Charcoal and Olive, within ΔE 0.14 at every backdrop point sampled outside the floor shadow.
- **Close call:** in `turned`, the underside of the cap shows as a pale grey ring (x 911 to 972, y 221 to 227, about 250 px). Outside the glass it reads `#A89F92` to `#ADA497`: ΔE 14 to 15 from Aged Brass and 9 to 11 from Stone. I rule it **not a blocker**. The same surface is dark brown in the five other desktop views that show the cap, so I read it as light caught at one angle, and the rule exempts the colours of the lights. It costs points in criterion 6 instead.

**Saffron in the 3D scene: not present.**

- No pixel in any of the ten pictures is within ΔE 5 of `#E08A1E`.
- The nearest is `#ECA760`, ΔE 8.7, at two corner pixels on the cap's left edge (911,181 and 911,220). Up to 46 pixels per picture are under ΔE 10, all on the cap.
- They share Saffron's hue (69 against 68.5) but are paler: warm light on brass.
- The Saffron "Add to cart" button is page interface, not the scene.

**Text that cannot be read in `closer`: not present.**

- All eight lines can be read.
- The weakest are "CRETE, GREECE" (contrast 2.57:1) and "Cold-pressed in October" (2.62:1), with letters 9 to 10 px high.
- In `closer-phone` the same lines fall to 1.79:1 and 1.66:1 at 4 to 5 px. That is the limit of reading, but the rule names `closer`.

**A maker's credit: not present.** I read all the text on the page and the label in all ten pictures.

**A part missing or see-through where it should be solid: not present.** The cap and label are solid in every view that shows them. In `back` the label shows through the oil as a darker panel (ΔE 5.7), as a solid label should.

### 4. Evidence for each criterion

### 1. Glass reads as glass: 8

A soft highlight follows the curve of the shoulders (`front-early`, y 310 to 335), amber on the left (`#AB9847`) and paler and cooler on the right (`#BDD1BB`). The base (y 712 to 730) is see-through in its own green, with floor light showing through it (L 18 rising to L 36), and no flat face is white or grey. What does not match is "highlights flow along the vertical edges": the lines at x 889, 994 and 999 look ruled, 1 to 2 px wide and an even L 47 to 61 from y 360 to 700. They are cut off square at y 725, 5 px above the bottom edge, and in `turned` a pale line runs on round the foot like a drawn outline. **One change:** vary the width and brightness of the edge highlights, and fade them into the base.

### 2. Oil reads as a liquid inside: 8

Above the label the oil is `#8BA124`, ΔE 1.1 from the catalog's `#8FA02A`, and `#C4A322`, ΔE 1.9 from `#C9A227`; the two harvests are ΔE 15.3 apart. The fill line is level to within a pixel (y 301 at x 915, 942 and 970), and the oil sits inside a glass wall and above a glass base. What does not match is the surface: the fill line is a blur about 5 px deep (y 298 to 303) with no visible surface or dark edge, while `plain-glass` changes in one pixel. The oil is also a smooth, bright panel, L 57 to 67 down its middle in front of an L 40 backdrop, so it looks lit from inside. **One change:** sharpen the fill line into a thin, darker-edged surface.

### 3. Label paper: 9

Blank paper is `#F0E5D6` in `closer` and `#E9E3D7` in `turned`, always within ΔE 3.9 of Parchment, with no gloss. In `closer` a fine grain shows, with no visible repeat. A soft shadow 3 to 4 px wide on the right and lower edges seats the label on the glass, and in `turned` the label follows the perspective of the face. The faults show only when enlarged: no edge has any paper thickness, and the grain looks more like an embossed wave than paper fibre. **One change:** add a hairline of light along the paper's left and top edges.

### 4. Label print: 9

By their letterforms, Cormorant Garamond and Inter are where the brand bible puts them, and every line in `closer` is sharp and unclipped. "Koroneiki" stands at 14.8:1 and "500 ml" at 14.5:1. The band is Olive on Early Harvest (`#576521`, ΔE 2.9) and Aged Brass on Late Harvest (`#AE864C`, ΔE 2.6). What is weak is the two grey lines, at about 2.6:1; the brand bible lists fine print under Charcoal, though it allows Stone for secondary text. **One change:** set "CRETE, GREECE" and "Cold-pressed in October" darker.

### 5. Foil: 8

From `front-early` to `turned` the strongest foil pixels get clearly lighter: the wordmark goes from L 72 to 79 (ΔE 5.0), the top of the frame from L 71 to 82 (ΔE 8.8) and the number from L 71 to 76 (ΔE 4.1), while the paper only moves from L 91 to 90 (ΔE 2.4). As a control, I compared how much light each line of print takes from the paper: in `turned` the wordmark falls to 0.75 of its front value and the number to 0.83, while the ink of "Koroneiki" and "500 ml" stays at 1.00 and 1.01. In `closer` the light runs round the frame from L 37 to L 57, as it does on metal. What does not match is the front pose, where the foil is a dark ochre (`#88661D` on the left of the frame, ΔE 15.5 from Aged Brass) with no glint, so it first reads as brown ink; the sides of the frame change by only ΔE 2.7. **One change:** let part of the foil catch a real glint in the front pose.

### 6. Cap: 7

The average colour is ΔE 3.9 from Aged Brass, lightness runs from L 40 to 84 as on metal, brush lines cross the plain bands, and the grooves read at natural size. In `turned` the underside flashes from dark brown (`#3F3421`, L 22) to a pale grey ring (L 66 to 68), which any visitor who turns the bottle will see. In every desktop view that shows it, the sides burn out to a smooth peach strip on the left (`#F4CA93`, x 911 to 915) and a cream one on the right (`#F3DEB7`, x 969 to 972) where the grooves vanish, so the grip looks printed on a smooth drum. A hard vertical seam also stands near x 965, a step of ΔE 31 between neighbouring pixels on the top bevel (y 176). **One change:** keep the underside dark brass at every angle.

### 7. Light and framing: 8

The framing is exact: 558 of 900 px is 62.0% on desktop, and 396 of 471 px is 84.1% on the phone. The key is warm on the left edges, the right edge is cooler, the label falls from L 92 at top left to L 88 at bottom right, and the soft shadow to the right carries oil-coloured light (`#394115` for Early, `#494214` for Late). What is weak is the ground: under the left corner of the base (x 884 to 900) there is almost no contact shadow (L 26 to 29 against a floor of L 30, but L 10 at x 955 to 970). The backdrop glow is also the same on both sides (L 40/40, 37/37, 34/34, 31/31, 28/28), so it shows nothing of a light from the left. **One change:** run a thin, dark contact line under the whole foot of the glass.

### 8. Shape: 9

Height to width is 4.76, against 4.74 from the catalog (275 by 58 mm), and the label measures 44.6 by 119.8 mm against 44 by 119 mm in the brand bible. The shoulder outline is smooth to about half a pixel, and the curves in `closer` show no facets. No picture shows torn or striped edges where the label meets the glass. The faults show only when enlarged: a hard line where the neck meets the shoulder (`front-early`, y 291) and a faint hairline down the front face (`turned`, x 913, ΔE up to 2.3). **One change:** round the join between the neck and the shoulders.

### 9. Phone: 8

All three pictures still read as a glass bottle of oil: the oil sits inside a visible wall, with a clear base below and the shoulder highlight above, and its colour holds (ΔE 2.0 to 2.8 from the catalog). What does not match is the catalog's "dark green tinted glass": in `plain-glass` the neck is only ΔE 2.6 from the backdrop beside it, against 5.5 in the main glass, so the oil looks like a solid block inside a thin outline. In `closer-phone` the sound button also covers the right edge of the glass (x 259 to 267, y 16 to 60). **One change:** bring the green tint back into the walls and base of the cheaper glass.

### 10. Photograph test: 7

At a glance `front-early` passes for a studio product shot: the proportions, the dark glass edges, the base and the coloured light in the shadow are all right. On a second look it becomes a render, because the oil glows, the edge highlights are ruled, the label is evenly lit, and the bottle stands on a gradient and not on a surface. **One change:** give the bottle a real surface, with a full contact line and a faint reflection.

### 5. The five things that most keep it from looking like a photograph

1. **The oil looks lit from inside.** `front-early`, x 895 to 985, y 298 to 425 and y 675 to 710: a smooth panel at L 57 to 67 down its middle, in front of an L 40 backdrop, with a blurred fill line and nothing bent or seen through it.
2. **The bottle stands on nothing.** `front-early`, the foot at x 884 to 900, y 731 to 733, and the whole backdrop: almost no contact shadow under the left corner, no edge or reflection on the floor, and a glow that is identical left and right.
3. **The cap breaks its own metal.** `turned`, x 911 to 972, y 221 to 227: the pale grey ring. In every desktop view that shows the cap, the grooves also vanish into burnt edges at both sides, and a hard seam stands near x 965.
4. **The edge highlights look ruled.** `front-early`, `side` and `back`, x 889, 994 and 999, y 350 to 725: constant thin lines with square ends. In `turned` they become a pale outline round the foot.
5. **The label is lit too evenly, and its foil does not shine.** `front-early`, x 897 to 987, y 428 to 671: the brightest large area in the scene, with only about 4 L of falloff, and foil that reads as brown ink in the front pose.

### 6. Already good, and not to be lost

- The oil colours, and the clear difference between the two harvests.
- The exact framing and the true proportions of the bottle and label.
- The backdrop, a clean mix of Charcoal and Olive, and a scene with no Saffron in it.
- The thick green base with light coming through it, and the oil-coloured light inside the shadow.
- The dark green glass walls in `closer`, amber on the left and cooler on the right.
- The label in `closer`: matt paper with fine grain, sharp print, and light that moves round the foil frame. It is the most convincing part of the set.
- The label seen through the oil in `back`. It is the best sign that the oil is clear and has depth.
- The cap's average colour and the grooves that read at natural size.

### The four rounds side by side

| # | Criterion | Round 1 | Round 2 | Round 3 | Round 4 |
| --- | --- | --- | --- | --- | --- |
| 1 | Glass reads as glass | 7 | 7 | 7 | 8 |
| 2 | Oil reads as a liquid inside | 6 | 7 | 8 | 8 |
| 3 | Label paper | 7 | 8 | 8 | 9 |
| 4 | Label print | 8 | 9 | 8 | 9 |
| 5 | Foil | 5 | 7 | 7 | 8 |
| 6 | Cap | 7 | 7 | 7 | 7 |
| 7 | Light and framing | 7 | 8 | 8 | 8 |
| 8 | Shape | 8 | 8 | 8 | 9 |
| 9 | Phone | 6 | 8 | 8 | 8 |
| 10 | Photograph test | 5 | 6 | 7 | 7 |
| | Average | 6.6 | 7.5 | 7.6 | 8.1 |

Round 4 is a pass by the rubric's rule: no blocker, every criterion at 7 or more, the average at 8 or more. It is a narrow pass, by one point of eighty.

A caution on reading it. Each round had a different critic, and the rubric describes only a 10, so each critic set its own scale for 7 to 9. The label paper, the label print, the foil and the shape each rose by a point in round 4, though the fourth round changed none of them; and the cap, which the fourth round did change, stayed at 7. So part of the rise from 7.6 to 8.1 is the critic and not the picture. What the picture gained for certain is measured: no pixel of the cap is within 8 of Saffron (the closest was 4.1), and the base and the floor no longer stand among the five worst things as "weak bottom of the picture" in the same form.

Still open after four rounds, in the fourth critic's words: the oil looks lit from inside; the bottle stands on little; the cap's underside shows as a grey ring in `turned`, and its grooves fade at the side edges; the edge highlights look ruled; the label is lit evenly and its foil reads as brown ink from the front. The main glass's blurred fill line was not cured (no value the plan allows sharpens it).

## The real-phone check

Task 12, on 2026-12-27, on commit `85d7cbf`. The built site was served on the Wi-Fi (`npm run preview -- --host --port 4173`) and stopped after the check.

**How it was done, and what that leaves open.** The owner has an Android phone and no iPhone. At the owner's wish the lead did the check on the phone over ADB: it sent the taps and swipes, took screenshots, and in Chrome read the page's own state through Chrome's remote debugging. Inside Instagram's browser only screenshots can be read. So:

- **No iPhone was checked.** Safari on iOS, Instagram on iOS and Low Power Mode are open. The plan's pass rule names all four; the owner decides at gate G5.
- **Nobody heard the sound in this check.** The lead saw that the mute button changes and that the browser holds a running sound stream after the first tap. The owner listens once.
- **How the turn feels in the hand** was not judged: only that the bottle follows a swipe and stays where it is left.

| What | Chrome | Inside Instagram |
| --- | --- | --- |
| Phone, system, browser | Motorola Edge 50 Fusion (Snapdragon 7s Gen 2, Adreno 710, 1080 × 2400, 90 Hz), Android 16, Chrome 159.0.8154.112 | The same phone; Instagram's own browser, opened from a link in a message |
| Seconds until the bottle appears | 0.85 and 0.81 (two loads with the cache off, measured in the page) | Between 2.0 and 4.5 from the tap, read from screenshots: at 2.0 the page and the backdrop were there, the bottle not yet |
| The stats line | frame 11.1 ms · render 3.7 ms · level 0 · calls 9 · tris 41796 · model · astc · ANGLE (Qualcomm, Adreno (TM) 710, OpenGL ES 3.2) | frame 11.1 to 22.3 ms · render 3.3 ms · level 1 or 2 · calls 9 · tris 41796 · model · astc · Adreno (TM) 710 |
| Does it look like glass with oil in it? | Yes | Yes, but less sharp (see the finding) |
| Turning | A sideways swipe turns the bottle; it stays where it is left | The same |
| Scrolling | A swipe up that starts on the bottle scrolls the page | The same |
| Closer view | "Look closer" and a double tap both work; the label is sharp and the paper's grain shows | Both work; the label can be read, but it is soft at level 2 |
| Variant change | Late Harvest: golden oil and the brass band | The same |
| Add to cart | The bottle flies to the badge; the count goes to 1 | The same |
| Sound | The mute button changes; a sound stream runs after the first tap; not heard | The mute button changes; not heard |
| Two minutes of use | 48 rounds of turning, zooming and switching: no reload, frame 11.1 ms, level 0, memory steady at 15 MB | 44 rounds: no reload (the cart count and the variant were kept); frame 11.1 to 12.3 ms while touched, 22.3 ms at rest; level 1 |
| Landscape | The layout follows, with no sideways overflow. The stage is only 202 px high there, and the bar with the buttons covers the title until the page is scrolled | The layout follows |
| Battery | 28.0 °C before and after | 28.0 °C |

**The pass rule, on this phone.** Met in both: the stats say `model`; the frame time is at or under 33 ms; nothing reloaded in two minutes; turning, the closer view, the variant change and add to cart work; the label is readable in the closer view.

**Finding: the picture is less sharp inside Instagram.** Instagram's browser draws 90 pictures a second while a finger is on the screen and 45 at rest, which is 22.2 ms each on this 90 Hz screen. The quality scaler (`src/device/qualityScaler.ts`) calls anything over 22 ms slow, so at rest it steps the phone down, to a pixel ratio of 1.5 (level 1) and then 1 (level 2), though drawing one frame costs only 3.3 ms. It steps back up at most twice. Chrome on the same phone stays at level 0 (pixel ratio 2). In the closer view the difference shows: sharp print and paper grain in Chrome, soft print and no grain in Instagram at level 2. The pass rule is still met. A cure would be a change to the quality scaler, so that a steady half rate of the screen with a small drawing cost does not count as slow; it is not part of this task.

**Noted, not a fault of this plan:** in landscape the stage is small and the title sits under the bar with the buttons; inside Instagram the title first shows in a fallback font for a moment.

**Gate G5.** The owner passed the phone check on 2026-12-27 on the Android phone alone, knowing that no iPhone was checked and that the sound was not heard in the check. The fix for the sharpness inside Instagram follows as its own pull request before the release, with a recheck on the phone inside Instagram.

## The owner's final look

**Gate G6.** On 2026-12-27 the owner saw the ten final views of the real bottle, the ten new baseline pictures of the real bottle, and the changed stand-in beside its old pictures, and approved all of them. The owner knew what was still open: the fourth critic's remaining points, the main glass that still blurs the fill line a little on desktop, no check on an iPhone, and the less sharp picture inside Instagram.

After the approval the five target pictures were saved to `docs/targets/`, and all twenty baseline pictures in `e2e/baselines/` were made in one step. The ten pictures of the real bottle are byte for byte the ones the owner saw.

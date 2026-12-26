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


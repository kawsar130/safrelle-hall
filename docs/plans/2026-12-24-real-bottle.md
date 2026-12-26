# Real Bottle Implementation Plan (Phase 1B)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Status:** not started. Written 2026-12-24. This plan is the second half of Phase 1. It follows [the Phase 1A plan](2026-12-06-inspection-stage.md), whose last section lists what moved here.

**Goal:** The inspection stage shows a real model of the Koroneiki olive oil bottle, with real label artwork and assets made small for the web, and the owner approves its final look on a desktop and on real phones.

**Architecture:** Build scripts on this Mac make the assets. Inkscape, resvg and `ktx` turn the label artwork into KTX2 textures. A Blender script, run without Blender's window, builds the bottle and exports it as glTF. glTF Transform makes the model small. The finished files are committed under `src/assets/`, because the Linux computer that runs the GitHub checks has none of these tools; a small list of input hashes proves that the committed files are current. On the stage, three.js loads the model and the textures and puts its own materials on the four named parts. The stand-in bottle of plan 1A stays as the fallback when the model cannot load. The look is judged by a separate agent against a written rubric, then on real phones, then by the owner.

**Tech Stack:** Blender 5.3.1 in background mode (Python 3.13), Inkscape 1.4.4, resvg 0.51.0, KTX-Software 4.4.2 (`ktx`), glTF Transform 4.5.1 with `meshoptimizer` 1.3.0 (the owner approved the install on 2026-12-24; Task 6 adds them to the project), three 0.187.0 with its own `GLTFLoader`, `KTX2Loader` and Meshopt decoder (all are inside the `three` package already), Node 24, Vitest, Playwright on the real GPU.

**Spec:** [docs/README.md](../README.md) and the documents it lists, mainly [decisions.md](../decisions.md) (it wins when documents disagree), [workflow.md](../workflow.md), [brand-bible.md](../brand/brand-bible.md), [catalog.json](../products/catalog.json), [lighting.md](../scene/lighting.md), [targets/README.md](../targets/README.md), [budgets.json](../budgets.json), the "Out of Scope" section of [the Phase 1A plan](2026-12-06-inspection-stage.md), [the Phase 1A review notes](2026-12-20-phase-1a-review-notes.md), and sections 1.4, 1.5, 1.8 and 1.11 and the recommendations of [the game-quality research](../research/2026-12-20-aaa-web-game-quality.md).

## What this plan covers

| # | Requirement | Tasks |
| --- | --- | --- |
| 1 | The real bottle, modelled in Blender by a script, exported as glTF, with the part names `glass`, `liquid`, `label`, `cap` | 6, 8 |
| 2 | Real label artwork for each variant in the catalog, made with Inkscape and rendered with resvg in the brand's fonts | 4, 5 |
| 3 | The asset pipeline: KTX2 textures, a compressed model, a size and triangle report per asset, inside the limits of `docs/budgets.json` | 5, 6, 7 |
| 4 | The tone mapper (Neutral or AgX), chosen by the owner from side-by-side screenshots of the real bottle | 10 |
| 5 | A look review by the `look-critic` agent against a written rubric | 2, 11 |
| 6 | A check on a real iPhone and a real Android phone, also inside Instagram's own browser | 3, 12 |
| 7 | The owner's approval, with the approved screenshots saved under `docs/targets/` | 13 |

## Choices made with the owner (2026-12-24)

The documents did not settle these three, so the owner was asked.

- **Bottle shape:** a square bottle with **rounded shoulders** (the classic olive oil bottle). A straight square body, shoulders that curve softly into a short round neck, a low brushed brass screw cap, and a thick glass base. The catalog's size stays: 58 × 58 × 275 mm, 500 ml.
- **Bottle number:** the brand bible gives olive oil the finish "brass foil, numbered bottle". The number is a small line in brass foil **on the front label**. The back of the bottle stays plain glass with the oil showing. There is no back label.
- **Phone check:** the phones reach the build over the **same Wi-Fi** first. Nothing is installed for this. If Instagram's browser refuses a local address, the work stops and the owner is asked about a temporary public link.

## Choices to confirm before work starts

These are mine. Change any of them before execution.

| # | Choice | Why |
| --- | --- | --- |
| 1 | **Materials stay in the code.** The model file holds shapes, names and texture coordinates only. The glass, oil, paper and brass settings stay in `src/stage/materials.ts` | Decided on 2026-12-20: the stage and materials do not change when the real model arrives. It also keeps the Blender script simple, and the quality scaler already swaps the glass in code |
| 2 | **The label is 44 × 119 mm, on the flat part of the front face.** On the real bottle it follows the glass, 0.15 mm outside it, and does not reach the rounded corners. The stand-in's label gets the same size. Changed by the owner on 2026-12-26; until then it was 54 × 119 mm, wrapped 4 mm into each front corner. The values in Tasks 4, 5, 6 and 8 below are updated to match; see [decisions.md](../decisions.md) | On the stand-in the 54 mm label hung over the rounded corners and seemed to float. A preview of both ways showed that a label on the flat face reads as paper on glass |
| 3 | **The brand fonts are not installed on this Mac.** A script unpacks the font files that are already in `node_modules/@fontsource` into a work folder, and Inkscape is pointed at that folder | Tested on 2026-12-24: Inkscape drew the label with the right fonts this way. Nothing is downloaded, and the label uses the same font version as the page |
| 4 | **The label file that the app and the textures use has its text converted to shapes** by Inkscape. A master file with real, editable text is kept beside it | A file with shapes looks the same in every program, with or without the fonts. It also fixes the stand-in's label, which showed fallback fonts |
| 5 | **Built assets are committed** under `src/assets/`, with a list of the hashes of their inputs | The GitHub checks run on Linux without Blender, Inkscape or `ktx`. The hash list makes a check fail when a source changed and the asset was not rebuilt |
| 6 | **glTF Transform is added as three library packages plus `meshoptimizer`**, not as the command-line package. The owner approved the install on 2026-12-24 | By its documentation, the command-line package's one-step command joins meshes by default, which would break the four part names (this was read, not tried: the package was not installed). A trial on 2026-12-24 showed that the three library packages also bring the native image library `sharp` (through `@gltf-transform/functions`), so that is not a reason to prefer them, as an earlier version of this plan said. `sharp` and its native library libvips (LGPL-3.0-or-later) are ready-built files with no install script, and nothing of them is sent to visitors |
| 7 | **New limits for the hero asset** in `docs/budgets.json`: at most 30,000 triangles, 300 KB for the model, 300 KB for one texture, 2048 px on a texture's longest side, 900 KB for the model and all its textures together | From the research's starting budgets and from what is left of the 2,000 KB limit for the whole build (506 KB today, plus about 260 KB for the texture decoder). The existing limits are not raised |
| 8 | **The stand-in bottle stays as the fallback** when the model file cannot load, and can be shown with `?model=standin` | It is already built and tested, and a broken download should not leave an empty stage |
| 9 | **A small readout** with frame time, quality level and GPU name appears only with `?stats=1` | On a phone there are no developer tools. The owner can read real numbers during the phone check |
| 10 | **The bottle appears when the model and its first label are both loaded.** There is no loading animation yet | A loader belongs to Phase 5 of the roadmap. The phone check records the waiting time |
| 11 | **The bottle numbers are `No. 0417` (Early Harvest) and `No. 0418` (Late Harvest)** | Any number works; these are placeholders the owner can change in the master files |
| 12 | **The work ends with release 0.2.0** | The real bottle is the next visible step after 0.1.0 |

## Where the work stops for the owner

An agent never accepts a change of look. These are the points where the work waits.

| Gate | When | What the owner decides |
| --- | --- | --- |
| G1 | Task 4 | The label artwork, from flat pictures and from the stand-in bottle wearing it |
| G2 | Task 6 | Adding the glTF Transform packages to the project (an install). **Answered on 2026-12-24: yes**, for the four packages named in Task 6 |
| G3 | Task 7 | The new asset limits in `docs/budgets.json` |
| G4 | Task 10 | The tone mapper, then the glass tint |
| G5 | Task 12 | The result of the phone check (the owner holds the phones) |
| G6 | Task 13 | The final look of the real bottle, and then the changed pictures of the stand-in. Only then are targets and baselines saved |
| Every pull request | Before a push, before opening it, and at the merge | The go-ahead. The owner merges |

## Pull requests

One branch per change, one commit per task, squash merge ([workflow.md](../workflow.md)). Each branch is cut from an up-to-date `main`, after the pull request before it is merged.

After the last task of a pull request: run the full checks; write the title and the description to files and check each with the guard (`node "$(git rev-parse --git-common-dir)/guard/scan.mjs" message <file>`); ask the owner before the push and before opening the pull request; post the `task-reviewer` agent's review as a comment; address its findings; the owner merges.

Pull requests 2 to 5 each add their own lines to `CHANGELOG.md` under "Unreleased", in their last task ([workflow.md](../workflow.md), "Definition of done").

| # | Branch | Title | Tasks | Changes the look? |
| --- | --- | --- | --- | --- |
| 1 | `docs/quality-rubric` | `docs: add the look rubric` | 1, 2 | No |
| 2 | `feat/stats-readout` | `feat: add a stats readout for phone checks` | 3 | No (only with `?stats=1`) |
| 3 | `feat/label-artwork` | `feat: add the real olive oil labels and their textures` | 4, 5 | Yes: the stand-in wears the new label. Gate G1 |
| 4 | `feat/bottle-model` | `feat: add the bottle model and the asset checks` | 6, 7 | No (the model is not shown yet) |
| 5 | `feat/real-bottle` | `feat: show the real bottle on the inspection stage` | 8 to 13 | Yes. Gates G4, G5, G6 |
| 6 | `chore/release-0.2.0` | `chore: release 0.2.0` | 14 | No |

```mermaid
flowchart TD
    t1["Task 1 · Known state<br/>browser tests on a quiet Mac"] --> t2["Task 2 · Rubric"]
    t2 --> t3["Task 3 · Stats readout"]
    t3 --> t4["Task 4 · Fonts and label artwork"]
    t4 -- "G1: owner approves the labels" --> t5["Task 5 · Label textures (KTX2)"]
    t5 --> t6["Task 6 · Bottle model (Blender, glTF Transform)"]
    t6 --> t7["Task 7 · Report, limits, freshness check"]
    t7 --> t8["Task 8 · Real bottle on the stage"]
    t8 --> t9["Task 9 · Look pass"]
    t9 --> t10["Task 10 · Tone mapper and glass tint"]
    t10 -- "G4: owner chooses" --> t11["Task 11 · Look critic"]
    t11 -- "fails the rubric (at most 3 rounds)" --> t9
    t11 -- "passes" --> t12["Task 12 · Real phones"]
    t12 -- "G5: a phone fails" --> t9
    t12 -- "phones pass" --> t13["Task 13 · Approval, targets, baselines"]
    t13 -- "G6: owner approves" --> t14["Task 14 · Documents and release"]
```

## Before Task 1

- Every node and npm command needs Node 24 first: `export PATH="$HOME/.nvm/versions/node/v24.18.0/bin:$PATH"`.
- Check the tools. Each command must print the version shown: `blender --version` (5.3.1), `inkscape --version` (1.4.4), `resvg --version` (0.51.0), `ktx --version` (v4.4.2). If one differs, stop and report it. `docs/prerequisites.md` may be out of date; the commands are the truth.
- Krita and GIMP are not installed, and this plan does not need them.
- This plan bakes nothing in Blender and renders nothing with Cycles. The scripts make shapes and one small noise picture, so the 8 GB of memory is not a limit here. Still: never run Blender and the browser tests at the same time.
- Downloads and installs this plan causes: the glTF Transform packages from npm (Task 6; the owner said yes on 2026-12-24). Nothing else. If a step seems to need another tool, stop and ask.

## Global Constraints

- Every Global Constraint of [the Phase 1A plan](2026-12-06-inspection-stage.md) and of [the refinement plan](2026-12-20-inspection-stage-refinements.md) still binds, with the three exceptions in the next point. The ones that matter most here: `three` and `@types/three` stay at 0.187.0 exactly; built-in materials only, no `ShaderMaterial`, no `onBeforeCompile`, no custom GLSL; only the glass uses `transmission`, and the liquid is an opaque physical material; product data only from `docs/products/catalog.json`; colours only from `PALETTE` or the CSS custom properties set from it; no runtime request to another host; no `Math.random` in `src/engine/` or `src/stage/`; 1 three.js unit is 1 metre.
- Three exceptions to those older constraints, and no others:
  1. **"No new npm dependency"** (refinement plan). Task 6 adds the four glTF Transform packages as development dependencies (gate G2, answered on 2026-12-24). Nothing else is added.
  2. **The fixed material numbers** (Phase 1A: glass `roughness` 0.03 and `thickness` 0.003, plain glass `roughness` 0.05, paper `roughness` 0.85). Tasks 9 and 10 may change the glass values that Task 9's table lists. The paper's 0.85 now comes from the finish texture, so the label material's own `roughness` is 1 while that texture is on. `transmission` 1, `ior` 1.5, the plain glass's `opacity` 0.3 and the brass's `metalness` 1 and `roughness` 0.35 stay.
  3. **"The stage does not change."** `createStage` changes only in these places: where it builds, updates and disposes the bottle (Task 8); where it reports stats, the render cost and the ready state (Tasks 3 and 8); and the exposure values and the contact shadow's size (Tasks 9 and 10).
- Two older constraints are kept, and are read this way:
  - **"Label art only from `docs/brand/assets/labels/`"** (Phase 1A). The textures in `src/assets/labels/` are built from that art by our own scripts, and the hash list proves it. No label art comes from anywhere else.
  - **"Baselines are committed only in a step where the owner approved"** (refinement plan). Task 8 renames six baseline files without changing a pixel of them, and commits the renames. That is not a change of look. Every other baseline change in this plan follows a gate.
- Every mesh, group, material and texture has a `.name`. In the model file every node, mesh and material has a name too. The part names `glass`, `liquid`, `label`, `cap` and the group name `product` are a contract.
- The stage's behaviour, the interactions, the cart and the layout of plan 1A do not change.
- The four parts are never scaled. three.js multiplies the glass's `thickness` by the scale of its mesh, so a scaled part would lose its refraction and tint without any size test noticing.
- Tests and baseline screenshots are never edited or deleted to make a run pass. Adding a test is always allowed. The only changes to existing tests and baselines are these. If any other test and this plan disagree, stop and report it.
  - Task 4: the stand-in baselines that show the label are re-made, after gate G1.
  - Task 8: the browser test "survives a missing label" opens `/?model=standin`; in `e2e/visual.spec.ts` the five stand-in views add `model=standin` and three of them get new names, and their six baseline files are renamed.
  - Task 10: one assertion about the default tone mapper, only if the owner chooses AgX.
  - Task 13: all twenty baselines are made or re-made, after gate G6.
  - Tests that this plan itself adds may be changed by a later task of this plan where that task says so (Task 8 extends the stats test of Task 3).
- Baselines in `e2e/baselines/` and files in `docs/targets/` change only in a step that says the owner approved. Never pass `--update-snapshots` anywhere else. From Task 9 until Task 13, the `@visual` comparison of the stand-in is expected to fail, because the stand-in shares its materials and light with the real bottle; nobody updates it before Task 13.
- Screenshots are compared on this Mac only. Close heavy programs before the browser tests.
- Protected files are edited by the lead session only: `docs/products/catalog.json`, everything under `docs/brand/`, `docs/budgets.json`, `docs/targets/`, `e2e/baselines/`, any `CLAUDE.md` or `.claude/` folder, `.github/`, `tools/guard/`, and the formatter and linter settings. A subagent reports the change it needs. A build script that writes into a protected folder is run by the lead.
- The budgets that exist in `docs/budgets.json` are not raised. If the real bottle cannot fit, stop and bring the numbers to the owner.
- Free tools only. No 3D scanning. No outside asset (texture, model or font file) is downloaded; everything is made by our own scripts from our own sources.
- Install nothing without asking the owner first.
- Blender is driven by scripts in background mode, so every build can be repeated. Blender 5.3's Python interface is newer than most of what is written about it: before using an operator or a property, check that it exists with `blender -b --python-expr`. Each script checks `bpy.app.version` and stops with a clear message on another major or minor version.
- A module under `tools/assets/` starts no outside tool when it is imported; only its build functions do. Test files there that need Node and not a browser begin with `// @vitest-environment node`. This keeps the tests and `npm run budgets` working on GitHub, where Blender, Inkscape, resvg and `ktx` do not exist.
- Our own scripts live in `tools/`. The top-level `lib/`, `scripts/` and `test/` folders and `deno.json` are not edited.
- Commit with explicit paths, never `git add -A`. Never `--no-verify`. Never read `.guard/` or any `.env` file. Never change `user.email`. Never push to `main`.
- Never name an agency, employer or company as the maker. Never call the project a concept, a demo or a portfolio piece.
- Documents stay in `docs/` as Markdown with Mermaid diagrams. Plain English. Copy voice on labels: short, concrete facts, no "premium" or "best quality".

## Review Focus

1. **The model file fails to load, or arrives without one of the four parts:** the stand-in bottle appears instead, the page works, and there is no unhandled error. Tests in Task 8.
2. **A label texture fails to load:** the real bottle shows a plain parchment label, as the stand-in does today. Tests in Task 8.
3. **The visitor changes variant before the textures have arrived, or several times quickly:** the bottle ends on the last variant chosen, a change made before the bottle has loaded is applied when it arrives, and no texture is left in memory or freed while in use. Tests in Task 8.
4. **A phone whose GPU supports a different compressed format, or none:** the label is still sharp and the page does not reload from memory pressure. The format in use is shown in the stats readout (Tasks 3 and 8) and checked on real phones (Task 12).
5. **A source changed but its built asset was not rebuilt** (for example the label master was edited and the texture is old): the check fails and names the stale file. Tests in Task 7.

---

## File Structure

| Path | Responsibility |
| --- | --- |
| `docs/quality-rubric.md` | What the look critic scores, and the pass rule |
| `docs/plans/2026-12-24-real-bottle-review-notes.md` | Numbers from Task 1, rulings made during the build, the critic's reports, the phone results |
| `docs/brand/assets/labels/masters/*.svg` | Label masters with real, editable text. Drawn by hand |
| `docs/brand/assets/labels/*.svg` | The labels with text converted to shapes. Made by the build from the masters. The catalog names these files |
| `tools/assets/fonts.mjs` | Unpacks the brand's font files from `node_modules/@fontsource` into the work folder, and writes the font settings file for Inkscape |
| `tools/assets/labels.mjs`, `tools/assets/label-orm.css` | Label build: shapes from text, pictures, KTX2 textures |
| `tools/assets/ktx2.mjs` | Reads the header of a KTX2 file (size, levels, colour or data) |
| `tools/assets/blender/bottle_profile.py` | The bottle's shape as plain maths. No Blender needed to test it |
| `tools/assets/blender/bottle_oil_square.py` | Builds the four meshes in Blender from the maths and exports glTF |
| `tools/assets/blender/paper_normal.py` | Makes the paper grain picture |
| `tools/assets/model.mjs` | Runs Blender, then makes the model small with glTF Transform |
| `tools/assets/manifest.mjs`, `tools/assets/report.mjs` | The hash list, the report per asset, the limit check |
| `tools/assets/build.mjs` | One entry point: `labels`, `model` or `all` |
| `.assets/` | Work folder for fonts and in-between files. Git-ignored |
| `src/assets/models/bottle-oil-square.glb` | The finished model |
| `src/assets/labels/*.ktx2` | The finished textures: colour and finish per label, and one paper grain |
| `src/assets/manifest.json` | Which inputs each finished asset was built from |
| `docs/assets-report.md` | The size and triangle report, written by the build |
| `src/data/assets.ts` | File name to URL for the model and the textures |
| `src/stage/assetLoaders.ts` | The three.js loaders, set up once per stage |
| `src/stage/realBottle.ts` | Takes the four parts out of a loaded model and puts label textures on the label |
| `src/stage/productBottle.ts` | The bottle the stage talks to: real model first, stand-in as fallback |
| `src/ui/StatsReadout.tsx`, `src/ui/formatStats.ts` | The `?stats=1` readout, and the one line of text it shows |
| `src/test/fakeModel.ts` | A stand-in for a loaded model file, shared by unit tests |
| `e2e/look.spec.ts` | Saves the set of screenshots that the critic and the owner look at |

Unit tests sit next to their files as `*.test.ts(x)` or `*.test.mjs`. Python tests are `test_*.py` beside the module.

---

### Task 1: Known state

The real bottle must start from a known state. On 2026-12-23 the browser test "keeps a playable frame rate" failed on this Mac while it was busy (42 to 54 ms against a limit of 33). [workflow.md](../workflow.md) records that it passed the next day on a quiet Mac with no change to the code. This task repeats that run and writes the numbers down, so that later tasks can be compared with them.

**Files:**
- Create: `docs/plans/2026-12-24-real-bottle-review-notes.md` (committed in Task 2)

- [ ] **Step 1: Make the Mac quiet.** Quit Blender, Inkscape, other browsers and anything that syncs or indexes. Plug in the charger. Ask the owner to leave the Mac alone for about ten minutes.

- [ ] **Step 2: Start from an up-to-date `main`.** Run: `git switch main && git pull && npm ci` — Expected: no error.

- [ ] **Step 3: Run the fast checks.** Run: `npm run format:check && npm run lint && npm run typecheck && npm run test && npm run guard` — Expected: all pass.

- [ ] **Step 4: Run the browser tests.** Run: `npm run test:e2e` — Expected: all pass on both projects. The numbers are notes that the tests attach to their results, and the normal report in the terminal does not print them. Read them with:

```bash
npx playwright test -g "playable frame rate|render budgets" --reporter=json | jq -r '.. | objects | select(.projectName?) | .projectName as $p | (.annotations // [])[] | "\($p) \(.type): \(.description)"'
```

Expected: a `frameMs` line and a `render` line for each project, each starting with the project's name.

- [ ] **Step 5: Compare the screenshots.** Run: `npx playwright test e2e/visual.spec.ts --grep @visual` — Expected: the ten baseline pictures match.

- [ ] **Step 6: Write the numbers down.** Start the review notes file with a "Known state" table: date, commit, frame time and blank-page frame time on each project, quality level, draw calls, triangles, and the three numbers `npm run build && npm run budgets` prints.

- [ ] **Step 7: If the frame-rate test fails on a quiet Mac,** stop. Use superpowers:systematic-debugging, report to the owner, and do not start Task 3 or later until it is understood.

---

### Task 2: The look rubric

The rubric is written before any look work, so that the judge's rules do not follow the result.

**Files:**
- Create: `docs/quality-rubric.md`
- Modify: `.claude/agents/look-critic.md` (lead session; remove the sentences that say the rubric does not exist yet), `docs/README.md` (index rows for the rubric and the review notes), `docs/prerequisites.md` (section 7: split the last line and tick `docs/quality-rubric.md`)

**Interfaces:**
- Produces: the rubric that Tasks 9, 11 and 13 use, and the list of views that `e2e/look.spec.ts` (Task 9) saves.

- [ ] **Step 1: Write `docs/quality-rubric.md`** with these parts.

**Views.** Each is a 1440 × 900 desktop picture in test mode unless it says phone (375 × 812).

| View | URL options |
| --- | --- |
| `front-early`, `front-late` | `variant=early-harvest`, `variant=late-harvest` |
| `front-early-phone`, `front-late-phone` | The same, phone |
| `side`, `back` | `yaw=90`, `yaw=180` |
| `turned` | `yaw=20` (the foil must change against `front-early`) |
| `closer`, `closer-phone` | `zoom=1` |
| `plain-glass` | `quality=3` (the cheaper glass, without transmission) |

**Criteria.** Each gets a score from 0 to 10.

| # | Criterion | What a 10 looks like | Where the values are |
| --- | --- | --- | --- |
| 1 | Glass reads as glass | Highlights flow along the shoulders and the vertical edges. The thick base is clear glass. No flat face is a white or grey sheet | `docs/scene/lighting.md`, "Materials that sell luxury" |
| 2 | Oil reads as a liquid inside | Green-gold for Early Harvest, golden yellow for Late Harvest, clearly different. A level fill line at the shoulders. The oil sits inside the glass, not on it | `variants[].colors` in the catalog |
| 3 | Label paper | Parchment, matt, with fine grain when close. It follows the glass and does not float | Brand bible, "Packaging and label system" |
| 4 | Label print | Cormorant Garamond and Inter. Sharp in `closer`. Nothing clipped. The band is Olive on Early Harvest and Aged Brass on Late Harvest | Brand bible, "Typography" and the band table |
| 5 | Foil | The wordmark, the frame and the number are metal: they are brighter or darker in `turned` than in `front-early`, while the paper stays the same | Brand bible, "Aged Brass" |
| 6 | Cap | Brushed brass, a metal. Never yellow paint. The grip grooves read at normal distance | Brand bible, colour rules |
| 7 | Light and framing | Warm key from the upper left, cool rim behind, low fill, soft contact shadow. The bottle fills 62% of the stage height on desktop and 84% on the phone | `docs/scene/lighting.md`, "Product inspection stage" |
| 8 | Shape | Rounded shoulders, believable for 500 ml. No visible facets on curves in `closer`. No flicker where the label meets the glass | This plan, Task 6 |
| 9 | Phone | `front-early-phone`, `closer-phone` and `plain-glass` still read as a glass bottle of oil | `docs/decisions.md`, rows on phones |
| 10 | Photograph test | At a glance, `front-early` could be a product photograph | Research, Phase 1 exit gate |

**Blockers.** Any of these fails the review whatever the scores: a label, cap or background colour that is in neither the brand bible nor the catalog (the glass tint and the colours of the lights are exempt); Saffron anywhere in the 3D scene of this stage (this rule is for the olive oil stage only: the saffron product arrives in a later phase); text that cannot be read in `closer`; a maker's credit anywhere; a part missing or see-through where it should be solid.

**Pass rule.** No blocker, every criterion at 7 or more, and the average at 8 or more.

**Report.** For each criterion: the score, the view it was judged on, what matches, what does not (naming the document and the value), and the one change that would raise the score most. The critic says whether it built any part of what it is shown; if it did, it stops.

- [ ] **Step 2: Prove that the rubric can fail.** Dispatch the `look-critic` agent with the ten stand-in baselines in `e2e/baselines/` and the rubric. Expected: it fails the stand-in, at least on criteria 1 and 8. If the stand-in passes, the rubric is too soft: tighten the wording and repeat. Save the report in the review notes.

- [ ] **Step 3: Update the agent file and the indexes** as listed under Files.

- [ ] **Step 4: Commit**

```bash
git add docs/quality-rubric.md docs/plans/2026-12-24-real-bottle-review-notes.md docs/README.md docs/prerequisites.md .claude/agents/look-critic.md
git commit -m "docs: add the look rubric"
```

---

### Task 3: Stats readout and the cost of one frame

The review notes of plan 1A ask this plan to measure the real cost of a frame, because the frame-rate test cannot see below the display's 16.7 ms. The phone check also needs numbers that the owner can read on the phone.

**Files:**
- Create: `src/ui/StatsReadout.tsx`, `src/ui/formatStats.ts`, `src/ui/statsReadout.test.tsx`
- Modify: `src/stage/testMode.ts`, `src/stage/stage.test.ts` (add cases only), `src/stage/createStage.ts`, `src/stage/StageCanvas.tsx`, `src/App.css`, `e2e/inspection.spec.ts` (add tests only), `CHANGELOG.md`

**Interfaces:**
- Produces:
  - `TestMode` gains `stats?: boolean`, set by `?stats=1`. It works with or without `test=1`.
  - `StageStats` gains `renderMs: number`: the last value `measureRenderCost` returned, or 0.
  - `Stage` gains `measureRenderCost(frames?: number): number` — renders the scene `frames` times (default 30) one after another, then reads one pixel so that the GPU has finished, and returns the milliseconds per render.
  - `Stage` gains `rendered(): boolean` — true once the stage has set its ready signal (`data-rendered`), which means the bottle and its label are on screen.
  - `formatStats(s: StageStats): string` in `src/ui/formatStats.ts` — one line, for example `frame 16.7 ms · render 3.2 ms · level 0 · calls 10 · tris 3400 · Apple M3`. It has its own file because the lint rule `react/only-export-components` refuses a helper exported beside a component, as with `src/ui/cartLabel.ts`.
  - `<StatsReadout stage={Stage | null} />` — a small fixed box, bottom left, `data-testid="stats-readout"`, `aria-hidden="true"`. It shows `formatStats` twice a second. It calls `measureRenderCost()` once, two seconds after `stage.rendered()` first is true, so that it never times an empty stage while the bottle is still loading.

- [ ] **Step 1: Write the failing tests**

```ts
// src/stage/stage.test.ts (added)
it('reads the stats option with or without test mode', () => {
  expect(parseTestMode('?stats=1').stats).toBe(true)
  expect(parseTestMode('?test=1&stats=1')).toMatchObject({ enabled: true, stats: true })
  expect(parseTestMode('?stats=yes').stats).toBeUndefined()
})
// src/ui/statsReadout.test.tsx
it('formats the stats on one line', () =>
  expect(formatStats({ calls: 10, triangles: 3400, frameMs: 16.66, renderMs: 3.2, level: 0, renderer: 'Apple M3' }))
    .toBe('frame 16.7 ms · render 3.2 ms · level 0 · calls 10 · tris 3400 · Apple M3'))
it('shows nothing without a stage', () => {
  render(<StatsReadout stage={null} />)
  expect(screen.getByTestId('stats-readout')).toHaveTextContent('')
})
it('measures the render cost only after the first complete render', () => {
  vi.useFakeTimers()
  let ready = false
  const s = { calls: 10, triangles: 3400, frameMs: 16.66, renderMs: 0, level: 0, renderer: 'Apple M3' }
  const stage = { stats: () => s, rendered: () => ready, measureRenderCost: vi.fn(() => 3.2) } as unknown as Stage
  render(<StatsReadout stage={stage} />)
  act(() => void vi.advanceTimersByTime(5000))
  expect(stage.measureRenderCost).not.toHaveBeenCalled()
  ready = true
  act(() => void vi.advanceTimersByTime(3000))
  expect(stage.measureRenderCost).toHaveBeenCalledTimes(1)
  vi.useRealTimers()
})
```

```ts
// e2e/inspection.spec.ts (added)
test('the stats readout appears only when asked for', async ({ page }) => {
  await page.goto('/?test=1')
  await rendered(page)
  await expect(page.getByTestId('stats-readout')).toHaveCount(0)
  await page.goto('/?test=1&stats=1')
  await rendered(page)
  await expect(page.getByTestId('stats-readout')).toContainText('frame')
})
test('reports the cost of one frame', async ({ page }) => {
  test.skip(onGitHub, skippedOnGitHub)
  await page.goto('/?test=1')
  await rendered(page)
  const ms = await page.evaluate(() => window.__stage!.measureRenderCost(60))
  test.info().annotations.push({ type: 'renderMs', description: `${ms.toFixed(2)} ms per render` })
  expect(ms).toBeGreaterThan(0)
  expect(ms).toBeLessThan(budgets.frameMsMax)
})
```

- [ ] **Step 2: Run to verify they fail** — Run: `npx vitest run src/stage/stage.test.ts src/ui/statsReadout.test.tsx` — Expected: FAIL (`stats` undefined, module not found).
- [ ] **Step 3: Implement.** `StageCanvas` renders `<StatsReadout>` only when `parseTestMode(location.search).stats` is true. The box uses Inter 12 px, Parchment text on Charcoal at 80% opacity, and takes no pointer events.
- [ ] **Step 4: Run the tests** — Run: `npx vitest run && npm run typecheck && npm run lint` — Expected: PASS.
- [ ] **Step 5: Run the browser tests** — Run: `npm run test:e2e` — Expected: all pass. Read the new number with `npx playwright test -g "cost of one frame" --reporter=json` and the same `jq` filter as in Task 1 Step 4, and add the stand-in's `renderMs` on both projects to the "Known state" table in the review notes.
- [ ] **Step 6: Check that nothing changed on screen** — Run: `npx playwright test e2e/visual.spec.ts --grep @visual` — Expected: the ten baselines still match.
- [ ] **Step 7: Add the changelog line.** Under "Unreleased" in `CHANGELOG.md`, "Added": a stats readout for checks on phones, shown with `?stats=1`.
- [ ] **Step 8: Commit**

```bash
git add src/ui/StatsReadout.tsx src/ui/formatStats.ts src/ui/statsReadout.test.tsx src/stage/testMode.ts src/stage/stage.test.ts src/stage/createStage.ts src/stage/StageCanvas.tsx src/App.css e2e/inspection.spec.ts CHANGELOG.md docs/plans/2026-12-24-real-bottle-review-notes.md
git commit -m "feat: add a stats readout for phone checks"
```

---

### Task 4: Brand fonts as files, and the label artwork

Inkscape and resvg cannot read the `.woff2` files the page uses. The `@fontsource` packages also hold `.woff` files, and a WOFF file is an ordinary font file with each table compressed. A short script unpacks them. Checked on 2026-12-24: resvg and Inkscape both read the result, and Inkscape used them when the environment variable `FONTCONFIG_FILE` pointed at a settings file that lists the work folder.

**Files:**
- Create: `tools/assets/fonts.mjs`, `tools/assets/fonts.test.mjs`, `tools/assets/labels.mjs`, `tools/assets/labels.test.mjs`, `tools/assets/build.mjs`
- Create (lead session): `docs/brand/assets/labels/masters/olive-oil-early-harvest.svg`, `docs/brand/assets/labels/masters/olive-oil-late-harvest.svg`
- Replace (lead session, by running the build): `docs/brand/assets/labels/olive-oil-early-harvest.svg`, `docs/brand/assets/labels/olive-oil-late-harvest.svg`
- Replace (lead session, after gate G1): the files in `e2e/baselines/` that show the label
- Modify: `.gitignore` (add `.assets/`), `package.json` (script `"assets:build": "node tools/assets/build.mjs"`), `docs/brand/brand-bible.md` (lead; the label paragraph), `docs/products/README.md` (the last note about label files), `docs/README.md` (the "Folders still to fill" line)

**Interfaces:**
- Produces:
  - `woffToSfnt(woff: Uint8Array): Buffer` — throws `Error('Not a WOFF file')` on anything else.
  - `BRAND_FONTS: { package: string; file: string; family: string; weight: number; style: 'normal' | 'italic' }[]` — six entries. The family names are the ones resvg reports for these files:

    | File in `node_modules/@fontsource/<package>/files/` | Family | Weight, style |
    | --- | --- | --- |
    | `cormorant-garamond-latin-500-normal.woff` | `Cormorant Garamond Medium` | 500, normal |
    | `cormorant-garamond-latin-500-italic.woff` | `Cormorant Garamond Medium` | 500, italic |
    | `cormorant-garamond-latin-600-normal.woff` | `Cormorant Garamond SemiBold` | 600, normal |
    | `inter-latin-400-normal.woff` | `Inter` | 400, normal |
    | `inter-latin-500-normal.woff` | `Inter Medium` | 500, normal |
    | `inter-latin-600-normal.woff` | `Inter SemiBold` | 600, normal |

  - `writeBrandFonts(outDir: string): { fontsDir: string; fontsConf: string }` — writes the six `.ttf` files and a `fonts.conf` whose only font folder is `fontsDir`. The work folder is `.assets/fonts/`.
  - `outlineLabel(master: string, out: string, fontsConf: string): void` — runs `inkscape --export-text-to-path --export-plain-svg --export-filename=<out> <master>` with `FONTCONFIG_FILE=<fontsConf>` in its environment. Throws if the output still has a `<text` element.
  - `svgScale(svgText: string): number` — the file's `width` divided by the width in its `viewBox`. It is 2 for the labels. Inkscape writes each attribute on its own line, so the reading must not depend on their order or spacing.
  - `parseBounds(text: string, scale = 1): Record<string, { x: number; y: number; w: number; h: number }>` — parses resvg's `id,x,y,w,h` lines and divides every number by `scale`.
  - `labelBounds(svg: string, fontsDir?: string): Record<string, { x: number; y: number; w: number; h: number }>` — runs `resvg --skip-system-fonts --query-all` (with `--use-fonts-dir` when `fontsDir` is given) and returns the bounds **in label units**. resvg answers in output pixels, which are twice the label units here (checked on 2026-12-24: a correct label prints `foil,46,46,788,2288`), so this function divides by `svgScale`. Throws if resvg prints a warning, because a warning means a font was not found.
  - `TEXT_IDS = ['wordmark', 'number', 'name', 'kind', 'origin', 'variant', 'volume', 'fact']` — the ids of the eight texts on a label.
  - `masterTexts(svgText: string): Record<string, string>` — the text of each `<text>` element that has an id, with any inner tags removed.
  - `wrapTexts(svgText: string): string` — a copy of the master in which each `<text>` element whose id is in `TEXT_IDS` sits inside its own new group, `<g id="w-<id>">…</g>`. Nothing else changes.
  - `checkLabel(master: string, outlined: string, fontsDir: string): string[]` — the problems found, empty when all is well: the groups `paper`, `foil`, `ink`, `band` and the eight `TEXT_IDS` exist in both files; the bounds of **each of the eight texts** in the outlined file are within 1.5 units of the master's (this proves that Inkscape used the brand font for every line; the groups' bounds would not, because the frame sets the bounds of `foil` and the widest line sets those of `ink`); `foil` and every text lie inside the safe area (x from 23 to 417, y from 23 to 1167). **How the texts are compared:** for a `<text>` element resvg answers with the layout box (line height and advances), and for the shapes in the outlined file with the ink box, so the two never agree (checked on 2026-12-24: the wordmark was 77.5 px high as text and 41.5 px high as shapes). A group's bounds are always the ink box. So `checkLabel` writes `wrapTexts(master)` to a temporary file in the work folder, reads its bounds with `labelBounds(…, fontsDir)`, and compares `w-<id>` in that file with `<id>` in the outlined file. In the same trial all eight agreed to within 0.001 px this way.
  - `node tools/assets/build.mjs labels` — for every `variants[].label` in the catalog: outline, check, and write the outlined file to `docs/brand/assets/labels/`. It stops with the list of problems if any check fails. Task 5 adds the textures to this command.

- [ ] **Step 1: Write the failing tests**

```js
// tools/assets/fonts.test.mjs
const woff = readFileSync('node_modules/@fontsource/inter/files/inter-latin-400-normal.woff')
it('unpacks a WOFF file into a font file with the same tables', () => {
  const ttf = woffToSfnt(woff)
  expect(ttf.readUInt32BE(0)).toBe(woff.readUInt32BE(4)) // the same font flavour
  expect(ttf.readUInt16BE(4)).toBe(woff.readUInt16BE(12)) // the same number of tables
})
it('keeps every table whole', () => {
  // For each table except 'head': the sum of its 32-bit words equals the checksum in the table directory.
  expect(badChecksums(woffToSfnt(woff))).toEqual([])
})
it('refuses a file that is not WOFF', () => expect(() => woffToSfnt(Buffer.from('wOF2....'))).toThrow('Not a WOFF file'))
it('lists six brand fonts that exist', () => {
  expect(BRAND_FONTS).toHaveLength(6)
  BRAND_FONTS.forEach((f) => expect(existsSync(`node_modules/@fontsource/${f.package}/files/${f.file}`)).toBe(true))
})
// tools/assets/labels.test.mjs — pure parts only, so it also runs on GitHub
it('parses the bounds resvg prints', () =>
  expect(parseBounds('paper,0,0,440,1190\nink,99.896,356.2,340.736,717.882\n')).toEqual({
    paper: { x: 0, y: 0, w: 440, h: 1190 },
    ink: { x: 99.896, y: 356.2, w: 340.736, h: 717.882 },
  }))
it('turns resvg pixels into label units', () =>
  expect(parseBounds('foil,46,46,788,2288\n', 2)).toEqual({ foil: { x: 23, y: 23, w: 394, h: 1144 } }))
it('reads the scale however the attributes are laid out', () => {
  expect(svgScale('<svg viewBox="0 0 440 1190" width="880" height="2380">')).toBe(2)
  expect(svgScale('<svg\n   width="880"\n   height="2380"\n   viewBox="0 0 440 1190"\n   version="1.1">')).toBe(2)
})
it('reports a text that moved, which means the wrong font was used', () =>
  expect(compareBounds({ fact: { x: 154, y: 1055, w: 232, h: 19 } }, { fact: { x: 150, y: 1055, w: 240, h: 19 } }, 1.5))
    .toEqual(['fact: bounds differ from the master by more than 1.5']))
it('wraps each text of the master in its own group', () => {
  const wrapped = wrapTexts('<svg><g id="ink"><text id="fact" x="1">Cold-pressed</text><text id="other">x</text></g></svg>')
  expect(wrapped).toContain('<g id="w-fact"><text id="fact" x="1">Cold-pressed</text></g>')
  expect(wrapped).toContain('<text id="other">x</text>')
  expect(wrapped).not.toContain('w-other')
})
it('reports a text that is missing from the outlined file', () =>
  expect(compareBounds({ number: { x: 224, y: 1108, w: 93, h: 12 } }, {}, 1.5)).toEqual(['number: missing']))
it('reports artwork outside the safe area', () =>
  expect(outsideSafeArea({ foil: { x: 10, y: 23, w: 394, h: 1144 } })).toEqual(['foil: outside the safe area']))
// The masters against the catalog. This reads only files, so it runs on GitHub too.
const hero = catalog.products.find((p) => p.hero)
for (const variant of hero.variants)
  it(`prints the catalog's facts on the ${variant.id} label`, () => {
    const t = masterTexts(readFileSync(`docs/brand/assets/labels/masters/${variant.label}`, 'utf8'))
    expect(`${t.name} ${t.kind}`).toBe(hero.name)
    expect(t.origin).toBe(hero.origin.toUpperCase())
    expect([t.variant, t.volume, t.fact]).toEqual([variant.name, hero.volume, hero.fact])
    expect(t.wordmark).toBe('SAFRELLE HALL')
    expect(t.number).toMatch(/^No\. \d{4}$/)
  })
```

- [ ] **Step 2: Run to verify they fail** — Run: `npx vitest run tools/assets` — Expected: FAIL, modules not found.

- [ ] **Step 3: Implement `fonts.mjs` and the pure parts of `labels.mjs`** (`svgScale`, `parseBounds`, `compareBounds`, `outsideSafeArea`, `masterTexts`, `wrapTexts`). A WOFF 1.0 file has a 44-byte header and then one 20-byte entry per table (tag, offset, compressed length, original length, checksum). A table whose compressed length is smaller than its original length is inflated with `node:zlib`. The output is a 12-byte header, one 16-byte entry per table, then the tables, each padded to a multiple of 4 bytes. In the same step, implement the parts that start a tool (`writeBrandFonts`, `outlineLabel`, `labelBounds`, `checkLabel`) and the `labels` command of `build.mjs`, as under Interfaces. They have no unit test, because GitHub's computer has neither Inkscape nor resvg; Step 6 runs them on the real masters. No module starts a tool when it is imported.

- [ ] **Step 4: Run the tests** — Run: `npx vitest run tools/assets` — Expected: the font tests and the pure label tests PASS. The two "prints the catalog's facts" tests still FAIL, because the masters do not exist yet; Step 5 makes them pass. An implementer subagent stops here and reports to the lead with exactly these two tests failing, and says so in its report. The stop check will block once for that reason; this is expected. The lead does Steps 5 to 10, and the tests are green again in Step 6, before anything is committed.

- [ ] **Step 5: Draw the two masters** (lead session).

One page per label: `viewBox="0 0 440 1190"` with `width="880" height="2380"`. One unit is 0.1 mm, so the label is 44 × 119 mm. Four groups with these ids, in this order, and these classes:

| Group | Holds | Class |
| --- | --- | --- |
| `paper` | One rectangle over the whole page, Parchment `#F4EEE2` | `paper` on the rectangle |
| `foil` | Everything stamped in brass foil, Aged Brass `#B08D57`: a frame whose outer edge is 23 units inside the page's edge (4 units wide), the wordmark "SAFRELLE HALL" in wide-spaced capitals (`Cormorant Garamond SemiBold`, size 30, letter-spacing 7, with an outline of 0.8 in the foil's colour), a short rule under it (3.5 units thick), and the bottle number at the bottom (`Inter SemiBold`, size 17, letter-spacing 4). The foil was made heavier on 2026-12-26, with the owner's approval, after the first look review: at 2 units the frame was under half a pixel at normal distance, and the foil could not read as metal. Before that: frame 2 units, wordmark size 28 without outline, rule 2 units, number `Inter Medium` size 16 | `foil-stroke` on stroked shapes, `foil-fill` on filled shapes and text; the wordmark carries both |
| `ink` | Everything printed: "Koroneiki" (`Cormorant Garamond SemiBold`, size 80, Charcoal), "Extra Virgin Olive Oil" (`Cormorant Garamond Medium`, size 30), "CRETE, GREECE" (`Inter Medium`, size 18, letter-spacing 5, Stone), the variant name in italics (`Cormorant Garamond Medium`, italic, size 44), "500 ml" (`Inter SemiBold`, size 34), "Cold-pressed in October" (`Inter`, size 20, Stone) | — |
| `band` | The category band, 24 units high, from the inside of the frame to the inside of the frame: Olive `#5B6B2F` on Early Harvest, Aged Brass `#B08D57` on Late Harvest. It is printed ink, not foil | — |

The texts come from the catalog (`name`, `origin`, `volume`, `fact`, the variant's `name`); the bottle numbers are `No. 0417` and `No. 0418`. Each text is one `<text>` element with one of these ids, so that the build can check every line by itself:

| id | Text | id | Text |
| --- | --- | --- | --- |
| `wordmark` | SAFRELLE HALL | `origin` | CRETE, GREECE |
| `number` | No. 0417 or No. 0418 | `variant` | Early Harvest or Late Harvest |
| `name` | Koroneiki | `volume` | 500 ml |
| `kind` | Extra Virgin Olive Oil | `fact` | Cold-pressed in October |

Each `font-family` holds exactly one of the six family names above, and each text sets the matching `font-weight` and `font-style`. Start from the positions of the old drafts and adjust by eye. No picture, no filter, no gradient, no link to another file.

- [ ] **Step 6: Build and check the labels** (lead session) — Run: `npm run assets:build -- labels` — Expected: "2 labels built" and no problem listed. Each outlined file has no `<text` element, and the shapes that replaced the eight texts still carry their ids (Inkscape kept the ids in a trial on 2026-12-24; if it does not, `checkLabel` reports them as missing, and the work stops there). Then run `npx vitest run tools/assets` — Expected: all PASS, the two catalog tests too.

- [ ] **Step 7: Look at them.** Run: `resvg --skip-system-fonts -w 880 docs/brand/assets/labels/olive-oil-early-harvest.svg .assets/labels/early-flat.png` (and the same for late), and view both pictures. Expected: the right typefaces, nothing clipped, band colours as above. Then, on a quiet Mac, run `npx playwright test e2e/visual.spec.ts --grep @visual`. Expected: it now FAILS on every view that shows the label, because the stand-in wears the new one. Do not update anything yet.

- [ ] **Step 8: Gate G1 — the owner approves the labels.** Show the owner the two flat pictures and the changed "actual" screenshots from `test-results/`. Change the masters and repeat Steps 6 and 7 until the owner approves. An agent does not accept the artwork.

- [ ] **Step 9: Re-make the stand-in baselines** (only after G1) — Run: `npx playwright test e2e/visual.spec.ts --grep @visual --update-snapshots`, then run it once more without the option. Expected: ten pictures match.

- [ ] **Step 10: Update the documents.** Brand bible: the label paragraph now says that masters with live text are in `labels/masters/`, and that the files beside them are made by `npm run assets:build`. `docs/products/README.md`: the same, in its last note. `docs/README.md`: the "Folders still to fill" line says the two olive oil labels are final.

- [ ] **Step 11: Run all checks** — Run: `npm run format:check && npm run lint && npm run typecheck && npm run test && npm run test:e2e` — Expected: all pass.

- [ ] **Step 12: Commit**

```bash
git add tools/assets/fonts.mjs tools/assets/fonts.test.mjs tools/assets/labels.mjs tools/assets/labels.test.mjs tools/assets/build.mjs .gitignore package.json docs/brand/assets/labels docs/brand/brand-bible.md docs/products/README.md docs/README.md e2e/baselines
git commit -m "feat: add the real olive oil label artwork"
```

---

### Task 5: Label textures

Three kinds of texture. The colour texture is the artwork. The finish texture says where the label is foil and where it is paper. The paper grain is one small picture that repeats over every label.

**Files:**
- Create: `tools/assets/ktx2.mjs`, `tools/assets/ktx2.test.mjs`, `tools/assets/label-orm.css`, `tools/assets/blender/paper_normal.py`, `tools/assets/assets.test.mjs`
- Create (by running the build): `src/assets/labels/olive-oil-early-harvest.color.ktx2`, `…early-harvest.orm.ktx2`, `…late-harvest.color.ktx2`, `…late-harvest.orm.ktx2`, `src/assets/labels/paper.normal.ktx2`
- Modify: `tools/assets/labels.mjs`, `tools/assets/build.mjs`, `CHANGELOG.md`

**Interfaces:**
- Consumes: `writeBrandFonts`, the outlined labels (Task 4)
- Produces:
  - `readKtx2Header(bytes: Uint8Array): { width: number; height: number; levels: number; supercompression: 'none' | 'basislz' | 'zstd' | 'zlib'; transfer: 'linear' | 'srgb' }` — throws `Error('Not a KTX2 file')` when the first 12 bytes are not the KTX2 identifier. In the file, after the identifier, come these 32-bit little-endian numbers: format, type size, width, height, depth, layer count, face count, level count, supercompression scheme (0 none, 1 BasisLZ, 2 Zstandard, 3 ZLIB), then the byte offset of the data format descriptor. The transfer function is the byte at that offset plus 14 (1 linear, 2 sRGB).
  - The texture files named above. A label called `<name>.svg` in the catalog gives `<name>.color.ktx2` and `<name>.orm.ktx2`.

The three recipes. The options were tried on 2026-12-24 on a test label: the colour texture came to 83 KB at full size, and the finish texture to 8 KB.

| Texture | Picture | `ktx create` options |
| --- | --- | --- |
| Colour | `resvg --skip-system-fonts -w 1024 <label>.svg` | `--format R8G8B8A8_SRGB --assign-tf srgb --width 1024 --height 2048 --generate-mipmap --encode uastc --uastc-quality 2 --uastc-rdo --uastc-rdo-m --zstd 18` |
| Finish | `resvg --skip-system-fonts --stylesheet tools/assets/label-orm.css -w 512 <label>.svg` | `--format R8G8B8A8_UNORM --assign-tf linear --width 512 --height 1024 --generate-mipmap --encode uastc --uastc-quality 2 --uastc-rdo --uastc-rdo-m --zstd 18` |
| Paper grain | `blender -b --factory-startup --python-exit-code 1 -P tools/assets/blender/paper_normal.py -- --out .assets/labels/paper.normal.png --size 256 --seed 417` | `--format R8G8B8A8_UNORM --assign-tf linear --normalize --generate-mipmap --mipmap-wrap wrap --encode uastc --uastc-quality 2 --zstd 18` |

`--uastc-rdo-m` makes the size step give the same bytes on every run (`ktx create --help` says so). `--mipmap-wrap wrap` is for the paper grain only: it repeats over the label, and the default (`clamp`) could leave seams in its small mip levels.

The textures are 1 : 2 while the label is 44 : 119. That is intended: `ktx` squeezes the picture, and the label's texture coordinates stretch it back.

`label-orm.css` paints the finish in three channels: red is unused (255), green is roughness, blue is metalness. Paper: roughness 0.85, not metal. Foil: roughness 0.30, metal.

```css
.paper { fill: #ffd900 !important; }
#ink, #band { display: none !important; }
.foil-fill, .foil-fill * { fill: #ff4dff !important; }
.foil-stroke { stroke: #ff4dff !important; }
```

`paper_normal.py` uses Blender only for its Python and NumPy: noise from `numpy.random.default_rng(seed)`, blurred with wrap-around so that the picture tiles, two sizes of grain added together, turned into a normal map with wrap-around differences, with the strongest tilt about 6°. It saves a PNG without colour management.

- [ ] **Step 1: Write the failing tests**

```js
// tools/assets/ktx2.test.mjs
it('reads the header of a KTX2 file', () => {
  const bytes = fakeKtx2({ width: 1024, height: 2048, levels: 12, scheme: 2, transfer: 2 })
  expect(readKtx2Header(bytes)).toEqual({ width: 1024, height: 2048, levels: 12, supercompression: 'zstd', transfer: 'srgb' })
})
it('refuses another kind of file', () => expect(() => readKtx2Header(new Uint8Array(80))).toThrow('Not a KTX2 file'))
// tools/assets/assets.test.mjs — reads the committed files, so it runs on GitHub too
const header = (file) => readKtx2Header(readFileSync(`src/assets/labels/${file}`))
for (const product of catalog.products.filter((p) => p.hero))
  for (const variant of product.variants) {
    const name = variant.label.replace(/\.svg$/, '')
    it(`has a colour texture for ${name}`, () =>
      expect(header(`${name}.color.ktx2`)).toEqual({ width: 1024, height: 2048, levels: 12, supercompression: 'zstd', transfer: 'srgb' }))
    it(`has a finish texture for ${name}`, () =>
      expect(header(`${name}.orm.ktx2`)).toEqual({ width: 512, height: 1024, levels: 11, supercompression: 'zstd', transfer: 'linear' }))
  }
it('has the paper grain', () =>
  expect(header('paper.normal.ktx2')).toMatchObject({ width: 256, height: 256, transfer: 'linear' }))
```

- [ ] **Step 2: Run to verify they fail** — Run: `npx vitest run tools/assets` — Expected: FAIL (module and files missing).
- [ ] **Step 3: Implement `ktx2.mjs`, the stylesheet, the Blender script and the texture part of `labels.mjs`.** The build stops if `resvg`, `ktx` or `blender` prints a warning or returns an error.
- [ ] **Step 4: Build** (lead session, because this command also writes the outlined labels into `docs/brand/`) — Run: `npm run assets:build -- labels` — Expected: five `.ktx2` files in `src/assets/labels/`, and `git status --short docs/brand` shows no change.
- [ ] **Step 5: Check the finish picture by eye.** View `.assets/labels/olive-oil-early-harvest.orm.png`. Expected: yellow everywhere, with the frame, the wordmark, the rule and the number in pink; no product name and no band.
- [ ] **Step 6: Run the tests** — Run: `npx vitest run tools/assets` — Expected: PASS. Then validate each file; `ktx validate` takes one file at a time:

```bash
for f in src/assets/labels/*.ktx2; do ktx validate "$f" || exit 1; done
```

Expected: no output and exit code 0.

- [ ] **Step 7: Check that the build repeats** (lead session). Run the build again and run `git status --short src/assets docs/brand`. Expected: no change. If the files differ on every run, note it in the review notes; Task 7's freshness check compares inputs, not outputs, for this reason.
- [ ] **Step 8: Add the changelog lines.** Under "Unreleased" in `CHANGELOG.md`: "Changed": the olive oil labels are the final artwork, in the brand's fonts, with a bottle number. "Added": label textures in KTX2 for the real bottle.
- [ ] **Step 9: Commit**

```bash
git add tools/assets/ktx2.mjs tools/assets/ktx2.test.mjs tools/assets/label-orm.css tools/assets/blender/paper_normal.py tools/assets/assets.test.mjs tools/assets/labels.mjs tools/assets/build.mjs src/assets/labels CHANGELOG.md
git commit -m "feat: build the label textures"
```

---

### Task 6: The bottle model

**Files:**
- Create: `tools/assets/blender/bottle_profile.py`, `tools/assets/blender/test_bottle_profile.py`, `tools/assets/blender/bottle_oil_square.py`, `tools/assets/model.mjs`, `tools/assets/model.test.mjs`
- Create (by running the build): `src/assets/models/bottle-oil-square.glb`
- Modify: `package.json` and `package-lock.json` (the four new packages), `tools/assets/build.mjs`, `.gitignore` (add `__pycache__/`), `docs/prerequisites.md` (the glTF Transform row). `THIRD_PARTY_NOTICES.md` needs no change here: development tools have no row there

**Interfaces:**
- Consumes: the hero product's `size_mm` from the catalog.
- Produces:
  - `src/assets/models/bottle-oil-square.glb`: one root node named `bottle-oil-square` with four child nodes named `glass`, `liquid`, `label`, `cap`. Each has one mesh and one material with the same name as the node. Base at y = 0, centred on x and z, +z is the front, 1 unit is 1 metre. Every node has no rotation, no translation and scale (1, 1, 1), so the positions stored in the file are real metres (see "Compression and scale" below).
  - `node tools/assets/build.mjs model` — runs the Python tests, runs Blender, makes the model small, writes the file.
  - `loadModelFile(path: string): Promise<Document>` in `tools/assets/model.mjs` — opens a model file with both extensions and the Meshopt decoder registered, as described below. Task 7 uses it.
  - In `bottle_profile.py`, all in millimetres: `rounded_square_ring(half, radius)` — the body's cross-section as 96 `(x, z)` points, the same pattern on each of the four sides; `shoulder_ring(height_mm)` — the 96 points of the cross-section at a height between 188 and 220; `label_strip()` — the label's cross-section as `(x, z, u)` points from left to right, where `u` runs from 0 to 1 by distance along the strip.

The shape, in millimetres, with the base at y = 0:

| Part | Shape |
| --- | --- |
| Whole bottle | 58 wide, 58 deep, 275 high |
| Body | Square, 58 × 58, vertical corners rounded at radius 6. Straight from y = 4 to y = 188 |
| Heel | The bottom edge is rounded at radius 4. The middle of the base is pushed up by 2 |
| Shoulder | From y = 188 to y = 220. The cross-section changes smoothly from the rounded square to a circle of diameter 28. Seen from the side it is a rounded dome that meets the neck in a small hollow curve of radius 4 |
| Neck | Diameter 28, from y = 220 to y = 253. A rounded ring of diameter 32 sits from y = 244 to y = 248 |
| Cap | Diameter 31.5, from y = 251 to y = 275. The top edge is cut at 1.2. A grip band from y = 255 to y = 271 has 72 upright grooves, 0.35 deep. It is a closed shape: its underside is a flat face at y = 251, so no gap shows between the cap and the neck from below |
| Glass | The outer surface only, as one closed skin. Three.js draws glass thickness from the material |
| Oil | A closed shape 3 inside the glass on every side. Its bottom is at y = 9 (so the glass base is 9 thick), with the inner bottom edge rounded at radius 5. Its top is flat at y = 210, inside the shoulder, with the edge cut at 1 |
| Label | A flat strip on the front face, 0.15 outside the glass. From x = −22 to x = 22 (the flat part of the face runs from −23 to 23, so the label does not reach the rounded corners), from y = 29.7 to y = 148.5 |

Rules for the meshes:

- Each ring of the glass has 96 points: 16 along each flat side and 8 around each corner. The same count is used from the heel to the neck, so the shoulder is a smooth blend.
- Texture coordinates. `label`: left to right across the strip; the top of the artwork is the top of the label. `cap`: once around, bottom to top. `glass` and `liquid`: any simple unwrap.
- Smooth shading everywhere, with hard edges only where two surfaces meet at more than 40°: the cap's top rim and grooves, the oil's top edge, the edges of the label.
- All four objects have their origin at the world origin, with no rotation and no scale.
- No modifiers left unapplied, no extra objects, no camera, no light, no animation, no picture.

`bottle_oil_square.py` takes `--out`, `--height`, `--width` and `--depth` after `--`, starts from an empty scene (`bpy.ops.wm.read_factory_settings(use_empty=True)`), builds the meshes with `mesh.from_pydata`, and exports with these options, which were checked to exist in Blender 5.3.1 on 2026-12-24: `export_format='GLB'`, `use_selection=False`, `export_apply=True`, `export_yup=True`, `export_materials='EXPORT'`, `export_texcoords=True`, `export_normals=True`, `export_tangents=False`, `export_cameras=False`, `export_lights=False`, `export_animations=False`, `export_extras=False`.

`model.mjs` then makes the model small with glTF Transform. It does not join, flatten, simplify or instance anything. The steps, in this order, were tried on 2026-12-24 with versions 4.5.1 and `meshoptimizer` 1.3.0, on a test model with the four part names and the real sizes:

```js
await doc.transform(
  dedup({ keepUniqueNames: true }), // the default joins the four materials into one, named `glass`
  prune({ keepAttributes: true }), // the default removes the texture coordinates, because no material has a texture
  weld(),
  reorder({ encoder: MeshoptEncoder, target: 'size' }),
  quantize({ pattern: /^(?!POSITION)/ }), // normals and texture coordinates become whole numbers; positions stay floats
)
doc.createExtension(KHRMeshQuantization).setRequired(true)
doc
  .createExtension(EXTMeshoptCompression)
  .setRequired(true)
  .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE })
```

`dedup`, `prune`, `weld`, `reorder` and `quantize` come from `@gltf-transform/functions`; the two extensions from `@gltf-transform/extensions`; `MeshoptEncoder` and `MeshoptDecoder` from `meshoptimizer` (wait for `MeshoptEncoder.ready` and `MeshoptDecoder.ready` first). The `NodeIO` that reads and writes registers both extensions and both dependencies: `registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])` and `registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder })`. Without the decoder, reading a compressed file throws.

**Compression and scale.** The library's one-call `meshopt()` function must not be used. It stores positions as whole numbers and puts a scale and a translation on each part's node to undo that. In the trial the glass node got scale 0.1375, and three 0.187.0 loaded it with that scale. three.js multiplies the glass's `thickness` by the scale of its mesh, so a `thickness` of 0.003 would act like about 0.0004: almost no refraction and no tint. The size tests would still pass, because they measure in world space. So the model file must have scale (1, 1, 1) on the four part nodes, and the steps above give that: positions stay floats, and three 0.187.0 loaded the result with scale 1, the four names, the four materials and the texture coordinates.

What the trial measured, on a test model of 10,000 vertices: 433,840 bytes plain, 68,168 bytes with the steps above, and 47,120 bytes with `meshopt()`. Two runs gave the same bytes. The library does not write `KHR_mesh_quantization` by itself when positions stay floats (it looks only at the positions), which is why the steps add it by hand: normals and texture coordinates stored as whole numbers need it. Reading the file under Vitest's `jsdom` environment works.

- [ ] **Step 1: Install the packages.** Gate G2 is answered: the owner said yes on 2026-12-24, for exactly these four packages at these versions. A newer version is a new question for the owner.

```bash
npm install --save-dev --save-exact @gltf-transform/core@4.5.1 @gltf-transform/extensions@4.5.1 @gltf-transform/functions@4.5.1 meshoptimizer@1.3.0
```

What this adds, measured in a trial folder on 2026-12-24: 21 packages and about 27 MB in `node_modules`. The four named packages are MIT. `@gltf-transform/functions` brings the image library `sharp` 0.35.6 (Apache-2.0) and the native library it uses, libvips (`@img/sharp-libvips-*` 1.3.5, **LGPL-3.0-or-later**), as ready-built files of about 18 MB with no install script. This plan never calls them, but importing `@gltf-transform/functions` loads them, also when `model.test.mjs` runs on GitHub's Linux computer; that was tried on macOS only. If the first run on GitHub fails for that reason, stop and report. None of it is sent to visitors, so the LGPL puts no duty on the site; the owner approved the install before this licence was known and was told of it on 2026-12-24. On GitHub's Linux computer `npm ci` fetches the Linux builds by itself. After the install, run `npm ci` once and `npm run test` to see that nothing else changed. If the install brings anything not named here, stop and tell the owner.

- [ ] **Step 2: Confirm the steps on the installed packages** (before any other work). In the work folder `.assets/`, write a throwaway script that makes a glTF Transform document with one node, one mesh and a few float positions inside a 0.058 × 0.275 × 0.058 box, runs the steps given above, writes the file, reads it back, and prints the node's scale and translation and the position accessor's number type. Expected, as in the trial of 2026-12-24: scale (1, 1, 1), translation (0, 0, 0), positions as `Float32Array`, and both extension names in the file. Then:
  - **If it prints that:** nothing more to do.
  - **If it does not** (for example because a package version differs from the one tried): stop and report to the lead. The fallback is named here so that nobody invents another: `takeParts` (Task 8) turns each part's positions into floats, applies the node's matrix to the geometry and resets the node to no translation and scale 1. In that case the file holds whole-number positions and scaled nodes, so three things in the model test below change with it: the test "stores the parts at real size" is replaced by the stage test "the parts are not scaled" of Task 8; the `Float32Array` lines of "holds shapes only, compressed" are removed; and its list of extension names is set to what the file really holds. The lead records the ruling in the review notes.

  Write the result (what the script printed) in the review notes, and delete the script.

- [ ] **Step 3: Write the failing Python tests** (`tools/assets/blender/test_bottle_profile.py`, plain `unittest`, no Blender):

```python
def test_ring_has_96_points_inside_the_square(self):
    ring = rounded_square_ring(half=29.0, radius=6.0)
    self.assertEqual(len(ring), 96)
    self.assertAlmostEqual(max(x for x, z in ring), 29.0, places=6)
    self.assertTrue(all(abs(x) <= 29.0 + 1e-9 and abs(z) <= 29.0 + 1e-9 for x, z in ring))
def test_ring_is_the_same_on_all_four_sides(self):
    ring = rounded_square_ring(half=29.0, radius=6.0)
    for i in range(24):
        x, z = ring[i]; x2, z2 = ring[i + 24]
        self.assertAlmostEqual(x2, -z, places=9); self.assertAlmostEqual(z2, x, places=9)
def test_shoulder_ends_as_a_circle(self):
    ring = shoulder_ring(height_mm=220.0)
    for x, z in ring:
        self.assertAlmostEqual(math.hypot(x, z), 14.0, places=6)
def test_shoulder_only_gets_narrower(self):
    widths = [max(x for x, z in shoulder_ring(h)) for h in (188, 196, 204, 212, 220)]
    self.assertEqual(widths, sorted(widths, reverse=True))
def test_label_strip_is_44_wide_and_stays_on_the_flat_face(self):
    strip = label_strip()  # list of (x, z, u)
    self.assertAlmostEqual(strip[0][0], -22.0, places=6); self.assertAlmostEqual(strip[-1][0], 22.0, places=6)
    self.assertEqual((strip[0][2], strip[-1][2]), (0.0, 1.0))
    for x, z, u in strip:
        self.assertAlmostEqual(z, 29.15, places=6)  # flat, 0.15 in front of the face
```

- [ ] **Step 4: Write the failing model test** (`tools/assets/model.test.mjs`; it reads the committed file, so it runs on GitHub too):

```js
const doc = await loadModelFile('src/assets/models/bottle-oil-square.glb')
const root = doc.getRoot()
const node = (name) => root.listNodes().find((n) => n.getName() === name)
const size = catalog.products.find((p) => p.hero).size_mm
const mm = (v) => Math.round(v * 10000) / 10 + 0 // metres to millimetres, one decimal; + 0 turns -0 into 0
it('has the four named parts under one named root', () => {
  expect(root.listScenes()[0].listChildren().map((n) => n.getName())).toEqual(['bottle-oil-square'])
  expect(node('bottle-oil-square').listChildren().map((n) => n.getName()).sort()).toEqual(['cap', 'glass', 'label', 'liquid'])
  for (const name of ['glass', 'liquid', 'label', 'cap']) {
    expect(node(name).getMesh().getName()).toBe(name)
    expect(node(name).getMesh().listPrimitives().map((p) => p.getMaterial().getName())).toEqual([name])
  }
})
it('is the size in the catalog, standing on y = 0', () => {
  // The glass and the cap only: the label stands 0.15 mm in front of the glass and has its own test.
  const boxes = ['glass', 'cap'].map((name) => getBounds(node(name)))
  const min = [0, 1, 2].map((i) => Math.min(...boxes.map((box) => box.min[i])))
  const max = [0, 1, 2].map((i) => Math.max(...boxes.map((box) => box.max[i])))
  expect(min.map(mm)).toEqual([-size.width / 2, 0, -size.depth / 2])
  expect(max.map(mm)).toEqual([size.width / 2, size.height, size.depth / 2])
})
it('puts the label where the stand-in has it', () => {
  const { min, max } = getBounds(node('label'))
  expect([mm(min[0]), mm(max[0])]).toEqual([-22, 22])
  expect([mm(min[1]), mm(max[1])]).toEqual([29.7, 148.5])
  expect(max[2] * 1000).toBeCloseTo(29.15, 1)
})
it('keeps the oil inside the glass and below the neck', () => {
  const oil = getBounds(node('liquid'))
  expect(mm(oil.min[1])).toBe(9)
  expect(mm(oil.max[1])).toBe(210)
  expect(mm(oil.max[0])).toBe(26)
})
it('gives the label and the cap texture coordinates, and every part normals', () => {
  for (const name of ['glass', 'liquid', 'label', 'cap'])
    expect(node(name).getMesh().listPrimitives()[0].getAttribute('NORMAL')).not.toBeNull()
  for (const name of ['label', 'cap'])
    expect(node(name).getMesh().listPrimitives()[0].getAttribute('TEXCOORD_0')).not.toBeNull()
})
it('maps the artwork the right way up', () => {
  // The label's top-left corner (least x, greatest y) has texture coordinate (0, 0); bottom-right has (1, 1).
  expect(cornerUv(node('label'), 'top-left')).toEqual([0, 0])
  expect(cornerUv(node('label'), 'bottom-right')).toEqual([1, 1])
})
it('stores the parts at real size, with nothing on their nodes', () => {
  for (const name of ['bottle-oil-square', 'glass', 'liquid', 'label', 'cap']) {
    expect(node(name).getScale()).toEqual([1, 1, 1])
    expect(node(name).getTranslation()).toEqual([0, 0, 0])
    expect(node(name).getRotation()).toEqual([0, 0, 0, 1])
  }
})
it('holds shapes only, compressed', () => {
  expect(root.listTextures()).toEqual([])
  expect(root.listAnimations()).toEqual([])
  expect(root.listCameras()).toEqual([])
  // The names that glTF Transform 4.5.1 wrote in the trial of 2026-12-24. three 0.187.0 reads both.
  expect(root.listExtensionsUsed().map((e) => e.extensionName).sort()).toEqual(['EXT_meshopt_compression', 'KHR_mesh_quantization'])
  for (const name of ['glass', 'liquid', 'label', 'cap'])
    expect(node(name).getMesh().listPrimitives()[0].getAttribute('POSITION').getArray()).toBeInstanceOf(Float32Array)
})
```

`cornerUv` reads a texture coordinate with the accessor's `getElement`, which gives 0 to 1, and rounds to two decimals, because compression stores coordinates as whole numbers. (`getMin` and `getMax` give the stored whole numbers, up to 65535; `getMaxNormalized` gives 0 to 1.)

- [ ] **Step 5: Run to verify they fail** — Run: `python3 -B -m unittest discover -s tools/assets/blender -p 'test_*.py'` and `npx vitest run tools/assets/model.test.mjs` — Expected: both FAIL (module and file missing). The `-B` option stops Python from leaving `__pycache__` folders; `build.mjs` runs Python and Blender with `PYTHONDONTWRITEBYTECODE=1` for the same reason, and `.gitignore` gets `__pycache__/` in case one appears anyway.
- [ ] **Step 6: Implement `bottle_profile.py`** — Run the Python tests — Expected: PASS.
- [ ] **Step 7: Implement `bottle_oil_square.py` and `model.mjs`.**
- [ ] **Step 8: Build** — Run: `npm run assets:build -- model` — Expected: `src/assets/models/bottle-oil-square.glb` exists. Blender must be closed again before the next step.
- [ ] **Step 9: Run the model test** — Run: `npx vitest run tools/assets/model.test.mjs` — Expected: PASS.
- [ ] **Step 10: Look at the shape.** Open the uncompressed file `.assets/models/bottle-oil-square.raw.glb` in Blender's window (or render one grey picture of it from the script with the Workbench engine) and check the silhouette against the table above: rounded shoulders, neck ring, cap grooves, no holes, no dark patches from flipped faces. This is a shape check only. The look is judged on the stage in Tasks 9 to 13.
- [ ] **Step 11: Run all checks** — Run: `npm run format:check && npm run lint && npm run typecheck && npm run test && npm run build && npm run budgets` — Expected: all pass. The model is not used by the app yet, so the build size does not change. Run `git status --short` — Expected: no `__pycache__` folder is listed.
- [ ] **Step 12: Commit**

```bash
git add tools/assets/blender/bottle_profile.py tools/assets/blender/test_bottle_profile.py tools/assets/blender/bottle_oil_square.py tools/assets/model.mjs tools/assets/model.test.mjs tools/assets/build.mjs src/assets/models/bottle-oil-square.glb package.json package-lock.json .gitignore docs/prerequisites.md
git commit -m "feat: build the olive oil bottle model"
```

---

### Task 7: Report, limits and the freshness check

**Files:**
- Create: `tools/assets/manifest.mjs`, `tools/assets/manifest.test.mjs`, `tools/assets/report.mjs`, `tools/assets/report.test.mjs`
- Create (by running the build): `src/assets/manifest.json`, `docs/assets-report.md`
- Modify: `docs/budgets.json` (lead session, after gate G3), `tools/assets/build.mjs`, `package.json` (scripts), `docs/README.md` (index rows for the report and for `tools/assets`), `docs/products/README.md` (a short "How assets are built" section), `docs/tooling.md` (the model compression row), `CHANGELOG.md`

**Interfaces:**
- Consumes: `readKtx2Header` (Task 5), `loadModelFile` (Task 6)
- Produces:
  - `hashFile(path: string): string` — SHA-256 as hex.
  - `type Manifest = { tools: Record<string, string>; assets: Record<string, { hash: string; inputs: Record<string, string> }> }` — `tools` holds the versions of Blender, Inkscape, resvg, `ktx`, glTF Transform and `meshoptimizer` used by the last build. `assets` maps each finished file to its own hash, and to its input files and their hashes. (The file's own hash was added on 2026-12-26 after the review of this task: with input hashes only, a commit that took a new manifest but left out a rebuilt file would have passed the check.) No lists, so that the file is the same after Prettier formats it.
  - `staleAssets(manifest: Manifest, root: string): string[]` — one line per problem: a finished file that is missing, an input that is missing, a finished file whose own hash differs (`<asset>: the file is not the one the last build wrote`), an input whose hash differs (`<asset>: <input> changed since the last build`), or a `.glb` or `.ktx2` file under `src/assets/` that the manifest does not list (`<file>: not in the manifest`).
  - `type AssetRow = { file: string; kind: 'model' | 'texture'; bytes: number; triangles?: number; width?: number; height?: number; levels?: number }`
  - `assetRows(root: string): Promise<AssetRow[]>` — every `.glb` and `.ktx2` under `src/assets/`.
  - `overLimits(rows: AssetRow[], limits: unknown): string[]` — one line per problem. A limit that is missing from the budgets file is itself a problem (`budgets.json: heroAsset.modelKbMax is missing`).
  - `reportMarkdown(rows: AssetRow[], limits): string` — a table per asset, then the totals against the limits. Where a limit is missing from the budgets file, the report prints `limit not set` in its place; it never fails and never leaves the place empty. (`--check` is what fails on a missing limit.)
  - `node tools/assets/report.mjs --check` — prints the table; exits with code 1 and one line per problem from `staleAssets` and `overLimits`. `--write` also writes `docs/assets-report.md`.
  - Scripts: `"assets:check": "node tools/assets/report.mjs --check"` and `"budgets": "node tools/check-budgets.mjs && node tools/assets/report.mjs --check"`. GitHub already runs `npm run budgets`, so the workflow file does not change.
  - `node tools/assets/build.mjs all` now runs labels, model, writes the manifest (formatted with Prettier), then `report.mjs --write`. `labels` alone and `model` alone now end with the same two steps, so a partial rebuild (as in Task 9) never leaves the manifest or the report out of date.

The new block in `docs/budgets.json`, beside `inspectionStage`:

```json
"heroAsset": {
  "trianglesMax": 30000,
  "modelKbMax": 300,
  "textureKbMax": 300,
  "textureMaxPx": 2048,
  "totalKbMax": 900
}
```

The inputs of each asset: for a label texture, its master, its outlined file, `tools/assets/labels.mjs`, `tools/assets/fonts.mjs`, the six `.woff` files of `BRAND_FONTS` under `node_modules/@fontsource/` (so that an update of a font package marks the labels as stale) and (for the finish texture) `tools/assets/label-orm.css`; for the paper grain, `paper_normal.py` and `labels.mjs`; for the model, the two Python files and `tools/assets/model.mjs`. The catalog is not an input: the model test reads the size from it, so a changed size fails that test.

- [ ] **Step 1: Write the failing tests**

```js
// tools/assets/manifest.test.mjs — each test works in a fresh temporary folder
it('passes when nothing changed', () => {
  const root = tempRepo({ 'a.svg': 'one', 'out.ktx2': 'x' })
  const manifest = { tools: {}, assets: { 'out.ktx2': { inputs: { 'a.svg': hashFile(join(root, 'a.svg')) } } } }
  expect(staleAssets(manifest, root)).toEqual([])
})
it('names the asset whose source changed', () => {
  const root = tempRepo({ 'a.svg': 'one', 'out.ktx2': 'x' })
  const manifest = { tools: {}, assets: { 'out.ktx2': { inputs: { 'a.svg': hashFile(join(root, 'a.svg')) } } } }
  writeFileSync(join(root, 'a.svg'), 'two')
  expect(staleAssets(manifest, root)).toEqual(['out.ktx2: a.svg changed since the last build'])
})
it('names a missing asset and a missing source', () => {
  const root = tempRepo({})
  expect(staleAssets({ tools: {}, assets: { 'out.ktx2': { inputs: { 'a.svg': 'abc' } } } }, root))
    .toEqual(['out.ktx2: the file is missing', 'out.ktx2: a.svg is missing'])
})
it('names a built file that the manifest does not list', () => {
  const root = tempRepo({ 'src/assets/labels/extra.ktx2': 'x' })
  expect(staleAssets({ tools: {}, assets: {} }, root)).toEqual(['src/assets/labels/extra.ktx2: not in the manifest'])
})
// tools/assets/report.test.mjs
const limits = { trianglesMax: 30000, modelKbMax: 300, textureKbMax: 300, textureMaxPx: 2048, totalKbMax: 900 }
const model = { file: 'm.glb', kind: 'model', bytes: 100 * 1024, triangles: 12000 }
const texture = { file: 't.ktx2', kind: 'texture', bytes: 120 * 1024, width: 1024, height: 2048, levels: 12 }
it('passes assets inside the limits', () => expect(overLimits([model, texture], limits)).toEqual([]))
it('reports each limit that is passed', () => {
  expect(overLimits([{ ...model, triangles: 30001 }], limits)).toEqual(['m.glb: 30001 triangles, limit 30000'])
  expect(overLimits([{ ...texture, height: 4096 }], limits)).toEqual(['t.ktx2: 4096 px, limit 2048'])
  expect(overLimits([{ ...texture, bytes: 301 * 1024 }], limits)).toEqual(['t.ktx2: 301.0 KB, limit 300'])
})
it('reports the total', () =>
  expect(overLimits([model, ...Array(7).fill(texture)], limits)).toEqual(['all hero assets: 940.0 KB, limit 900']))
it('treats a missing limit as a failure', () =>
  expect(overLimits([model], { ...limits, modelKbMax: undefined })).toEqual(['budgets.json: heroAsset.modelKbMax is missing']))
it('writes one row per asset', () =>
  expect(reportMarkdown([model, texture], limits)).toContain('| `m.glb` | model | 100.0 KB | 12,000 |'))
it('still writes a report when no limit is set, and says so', () =>
  expect(reportMarkdown([model, texture], undefined)).toContain('limit not set'))
```

- [ ] **Step 2: Run to verify they fail** — Run: `npx vitest run tools/assets` — Expected: FAIL, modules not found.
- [ ] **Step 3: Implement the two modules.** Triangles are counted from the model's primitives (index count divided by 3).
- [ ] **Step 4: Run the tests** — Expected: PASS.
- [ ] **Step 5: Gate G3 — the owner confirms the limits** (lead session: the build writes into `docs/brand/`, and the limits go into a protected file). Run `npm run assets:build -- all`. The report it writes says `limit not set` at this point. Show the owner its table beside the five proposed limits. The lead adds the block to `docs/budgets.json` with the numbers the owner confirms. If an asset is over a proposed limit, do not raise the limit to fit: bring the numbers and the cause to the owner.
- [ ] **Step 6: Write the report again, now with its limits** — Run: `node tools/assets/report.mjs --write` — Expected: `docs/assets-report.md` shows the five limits, and `grep -c "limit not set" docs/assets-report.md` prints 0.
- [ ] **Step 7: Check the whole chain** (lead session: the trial edits a master under `docs/brand/`) — Run: `npm run assets:check` — Expected: exit code 0. Then change one character in a label master and run it again — Expected: exit code 1 and lines that name the two textures of that label. Undo the change with `git restore`, and run it once more — Expected: exit code 0.
- [ ] **Step 8: Update the documents** listed under Files. `docs/products/README.md` gets the three commands (`npm run assets:build`, `-- labels`, `-- model`), the rule that built files are committed, and the rule that only the lead runs the build when it writes into `docs/brand/`. `CHANGELOG.md`, under "Unreleased", "Added": the model of the olive oil bottle; a size and triangle report for built assets, with limits that the checks enforce.
- [ ] **Step 9: Run all checks** — Run: `npm run format:check && npm run lint && npm run typecheck && npm run test && npm run build && npm run budgets` — Expected: all pass.
- [ ] **Step 10: Commit**

```bash
git add tools/assets/manifest.mjs tools/assets/manifest.test.mjs tools/assets/report.mjs tools/assets/report.test.mjs tools/assets/build.mjs src/assets/manifest.json docs/assets-report.md docs/budgets.json package.json docs/README.md docs/products/README.md docs/tooling.md CHANGELOG.md
git commit -m "feat: report and limit the built assets"
```

---

### Task 8: The real bottle on the stage

**Files:**
- Create: `src/data/assets.ts`, `src/data/assets.test.ts`, `src/stage/assetLoaders.ts`, `src/stage/realBottle.ts`, `src/stage/realBottle.test.ts`, `src/stage/productBottle.ts`, `src/stage/productBottle.test.ts`, `src/test/fakeModel.ts`
- Modify: `src/stage/createStage.ts`, `src/stage/testMode.ts`, `src/stage/stage.test.ts` (add cases only), `src/ui/formatStats.ts`, `src/ui/statsReadout.test.tsx`, `e2e/inspection.spec.ts` (new tests, and one named change: "survives a missing label" opens `/?model=standin`), `e2e/visual.spec.ts`, `THIRD_PARTY_NOTICES.md`
- Rename (lead session, `git mv`, pictures unchanged): `e2e/baselines/inspection-side-*.png`, `inspection-back-*.png`, `inspection-closer-*.png` to `inspection-standin-side-*.png`, `inspection-standin-back-*.png`, `inspection-standin-closer-*.png`

**Interfaces:**
- Consumes: `createOilBottle`, `setBottleVariant`, `setBottleQuality`, `disposeBottle`, `LoadTexture` (plan 1A, unchanged); `createBottleMaterials`, `createGlassMaterial` (unchanged); the assets of Tasks 5 and 6.
- Produces:
  - `modelUrl(shape: ShapeTemplate): string | undefined` — from `import.meta.glob('../assets/models/*.glb', { query: '?url&no-inline', import: 'default', eager: true })`, by file name `<shape>.glb`.
  - `labelTextureUrls(labelFile: string): { color?: string; orm?: string }` — `olive-oil-early-harvest.svg` gives the URLs of `olive-oil-early-harvest.color.ktx2` and `.orm.ktx2`. An unknown label gives `{}`.
  - `paperNormalUrl(): string | undefined`
  - `type AssetLoaders = { loadModel(url: string): Promise<THREE.Group>; loadKtx2(url: string): Promise<THREE.CompressedTexture>; dispose(): void }`
  - `createAssetLoaders(renderer: THREE.WebGLRenderer): AssetLoaders` — a `KTX2Loader` after `detectSupport(renderer)`, and a `GLTFLoader` with `setMeshoptDecoder(MeshoptDecoder)` (from `three/addons/libs/meshopt_decoder.module.js`). `loadModel` resolves with the loaded scene. `dispose` disposes the `KTX2Loader`.
  - `PART_NAMES = ['glass', 'liquid', 'label', 'cap'] as const`, `type PartName = (typeof PART_NAMES)[number]`
  - `takeParts(model: THREE.Group): Record<PartName, THREE.Mesh>` — throws `Error('The model has no part named "<name>"')`. The parts come out with scale (1, 1, 1), because the model file stores them that way (Task 6). Only if Task 6 Step 2 did not print the expected result, and the lead chose the fallback named there, does `takeParts` also turn each part's positions into floats and apply the node's matrix to them.
  - `type LabelSet = { color: THREE.Texture | null; orm: THREE.Texture | null }`
  - `applyLabelSet(label: THREE.MeshPhysicalMaterial, set: LabelSet, paperNormal: THREE.Texture | null): void` — with a colour texture: `map` is set and `color` is white; without: `map` is null and `color` is Parchment. With a finish texture: `metalnessMap` and `roughnessMap` are that texture, `metalness` 1, `roughness` 1; without: both maps null, `metalness` 0, `roughness` 0.85. With a paper grain: `normalMap` is set, repeating 4 × 9, `normalScale` 0.35.
  - `textureFormatName(format: number): string` — `'astc'`, `'bc7'`, `'etc2'`, `'dxt'`, `'pvrtc'` or `'rgba'` for the three.js format constants, otherwise the number as text.
  - `type BottleSource = 'loading' | 'model' | 'standin'`
  - `type BottleDeps = { loadModel: AssetLoaders['loadModel']; loadKtx2(url: string): Promise<THREE.Texture>; loadTexture: LoadTexture; forceStandin?: boolean }`
  - `type ProductBottle = { group: THREE.Group; ready: Promise<BottleSource>; source(): BottleSource; labelFormat(): string; setVariant(v: Variant): void; setQuality(q: { transmission: boolean }): void; dispose(): void }`
  - `createProductBottle(product: Product, variant: Variant, quality: { transmission: boolean }, deps: BottleDeps): ProductBottle`
  - `fakeModel(names?: string[]): THREE.Group` in `src/test/fakeModel.ts` — a group with one empty mesh per name (default: the four part names), for unit tests.
  - `TestMode` gains `model?: 'standin'`, set by `?model=standin`, with or without `test=1`.
  - `StageStats` gains `source: BottleSource` and `labelFormat: string`; `formatStats` adds them before the GPU name, for example `… · model · astc · Apple M3`.

How `createProductBottle` behaves:

- `group` is named `product`, is returned at once, and is empty until `ready` settles. `ready` never rejects.
- The real path: `loadModel(modelUrl(product.shape))`, then `takeParts`, then the four materials from `createBottleMaterials` go onto the parts by name and the materials that came with the file are disposed. The four meshes move into `group`. The first variant's label set and the paper grain load at the same time as the model; each texture may fail by itself and then counts as null. `ready` resolves with `'model'` when the model and these textures have all settled.
- The fallback: when `forceStandin` is set, when there is no URL, when `loadModel` rejects or when `takeParts` throws, the **whole group** that `createOilBottle(...)` returns is renamed `standin` and added to `group` as its only child, and `ready` resolves with `'standin'`. The stand-in's parts are not moved out of their own group: the label load inside `createOilBottle`, and `setBottleVariant`, `setBottleQuality` and `disposeBottle`, all look the parts up in that group, and would find nothing. `productBottle` keeps the reference to that group and passes it to those three functions. One `console.warn` says why the fallback happened, except for `forceStandin`.
- `setVariant` changes the oil's colour and glow at once. On the real bottle the label set comes from a cache by label file name; a set that is still loading is applied when it arrives, but only if it is still the latest request. On the stand-in it calls `setBottleVariant` as today.
- Before `ready` there are no parts to change. `setVariant` and `setQuality` then only remember the latest variant and quality, and these are applied when the parts arrive, on the real bottle and on the stand-in alike. (The quality scaler and a quick visitor can both call them during loading.)
- After `ready`, the other variants' label sets are loaded into the cache, so a variant change does not wait for the network.
- Every texture gets a `.name` (`label-color:<label file>`, `label-orm:<label file>`, `paper-normal`).
- `dispose` frees every geometry, material and cached texture. A texture or a model that arrives after `dispose` is freed on arrival and never added to `group`; `ready` still settles. A texture is freed only when the bottle is disposed, never while it is on the label or in the cache.

How `createStage` changes, and nothing more: it makes the loaders, builds the bottle with `createProductBottle` and adds `bottle.group` to the scene; the rotation, the add-to-cart flight and `screenBounds` use `bottle.group`; variant and quality changes call the bottle's methods; `dispose` calls `bottle.dispose()` and the loaders' `dispose()`. Label textures get the GPU's full anisotropic filtering, as today. The ready signal (`data-rendered`) is set on the first frame after `bottle.ready` has settled and, on the stand-in, after its label load has settled; `rendered()` of Task 3 follows it, so the stats readout now measures the render cost two seconds after the real bottle is on screen. `forceStandin` is `test.model === 'standin'`.

The texture decoder (`basis_transcoder.js` and `basis_transcoder.wasm`) is inside the `three` package, and `KTX2Loader` in 0.187.0 finds it by itself with `new URL(..., import.meta.url)`. So do not call `setTranscoderPath`. Step 6 checks that Vite serves it in development and puts it in the build. If either check fails, do not guess further: serve the two files from `node_modules/three/examples/jsm/libs/basis/` under `/basis/` with a small plugin in `vite.config.ts` (a development middleware and `emitFile` at build time) and call `setTranscoderPath('/basis/')`.

- [ ] **Step 1: Write the failing unit tests**

```ts
// src/data/assets.test.ts
it('finds the model of the hero product', () => expect(modelUrl(getHeroProduct().shape)).toBeTruthy())
it('finds both textures of every hero label', () =>
  getHeroProduct().variants.forEach((v) => {
    const urls = labelTextureUrls(v.label)
    expect([!!urls.color, !!urls.orm]).toEqual([true, true])
  }))
it('gives nothing for an unknown label or shape', () => {
  expect(labelTextureUrls('missing.svg')).toEqual({})
  expect(modelUrl('teapot' as never)).toBeUndefined()
})
// src/test/fakeModel.ts — shared by the two test files below
export const fakeModel = (names = ['glass', 'liquid', 'label', 'cap']) => {
  const g = new THREE.Group()
  names.forEach((n) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial()); m.name = n; g.add(m) })
  return g
}
// src/stage/realBottle.test.ts
it('takes the four parts by name', () => expect(Object.keys(takeParts(fakeModel())).sort()).toEqual(['cap', 'glass', 'label', 'liquid']))
it('names the part that is missing', () =>
  expect(() => takeParts(fakeModel(['glass', 'liquid', 'label']))).toThrow('The model has no part named "cap"'))
it('makes the foil metal only when the finish texture is there', () => {
  const label = new THREE.MeshPhysicalMaterial(); const orm = new THREE.Texture(); const color = new THREE.Texture()
  applyLabelSet(label, { color, orm }, null)
  expect([label.map, label.metalnessMap, label.roughnessMap, label.metalness, label.roughness]).toEqual([color, orm, orm, 1, 1])
  applyLabelSet(label, { color: null, orm: null }, null)
  expect([label.map, label.metalnessMap, label.metalness, label.roughness, '#' + label.color.getHexString()])
    .toEqual([null, null, 0, 0.85, '#f4eee2'])
})
it('names the compressed formats', () => {
  expect(textureFormatName(THREE.RGBA_ASTC_4x4_Format)).toBe('astc')
  expect(textureFormatName(THREE.RGBAFormat)).toBe('rgba')
})
// src/stage/productBottle.test.ts (`process` is declared at the top, as in bottle.test.ts)
const p = getHeroProduct()
const tex = (name: string) => Object.assign(new THREE.Texture(), { name })
const settle = () => new Promise((r) => setTimeout(r, 0))
const deps = (over: Partial<BottleDeps> = {}): BottleDeps => ({
  loadModel: async () => fakeModel(), loadKtx2: async (url) => tex(url), loadTexture: async () => new THREE.Texture(), ...over,
})
const mat = (b: ProductBottle, n: string) => (b.group.getObjectByName(n) as THREE.Mesh).material as THREE.MeshPhysicalMaterial
it('returns an empty group named product at once', () => {
  const b = createProductBottle(p, p.variants[0], { transmission: false }, deps())
  expect([b.group.name, b.group.children.length, b.source()]).toEqual(['product', 0, 'loading'])
})
it('shows the model with our own materials', async () => {
  const b = createProductBottle(p, p.variants[0], { transmission: true }, deps())
  expect(await b.ready).toBe('model')
  expect(PART_NAMES.map((n) => mat(b, n).name)).toEqual([...PART_NAMES])
  expect(mat(b, 'glass').transmission).toBe(1)
  expect(mat(b, 'label').map).not.toBeNull()
})
it('falls back to the stand-in when the model fails, without an unhandled error', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const b = createProductBottle(p, p.variants[0], { transmission: false }, deps({ loadModel: async () => { throw new Error('404') } }))
  expect(await b.ready).toBe('standin')
  expect(PART_NAMES.map((n) => b.group.getObjectByName(n) instanceof THREE.Mesh)).toEqual([true, true, true, true])
  expect(warn).toHaveBeenCalledTimes(1)
})
it('falls back when a part is missing', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  const b = createProductBottle(p, p.variants[0], { transmission: false }, deps({ loadModel: async () => fakeModel(['glass']) }))
  expect(await b.ready).toBe('standin')
})
it('never asks for the model when the stand-in is forced', async () => {
  const loadModel = vi.fn()
  const b = createProductBottle(p, p.variants[0], { transmission: false }, deps({ loadModel, forceStandin: true }))
  expect(await b.ready).toBe('standin')
  expect(loadModel).not.toHaveBeenCalled()
})
it('keeps a plain parchment label when its textures fail', async () => {
  const b = createProductBottle(p, p.variants[0], { transmission: false }, deps({ loadKtx2: async () => { throw new Error('404') } }))
  expect(await b.ready).toBe('model')
  expect([mat(b, 'label').map, '#' + mat(b, 'label').color.getHexString()]).toEqual([null, '#f4eee2'])
})
it('ends on the last variant after quick changes', async () => {
  const b = createProductBottle(p, p.variants[0], { transmission: false }, deps())
  await b.ready
  b.setVariant(p.variants[1]); b.setVariant(p.variants[0]); b.setVariant(p.variants[1])
  await new Promise((r) => setTimeout(r, 0))
  expect(mat(b, 'label').map!.name).toBe('label-color:olive-oil-late-harvest.svg')
  expect('#' + mat(b, 'liquid').color.getHexString()).toBe('#c9a227')
})
it('frees a texture that arrives after dispose', async () => {
  let release!: (t: THREE.Texture) => void
  const late = tex('late'); const spy = vi.spyOn(late, 'dispose')
  const b = createProductBottle(p, p.variants[0], { transmission: false }, deps({ loadKtx2: () => new Promise((r) => (release = r)) }))
  b.dispose(); release(late)
  await new Promise((r) => setTimeout(r, 0))
  expect(spy).toHaveBeenCalled()
})
it('swaps the glass when quality changes', async () => {
  const b = createProductBottle(p, p.variants[0], { transmission: true }, deps())
  await b.ready
  b.setQuality({ transmission: false })
  expect(mat(b, 'glass').transmission).toBe(0)
})
it('applies a variant and a quality chosen before the bottle has loaded', async () => {
  const b = createProductBottle(p, p.variants[0], { transmission: true }, deps())
  b.setVariant(p.variants[1])
  b.setQuality({ transmission: false })
  expect(await b.ready).toBe('model')
  await settle()
  expect('#' + mat(b, 'liquid').color.getHexString()).toBe('#c9a227')
  expect(mat(b, 'label').map!.name).toBe('label-color:olive-oil-late-harvest.svg')
  expect(mat(b, 'glass').transmission).toBe(0)
})
it('does the same on the stand-in', async () => {
  const b = createProductBottle(p, p.variants[0], { transmission: true }, deps({ forceStandin: true }))
  b.setVariant(p.variants[1])
  b.setQuality({ transmission: false })
  expect(await b.ready).toBe('standin')
  expect('#' + mat(b, 'liquid').color.getHexString()).toBe('#c9a227')
  expect(mat(b, 'glass').transmission).toBe(0)
})
it('keeps the stand-in whole, so it can load its own label and change variant', async () => {
  const unhandled = vi.fn()
  process.on('unhandledRejection', unhandled)
  const b = createProductBottle(p, p.variants[0], { transmission: false }, deps({ forceStandin: true }))
  await b.ready
  await settle()
  expect(b.group.children.map((c) => c.name)).toEqual(['standin'])
  expect(mat(b, 'label').map).not.toBeNull()
  b.setVariant(p.variants[1])
  await settle()
  expect('#' + mat(b, 'liquid').color.getHexString()).toBe('#c9a227')
  expect(unhandled).not.toHaveBeenCalled()
  process.off('unhandledRejection', unhandled)
})
it('never frees a texture that is on the label', async () => {
  const b = createProductBottle(p, p.variants[0], { transmission: false }, deps({
    loadKtx2: async (url) => { const t = tex(url); vi.spyOn(t, 'dispose'); return t },
  }))
  await b.ready
  b.setVariant(p.variants[1]); b.setVariant(p.variants[0])
  await settle()
  expect(mat(b, 'label').map!.dispose).not.toHaveBeenCalled()
  expect(mat(b, 'label').metalnessMap!.dispose).not.toHaveBeenCalled()
})
it('frees a model that arrives after dispose, and never shows it', async () => {
  let release!: (g: THREE.Group) => void
  const model = fakeModel()
  const spy = vi.spyOn((model.children[0] as THREE.Mesh).geometry, 'dispose')
  const b = createProductBottle(p, p.variants[0], { transmission: false }, deps({ loadModel: () => new Promise((r) => (release = r)) }))
  b.dispose(); release(model)
  await b.ready
  expect(spy).toHaveBeenCalled()
  expect(b.group.children).toHaveLength(0)
})
```

Also add to `stage.test.ts`: `parseTestMode('?model=standin').model` is `'standin'`, and `parseTestMode('?model=other').model` is undefined. In `statsReadout.test.tsx`, the case from Task 3 gains `source: 'model'` and `labelFormat: 'astc'`, and its expected line now ends with `· model · astc · Apple M3`; this changes a test that this plan itself wrote.

- [ ] **Step 2: Run to verify they fail** — Run: `npx vitest run src/data/assets.test.ts src/stage` — Expected: FAIL, modules not found.
- [ ] **Step 3: Implement** `assets.ts`, `realBottle.ts`, `productBottle.ts`, `assetLoaders.ts`, and the changes to `testMode.ts`, `createStage.ts` and the readout.
- [ ] **Step 4: Run the unit tests** — Run: `npx vitest run && npm run typecheck && npm run lint` — Expected: PASS, including every unit test of plan 1A, unchanged.

- [ ] **Step 5: Change one browser test and add the new ones** (`e2e/inspection.spec.ts`).

The named change: the existing test "survives a missing label" opens `/?model=standin`, not `/`. It aborts the image request for the label's SVG file and expects at least one abort. The real bottle never asks for that file as an image, so on `/` the count would stay at 0 and the test would fail. Nothing else in that test changes. The real bottle's own case is the new test "keeps a plain label when its textures are missing".

The new tests, added at the end. In development a file's address carries a query (`/src/assets/models/bottle-oil-square.glb?no-inline`), and the same file is also asked for once as a module, to give its address. So a pattern such as `**/*.glb` matches nothing, and a loose pattern would also block the module and break the page. `abortFiles` follows the pattern that "survives a missing label" already uses:

```ts
const source = (page: Page) => page.evaluate(() => window.__stage!.stats().source)
/** Aborts the loads of files with this ending, but not the module request that gives their address. Counts the aborts. */
const abortFiles = async (page: Page, ending: 'glb' | 'ktx2') => {
  const count = { aborted: 0 }
  await page.route(new RegExp(`\\.${ending}(\\?|$)`), (route) => {
    if (route.request().resourceType() === 'script') return route.continue()
    count.aborted += 1
    return route.abort()
  })
  return count
}
const sizeMm = (page: Page, name: string) =>
  page.evaluate((n) => {
    window.scene!.updateMatrixWorld(true)
    const lo = [Infinity, Infinity, Infinity]
    const hi = [-Infinity, -Infinity, -Infinity]
    window.scene!.getObjectByName(n)!.traverse((m: any) => {
      if (!m.geometry) return
      m.geometry.computeBoundingBox()
      const box = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)
      box.min.toArray().forEach((v: number, i: number) => (lo[i] = Math.min(lo[i], v)))
      box.max.toArray().forEach((v: number, i: number) => (hi[i] = Math.max(hi[i], v)))
    })
    const mm = (v: number) => Math.round(v * 10000) / 10 + 0
    return { w: mm(hi[0] - lo[0]), h: mm(hi[1] - lo[1]), bottom: mm(lo[1]), top: mm(hi[1]) }
  }, name)
test('shows the real bottle', async ({ page }) => {
  await openStage(page, '')
  expect(await source(page)).toBe('model')
})
test('the real bottle keeps the stand-in sizes', async ({ page }) => {
  await openStage(page, '')
  expect(await sizeMm(page, 'product')).toEqual({ w: 58, h: 275, bottom: 0, top: 275 })
  expect(await sizeMm(page, 'label')).toEqual({ w: 44, h: 118.8, bottom: 29.7, top: 148.5 })
})
test('the parts are not scaled', async ({ page }) => {
  // A scaled glass mesh would lose its thickness: three.js multiplies thickness by the mesh's scale.
  await openStage(page, '')
  const scales = await page.evaluate(() =>
    ['glass', 'liquid', 'label', 'cap'].map((n) => {
      const m = window.scene!.getObjectByName(n)!
      window.scene!.updateMatrixWorld(true)
      // The length of each column of the world matrix is the scale along that axis.
      const e = m.matrixWorld.elements
      return [0, 4, 8].map((i) => Math.round(Math.hypot(e[i], e[i + 1], e[i + 2]) * 1000) / 1000)
    }),
  )
  expect(scales).toEqual([[1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1]])
})
test('falls back to the stand-in when the model is missing', async ({ page }) => {
  const errors: Error[] = []
  page.on('pageerror', (e) => errors.push(e))
  const files = await abortFiles(page, 'glb')
  await openStage(page, '')
  expect(files.aborted).toBeGreaterThan(0)
  expect(await source(page)).toBe('standin')
  await page.getByRole('button', { name: 'Add to cart' }).click()
  await expect(page.getByRole('button', { name: 'Cart, 1 item' })).toBeVisible()
  expect(errors).toEqual([])
})
test('keeps a plain label when its textures are missing', async ({ page }) => {
  const errors: Error[] = []
  page.on('pageerror', (e) => errors.push(e))
  const files = await abortFiles(page, 'ktx2')
  await openStage(page, '')
  expect(files.aborted).toBeGreaterThan(0)
  expect(await source(page)).toBe('model')
  expect(await page.evaluate(() => (window.scene!.getObjectByName('label') as any).material.map)).toBeNull()
  expect(errors).toEqual([])
})
test('the label texture stays compressed on the GPU', async ({ page }) => {
  await openStage(page, '')
  const s = await page.evaluate(() => window.__stage!.stats())
  expect(s.labelFormat).not.toBe('')
  expect(s.labelFormat).not.toBe('rgba')
})
test('the stand-in can be asked for', async ({ page }) => {
  await openStage(page, 'model=standin')
  expect(await source(page)).toBe('standin')
})
test('a variant change on the real bottle swaps the label texture', async ({ page }) => {
  await openStage(page, '')
  const name = () => page.evaluate(() => (window.scene!.getObjectByName('label') as any).material.map.name as string)
  expect(await name()).toContain('early-harvest')
  await page.getByRole('radio', { name: 'Late Harvest' }).click()
  await expect.poll(name).toContain('late-harvest')
})
```

Use the cart badge's real accessible name from the existing tests in this file.

- [ ] **Step 6: Run the browser tests** — Run: `npm run test:e2e` — Expected: the new tests pass, and **every existing test passes**; the only existing test that was changed is "survives a missing label" (Step 5). That includes "stays inside the render budgets", "no face of the bottle is blown out to white", "the label is filtered for sharp angles", the closer-view tests and "keeps a playable frame rate". If an existing test fails on the real bottle, do not touch the test: report which one and by how much. A blown-out face or a slow frame is work for Task 9. Then check the decoder in the build: run `npm run build` and `find dist -name 'basis_transcoder*'` — Expected: both the `.js` and the `.wasm` file are in `dist/`.

- [ ] **Step 7: Move the stand-in's regression screenshots** (lead session). In `e2e/visual.spec.ts`, all five existing views add `model=standin` to their URL options, and the three views named `inspection-side`, `inspection-back` and `inspection-closer` become `inspection-standin-side`, `inspection-standin-back` and `inspection-standin-closer`. Rename their six baseline files with `git mv`. Run: `npx playwright test e2e/visual.spec.ts --grep @visual` — Expected: ten pictures match, pixel for pixel, because the stand-in path did not change. No `--update-snapshots`. The real bottle gets its own baselines in Task 13, after the owner approves the look.

- [ ] **Step 8: Check the budgets** — Run: `npm run build && npm run budgets` — Expected: exit code 0. Write the new JavaScript and build sizes, the draw calls, the triangles and `renderMs` beside the "Known state" numbers in the review notes (read the test notes with `--reporter=json` and the `jq` filter of Task 1 Step 4).

- [ ] **Step 9: Add the notices.** In `THIRD_PARTY_NOTICES.md`, under "Packages the store is built with", name the parts of `three` that now ship to visitors and have their own licence: the Basis Universal texture decoder, the Meshopt decoder and the Zstandard decoder. Take each licence name from the file's own header or the README beside it in `node_modules/three/examples/jsm/libs/`.

- [ ] **Step 10: Commit**

```bash
git add src/data/assets.ts src/data/assets.test.ts src/stage/assetLoaders.ts src/stage/realBottle.ts src/stage/realBottle.test.ts src/stage/productBottle.ts src/stage/productBottle.test.ts src/test/fakeModel.ts src/stage/createStage.ts src/stage/testMode.ts src/stage/stage.test.ts src/ui/formatStats.ts src/ui/statsReadout.test.tsx e2e/inspection.spec.ts e2e/visual.spec.ts e2e/baselines THIRD_PARTY_NOTICES.md docs/plans/2026-12-24-real-bottle-review-notes.md
git commit -m "feat: show the real bottle on the inspection stage"
```

---

### Task 9: The look pass

The builder brings the bottle to the rubric. The builder does not judge it: that is Task 11.

From this task until Task 13, the `@visual` comparison is **expected to fail** on the stand-in pictures: the stand-in shares `materials.ts`, `studio.ts`, the exposure and the tone mapper with the real bottle, so it changes with every look change. It is not a gate in Tasks 9 to 12, and nobody updates it. Task 13 re-makes all twenty baselines in one step, after the owner has seen them.

**Files:**
- Create: `e2e/look.spec.ts`
- Modify: `playwright.config.ts`, and, as the look needs: `src/stage/materials.ts`, `src/stage/studio.ts`, `src/stage/createStage.ts` (only the exposure values and the contact shadow's size), `src/stage/realBottle.ts` (the grain's repeat and strength), `tools/assets/blender/*.py` (then rebuild the model)

**Interfaces:**
- Produces: `npx playwright test e2e/look.spec.ts --grep @look` saves the rubric's ten views as `test-results/look/<view>.png`. Like `@visual`, the `@look` tests run only when the command line names the tag: in `playwright.config.ts`, each of the two tags is left out unless it is asked for.

What may change, and what may not:

| May change | May not change |
| --- | --- |
| Glass: tint, `attenuationColor`, `attenuationDistance`, `roughness`, `thickness`; the plain glass's colour, only if the phone view needs it. Its `opacity` stays 0.3 | The sizes and names in Task 6's model test |
| Cap: `anisotropy` (start at 0.6, around the cap), fine roughness | Cap `metalness` 1 and `roughness` 0.35 (pinned by a 1A test and the brand bible) |
| Label: grain strength and repeat | The artwork (approved at G1) |
| Studio: panel sizes, places and strengths; the two direct lights; exposure. The rim was lowered from × 8 to × 2 because of the stand-in's flat faces: try it higher on the rounded shoulders | The warm key upper left, the cool rim behind, the low fill (lighting.md) |
| Contact shadow size (ruling R8 said to look again with the real bottle) | Layout, framing shares, interactions, sounds |
| The shape's fine points inside the table of Task 6: the shoulder curve, the ring, the grooves | Any budget |

- [ ] **Step 1: Write `e2e/look.spec.ts`** and the config change. It only saves pictures; it compares nothing.
- [ ] **Step 2: Capture** — Run: `npx playwright test e2e/look.spec.ts --grep @look` — Expected: ten pictures.
- [ ] **Step 3: Compare with the rubric and adjust.** Work through criteria 1 to 9 of `docs/quality-rubric.md`, one change at a time, capturing again after each. Keep a short list in the review notes: what was changed, from what value to what value, and why. Start with the leftovers from plan 1A: the pale band on a side face near 160° and 340°, and the faint front rim.
- [ ] **Step 4: After every change, run the tests that guard the look** — Run: `npx vitest run src/stage && npx playwright test -g "blown out|render budgets|playable frame rate|cost of one frame|keeps the stand-in sizes"` — Expected: all pass. If the model was rebuilt, also run `npx vitest run tools/assets && npm run budgets`.
- [ ] **Step 5: Stop when the builder believes every criterion would score 7 or more,** or after one working session, whichever comes first. Do not chase the last point here; the critic and the owner come next.
- [ ] **Step 6: Commit**

```bash
git add e2e/look.spec.ts playwright.config.ts src/stage/materials.ts src/stage/studio.ts src/stage/createStage.ts src/stage/realBottle.ts docs/plans/2026-12-24-real-bottle-review-notes.md
git commit -m "feat: tune the materials and the light for the real bottle"
```

Add `tools/assets/blender`, `src/assets/models`, `src/assets/manifest.json` and `docs/assets-report.md` to the commit if the model was rebuilt.

---

### Task 10: The tone mapper and the glass tint

Decided on 2026-12-20: the tone mapper is chosen from side-by-side screenshots of the real bottle. Neutral has been the provisional default since the refinement pass; `?tone=agx` shows AgX.

**Files:**
- Modify: `e2e/look.spec.ts` (the tone pairs), `src/stage/createStage.ts` (`EXPOSURE`), `src/stage/testMode.ts` and `src/stage/stage.test.ts` (only if the owner chooses AgX), `src/stage/materials.ts` (the tint), `docs/decisions.md`, `docs/scene/lighting.md`, `docs/research/2026-12-20-aaa-web-game-quality.md` (mark decision 4 as made)

- [ ] **Step 1: Make the comparison fair.** The two tone mappers need different exposure for the same paper white. Measure the brightness of a patch of plain label paper in `front-early` under each (read the pixels the way `blownFraction` in `e2e/helpers.ts` does), and adjust `EXPOSURE.agx` until the two are within 2% of each other. `EXPOSURE.neutral` is not changed in this step.
- [ ] **Step 2: Capture the pairs.** Extend `e2e/look.spec.ts`: for `tone=neutral` and `tone=agx`, save `front-early`, `front-late`, `closer` and `front-early-phone` to `test-results/look/tone/<tone>-<view>.png`.
- [ ] **Step 3: Measure the brand colours.** For each tone mapper, read the average colour of three patches in `closer`: plain paper, the olive band, and the oil at the shoulder in `front-early`. Put them in a table in the review notes beside the brand bible's values (Parchment `#F4EEE2`, Olive `#5B6B2F`) and the catalog's oil colour (`#8FA02A`). The light changes these colours, so the table is evidence, not a pass rule.
- [ ] **Step 4: Gate G4, first part — the owner chooses the tone mapper.** Show the four pairs side by side and the table. Say plainly what each does: Neutral keeps brand colours true; AgX looks more like film and shifts strong colours.
- [ ] **Step 5: Apply the choice.** If Neutral: nothing changes in the code. If AgX: the default in `parseTestMode` becomes `'agx'`, and the one assertion in `stage.test.ts` about the default tone changes with it; this is a named test change. Either way, `?tone=` stays for comparison.
- [ ] **Step 6: Capture three glass tints** under the chosen tone mapper, by changing the constants for each capture and not shipping an option: light (`attenuationDistance` 0.09), medium (the value after Task 9) and dark (`attenuationColor` `#2A3F1F`, `attenuationDistance` 0.025). Save `front-early` and `front-late` for each to `test-results/look/tint/`. The catalog says "dark green tinted glass", and it also says the two variants differ by the colour of their oil: a darker glass hides that difference.
- [ ] **Step 7: Gate G4, second part — the owner chooses the tint.** Set the constants to the choice.
- [ ] **Step 8: Record it.** `docs/decisions.md` gets two rows on top: the tone mapper (it replaces "provisional" in the rows of 2026-12-20) and the glass tint, each with the reason the owner gave. `docs/scene/lighting.md`: the tone mapping row and the glass row say the chosen values.
- [ ] **Step 9: Run the checks** — Run: `npx vitest run && npm run test:e2e` — Expected: all pass. The `@visual` comparison is not part of this run and is still expected to fail on the stand-in pictures (see Task 9); the tone mapper and the tint change them too.
- [ ] **Step 10: Commit**

```bash
git add e2e/look.spec.ts src/stage/createStage.ts src/stage/testMode.ts src/stage/stage.test.ts src/stage/materials.ts docs/decisions.md docs/scene/lighting.md docs/research/2026-12-20-aaa-web-game-quality.md docs/plans/2026-12-24-real-bottle-review-notes.md
git commit -m "feat: set the tone mapper and the glass tint the owner chose"
```

---

### Task 11: The independent look review

The research found that an agent praises its own work. So the judge is the `look-critic` agent, which did not build the scene and changes nothing.

**Files:**
- Modify: `docs/plans/2026-12-24-real-bottle-review-notes.md`, and whatever a fix round changes (the same files as Task 9)

- [ ] **Step 1: Capture a fresh set** — Run: `npx playwright test e2e/look.spec.ts --grep @look` — Expected: the ten views in `test-results/look/`.
- [ ] **Step 2: Dispatch the `look-critic` agent.** Give it only: the folder of pictures, `docs/quality-rubric.md`, and the instruction to follow the rubric's report format. Do not give it the builder's notes, the list of changes or any opinion about the result. It must be a fresh agent each round.
- [ ] **Step 3: Save the report** in the review notes, whole, under "Look review, round N".
- [ ] **Step 4: If the pass rule is met,** go to Task 12.
- [ ] **Step 5: If it is not met,** turn every criterion under 7 and every blocker into one fix. Make the fixes with the steps of Task 9 (change, capture, guard tests; the `@visual` comparison stays out of it, as Task 9 says), commit them as `fix: <what changed> after look review round N`, and go back to Step 1.
- [ ] **Step 6: After three rounds without a pass, stop.** Bring the owner the three reports, what was tried, and what is still open. The owner decides whether to go on, to accept, or to change the rubric. An agent does not lower the bar.

---

### Task 12: The real-phone check

A browser test with a phone-sized window is not a phone. The owner holds an iPhone and an Android phone; an agent cannot see them.

The `@visual` comparison is still expected to fail here (see Task 9). The gate of this task is the phones.

**Files:**
- Modify: `docs/plans/2026-12-24-real-bottle-review-notes.md`

- [ ] **Step 1: Serve the built site on the Wi-Fi** (not the development server: the phones must load what visitors will load).

```bash
npm run build
```

```bash
npm run preview -- --host --port 4173
```

Expected: Vite prints a "Network" address such as `http://192.168.1.20:4173/`. The Mac and both phones must be on the same Wi-Fi. Stop the server with Ctrl-C when the check is over; while it runs, anyone on this Wi-Fi can open the page.

- [ ] **Step 2: The owner opens `<address>?stats=1` four times:** in Safari on the iPhone, in Chrome on the Android phone, and inside Instagram on each phone. For Instagram, send the link to yourself or to someone you trust in a message, and tap it there, so that it opens in Instagram's own browser. If the iPhone asks whether Instagram may find devices on the local network, allow it for this check.

- [ ] **Step 3: If Instagram does not open the local address** (it shows nothing, or opens another browser), stop. Tell the owner what happened and ask about a temporary public link (the free `cloudflared` tool; one Homebrew install; the build is public at a random address while the command runs). Install nothing before the answer.

- [ ] **Step 4: For each of the four, the owner reports** (the lead writes it into a table in the review notes):

| What | How to check |
| --- | --- |
| Phone model, system version, browser | — |
| Seconds until the bottle appears | Count from tapping the link |
| The stats line | Read it from the bottom left: frame time, render time, quality level, `model` or `standin`, texture format, GPU name |
| Does it look like glass with oil in it? | Compare with the latest desktop pictures on the Mac (`test-results/look/`). Nothing is approved yet; that is Task 13 |
| Turning | A sideways swipe turns the bottle; it feels held, not loose |
| Scrolling | A swipe up that starts on the bottle scrolls the page |
| Closer view | "Look closer" and a double tap both work; the label is sharp (the smallest print is known to be too small on a phone: ruling Q8) |
| Variant change | The bottle turns once and comes back with the other oil and band |
| Add to cart | The bottle flies to the badge; the count goes up |
| Sound | Silent before the first tap; glass sounds after it; mute works |
| Two minutes of use | Turn, zoom and switch for two minutes. The page must not reload or go blank |
| Landscape | Turn the phone on its side and back: the layout follows |
| iPhone only: Low Power Mode | Switch it on and note the new stats line |

- [ ] **Step 5: The pass rule.** On all four: the stats say `model`; the frame time is at or under 33 ms (or the display itself is capped, as in Low Power Mode); nothing reloads in two minutes; turning, the closer view, the variant change and add to cart work; the label is readable in the closer view except for its smallest print.

- [ ] **Step 6: Gate G5.** If a phone fails, the lead and the owner decide the fix together. A look or speed fix goes back through Task 9's steps, then Task 11 if the look changed, then this task again on the phone that failed. A fault that plan 1A already listed as "left for later" is noted, not fixed here, unless the owner says otherwise.

- [ ] **Step 7: Commit the results**

```bash
git add docs/plans/2026-12-24-real-bottle-review-notes.md
git commit -m "docs: record the real-phone check of the real bottle"
```

---

### Task 13: The owner's approval, targets and baselines

**Files:**
- Create (lead session, only after gate G6): `docs/targets/inspection-hero-desktop.png`, `docs/targets/inspection-hero-phone.png`, `docs/targets/inspection-hero-late-desktop.png`, `docs/targets/inspection-side-desktop.png`, `docs/targets/inspection-closer-desktop.png`, and the ten new files `e2e/baselines/inspection-real-*-{desktop,phone}.png`
- Replace (lead session, only after gate G6): the ten stand-in files `e2e/baselines/inspection-standin-*-{desktop,phone}.png`, which Tasks 9 and 10 made out of date
- Modify: `e2e/visual.spec.ts`, `docs/targets/README.md` (lead), `CHANGELOG.md`

**Interfaces:**
- Produces: five new regression views in `e2e/visual.spec.ts`, all titled `inspection real, <view> @visual`: `inspection-real-early-harvest` (`variant=early-harvest`), `inspection-real-late-harvest`, `inspection-real-side` (`yaw=90`), `inspection-real-back` (`yaw=180`), `inspection-real-closer` (`zoom=1`).

- [ ] **Step 1: Run everything on a quiet Mac** — Run: `npm run format:check && npm run lint && npm run typecheck && npm run test && npm run test:e2e && npm run build && npm run budgets` — Expected: all pass.
- [ ] **Step 2: Capture the final set** — Run: `npx playwright test e2e/look.spec.ts --grep @look`.
- [ ] **Step 3: Gate G6 — the owner approves the final look.** Show the ten views, the last critic report, the phone table and the asset report. Ask for a clear yes or a list of changes. A list of changes goes back to Task 9. Only the owner's own words count as approval.
- [ ] **Step 4: Save the targets** (after the yes). Copy from `test-results/look/`: `front-early.png` to `docs/targets/inspection-hero-desktop.png`, `front-early-phone.png` to `inspection-hero-phone.png`, `front-late.png` to `inspection-hero-late-desktop.png`, `side.png` to `inspection-side-desktop.png`, `closer.png` to `inspection-closer-desktop.png`. In `docs/targets/README.md`: the hero row's status becomes "Approved <date>", with its file name and URL options; add a row for each other target with viewport and URL options; rewrite the baselines table for the new names (five stand-in views, five real views).
- [ ] **Step 5: Add the real bottle's regression views** to `e2e/visual.spec.ts`, as under Interfaces. Run: `npx playwright test e2e/visual.spec.ts --grep @visual` — Expected: FAIL, for two different reasons. The ten real views have no baseline yet. Playwright writes a missing baseline while it fails the test, so these ten files already appear in `e2e/baselines/` now; that is harmless, because nothing is committed before Step 7, the owner sees these ten pictures in Step 6, and Step 7 writes them again. The stand-in views differ from their baselines wherever Tasks 9 and 10 changed the light, the glass or the tone mapper, which the stand-in shares.
- [ ] **Step 6: Gate G6, second part — the owner sees the new baselines and the changed stand-in.** The ten regression views of the real bottle are not all among the ten look views of Step 3 (for example the phone views of `side` and `back`), so show the owner the ten new pictures in `e2e/baselines/` as well. The stand-in is what a visitor gets when the model cannot load. Show the owner the changed "actual" stand-in pictures from `test-results/` beside their old baselines. Ask for a yes to both sets. If the owner wants the fallback to look different, that is a change to make and show again before going on.
- [ ] **Step 7: Make all twenty baselines in one step** (only after the two yeses) — Run: `npx playwright test e2e/visual.spec.ts --grep @visual --update-snapshots`, then `npx playwright test e2e/visual.spec.ts --grep @visual` — Expected: twenty pictures match (ten stand-in, ten real). Run `git status --short e2e/baselines` — Expected: the ten new files and the changed stand-in files, and no other.
- [ ] **Step 8: Add the changelog lines.** Under "Unreleased" in `CHANGELOG.md`: "Changed": the inspection stage shows the real bottle (a Blender model with compressed textures), with the stand-in as the fallback; the tone mapper and the glass tint are the owner's choice. "Added": brass foil and paper grain on the label.
- [ ] **Step 9: Commit**

```bash
git add docs/targets e2e/baselines e2e/visual.spec.ts CHANGELOG.md
git commit -m "test: save the approved targets and baselines of the real bottle"
```

- [ ] **Step 10: Open pull request 5** as [workflow.md](../workflow.md) describes: check the title and the description with the guard, ask the owner before the push, post the agent review as a comment, and leave the merge to the owner.

---

### Task 14: Documents and release

**Files:**
- Modify: `docs/decisions.md`, `docs/scene/lighting.md`, `docs/prerequisites.md`, `docs/README.md`, `docs/plans/2026-12-24-real-bottle.md` (status line and an "As built" section), `docs/plans/2026-12-06-inspection-stage.md` (one line under "Out of Scope": plan 1B is done), `.claude/agents/look-critic.md` (lead, if anything is left), `CHANGELOG.md`, `package.json` and `package-lock.json` (version)

- [ ] **Step 1: Bring the documents up to date.**
  - `docs/decisions.md`, newest first: the bottle's shape and the label rules (from "Choices made with the owner"); materials stay in code and the model holds shapes only; built assets are committed with a hash list; the stand-in is the fallback; the asset limits; Phase 1 is complete.
  - `docs/scene/lighting.md`: the inspection table says what the rig is now, and the note about the pale band on the stand-in is removed or replaced by what is true for the real bottle.
  - `docs/prerequisites.md`: the glTF Transform row shows the installed version; the summary table agrees.
  - `docs/README.md`: this plan's row says "done"; the Phase 1A row no longer says "awaiting review and merge".
  - This plan: the status line, and an "As built: differences from this plan" section, as the refinement plan has.
  - Review notes: a "Left for later" list.
- [ ] **Step 2: Changelog and version.** Work on the branch `chore/release-0.2.0`, as "How to release" in [workflow.md](../workflow.md) says. Check that "Unreleased" in `CHANGELOG.md` holds the lines that pull requests 2 to 5 added: the stats readout, the final labels and their textures, the model and the asset report, the real bottle on the stage. Add any that is missing. Run `npm version 0.2.0 --no-git-tag-version`. Move the entries under a heading with the version and the date, and leave a new, empty "Unreleased" on top.
- [ ] **Step 3: Run all checks one last time** — Run: `npm run format:check && npm run lint && npm run typecheck && npm run test && npm run test:e2e && npx playwright test e2e/visual.spec.ts --grep @visual && npm run build && npm run budgets && npm run guard` — Expected: all pass.
- [ ] **Step 4: Commit**

```bash
git add docs/decisions.md docs/scene/lighting.md docs/prerequisites.md docs/README.md docs/plans/2026-12-24-real-bottle.md docs/plans/2026-12-06-inspection-stage.md docs/plans/2026-12-24-real-bottle-review-notes.md CHANGELOG.md package.json package-lock.json
git commit -m "chore: release 0.2.0"
```

Add `.claude/agents/look-critic.md` to the commit if the lead changed it in Step 1.

- [ ] **Step 5: Open pull request 6** with the title `chore: release 0.2.0`, in the usual way. After the owner has merged it, and with the owner's go-ahead for each: update the local `main`, make and push the tag `v0.2.0`, and make the GitHub release from the changelog section (steps 6 to 8 of "How to release"). Check the release notes with the guard before they are posted.

---

## Out of Scope

- **Other products and their shapes.** The pipeline is built so that the next bottle is a new Python file and new masters; the other nine products come in Phase 4.
- **A loading animation.** Roadmap Phase 5.
- **A back label, an embossed monogram on the cap, embossed lettering in the glass, fingerprints on the glass.** Each is a possible later improvement. None is added unless the look review or the owner asks for it.
- **A Cycles render of the bottle as a reference picture.** Possible later with the same model.
- **Pinch zoom** for the label's smallest print on phones (ruling Q8).
- **Checking the catalog's sizes against a real bottle.** `sizes_verified` stays `false` until someone measures one.
- **The favicon's "SH" as shapes.** The font route of Task 4 makes it easy; it is a separate small change.
- **Hosting.** Still open (decision 12b of the research). The phone check does not need it.
- **The other leftovers of plan 1A** in [the review notes](2026-12-20-phase-1a-review-notes.md), except the frame-cost measurement, which Task 3 does.
- **Recorded sounds, the variant ring, product story beats, the store itself, checkout.** Later plans.

# Project Docs

A first-person 3D luxury gourmet market in the browser. It is a showcase store: it does not sell real products or take payments. It is built and run to production standards, and it goes to production step by step. The store is "Safrelle Hall — Fine Provisions".

Agents: read this page first, then the doc for the area you are working on. Treat the values in these docs (colours, sizes, positions) as the source of truth, and check your work against the images in `references/` and `targets/`.

| Doc | What it holds |
| --- | --- |
| [decisions.md](decisions.md) | Every decision so far and why, newest first |
| [workflow.md](workflow.md) | How a change reaches `main` and becomes a release: branches, checks, review, guards, agents, emergencies |
| [tooling.md](tooling.md) | The free tools used, and the ones ruled out |
| [brand/brand-bible.md](brand/brand-bible.md) | Name, palette, fonts, logo, label system, interior language |
| [references/README.md](references/README.md) | Visual references and what to take from each |
| [products/README.md](products/README.md) | How products are modelled; catalog fields and shape templates |
| [products/catalog.json](products/catalog.json) | All products, sizes, materials, variants, prices |
| [scene/store-layout.md](scene/store-layout.md) | Floor plan, zones, coordinates, human-scale numbers |
| [scene/lighting.md](scene/lighting.md) | Store and inspection-stage lighting, material settings |
| [targets/README.md](targets/README.md) | Screenshots each milestone must match |
| [quality-rubric.md](quality-rubric.md) | How screenshots of the olive oil bottle are scored: the views, the criteria, the blockers, the pass rule and the report |
| [budgets.json](budgets.json) | The limits the budget checks enforce: draw calls, triangles, frame time, download size, and the size of the built assets |
| [assets-report.md](assets-report.md) | Size and triangle report of each built model and texture, against the limits. Written by the asset build |
| [../tools/assets/](../tools/assets/) | The asset build: label files, textures, the bottle model, the manifest of their sources and the report. How to run it is in [products/README.md](products/README.md#how-assets-are-built) |
| [research/immersive-web-patterns.md](research/immersive-web-patterns.md) | Study of five immersive websites and what to borrow |
| [research/2026-12-20-aaa-web-game-quality.md](research/2026-12-20-aaa-web-game-quality.md) | What AAA games do and what a browser can do, engine comparison, performance budgets, virality examples, and the recommended engine, roadmap and open decisions |
| [research/2026-12-20-agentic-development-workflow.md](research/2026-12-20-agentic-development-workflow.md) | How agents should build this: practices, the agent team and its review gates, where swarming helps, which plugins to use |
| [prerequisites.md](prerequisites.md) | Checklist of software, packages, MCP servers and settings, with what is installed on this Mac and the install command for what is missing |
| [plans/2026-12-06-inspection-stage.md](plans/2026-12-06-inspection-stage.md) | Phase 1A plan: the inspection stage with a stand-in bottle (implemented, awaiting review and merge) |
| [plans/2026-12-20-phase-1a-review-notes.md](plans/2026-12-20-phase-1a-review-notes.md) | What was ruled on during the Phase 1A build, what the owner still has to check, and what is left for later |
| [plans/2026-12-20-inspection-stage-refinements.md](plans/2026-12-20-inspection-stage-refinements.md) | Second pass on the inspection stage: colour, label sharpness, layout, a closer view, drag hints, add-to-cart flight, a cart view, phone fit (not started) |
| [plans/2026-12-23-production-workflow.md](plans/2026-12-23-production-workflow.md) | The production workflow: protected `main`, checks on every pull request, review, local guards, agent rules and releases (done) |
| [plans/2026-12-24-real-bottle.md](plans/2026-12-24-real-bottle.md) | Phase 1B plan: the real bottle. A Blender model, real label artwork, the asset pipeline, the tone-mapper choice, the look review, the real-phone check and the owner's approval (not started) |
| [plans/2026-12-24-real-bottle-review-notes.md](plans/2026-12-24-real-bottle-review-notes.md) | Notes from the Phase 1B build: the numbers from Task 1, rulings made during the build, the critic's reports and the phone results |

Folders still to fill: `brand/assets/labels/` (the two olive oil labels are final; labels for the other nine products are still to draw), `references/moodboard/` (your own store photos), `targets/` (approved screenshots).

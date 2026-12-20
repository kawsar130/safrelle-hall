# Decisions

Newest first. Each decision holds until a later row replaces it.

| Date | Decision | Why |
| --- | --- | --- |
| 2026-12-20 | Phase 1 is two plans. **1A** ([plan](plans/2026-12-06-inspection-stage.md)) builds the inspection stage with a stand-in bottle and ends with provisional screenshots. **1B** (to be written once Blender and the asset tools are installed) adds the Blender bottle, real label finishes, the asset pipeline, the tone-mapper choice and the owner's approval of the targets | The realism bar is not approved on a stand-in, and the work that needs no Blender is not held up. Owner approved the revised plan |
| 2026-12-20 | The 3D scene is written in **plain three.js** with our own game loop. React is used only for the HTML interface (product panel, cart, settings). One Zustand store is shared by both. Replaces React Three Fiber and drei in [tooling.md](tooling.md) | The parallax-threejs plugin does not support React Three Fiber; the React wrappers add packages that version on their own; a later move to WebGPU is one migration, not two. See [research](research/2026-12-20-aaa-web-game-quality.md) |
| 2026-12-20 | Engine and target: three.js in the browser, on `WebGLRenderer`. WebGPU is a later upgrade. Pin `three` to 0.187.x and keep custom GLSL close to zero | three.js still calls its WebGPU renderer "experimental"; WebGL 2 reaches every phone; `postprocessing` accepts three.js below 0.188 only |
| 2026-12-20 | Phase order: (1) inspection stage, amended; (2) grey-box playable loop; (3) one corner of the store at final quality; then production, polish and launch | Proves the realism bar, then the feel, then the pipeline, before content is scaled. Keeps the 2026-12-06 decision to build the inspection stage first |
| 2026-12-20 | "GTA VI-like" means game-quality feel in one room at 60 fps: baked light, real glass and brass, sound on every action, weighty object handling. It does not mean an open world. The GTA comparison is not used in public | An open world, characters and real-time ray tracing are out of reach; one baked room can match a single interior frame and run faster |
| 2026-12-20 | Tools to install before implementation: Blender, Inkscape, Krita or GIMP, KTX-Software, resvg; default Node switched to 24. Not yet installed; each install still waits for the owner's go-ahead | See [prerequisites.md](prerequisites.md) |
| 2026-12-20 | Agent team: one lead session, two writers on separate files (code implementer, technical artist), read-only reviewers, hooks as machine gates, the owner as director. No swarm of writers | Teams that tried parallel writers report it fails; one writer per area with independent checks is what works. See [workflow research](research/2026-12-20-agentic-development-workflow.md) |
| 2026-12-20 | Agents run an approved plan task by task. They stop for the owner at three points: plan approval, any change in looks, and the merge | A change in looks is never accepted by an agent |
| 2026-12-20 | Start with three agents (implementer, task reviewer, look critic) and three hooks (format on edit; type check and tests before stopping; protected files). Add more only when a real failure shows the need | Start minimal; every extra role costs tokens and attention |
| 2026-12-20 | Process plugin: superpowers, with plans saved in `docs/plans/`. Visual-check plugin: parallax-threejs | They supply the plan-task-review flow and the screenshot evidence loop |
| 2026-12-20 | Tone mapper is chosen from side-by-side screenshots in Phase 1 (AgX against Khronos PBR Neutral), not by default | Neutral keeps brand colours true; AgX looks more cinematic but shifts saturated colours such as Saffron |
| 2026-12-20 | Agents control Blender through scripts run in background mode first. The MCP for Blender server (formerly blender-mcp) is optional, for look development only, with telemetry off, safe mode on, and only Poly Haven ticked | Scripts repeat exactly; the server runs any Python in Blender and includes paid generators |
| 2026-12-20 | At most two agent sessions write at the same time, each in its own git worktree | The Mac has 8 GB of memory; more writers also means more conflicts |
| 2026-12-20 | A private GitHub repository will be the backup remote. Not created yet | Backup, and it enables more review tools. The studio reel frames stay private |
| 2026-12-20 | Phones: tap-to-move is the default on touch screens; free walking is optional | First-person control is hard for casual visitors on a phone |
| 2026-12-20 | Audio comes from CC0 files on Freesound and the owner's own recordings in real shops, shipped as AAC `.m4a` | Free and licence-clean; AAC plays in every browser |
| 2026-12-20 | Free tools are allowed even when they are not open source. GSAP stays | Owner's clarification of the 2026-12-06 "free tools only" rule |
| 2026-12-06 | Brand name **Saffron Hall — Fine Provisions**, monogram SH, credit line "A concept store"; replaces the earlier working name "Ambry" | Says luxury food at once; "Hall" fits a walk-in food hall. A concert venue shares the name, so always pair it with "Fine Provisions"; check trademarks before launch |
| 2026-12-06 | Saffron is the brand's signature accent colour and a product (`saffron-threads`) shown in a glass case on the checkout counter | Ties the name to something the player can see and hold |
| 2026-12-06 | Hero product for the inspection stage: `olive-oil-koroneiki` | Glass, liquid, label foil and two clear variants in one product |
| 2026-12-06 | No 3D scanning of real objects | Owner's choice; models come from Blender templates, hand modelling, or TRELLIS.2 for odd shapes |
| 2026-12-06 | Free tools only, open source where possible; no subscriptions | Owner's choice; see [tooling.md](tooling.md) |
| 2026-12-06 | Fictional brand designed for this project | Avoids trademark and copyright risk of real brands; shows original branding work |
| 2026-12-06 | Store type: luxury gourmet market | Fits the cart-to-checkout super-shop idea; packaged goods are cheap to make in 3D from 2D label art |
| 2026-12-06 | Build the product inspection stage first | It proves the realism bar and the 2D-to-3D workflow before the store is built |
| 2026-12-06 | Game-style inspect mode (product floats in front of the camera), no first-person hands for now | Realistic hands need a grip pose per product and look wrong unless very good |
| 2026-12-06 | All documents stay in this repo as Markdown; nothing published to Artifacts or Claude Docs | Owner's rule for all projects |
| 2026-12-06 | Project goal: a highly realistic, immersive portfolio piece | Owner's goal |

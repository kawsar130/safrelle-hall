# Game-Quality Visuals, Feel and Reach on a Zero Budget

As of 2026-12-20. Research for Safrelle Hall. Covers what AAA games do and what a browser can do, an honest engine comparison, performance budgets, real examples of web 3D and 3D commerce and why they spread, and recommendations.

## How to read this document

- Every linked source was opened during this research on 2026-12-20. Nothing is cited from memory.
- **Unverified** means the claim was seen only in a search-result summary, or the page refused to open. Treat it as a lead, not a fact.
- **Inference** means it is my conclusion from the sources, not something a source states.
- GitHub release pages show day and month but not the year. Where a release date says "2026 inferred", the year comes from surrounding evidence.
- Digital Foundry and Eurogamer pages could not be opened, so every Digital Foundry finding here is second-hand.

## Short answer

1. **Stay in the browser, stay on three.js.** Ship on the stable WebGL 2 renderer first. Treat WebGPU as a later upgrade, not the starting point.
2. **"GTA VI-like" cannot mean an open world.** It can mean game-quality presence in one room: path-traced baked light, real glass and metal, weighty object handling, sound on every action, and a steady 60 frames per second. GTA VI itself runs at 30.
3. **What astonishes people in a small room is craft, not engine features.** In order: baked lighting quality, hero-product materials in the inspect view, foley and room reverb, a satisfying pick-up and drop into the trolley, fast first load.
4. **Nobody has documented a first-person shop among the award winners.** That slot is open. Brand "virtual stores" mostly failed because there was nothing fun to do in them. Shop-simulator games prove people enjoy the shopping loop when it is tactile.
5. **Reach comes from a short clip, a share object and distribution**, not from the build. Plan a branded receipt image, a photo mode and process clips from the start.

---

## Part 1 — Game-quality visuals and feel

### 1.1 What "GTA VI" really is

GTA VI was released on 19 November 2026 for PlayStation 5 and Xbox Series X/S. There is no PC version yet ([Wikipedia](https://en.wikipedia.org/wiki/Grand_Theft_Auto_VI)).

| Fact | Value | Source |
| --- | --- | --- |
| Work began | 2014, pre-production 2015 | [Wikipedia](https://en.wikipedia.org/wiki/Grand_Theft_Auto_VI) |
| Budget | Industry estimates above US$1 billion; Rockstar has not confirmed | [Wikipedia](https://en.wikipedia.org/wiki/Grand_Theft_Auto_VI) |
| Animations | More than 600,000 unique NPC animations | [Wikipedia](https://en.wikipedia.org/wiki/Grand_Theft_Auto_VI) |
| Frame rate | 30 fps on every console at launch | [Wikipedia](https://en.wikipedia.org/wiki/Grand_Theft_Auto_VI) |
| Lighting | Ray-traced global illumination and reflections on every console (second-hand report of Digital Foundry) | [KitGuru, 2026-11-18](https://www.kitguru.net/gaming/matthew-wilson/gta-6-includes-advanced-ray-tracing-even-on-base-consoles/) |
| Red Dead Redemption 2, for scale | About 1,600 developers (about 2,000 people in total), about 8 years, 1,200 actors, 2,200 days of motion capture, an estimated US$370–540 million with marketing | [Wikipedia](https://en.wikipedia.org/wiki/Development_of_Red_Dead_Redemption_2) |

None of that can be copied. But look at what those costs pay for: a huge world, time of day, weather, crowds and vehicles. A single shop at a fixed evening hour has none of those problems.

**Inference:** GTA VI needs real-time ray-traced lighting because its world changes. It pays for that with a 30 fps cap. A room whose lights never move can use lighting rendered offline in Blender, which is path-traced (higher quality than real-time ray tracing) and costs nothing at runtime. So one room can look as good as a single GTA interior frame, and run at twice the frame rate.

### 1.2 AAA technique → browser equivalent

Status is for a small static interior, late 2026.

| Area | What AAA games do | What the browser can do today | Status |
| --- | --- | --- | --- |
| Bounce light (global illumination) | Real-time ray tracing; Unreal's Lumen ([Epic](https://dev.epicgames.com/documentation/en-us/unreal-engine/lumen-global-illumination-and-reflections-in-unreal-engine)) | Bake in Blender Cycles to lightmaps or fully baked textures | Proven. Better quality than real time, but static |
| Light on moving objects | Probe grids, ray tracing | three.js `LightProbeGrid` ([docs](https://threejs.org/docs/pages/LightProbeGrid.html)), plus an environment map captured inside the room | Available. The grid is new, so test it |
| Reflections | Ray-traced, with screen-space fallback | Environment map (always); screen-space reflections only on the WebGPU renderer ([SSRNode](https://threejs.org/docs/pages/SSRNode.html)) | Environment map proven. Box-projected probes in current three.js: unverified |
| Ambient occlusion | Ray-traced or GTAO | Baked AO; N8AO on WebGL 2, about 0.7–2 ms at 1080p on an M5 Max ([N8AO](https://github.com/N8python/n8ao)) | Proven |
| Screen-space GI | Used as a fallback | `SSGINode`, WebGPU only, needs temporal anti-aliasing, "big performance cost" ([docs](https://threejs.org/docs/pages/SSGINode.html)) | Works but noisy and costly. Not needed with a bake |
| Materials | Layered PBR, subsurface, imperfection maps, decals | glTF extensions for clearcoat, transmission, volume, IOR, sheen, anisotropy, iridescence are ratified ([Khronos registry](https://github.com/KhronosGroup/glTF/blob/main/extensions/README.md)) and supported by `MeshPhysicalMaterial` ([docs](https://threejs.org/docs/pages/MeshPhysicalMaterial.html)) | Proven. Subsurface is only a draft extension |
| Geometry streaming | Nanite ([Epic](https://dev.epicgames.com/documentation/en-us/unreal-engine/nanite-virtualized-geometry-in-unreal-engine)), HLOD | None built in. Meshopt or Draco compression, instancing, manual LOD | Not needed for one room |
| Texture streaming | Virtual texturing | None. KTX2 textures that stay compressed on the GPU, plus staged loading | Must be budgeted by hand |
| Camera | Head bob, sway, depth of field, motion blur, auto exposure, colour grading | All can be written in a few lines. Tone mappers (ACES, AgX, Neutral) are built in ([docs](https://threejs.org/docs/pages/WebGLRenderer.html)) | Proven. Keep subtle and switchable |
| Animation | Motion capture, IK hands | Springs and tweens on objects; no characters | Characters out of reach; object motion is fine |
| Audio | Wwise or FMOD, occlusion, huge libraries | Web Audio: HRTF 3D panning ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Web_audio_spatialization_basics)) and convolution reverb, in all browsers since 2015 ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/ConvolverNode)) | Proven for one room |
| Frame rate | 30 fps on consoles | 60 fps is realistic for a baked room on a laptop (inference; measure it) | A place where a small scene can beat the AAA game |

### 1.3 Lighting: bake everything

Practitioners who ship browser interiors agree on the method: "bake everything, then display them in three with emissive/unlit materials without real time shadows" ([three.js forum, Feb 2026](https://discourse.threejs.org/t/achieving-realistic-ambience-in-architectural-three-js-scenes/89753)). Our own [lighting.md](../scene/lighting.md) already says this.

The best documented example is a kitchen tour built in November 2026 ([Maverick Frame case study](https://maverickframe.com/blog/baked-lighting-three-js/)). What it shows:

- Fully baked textures on a second UV set, shown with unlit materials. Nothing relights at runtime.
- Every state was baked in advance: doors open and closed, pendant lights on and off.
- Source assets went from 1.14 GB to 41 MB.
- The problems were craft problems: light leaks at texture seams, UV sets lost on export, object and map names that did not match, and scenes that "passed technical checks but were rejected on looks".
- It loaded in 13–20 seconds and was not measured on phones. That is too slow for a link people share. We must do better on loading.

Lessons for us:

- Export the bake without Blender's view transform, LUT or vignette, so tone mapping is applied once, at runtime. Blender's default view transform is AgX since 4.0 ([Three.js Journey](https://threejs-journey.com/lessons/baking-and-exporting-the-scene)).
- glTF has no lightmap extension ([Khronos registry](https://github.com/KhronosGroup/glTF/blob/main/extensions/README.md)). We need our own naming rule for the second UV set and lightmap files, written down once.
- Anything that moves (products, trolley, doors) gets its light from probes and the environment map, plus a cheap contact shadow. Or it gets pre-baked states.
- Bake quality needs screenshots and a human look-approval gate. Automated checks are not enough.

### 1.4 Materials: where the "luxury" is

- Glass and liquid: `transmission`, `thickness`, `ior`, `attenuationColor`. They work, but "`MeshPhysicalMaterial` has a higher performance cost, per pixel" ([docs](https://threejs.org/docs/pages/MeshPhysicalMaterial.html)). **Inference:** use real transmission only on the product in the inspect view and a few bottles near the camera. Fake the rest with reflection plus alpha.
- Brushed brass: `anisotropy`. Lacquered wood and glossy packaging: `clearcoat`. Both are ratified glTF extensions.
- What makes AAA surfaces read as real is authoring, not engine: roughness variation (fingerprints, smudges), fine normal detail, consistent texture density. These are ordinary textures and work today. (General industry practice; no opened source gives Rockstar's method or a numeric texel-density standard.)
- KTX2 textures stay compressed in GPU memory. Khronos example: the same asset uses 96 MB of GPU memory as JPG/PNG and 21 MB as KTX2 ([KTX Artist Guide](https://github.com/KhronosGroup/3D-Formats-Guidelines/blob/main/KTXArtistGuide.md)). Use UASTC for normal maps, lightmaps and labels with small text; ETC1S only for simple colour.

### 1.5 Camera and colour

- Microsoft's accessibility guideline names head bob, camera shake, motion blur and sway as motion-sickness triggers and says to avoid them or make them switchable, and to offer a field-of-view setting ([Xbox Accessibility Guideline 117](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/117)).
- **Tone mapping is a real choice for a shop.** Khronos made the PBR Neutral tone mapper for e-commerce so that product colours stay true. It says filmic mappers such as ACES have a "limited range of reachable colors" for bright saturated hues ([Khronos](https://www.khronos.org/news/press/khronos-pbr-neutral-tone-mapper-released-for-true-to-life-color-rendering-of-3d-products)). Our saffron accent is exactly such a colour. AgX and ACES give the cinematic look but shift it.
- **Inference:** depth of field belongs in the inspect view (product sharp, shop soft), not while walking. Heavier effects can switch on only when the camera stops, which makes screenshots look better than the moving frame. One reference site does this ([three.js forum](https://discourse.threejs.org/t/achieving-realistic-ambience-in-architectural-three-js-scenes/89753)).
- No opened source gives numbers for head-bob size or default field of view. Those must come from play-testing.

### 1.6 Game feel: interaction feedback

- Steve Swink: "the first, last, and most common thing a player will experience when playing your game is its feel", and "a little screen shake or spray of particles can make all the difference" ([Game Developer](https://www.gamedeveloper.com/design/game-feel-the-secret-ingredient)).
- The talks "Juice It or Lose It" ([GDC Vault](https://gdcvault.com/play/1016487/Juice-It-or-Lose)) and "The Art of Screenshake" ([Game Developer](https://www.gamedeveloper.com/design/vlambeer-co-founder-shares-advice-on-building-better-action-games)) both start with a dull game and add many small responses to each action. I opened only the abstract and a summary, not the talks.
- A held object that follows a target through a spring and damper (force = −k·x − b·v) feels physical: it lags, overshoots and settles ([Gaffer On Games](https://gafferongames.com/post/spring_physics/)). Parenting the object rigidly to the camera lets it pass through walls ([Meta developer blog](https://developers.meta.com/horizon/blog/object-interaction-part-2-locomotion-and-held-objects/)).
- How specific games handle shop browsing and object inspection (Red Dead Redemption 2, L.A. Noire, Resident Evil, Skyrim): **unverified**, pages could not be opened.

**Inference — a feedback checklist for every action** (hover, pick up, rotate, add to trolley, put back, pay):

1. A small move before the main move (anticipation).
2. Eased motion with a slight overshoot.
3. A sound on every state change.
4. A tiny camera response, off when reduced motion is on.
5. A lasting result: the item sits in the trolley, and the gap stays on the shelf.

This fits the existing decision of no first-person hands. A floating object on a spring reads as physical without hands.

### 1.7 Audio

Most web 3D is silent or music-only. Game audio is cheap to do in one room:

- `PannerNode` with HRTF for point sources (till, door bell, fridge hum). "The experience is much better if you use headphones" ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Web_audio_spatialization_basics)).
- One `ConvolverNode` reverb send with a small-room impulse response.
- Two or three looping ambience layers.
- Footsteps chosen by floor material; handling sounds chosen by object material × action × surface. In game audio tools this is a "switch container". In our code it is a lookup table with a random pick. (The Wwise practice itself is **unverified**; Audiokinetic pages would not open.)
- File format: AAC in an `.m4a` file is the one format every browser plays. "AAC is likely your best choice if you can only support one audio format" ([MDN](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Audio_codecs)). Opus is smaller but still only partly supported in Safari on macOS ([caniuse](https://caniuse.com/opus)).

**Inference:** foley on every handling action is probably the best return on effort in the whole project.

### 1.8 Loading

- KTX2 textures and Meshopt or Draco geometry are ratified glTF extensions, and the glTF Transform command line does all of it ([glTF Transform CLI](https://gltf-transform.dev/cli)).
- Meshopt decodes roughly 28–60 times faster than Draco at similar file size in the meshoptimizer author's benchmark ([gist](https://gist.github.com/zeux/b48678a44944187c16f55ad6cca45e78)). Prefer Meshopt.
- iOS Safari can kill a texture-heavy WebGL page and reload it with no JavaScript error and no context-lost event ([WebKit bug 300782](https://bugs.webkit.org/show_bug.cgi?id=300782), still open). **Inference:** memory budgets must be enforced at build time, because the page cannot detect the problem at runtime.
- **Inference:** for one room, "streaming" means staged loading: (1) shell, low-resolution lightmaps and the first view; (2) the remaining products and full textures; (3) inspect-view textures on demand.

### 1.9 Engine comparison

| Engine | Latest (Dec 2026) | Licence | Web renderer | Strengths | Honest weaknesses |
| --- | --- | --- | --- | --- | --- |
| **three.js** + React Three Fiber | r187, 30 Oct (2026 inferred) ([releases](https://github.com/mrdoob/three.js/releases)); R3F 9.8.2 stable, 10 beta ([releases](https://github.com/pmndrs/react-three-fiber/releases)) | MIT (not re-read on a page) | WebGL 2 stable; WebGPU "experimental" ([manual](https://threejs.org/manual/pages/webgpurenderer.html)) | Plain-text code only; official `llms.txt` docs for agents ([llms.txt](https://threejs.org/llms.txt)); largest pool of examples; smallest baseline | No editor. No built-in lightmap pipeline, physics, character controller or audio mixer. Everything is separate packages that version independently, which is where breakage and agent drift happen. Mid-way through a renderer change |
| **Babylon.js** | 9.40.0, 14 Dec ([releases](https://github.com/BabylonJS/Babylon.js/releases)) | Apache-2.0 (not re-read) | WebGL 2 and WebGPU, "complete… besides a few exceptions" ([docs](https://doc.babylonjs.com/setup/support/webGPU/webGPUStatus)) | One package: inspector, node editors, clustered lighting, Gaussian splats ([9.0 announcement](http://blogs.windows.com/windowsdeveloper/2026/03/26/announcing-babylon-js-9-0/)), Havok physics under MIT ([docs](https://doc.babylonjs.com/features/featuresDeepDive/physics/havokPlugin)) | About 535 kB gzipped for a basic glTF viewer ([forum](https://forum.babylonjs.com/t/filesize-of-babylon-js/60671)). Fewer public examples. Its real-time GI leaks light and suits "small scenes" only ([docs](https://doc.babylonjs.com/features/featuresDeepDive/lights/rsmgi)) |
| **PlayCanvas engine** | 2.25.0, 17 Dec ([releases](https://github.com/playcanvas/engine/releases)) | MIT | WebGL 2 and WebGPU | Best Gaussian-splat performance ([blog](https://blog.playcanvas.com/new-in-supersplat-webgpu-and-streaming-bring-huge-performance-wins)) | Runtime lightmapper has no bounce light ([manual](https://developer.playcanvas.com/user-manual/graphics/lighting/runtime-lightmaps/)). The editor is hosted and freemium; free tier is public projects only ([plans](https://playcanvas.com/plans)). Smallest code pool of the three |
| **Godot 4.8** web export | 4.8, about 11 Dec ([GamingOnLinux](https://www.gamingonlinux.com/2026/12/godot-4-8-is-out-with-built-in-3d-trails-and-texture-streaming-to-save-vram/)) | MIT (not re-read) | WebGL 2 only. "Godot currently does not support WebGPU"; "Forward+/Mobile are not supported on the web platform" ([docs](https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_web.html)) | Real editor, GPU lightmap baker; baked lightmaps do render on web ([docs](https://docs.godotengine.org/en/stable/tutorials/3d/global_illumination/using_lightmap_gi.html)) | Web output is its weakest renderer. About 6 MB engine download before content ([community test](https://github.com/JohannesDeml/Godot-Web-LoadingTest)). "Safari has several issues" and iOS crash reports ([forum](https://forum.godotengine.org/t/game-crashes-randomly-on-ios-devices-html-export/114043)) |
| **Bevy 0.20** | 0.20, 8 Oct 2026 ([release notes](https://bevy.org/news/bevy-0-20/)) | MIT or Apache-2.0 | WebGL 2 or WebGPU through WebAssembly | Strong native rendering, including real-time path tracing | No editor shipped. Breaking changes "approximately once every 3 months" ([intro](https://bevy.org/learn/quick-start/introduction/)). Rust build loop is slow for agents. Its best rendering is native only |
| **Gaussian splat viewers** | Spark 2.4.0 ([repo](https://github.com/sparkjsdev/spark)) | MIT | WebGL 2 inside three.js | Photoreal static views. The glTF splat extension is ratified ([Khronos](https://github.com/KhronosGroup/glTF/blob/main/extensions/2.0/Khronos/KHR_gaussian_splatting/README.md)) | Lighting is frozen in. No colliders. Phones hold about 1–5 million splats ([World Labs](https://worldlabs.ai/blog/spark-2.0)). An add-on, not an engine |

Unity and Unreal are free to start with, so the "free tools" rule does not exclude them by itself. They are still poor fits. Unity Personal is free only under US$200K revenue and is "for gaming and entertainment applications only" ([Unity](https://unity.com/products/pricing-updates)), and its web builds allow only baked lighting with limits ([Unity manual](https://docs.unity.com/en-us/engine/current/manual/platform-specific/webgl/develop/graphics/web-gpu/limitations)). Unreal's browser target was still "experimental" in the 5.9 previews ([Epic forum](https://forums.unrealengine.com/t/web-platform-experimental/2852880)). Both also work through a visual editor and binary project files, which agents handle less well than plain code (inference).

**The three.js renderer question.** This matters for our plan:

- The official manual says the WebGPU renderer "is still in an experimental state" and that "you will encounter missing features or a better performance with `WebGLRenderer`". The WebGL renderer is "still maintained and the recommended choice for pure WebGL 2 applications", but will get no large new features ([manual](https://threejs.org/manual/pages/webgpurenderer.html)).
- On the WebGPU renderer, `ShaderMaterial`, `onBeforeCompile` and `EffectComposer` do not work. Custom shaders must be rewritten in TSL ([manual](https://threejs.org/manual/pages/webgpurenderer.html)).
- A May 2026 benchmark on r183 measured the WebGPU renderer about twice as slow on CPU and about five times slower on the first frame for a 4,000-mesh scene ([forum](https://discourse.threejs.org/t/webgpurenderer-2x-slower-cpu-and-5-10x-slower-first-frame-than-webglrenderer-on-many-mesh-scenes-r183-same-on-both-backends/91904)). Whether later releases fixed it is not confirmed.
- The React layer for WebGPU is not stable yet: R3F 10 is at beta.1 and drei 11 at alpha.8 ([R3F](https://github.com/pmndrs/react-three-fiber/releases), [drei](https://github.com/pmndrs/drei/releases)). The pmndrs `postprocessing` library shows WebGL only ([repo](https://github.com/pmndrs/postprocessing)).
- Bruno Simon's 2025 portfolio shipped on WebGPU with TSL and an automatic fallback, and won Awwwards Site of the Month ([case study](https://www.awwwards.com/brunos-portfolio-case-study.html)). So WebGPU-first is possible. He did it in plain three.js over about a year, not through the React layer.
- The Rapier JavaScript repository was archived on 12 July 2026 and merged into the main Rapier repository ([dimforge/rapier.js](https://github.com/dimforge/rapier.js)). It is not abandoned, but check package names and versions before pinning.

**React Three Fiber or plain three.js?** The current plan uses React Three Fiber (R3F) and drei for the 3D scene. Four findings argue for plain three.js in the 3D scene, with React kept only for the HTML interface on top:

- The installed visual-testing plugin, parallax-threejs, says in its README that it is "scoped tightly and deliberately to vanilla three.js: no React Three Fiber" (local plugin file, see the [workflow doc](2026-12-20-agentic-development-workflow.md)). [tooling.md](../tooling.md) lists both that plugin and R3F, so the current tool list contradicts itself.
- The React wrappers add five more packages that version on their own. `@react-three/rapier` has had no release since November 2025 ([registry](https://registry.npmjs.org/@react-three/rapier)). `postprocessing` only accepts three.js below 0.188, so the next three.js release will conflict until it updates ([registry](https://registry.npmjs.org/postprocessing)).
- A later move to WebGPU would mean two migrations at once: three.js to TSL, and R3F 9 to 10 plus drei 10 to 11.
- The game-like award winners list three.js without React Three Fiber in their published stacks: both Bruno Simon portfolios, Messenger and Summer Afternoon (Part 2).

What R3F gives in return: the scene and the interface share React state, drei has ready-made helpers (environment lights, contact shadows, controls), and the plan is already written for it. Both routes work. This is a decision for you; my recommendation is at the end.

**Gaussian splats without scanning.** It is possible: render a Blender scene from known camera positions, then train with Brush, which is Apache-2.0 and runs on macOS ([Brush](https://github.com/ArthurBrussee/brush)). But splats cannot be relit or picked up, and the kitchen case study rejected them because they "looked like soft blobs up close" ([Maverick Frame](https://maverickframe.com/blog/baked-lighting-three-js/)). **Inference:** not worth the second pipeline for now.

### 1.10 Browser or native?

| | Browser | Native desktop build |
| --- | --- | --- |
| Sharing | One link, no install | Download and install |
| Phones | Yes | No |
| Rendering ceiling | Baked light, WebGL 2, optional WebGPU | Real-time ray tracing, more memory |
| Evidence | Poki measured about 80% of US visitors reaching play at a 10 MB first download, falling as size grows ([W3C paper](https://www.w3.org/2018/12/games-workshop/papers/size-matters.html)) | No current study of install drop-off for 3D experiences was found |

- WebGPU reaches about 88% of users globally ([caniuse](https://caniuse.com/webgpu)): Chrome and Edge 113+, Chrome on Android 12+, Safari 26 on macOS and iOS ([gpuweb status](https://github.com/gpuweb/gpuweb/wiki/Implementation-Status)). The gap is mostly phones: older iPhones and some Android GPUs. A WebGL 2 baseline is still required.
- Cloud streaming keeps the link but is not free: AWS GameLift Streams costs about US$0.50–1.82 per capacity-hour with no free tier ([AWS](https://aws.amazon.com/gamelift/streams/pricing)).

**Verdict:** the browser is the right target for a showcase that must spread by link and work on phones. If trailer-quality footage is ever wanted, Blender Cycles can render the same assets for free. A native build is not needed.

### 1.11 Performance budgets

**Published numbers** (rules of thumb unless noted):

| Item | Number | Source |
| --- | --- | --- |
| Draw calls, low-end phone | 100–200 | [PlayCanvas](https://developer.playcanvas.com/user-manual/optimization/guidelines/) |
| Draw calls, general | "no more than 1000", best "a few hundred or less" | [R3F docs](https://r3f.docs.pmnd.rs/advanced/scaling-performance) |
| Mobile scene | ≤ 700 draw calls, ≤ 500k triangles (old iPad class) | [Unreal mobile guidelines](https://dev.epicgames.com/documentation/en-us/unreal-engine/performance-guidelines-for-mobile-devices-in-unreal-engine) |
| One product, mobile web | 3 MB file, 150k triangles, 2K textures | [Khronos 3D Commerce](https://github.com/mlimper/3DC-Asset-Creation/blob/main/asset-creation-guidelines/full-version/sec99_PublishingTargets/PublishingTargets.md) |
| One product among many | 1 MB, 40k triangles, 1K textures | Same |
| Frame time | 16.6 ms at 60 fps | [Meta](https://developers.meta.com/horizon/documentation/web/webxr-perf-workflow/) |
| One uncompressed 4096² texture | about 90 MB of GPU memory | [Don McCurdy](https://www.donmccurdy.com/2024/02/11/web-texture-formats/) |
| GPU-compressed textures | 4–8× less memory | Same |
| iOS 26 Safari | One report of the tab being killed at about 1.4 GB process memory | [three.js forum](https://discourse.threejs.org/t/memory-limit-crash-on-ios-26/) |
| First download | Below about 10 MB "every MB really counts" | [W3C paper](https://www.w3.org/2018/12/games-workshop/papers/size-matters.html) |

**Starting budgets for Safrelle Hall.** These are my synthesis, not published numbers. They must be checked on real devices and then moved into a budgets file that tests enforce.

| Budget | Phone (WebGL 2 baseline) | Laptop with integrated GPU |
| --- | --- | --- |
| Frame time | 33 ms floor, aim for 16.6 ms on recent phones | 16.6 ms |
| Draw calls in view | ≤ 100–150 | ≤ 300–500 |
| Triangles in view | ≤ 300–500k | ≤ 1–1.5M |
| Hero product in inspect view | ≤ 50–100k triangles, 2K textures | ≤ 150k triangles, 2K (4K only for label detail) |
| Shelf product | ≤ 5–15k triangles, 512–1K textures, instanced | Same |
| GPU texture memory | ≤ 150–250 MB, all KTX2 | ≤ 500 MB |
| Pixel ratio cap | 1.5, drop to 1.0 under load | 2.0, drop to 1.5 under load |
| Download to first interaction | ≤ 8–10 MB | Same |
| Total download | ≤ 40–60 MB, staged | ≤ 80–100 MB |
| Largest single file | ≤ 25 MiB (the per-file limit on Cloudflare Pages, the recommended free host; see [prerequisites.md](../prerequisites.md)) | Same |
| Real transmission glass on screen | One or two objects | A few |

One room with ten product types is far below the triangle limits. The real risks are per-pixel cost (glass, post effects at high pixel ratio), texture memory (lightmaps and labels) and iOS tab memory.

### 1.12 What would actually astonish people

**Inference**, ranked by expected return:

1. Baked lighting that looks like a photograph: soft shadows, colour bleed from the wood, pools of light on products.
2. Glass, oil and brass that look real in the inspect view, with a label you can read and foil that catches the light.
3. Sound on everything: footsteps on stone, glass clinks, the trolley rattling with speed, the till.
4. A pick-up that has weight, and a drop into the trolley you want to repeat.
5. It opens in a few seconds from a link and holds 60 fps on a laptop.
6. Small living details with pre-baked states: a fridge door, a lamp, the saffron case lighting up.
7. A reward for curiosity: something on the back of a label or under a jar.

What it cannot be: an open world, human characters, real-time ray tracing, time of day.

A caution about the comparison itself: GTA VI came out last month and people will make the comparison literally. Describe the project as "a first-person shop with game-quality feel", not as "GTA VI in a browser".

---

## Part 2 — Benchmarks and virality

### 2.1 3D portfolios with documented reach

| Example | What it is | Stack | Reach and awards | What made people share it |
| --- | --- | --- | --- | --- |
| Bruno Simon, 2019 | Drive a toy car around a portfolio | Three.js, Cannon.js, Blender; all models under 2 MB ([Awwwards](https://awwwards.com/bruno-simon-portfolio-wins-site-of-the-month-november.html)) | 400,000+ visitors in about three months from one launch tweet ([Pastel](https://usepastel.com/blog/how-a-design-portfolio-got-the-attention-of-400-000-visitors)); Site of the Month Nov 2019; open source, about 4.7k stars ([GitHub](https://github.com/brunosimon/folio-2019)) | A toy you understand in five seconds; physics; easter eggs; small details such as the antenna reacting to crashes |
| Bruno Simon, 2025 | The same idea rebuilt as a small world | Three.js with WebGPU and TSL, automatic fallback ([case study](https://www.awwwards.com/brunos-portfolio-case-study.html)) | Site of the Day 21 Jan 2026, Site of the Month Jan 2026 ([Awwwards](https://www.awwwards.com/sites/brunos-portfolio)); no visitor number published | Built in public with YouTube devlogs; "whispers" (30 short messages from visitors), global counters, a top-10 leaderboard that resets daily |
| Henry Heffernan | A desk with a working 90s computer | Three.js, React | Only 29 points on Hacker News ([HN](https://hn.algolia.com/api/v1/search?query=henryheffernan.com&tags=story)), but about 2.6k stars ([GitHub](https://github.com/henryjeff/portfolio-website)) | Developers studying and copying the code |
| Jesse Zhou | A ramen shop | Three.js, Blender | Awwwards Honorable Mention, March 2022 ([Awwwards](https://www.awwwards.com/sites/jesses-ramen-portfolio)); no numbers | — |

Bruno Simon chose a car because it is easier to control than a first-person game ([Pastel](https://usepastel.com/blog/how-a-design-portfolio-got-the-attention-of-400-000-visitors)). That is a real risk for us, and the reason a tap-to-move mode matters.

### 2.2 Award winners that are game-like

- **Awwwards 2025 annual awards:** Site of the Year went to Lando Norris (a 3D brand site), Developer Site of the Year to **Messenger** by Abeto, Agency of the Year to Immersive Garden ([Awwwards](https://www.awwwards.com/annual-awards/winners)).
- **Messenger (Abeto, 2025):** a free 15-minute multiplayer game about delivering mail on a tiny planet. Three.js, three-mesh-bvh and plain JavaScript. A four-level LOD system; every colour from one 16×16 pixel texture; assets compressed to avoid memory crashes on iPhone Safari. Rooms of 10 players with emoji only. Playable with one finger. Abeto reports "millions of impressions" and "thousands of people playing every day", with no exact figures ([Awwwards](https://www.awwwards.com/messenger.html)).
- **Coastal World (Merci-Michel, 2022):** an open-world brand game for a bank, Site of the Month August 2022. The best engineering template found: interface animation in CSS only, physics in a Web Worker, baked shadows, automatic quality presets driven by measured frame rate, and a one-button portrait mode for phones. It added an in-game phone for navigation because "wandering into a 3D open world is not always easy for the average user" ([Awwwards](https://www.awwwards.com/coastal-world-by-merci-michel-wins-site-of-the-month-august-2022.html)).
- **Summer Afternoon (2023):** a solo-made small world with five hidden secrets. People posted about helping each other find them ([Awwwards](https://www.awwwards.com/summer-afternoon.html)).

What repeats (**inference**): small teams, plain three.js, custom LOD, tiny textures, staged loading, automatic quality scaling, a real phone mode, secrets, and a short session. No documented winner is a first-person shop. No winner publishes its load size or load time.

### 2.3 Brand 3D stores: the honest record

| Case | Claim | What independent data shows | Source |
| --- | --- | --- | --- |
| Walmart Land (Roblox, 2022) | 12.3M visits | Average play under three minutes, a few hundred concurrent users, about 54–55% approval. Retired | [GameDaily](https://gamedaily.biz/?p=9466), [MIT Sloan](https://sloanreview.mit.edu/article/immersive-commerce-early-lessons-from-walmart) |
| Walmart Discovered (2023–24) | — | Co-designed with 300+ Roblox creators; 96% approval, 24M visits by Sept 2024 | [MIT Sloan](https://sloanreview.mit.edu/article/immersive-commerce-early-lessons-from-walmart) |
| Decentraland Fashion Week | — | Attendance fell from 108,000 (2022) to 26,000 (2023) | [The Block](https://www.theblock.co/post/225104/decentraland-metaverse-fashion-week) |
| Gucci Garden, Nikeland (Roblox) | 20M+ in two weeks; nearly 7M in four months | Brand claims. Brand worlds "drew social media interest at launch… but little daily player interest" | [Retail Gazette](https://www.retailgazette.co.uk/blog/2022/05/gucci-unveils-permanent-space-on-roblox-called-gucci-town/), [YPulse](https://www.ypulse.com/newsfeed/2022/03/25/less-than-six-months-after-dropping-nikeland-in-roblox-nike-says-the-activation-has-helped-it-reach-millions-of-users-across-the-world/), [GameDaily](https://gamedaily.biz/?p=9466) |
| Obsess web virtual stores | "More than 200 virtual stores" | No published conversion or time-spent data. An analyst said there is little data that virtual stores drive sales | [Retail Dive](https://www.retaildive.com/news/ava-by-obsess-metaverse-virtual-store-builder/646987), [Modern Retail](https://www.modernretail.co/?p=82293) |
| Shopify | "94% conversion lift" from 3D content | About 3D viewers on normal product pages. No method published | [Shopify](https://changelog.shopify.com/posts/shop-adds-3d-and-augmented-reality-ar-previews) |

The named reasons Walmart Land failed: it felt like a lobby, had no game in it, and gave streamers nothing to do ([GameDaily](https://gamedaily.biz/?p=9466)). Walmart's own lesson: do not copy a store; build a destination, and value time spent over visit counts ([MIT Sloan](https://sloanreview.mit.edu/article/immersive-commerce-early-lessons-from-walmart)).

**Inference:** there is no independent proof that a walkable 3D store raises sales. Present Safrelle Hall as a craft and attention benchmark, not as a conversion machine. The typical vendor store is a panorama with hotspots. A real-time, game-quality store with physical interaction is a different class of work, and that difference is the opportunity.

### 2.4 Proof that the shopping loop is fun

- **Supermarket Simulator** (small Turkish studio, 2024): an estimated 2.6 million units and US$27 million gross by September 2024 ([GameDiscoverCo](https://newsletter.gamediscover.co/p/tcg-card-shop-simulator-the-second)); 19.3 million hours watched in its first 30 days, the best streaming debut of any simulator ([Stream Hatchet](https://hatchet.gg/blog/supermarket-simulator-best-streaming-debut-of-all-simulator-games/)).
- **TCG Card Shop Simulator:** almost 400k copies in about 10 days; "easy to watch and want to play" ([GameDiscoverCo](https://newsletter.gamediscover.co/p/tcg-card-shop-simulator-the-second)).
- Why they stream well: the simple loop of stocking, scanning and giving change leaves the streamer free to talk, and viewers can follow progress ([Stream Hatchet](https://hatchet.gg/blog/supermarket-simulator-best-streaming-debut-of-all-simulator-games/)).
- All sales figures are third-party estimates.

**Inference:** these games are not graphically impressive. The pleasure is in the hands-on feedback. Our verbs are the same ones (pick up, inspect, drop in the trolley, pay). High-end visuals are an addition to good feel, not a replacement. And every action must read clearly in a small vertical video with no explanation.

### 2.5 What makes things spread

| Mechanic | Evidence | For Safrelle Hall |
| --- | --- | --- |
| A personal image to share | Spotify Wrapped 2025: over 500 million shares on day one (Spotify's own figure) ([RouteNote](https://routenote.com/blog/spotify-wrapped-2025-record-breaking-launch/)) | A branded **receipt** image made at checkout: what you chose, on Parchment, with the SH seal |
| Secrets | Summer Afternoon and Messenger players helped each other find hidden things ([Awwwards](https://www.awwwards.com/summer-afternoon.html)) | A few hidden details: text under a jar, a drawer, the saffron case |
| Light traces of other people | Whispers, counters and a daily leaderboard ([case study](https://www.awwwards.com/brunos-portfolio-case-study.html)) | Later, optional: a guest book, a "bottles sold today" counter. Needs a small free backend |
| Easy to watch | Shop simulators | Actions that read in a 10-second vertical clip |
| Built-in capture | Canvas `captureStream()` works everywhere since 2020 ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/captureStream)); `navigator.share()` with files has limited availability and must be feature-detected ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share)) | A photo mode and "save clip" button. All assets must be same-origin or capture fails |
| Speed | A 0.1 s faster mobile site raised retail conversion 8.4% and luxury contact-page progression 20.6% (Google-commissioned study of 37 sites) ([web.dev](https://web.dev/case-studies/milliseconds-make-millions)) | Small first download, staged loading |

Two limits to plan for:

- Links from Instagram, TikTok and Facebook open in in-app browsers that lack downloads and "may run outdated browser internals" ([Frontend Masters](https://blog.master.dev/the-pitfalls-of-in-app-browsers/)). So most viral traffic first meets the weakest environment. Whether those browsers expose WebGPU is not documented; it must be tested on real phones.
- Distribution is the scarce part. The flight simulator fly.pieter.com earned a self-reported US$87k in a month, and both write-ups credit the creator's existing audience, not the game ([404 Media](https://404media.co/this-game-created-by-ai-vibe-coding-makes-50-000-a-month-yours-probably-wont), [dev.to](https://dev.to/promptway/he-built-a-flight-simulator-in-three-hours-and-hit-1m-a-year-in-17-days-then-it-went-to-zero-1b1l)). Vibe Jam 2026 had 945 browser-game entries ([Colyseus](https://colyseus.io/blog/vibe-jam-2026/)). "A 3D game in the browser" is no longer new. Finish and craft are what stand out now.

No hard data was found on photo-mode usage, on the share of traffic from in-app browsers, or on which shop-simulator moments get clipped.

### 2.6 How the successful ones launched

The sequence that worked, all on free channels:

1. Process clips and devlogs during the build.
2. One strong launch clip.
3. An open-source repository or a technical write-up.
4. Award entries.
5. A written case study.

- Hacker News is weak for visual work (29 points for a site whose code later got 2.6k stars).
- Posts in the three.js forum showcase typically get tens to low thousands of views ([forum](https://discourse.threejs.org/c/showcase/7)).
- Messenger was also covered by game media ([80.lv](https://80.lv/articles/deliver-mail-on-tiny-colorful-planet-in-this-relaxing-web-game)), a second audience beyond web design.
- Award entries cost money: Awwwards US$65 per site ([Awwwards](https://www.awwwards.com/submit/)); CSS Design Awards US$50 and FWA £99 per a third-party comparison ([webdesignawards.io](https://www.webdesignawards.io/compare/awwwards-vs-cssda-vs-fwa)). This is the one place the "no paid tools" rule meets an optional cost.

---

## Recommendations

### Engine and target

- **Target:** the browser, shared by link, with phones as a first-class case.
- **Engine:** three.js.
- **Scene code:** plain three.js for the 3D world, with our own small game loop. React only for the HTML interface (product panel, cart, settings). One Zustand store shared by both; Zustand works without React. This changes one line in [tooling.md](../tooling.md) and means Tasks 5, 6 and 8 of the inspection plan are re-planned. If you prefer to keep React Three Fiber, that also works: stay on stable R3F 9 and drei 10, and test in Phase 0 that the parallax-threejs plugin works with it.
- **Renderer:** `WebGLRenderer` for everything that ships now. Pin three.js to 0.187.x. Keep custom GLSL close to zero and use built-in materials, so a later move to the WebGPU renderer is an upgrade and not a rewrite.
- **Lighting:** baked in Blender Cycles; probes and an environment map for moving objects.
- **Assets:** glTF with Meshopt geometry and KTX2 textures through glTF Transform.
- **Not now:** Gaussian splats, native build, cloud streaming, real-time GI, multiplayer.
- **The alternative worth naming:** Babylon.js, if you would rather have one integrated package than assemble many. I do not recommend switching: the plan, the plugin tooling and the example pool all favour three.js.

### Phased roadmap

This follows the order game teams use: prove the feel in grey boxes, make one small piece at final quality, then produce the rest. A level-design reference puts it plainly: "A premature art pass locks-in early design mistakes" ([The Level Design Book](https://book.leveldesignbook.com/process/overview)). A blockout is cheap to rebuild, and "you can't playtest a design document… but you can playtest a blockout" ([same book](https://book.leveldesignbook.com/process/blockout)).

```mermaid
flowchart TD
    p0["Phase 0 · Foundations<br/>Tools installed, agent team set up,<br/>budgets and screenshot harness"]
    p1["Phase 1 · Inspection stage<br/>Hero olive oil at final quality<br/>(amended plan)"]
    p2["Phase 2 · Greybox loop<br/>Grey room at real size: walk, trolley,<br/>pick up, inspect, drop, pay"]
    p3["Phase 3 · Vertical slice<br/>One corner at final quality:<br/>entrance, oil wall, checkout, sound"]
    p4["Phase 4 · Production<br/>Other nine products and zones"]
    p5["Phase 5 · Polish and sharing<br/>Receipt, photo mode, secrets,<br/>phone mode, quality scaling"]
    p6["Phase 6 · Launch<br/>Clips, case study, optional awards"]

    p0 -- "you approve the workflow" --> p1
    p1 -- "you approve target screenshots" --> p2
    p2 -- "you play it: the loop feels good" --> p3
    p3 -- "looks right, budgets pass on a real phone" --> p4
    p4 -- "alpha: everything is present" --> p5
    p5 -- "beta: bug fixes only" --> p6
```

| Phase | What is built | Exit gate (you decide) |
| --- | --- | --- |
| 0 Foundations | Prerequisites from [prerequisites.md](../prerequisites.md); project instruction file, agents and hooks from the workflow doc; a budgets file; a repeatable screenshot harness | You approve the workflow decisions |
| 1 Inspection stage | The existing plan with the changes below. One product you would believe is a photo | Approved desktop and phone target screenshots; budgets pass |
| 2 Greybox loop | An untextured room at the sizes in [store-layout.md](../scene/store-layout.md). Walk with keys and with tap-to-move; take a trolley; pick up a grey bottle on a spring; inspect (reusing Phase 1); drop it in the trolley; pay; get a receipt. Placeholder sounds | You play it on a laptop and a phone and the loop feels good at 60 fps. This is the cheapest moment to change the design |
| 3 Vertical slice | One corner at final quality: entrance, cart bay, olive oil wall, checkout counter with the saffron case. Blender bake, probes, post effects, ambience, footsteps, foley | Target screenshots approved; frame and size budgets pass on a real phone; a 30-second clip looks good with no explanation |
| 4 Production | The other nine products and their templates; wine wall, tea wall, islands, gift table | Alpha: every feature and zone exists |
| 5 Polish and sharing | Receipt image, photo mode and clip capture, secrets, automatic quality scaling, motion settings, loader, tests inside Instagram and TikTok browsers | Beta: only bug fixes remain |
| 6 Launch | Process clips, launch clip, case study, optional award entries | — |

### What should change in the inspection-stage plan

**Update, 2026-12-20:** the plan has been revised with these changes. Items 2, 3, 5, 6, 7, 9, 11 and 12 are in the revised plan (now called Phase 1A). Items 1, 4, 8 and 10 need Blender and the asset tools, so they move to a follow-up plan, 1B, which also holds the target approval.

The plan in [2026-12-06-inspection-stage.md](../plans/2026-12-06-inspection-stage.md) was well structured: small tasks, tests first, a fallback, reduced motion, a human approval step. That is kept. These were the recommended changes:

1. **Do not approve the realism bar on the procedural bottle.** The stage exists to prove the realism bar and the 2D-to-3D workflow ([decisions.md](../decisions.md)). A bottle made of a rounded box and cylinders proves neither. Keep it as the first stand-in, but move the Blender model, the label with a foil (metalness) mask and paper normal map, and the glTF Transform + KTX2 pipeline into this milestone. Capture the approved target only after that.
2. **Add sound.** The plan has none. Add a small audio module (Web Audio, started by the first click): a glass sound on grab and on release, a soft tick while rotating, and an add-to-cart sound. Respect a mute setting.
3. **Make the bottle feel held.** Give the drag-rotate inertia through a spring and damper, and apply the five-point feedback checklist from section 1.6 to rotate, switch variant and add to cart.
4. **Decide the tone mapper from screenshots, not by default.** The plan fixes AgX. Capture the same view with AgX and with Khronos PBR Neutral and compare the saffron button colour, the label and the brass against the brand bible. You choose. **Decided on 2026-12-26: Khronos PBR Neutral** ([decisions.md](../decisions.md)).
5. **Harden the screenshot tests, and fix the browser flags.** Follow the recipe three.js uses for its own tests (see the workflow doc): seeded random numbers, a frozen clock, a "render finished" signal, a fixed viewport, and a pass rule as a small percentage of different pixels. Generate and compare baselines on the same machine. The plan's flags (`--use-angle=swiftshader --enable-unsafe-swiftshader`) are likely to fail on this Mac: software WebGL is disabled on ARM Macs, and a Chromium engineer's workaround is `--enable-gpu` ([chromium-dev thread](https://groups.google.com/a/chromium.org/g/chromium-dev/c/8eR2GctzGuw)). Use the real GPU, and add a first test that fails if the WebGL renderer name is SwiftShader.
6. **Add budget tests.** Assert draw calls and triangles from the renderer's own counters, and fail the build if the first download passes the budget in section 1.11.
7. **Scale quality by measured frame rate.** The plan picks "high" or "low" from screen width and CPU core count only. Keep that as the starting guess, then adjust from the measured frame rate, as Coastal World and Bruno Simon's portfolio do.
8. **Separate the judge from the builder.** The plan's "visual check" steps are done by the same agent that wrote the code. Research in the workflow doc shows agents over-praise their own work. Have a separate reviewer agent score the screenshot against a written rubric, and keep your approval as the final gate.
9. **Keep GSAP for timelines; use a spring for the held object.** GSAP is free, which the tool rule allows (owner, 2026-12-20: free and open source are both fine). Its licence is a proprietary one from Webflow, not an open-source one ([GSAP licence](https://gsap.com/community/standard-license/)); that is worth knowing but not a blocker. GSAP suits authored sequences such as the add-to-cart move. The drag-rotate inertia in item 3 is better done with a spring (a small helper of our own, or `maath`, MIT), because a spring reacts to the hand and a timeline does not.
10. **Add one real-phone check.** Playwright's phone viewport is not a phone. Before approving the phone target, open the page on a real iPhone and a real Android phone, including from inside Instagram.
11. **Update the versions.** The plan says Node 22. Node 22 is in maintenance and ends in April 2027 ([Node release schedule](https://github.com/nodejs/Release)); use Node 24, which is already on this Mac. Pin `three` to 0.187.x. Take the TypeScript version the Vite template installs; TypeScript 7 is a new major line.
12. **If the scene moves to plain three.js** (see "Engine and target"), Tasks 5, 6 and 8 are rewritten without R3F, drei and `@react-three/test-renderer`. The data layer, stores, labels, interface, fallback and browser tests stay as they are. Expose the scene, camera and renderer on `window` in development only, name every object, and run the dev server on the port the plugin expects.

### Decisions you need to make

**Update, 2026-12-20:** the owner approved the recommendations in rows 1, 2, 2b, 3, 4, 5, 6, 12, 13 and 14. They are recorded in [decisions.md](../decisions.md). Rows 7 to 11 and 12b are still open.

| # | Decision | My recommendation |
| --- | --- | --- |
| 1 | What "GTA VI-like" means for this project | Game-quality feel in one room, at 60 fps. Not an open world, and do not use the GTA comparison in public |
| 2 | Engine and renderer | three.js, WebGL first, WebGPU later. Alternatives: WebGPU first on prerelease packages, or Babylon.js |
| 2b | Plain three.js or React Three Fiber for the 3D scene | Plain three.js for the scene, React for the interface. Alternative: keep R3F and test the plugin with it in Phase 0 |
| 3 | Order of the first phases | Inspection stage (amended), then greybox loop, then vertical slice. Alternative: greybox loop first |
| 4 | Tone mapper | **Decided 2026-12-26: Khronos PBR Neutral**, from side-by-side screenshots of the real bottle. See [decisions.md](../decisions.md) |
| 5 | GSAP | **Decided 2026-12-20: keep it.** Free tools are fine even when they are not open source |
| 6 | Phones | Tap-to-move as the default on touch screens, free walking optional. Alternative: joystick walking |
| 7 | Sharing features | Receipt image and photo mode in Phase 5. Guest book and counters later. No real-time multiplayer |
| 8 | Gaussian splats | Not now |
| 9 | Award entry fees (about US$65–215 in total) | Your call. It is marketing spend, not a tool |
| 10 | Open-source the code at launch | Recommended for reach. If yes, the studio reel frames in `docs/references/moodboard/reels/` must leave the repository and its git history first; they are private reference only ([references/README.md](../references/README.md)). **Done 2026-12-21:** the frames are out of every commit and git-ignored |
| 11 | Which accounts post the launch | Your call |
| 12 | Where the audio comes from | CC0 files from Freesound plus your own phone recordings in real shops |
| 12b | Where the site is hosted | Cloudflare Pages free plan. It needs a free account, which is your call |
| 13 | Installing the missing tools | See [prerequisites.md](../prerequisites.md). Nothing is installed until you say so |
| 14 | Agent team size and autonomy | See the [workflow doc](2026-12-20-agentic-development-workflow.md) |

Already decided and unchanged: an invented brand, free tools only, no scanning, no first-person hands for now, documents stay local.

## Gaps in this research

- No first-party technical source for GTA VI rendering; Digital Foundry findings are second-hand.
- No measured frame rate for a baked three.js interior on phones or laptops. Our own measurements in Phase 1 and Phase 3 will be the first real numbers.
- No Apple figure for iOS Safari memory limits per device.
- No evidence on whether Instagram's or TikTok's in-app browser exposes WebGPU.
- No independent conversion data for walkable 3D stores.
- FWA and Webby winners, and the Awwwards 2026 annual awards (not yet announced), were not covered.
- Licences of three.js, Babylon.js and Godot are well known but were not re-read on a page in this session.

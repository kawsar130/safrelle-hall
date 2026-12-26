# Tooling

Rule: free tools only, open source where possible; a free tool that is not open source is allowed. No subscriptions, credits or paid assets. Scanning real objects is not used.

| Job | Tool | Licence |
| --- | --- | --- |
| Modelling, UVs, materials, light baking, glTF export | [Blender](https://www.blender.org) | GPL, free |
| Let Claude drive Blender | Scripts run by Blender in background mode (`-b -P script.py`) first. Optional, for look development: [MCP for Blender](https://github.com/ahujasid/blender-mcp) (formerly blender-mcp; package `mcp-for-blender`), with telemetry off, safe mode on and only Poly Haven ticked | Blender: GPL. MCP for Blender: GPL-3.0-or-later since 2.4.0; includes paid generators that stay off |
| Labels and logo (vector) | [Inkscape](https://inkscape.org); Claude drafts SVG labels | GPL, free |
| Texture painting and cleanup | [Krita](https://krita.org) or [GIMP](https://www.gimp.org) | GPL, free |
| HDRIs, textures, props | [Poly Haven](https://polyhaven.com), [ambientCG](https://ambientcg.com) | CC0 |
| Fonts | [Google Fonts](https://fonts.google.com): Cormorant Garamond, Inter | SIL Open Font License |
| Odd shapes from one image | [TRELLIS.2](https://github.com/microsoft/TRELLIS) via its free Hugging Face demo | MIT (some rendering dependencies use NVIDIA's own licence). Needs an NVIDIA GPU locally, so on a Mac use the online demo. |
| Model compression | [glTF Transform](https://gltf-transform.dev) libraries with [meshoptimizer](https://github.com/zeux/meshoptimizer): Meshopt compression and quantization, run by `tools/assets/model.mjs` (Draco is not used). [KTX-Software](https://github.com/KhronosGroup/KTX-Software) `ktx` for KTX2 textures | MIT (glTF Transform, meshoptimizer), Apache 2.0 (KTX-Software). glTF Transform also brings `sharp` and libvips (LGPL-3.0-or-later): development packages, installed by `npm ci` here and on GitHub, loaded by the code that reads a model file (so `npm run budgets` loads them), and never sent to visitors |
| 3D in the browser | Three.js, plain (no React Three Fiber), on `WebGLRenderer`; pinned to 0.187.x | MIT |
| HTML interface on top | React | MIT |
| Collision and walking | Rapier (`@dimforge/rapier3d-compat`, no React wrapper) and/or three-mesh-bvh; chosen in the grey-box phase | Apache 2.0 / MIT |
| State | Zustand | MIT |
| Build tool | Vite | MIT |
| Animation timelines | [GSAP](https://gsap.com) | Free for commercial use, all plugins (standard "no charge" licence; free but not open source) |
| Springs for held objects | A small helper of our own (`src/engine/spring.ts`); `maath` if more easing helpers are needed | MIT |
| SVG labels to PNG, from a script | resvg | MPL 2.0 |
| Store ambience audio | [Freesound](https://freesound.org) | Per file: prefer CC0, credit CC-BY files |
| Screenshots and visual checks | Playwright, Chrome DevTools, parallax-threejs plugin | Free |

## Not used

| Tool | Why |
| --- | --- |
| Meshy, Tripo, Rodin | Credits or subscriptions |
| Hunyuan3D | Custom licence that excludes the EU, UK and South Korea |
| Paid marketplace models (Fab, CGTrader, TurboSquid) | Cost; branded models are usually "editorial use only" |
| 3D scanning (Object Capture, RealityScan, Polycam) | Excluded by decision |

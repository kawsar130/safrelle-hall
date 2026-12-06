# Tooling

Rule: free tools only, open source where possible. No subscriptions, credits or paid assets. Scanning real objects is not used.

| Job | Tool | Licence |
| --- | --- | --- |
| Modelling, UVs, materials, light baking, glTF export | [Blender](https://www.blender.org) | GPL, free |
| Let Claude drive Blender | [blender-mcp](https://github.com/ahujasid/blender-mcp) (Blender add-on + MCP server) | Open source; check the repo's licence before use |
| Labels and logo (vector) | [Inkscape](https://inkscape.org); Claude drafts SVG labels | GPL, free |
| Texture painting and cleanup | [Krita](https://krita.org) or [GIMP](https://www.gimp.org) | GPL, free |
| HDRIs, textures, props | [Poly Haven](https://polyhaven.com), [ambientCG](https://ambientcg.com) | CC0 |
| Fonts | [Google Fonts](https://fonts.google.com): Cormorant Garamond, Inter | SIL Open Font License |
| Odd shapes from one image | [TRELLIS.2](https://github.com/microsoft/TRELLIS) via its free Hugging Face demo | MIT (some rendering dependencies use NVIDIA's own licence). Needs an NVIDIA GPU locally, so on a Mac use the online demo. |
| Model compression | [glTF Transform](https://gltf-transform.dev) (Draco/Meshopt), [KTX-Software](https://github.com/KhronosGroup/KTX-Software) (KTX2 textures) | MIT / Apache 2.0 |
| 3D in the browser | Three.js, React Three Fiber, drei | MIT |
| Physics and walking | Rapier (`@react-three/rapier`) | Apache 2.0 |
| State | Zustand | MIT |
| Build tool | Vite | MIT |
| Animation timelines | [GSAP](https://gsap.com) | Free for commercial use, all plugins (standard "no charge" licence; free but not open source) |
| Store ambience audio | [Freesound](https://freesound.org) | Per file: prefer CC0, credit CC-BY files |
| Screenshots and visual checks | Playwright, Chrome DevTools, parallax-threejs plugin | Free |

## Not used

| Tool | Why |
| --- | --- |
| Meshy, Tripo, Rodin | Credits or subscriptions |
| Hunyuan3D | Custom licence that excludes the EU, UK and South Korea |
| Paid marketplace models (Fab, CGTrader, TurboSquid) | Cost; branded models are usually "editorial use only" |
| 3D scanning (Object Capture, RealityScan, Polycam) | Excluded by decision |

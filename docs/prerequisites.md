# Prerequisites

As of 2026-12-20. Everything needed before implementation starts: software, packages, MCP servers and settings. All free. Most are open source; the few that are free but not open source are marked, and both kinds are allowed.

- **Status** comes from read-only checks run on this Mac on 2026-12-20. Nothing was installed or changed that day. The rows of Blender, Inkscape and resvg, and the free disk space, were checked again on 2026-12-23, and the row of KTX-Software on 2026-12-24.
- **Latest versions and licences** come from the Homebrew, npm and PyPI public records and project pages opened that day. **Unverified** means the detail was not seen on an opened page.
- `[x]` means installed. `[ ]` means missing or needs action.
- **Four tools have been installed since the first check**, with the owner's go-ahead: Blender, Inkscape and resvg on 2026-12-23, and KTX-Software on 2026-12-24. Their rows give the installed version. No other install command here has been run; each one waits for your go-ahead.

## This Mac

| Item | Value |
| --- | --- |
| Model | Apple M3, 8 cores, Metal 4, built-in display 2560 × 1664 |
| Memory | **8 GB** |
| macOS | 27.3 |
| Free disk space | About 41 GB (2026-12-23, after the installs) |
| Homebrew | 7.0.19 at `/opt/homebrew` |
| Xcode | 27.3, command-line tools present |

**The 8 GB of memory is the main limit.** It affects three things:

- Blender light baking shares that memory with everything else. Close the browser tests while baking.
- Run two agent sessions that write at most, and one headless browser at a time.
- Local AI model generation (TRELLIS.2) is not possible here. See "Optional" below.

## Summary

| Group | Installed | Missing |
| --- | --- | --- |
| Core tools | Homebrew, Node (see note), npm, pnpm, git, GitHub CLI, Python, uv, Deno, jq, ffmpeg, Claude Code | — |
| 3D and 2D authoring | Blender, Inkscape | Krita or GIMP |
| Asset pipeline | resvg, KTX-Software, glTF Transform | — |
| Browsers | Chrome 159, Safari 27.3, Playwright's Chromium | Firefox (optional), Playwright WebKit (optional) |
| MCP servers | Browser, DevTools and three.js tools (through the parallax-threejs plugin) | A Blender server (your decision) |

Downloads still needed for the required items: about 400 MB (Krita 392 MB, the rest small). Blender and Inkscape are installed and take 953 MB and 658 MB on the disk.

## 1. Core tools

| | Tool | For | On this Mac | Latest | Action |
| --- | --- | --- | --- | --- | --- |
| [x] | Homebrew | Installing everything else | 7.0.19 | — | None |
| [ ] | Node.js | Build tools, tests, MCP servers | Default is **22.13.0**; 24.18.0 is also installed through nvm | 26.15.1 (Active LTS), 24.24.0 ([schedule](https://github.com/nodejs/Release)) | **Switch the default to 24.** See below |
| [x] | npm | Packages | 10.9.2 | Ships with Node | None |
| [x] | pnpm (optional) | Faster installs | 10.18.1 | 12.30.1 | None |
| [x] | git | Version control | 2.54.0 (Apple) | 2.56.1 | None |
| [x] | GitHub CLI (optional) | Only if a remote is added | 2.96.0 | 2.108.0 | None |
| [x] | Python 3 | Needed by the Blender MCP server (3.10+) | 3.14.7 | — | None |
| [x] | uv / uvx | Runs the Blender MCP server | 0.13.13 | 0.14.0 | None |
| [x] | Deno | Needed by the parallax-threejs scripts | 2.9.8 | — | None |
| [x] | jq | Used in hook scripts | 1.7.1 | — | None |
| [x] | ffmpeg | Share clips, audio conversion | 9.1 | 9.1 | None |
| [x] | Claude Code | The agents | 2.1.346 | — | None |
| [ ] | git-lfs (optional) | Only if single files pass about 50 MB, such as `.blend` files | Missing | 3.8.1 | When needed |

**Node.** Node 22 is in maintenance and ends on 2027-04-30. The default 22.13.0 is below what the newest three.js devtools server needs (22.18 or later, [registry](https://registry.npmjs.org/threejs-devtools-mcp)). Node 24 fits every tool in this list: Vite 8, Vitest 5, Playwright 1.66, ESLint 10. It is already installed through nvm, so no download is needed:

```bash
nvm alias default 24
```

To update it to the newest 24.x later (a download):

```bash
nvm install 24
```

Use nvm only. Do not also run `brew install node`, or there will be two Nodes on the path. The project should carry an `.nvmrc` file containing `24`.

**git-lfs**, when needed:

```bash
brew install git-lfs && git lfs install
```

GitHub's free plan gives 10 GiB of LFS storage and 10 GiB of LFS bandwidth a month, and blocks files over 100 MiB without LFS ([GitHub](https://docs.github.com/en/billing/concepts/product-billing/git-lfs), [large files](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github)).

## 2. 3D and 2D authoring

| | Tool | For | On this Mac | Latest | Licence | Download |
| --- | --- | --- | --- | --- | --- | --- |
| [x] | **Blender** | Modelling, UVs, materials, light baking, glTF export | 5.3.1, installed 2026-12-23 | 5.3.1 stable; 5.2 is the LTS ([release list](https://projects.blender.org/blender/blender-developer-docs/raw/branch/main/docs/release_notes/index.md)) | GPL (unverified on a page) | 360 MB |
| [x] | **Inkscape** | Labels and logo; text to paths | 1.4.4, installed 2026-12-23 | 1.4.4 | GPL (unverified on a page) | 157 MB |
| [ ] | **Krita** *or* GIMP | Texture painting and clean-up | Both missing | Krita 5.3.5; GIMP 3.2.8 | GPL v3 ([Krita](https://krita.org/en/about/license/)) | 392 MB / 186 MB |

```bash
brew install --cask blender
```

```bash
brew install --cask inkscape
```

```bash
brew install --cask krita
```

One of Krita and GIMP is enough. Krita is the better painter. GIMP is smaller:

```bash
brew install --cask gimp
```

Check Blender after install:

```bash
/Applications/Blender.app/Contents/MacOS/Blender --version
```

Checked on 2026-12-23: Blender 5.3.1 runs without its window, its Python is 3.13, the glTF exporter is present, and Cycles lists the Metal and CPU devices. Inkscape and resvg each turned a test SVG into a PNG. Homebrew also put the commands `blender` and `inkscape` on the path.

Notes:

- The Homebrew cask always installs the newest stable Blender ([cask](https://formulae.brew.sh/api/cask/blender.json)). Record the exact version in the bake scripts so bakes can be repeated.
- Blender runs without its window for scripted work: `-b` for background and `-P script.py` to run a script ([manual](https://projects.blender.org/blender/blender-manual/raw/branch/main/manual/advanced/command_line/arguments.rst)). This is how agents can build assets the same way every time.
- Cycles renders on the Apple Silicon GPU through Metal ([manual](https://projects.blender.org/blender/blender-manual/raw/branch/main/manual/render/cycles/gpu_rendering.rst)). Whether *baking* uses the GPU is unverified.
- Blender's glTF exporter handles transmission, volume, clearcoat, sheen, IOR, Draco and Meshopt. It has **no lightmap option** ([exporter docs](https://raw.githubusercontent.com/KhronosGroup/glTF-Blender-IO/main/docs/blender_docs/scene_gltf2.rst)). Lightmaps need a second UV set and a step in our own code.
- Baking add-ons: Blender's built-in Bake panel is enough to start. The Lightmapper is GPL but may not work on Blender 5 (unverified). SimpleBake appears to be paid only (unverified). Avoid both for now.

## 3. Asset pipeline

| | Tool | For | On this Mac | Latest | Licence |
| --- | --- | --- | --- | --- | --- |
| [x] | **KTX-Software** (`ktx`) | KTX2 textures that stay compressed on the GPU | 4.4.2, installed 2026-12-24 | 4.4.2 | Apache-2.0 (unverified on a page) |
| [x] | **glTF Transform** (library packages) | Make models small and check them | 4.5.1 with `meshoptimizer` 1.3.0, in the project's development packages since 2026-12-26 ([the Phase 1B plan](plans/2026-12-24-real-bottle.md), Task 6) | 4.5.1 | MIT |
| [x] | **resvg** | Turn label SVGs into PNGs from a script | 0.51.0, installed 2026-12-23 | 0.51.0 | MPL-2.0 |
| [ ] | oxipng (optional) | Smaller PNGs without quality loss | Missing | 10.2.1 | MIT |
| [ ] | ImageMagick (optional) | Batch image work | Missing | 7.1.2-38 | ImageMagick licence |
| [ ] | OpenImageIO (optional) | Shrink HDR and EXR environment maps | Missing | 3.2.3.0 | Apache-2.0 |

**KTX-Software has no Homebrew package.** It comes as a signed installer from the Khronos GitHub releases (6.5 MB). The link was checked and exists. This is a download and an admin install, so the owner ran it, on 2026-12-24, with these two commands:

```bash
curl -L -o ~/Downloads/KTX-Software-4.4.2-Darwin-arm64.pkg https://github.com/KhronosGroup/KTX-Software/releases/download/v4.4.2/KTX-Software-4.4.2-Darwin-arm64.pkg
```

```bash
sudo installer -pkg ~/Downloads/KTX-Software-4.4.2-Darwin-arm64.pkg -target /
```

```bash
ktx --version
```

Checked on 2026-12-24: the installer is signed by The Khronos Group and notarized by Apple. The owner installed it. `ktx --version` prints `v4.4.2`, the command is at `/usr/local/bin/ktx`, and it turned a test PNG into a valid KTX2 file with UASTC compression and mipmaps.

The texture commands of glTF Transform's command-line package call `ktx` and need version 4.4.0 or later ([source](https://raw.githubusercontent.com/donmccurdy/glTF-Transform/main/packages/cli/src/transforms/toktx.ts)). This project does not use that package: its build scripts call `ktx create` themselves. The older `toktx` command is being removed.

**glTF Transform** is added to the project in Task 6 of [the Phase 1B plan](plans/2026-12-24-real-bottle.md), as three library packages with `meshoptimizer`, so every agent uses the same version. The owner approved this on 2026-12-24. The command-line package is not used: by its documentation, its one-step command joins meshes, which would break the part names.

```bash
npm install --save-dev --save-exact @gltf-transform/core@4.5.1 @gltf-transform/extensions@4.5.1 @gltf-transform/functions@4.5.1 meshoptimizer@1.3.0
```

A trial in a folder outside the project on 2026-12-24 showed what this brings: 21 packages, about 27 MB. `@gltf-transform/functions` brings the image library `sharp` 0.35.6 (Apache-2.0) and the native library it uses, libvips (`@img/sharp-libvips-*` 1.3.5, LGPL-3.0-or-later), as ready-built files of about 18 MB with no install script. Nothing of them is sent to visitors.

**resvg** and the optional tools:

```bash
brew install resvg
```

```bash
brew install oxipng
```

```bash
brew install imagemagick
```

```bash
brew install openimageio
```

Not needed: gltfpack, basisu and the Draco tools. glTF Transform with `ktx` covers the same work, and Meshopt is preferred over Draco.

## 4. Web packages

These are installed inside the project when the app is scaffolded, not on the Mac. Versions are the latest on 2026-12-20, from the npm registry.

| Package | Version | Licence | Note |
| --- | --- | --- | --- |
| three | 0.187.0 | MIT | **Pin to 0.187.x** |
| vite | 8.4.4 | MIT | Needs Node 20.19+ or 22.12+ |
| typescript | 7.1.2 | Apache-2.0 | A new major line. Take the version the Vite template installs |
| vitest | 5.1.2 | MIT | |
| @playwright/test | 1.66.1 | Apache-2.0 | |
| zustand | 5.1.0 | MIT | Works with or without React |
| react | 19.3.1 | MIT | For the HTML interface |
| three-mesh-bvh | 0.10.1 | MIT | Collision and raycasting |
| @dimforge/rapier3d-compat | 0.21.0 | Apache-2.0 | Physics, without a React wrapper |
| maath (optional) | 0.10.8 | MIT | Easing helpers. The inspection plan uses its own small spring instead |
| postprocessing | 6.39.6 | Zlib | WebGL only. Accepts three.js below 0.188 only |
| stats-gl | 4.2.3 | MIT | Frame-time display in development |
| lil-gui | 0.21.0 | MIT | Debug panel in development |
| @fontsource/cormorant-garamond, @fontsource-variable/inter | 5.3.x | OFL-1.1 | Fonts served from our own site |
| eslint *or* @biomejs/biome | 10.17.0 / 2.6.11 | MIT | Lint and format |

Only if React Three Fiber is kept for the 3D scene (see the decision in the [game-quality doc](research/2026-12-20-aaa-web-game-quality.md)):

| Package | Version | Note |
| --- | --- | --- |
| @react-three/fiber | 9.8.2 | Needs React 19, below 19.4 |
| @react-three/drei | 10.7.9 | |
| @react-three/postprocessing | 3.2.2 | |
| @react-three/rapier | 2.2.0 | No release since November 2025. Licence field empty in the registry (unverified) |

Flags:

- **GSAP** (3.15.1) is free and allowed. It is not open source: its licence is a proprietary "no charge" licence from Webflow ([licence](https://gsap.com/community/standard-license/)). Use it for authored animation timelines.
- **Stale packages to avoid:** howler (last release 2023; use the Web Audio API directly), r3f-perf (2024; use stats-gl), detect-gpu (data from early 2025; use a measured frame rate).
- The three.js WebGPU renderer is still "experimental" ([manual](https://threejs.org/manual/pages/webgpurenderer.html)). Everything above is for the WebGL renderer.

**Playwright browsers.** Chromium is already in the cache (`chromium-1255`), but from an older Playwright. After the project installs Playwright, run this in the project (a download of a few hundred MB):

```bash
npx playwright install chromium
```

Optional, as a stand-in for Safari (unverified that both names can go in one command, so it is separate):

```bash
npx playwright install webkit
```

## 5. Browsers and GPU

| | Item | On this Mac | Note |
| --- | --- | --- | --- |
| [x] | Google Chrome | 159.0.8154.108 | WebGPU is on by default since Chrome 113 |
| [x] | Safari | 27.3 | WebGPU is on by default since Safari 26 |
| [ ] | Firefox (optional) | Missing | WebGPU on Apple Silicon since Firefox 147. `brew install --cask firefox` |
| [x] | GPU | Apple M3, Metal 4 | Supports WebGL 2 and WebGPU |
| [ ] | A real iPhone and a real Android phone | Yours | Needed for phone checks, including opening the link from inside Instagram |

WebGPU support by browser is from the [gpuweb status page](https://github.com/gpuweb/gpuweb/wiki/Implementation-Status).

Two manual checks, once, in Chrome:

- [ ] Open `chrome://gpu`. WebGL, WebGL2 and WebGPU should say "Hardware accelerated".
- [ ] Open `webgpureport.org`. It should list the Apple GPU.

**Headless tests on this Mac.** Chrome's software renderer does not provide WebGL on ARM Macs. Headless tests must use the real GPU with `--enable-gpu` ([chromium-dev](https://groups.google.com/a/chromium.org/g/chromium-dev/c/8eR2GctzGuw)). Screenshot targets made here will only match screenshots made here.

## 6. MCP servers and plugins

| | Server | For | Status | Note |
| --- | --- | --- | --- | --- |
| [x] | Playwright MCP | Drive a browser, take screenshots | Provided by the parallax-threejs plugin (pinned 0.0.78; latest 0.0.88) | Apache-2.0 |
| [x] | Chrome DevTools MCP | Performance traces, console, network | Provided by the plugin (pinned 1.6.0; latest 1.17.0) | BSD-3-Clause. **Sends usage statistics by default**; the plugin does not turn this off |
| [x] | three.js devtools MCP | Scene tree, materials, draw calls, memory | Provided by the plugin (pinned 0.2.1; latest 0.5.0 needs Node 22.18+) | MIT |
| [ ] | Spector (WebGL state capture) | Deep WebGL debugging | **Fails to connect.** Its one-time build was never run | Optional. Skip until needed. The build clones and compiles outside code inside the plugin folder, so it needs your approval |
| [ ] | A Blender server | Let an agent drive Blender | Not installed. Blender itself is installed | Your decision; see below |

Plugins present (synced from your claude.ai account): superpowers 7.1.0, parallax-threejs 0.4.12, and others. See the [workflow doc](research/2026-12-20-agentic-development-workflow.md) for which to use.

What the parallax-threejs plugin needs from the project:

- [ ] `window.scene`, the camera and the renderer exposed in development builds only
- [ ] Every mesh, group and material given a name
- [ ] The dev server on port 3000, or the plugin's port changed. Vite uses 5173 by default
- [ ] Its `init` command run once in the project, after the app is scaffolded. It adds scripts and a `deno.json`

**Blender server.** The project in [tooling.md](tooling.md) was renamed and relicensed. The package is now `mcp-for-blender` (2.6.7, GPL-3.0-or-later). The old command `uvx blender-mcp` installs a frozen older build ([README](https://raw.githubusercontent.com/ahujasid/blender-mcp/main/README.md), [PyPI](https://pypi.org/pypi/mcp-for-blender/json)). If you choose it, these are its documented commands:

```bash
claude mcp add blender uvx mcp-for-blender
```

```bash
uvx mcp-for-blender install-addon
```

Then enable "MCP for Blender" in Blender's add-on preferences. Before using it:

- [ ] Set `DISABLE_TELEMETRY=true` in the server's environment. It sends a small anonymous usage record otherwise.
- [ ] Set `BLENDER_MCP_SAFE_MODE=1`.
- [ ] Tick only **Poly Haven** in its Blender panel. Leave every generator and "Premium" option off; those are paid.
- [ ] Remember it can run any Python inside Blender. Save your work first.

An official Blender Lab server also exists ([readme](https://projects.blender.org/lab/blender_mcp/raw/branch/main/readme.md)). Its requirements could not be read (unverified). A third route needs no server: scripts run by Blender in background mode.

## 7. Project settings to create

Some of these exist now (ticked). The others are not created yet.

- [x] `.nvmrc` containing `24`
- [x] `CLAUDE.md`, under 100 lines, pointing to `docs/README.md`
- [x] `.claude/agents/`, and hooks in `.claude/settings.json`
- [ ] `.claude/rules/` and `.claude/skills/`
- [ ] `.mcp.json` for project MCP servers
- [x] `.gitignore` entries: `node_modules`, `dist`, `test-results`, `.parallax`, `.claude/worktrees/`, `.superpowers/`, `docs/references/moodboard/reels/`
- [ ] `docs/budgets.md` (the budgets are in `docs/budgets.json`)
- [x] `docs/quality-rubric.md`

Things to know about this setup:

- The GitHub repository is public (decided 2026-12-21) and `origin` is set. Changes will go through pull requests once `main` is protected (see [workflow.md](workflow.md)).
- The project is under `~/Desktop`. Background terminal sessions may ask once for macOS permission to read the Desktop folder (System Settings → Privacy & Security → Files and Folders).
- Seven studio reel frames sit in `docs/references/moodboard/reels/` on the owner's machine only. They are private reference: the folder is git-ignored, and the frames were removed from every commit on 2026-12-21. Never commit them.

## 8. Optional

| | Item | For | Note |
| --- | --- | --- | --- |
| [ ] | Audacity 4.0.2 | Editing sound effects | GPLv3. `brew install --cask audacity` (50 MB). Its update check is on by default (3.x notice; version 4 unverified) |
| [ ] | SoX | Batch audio conversion | `brew install sox` |
| [ ] | typescript-language-server | Code intelligence for agents | `npm install --global typescript-language-server typescript` |
| — | Shader language server | GLSL checking | Not needed. The plan is to write almost no custom GLSL, and it needs Rust |

**TRELLIS.2 (odd shapes from one image).** It cannot run on this Mac. The official version needs Linux and an NVIDIA GPU with 24 GB of memory ([repo](https://github.com/microsoft/TRELLIS.2)). A community Mac port needs about 24 GB of unified memory and uses a background-removal model that is non-commercial ([repo](https://github.com/shivampkumar/trellis-mac)). The free route is the online demo, which gives a free Hugging Face account 5 GPU-minutes a day ([docs](https://huggingface.co/docs/hub/spaces-zerogpu)). That is enough for a few odd shapes. Every result needs clean-up in Blender.

## 9. Free accounts you may want

Creating an account is your decision. None is needed to start.

| Account | For | Limits |
| --- | --- | --- |
| Freesound | Downloading sounds needs a login. Each file has its own licence: prefer CC0, credit CC BY, never CC BY-NC ([FAQ](https://freesound.org/help/faq/)) | — |
| Hugging Face | The TRELLIS.2 online demo | 5 GPU-minutes a day |
| Cloudflare | Hosting on Cloudflare Pages | Static files are free and unmetered; **25 MiB per file**, 20,000 files ([limits](https://developers.cloudflare.com/pages/platform/limits/), [billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)) |
| GitHub (you have the CLI) | A private remote as backup | Free LFS: 10 GiB |

Other free hosts are weaker fits: GitHub Pages has a 100 GB a month soft limit and is not meant for commerce sites ([limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)); Netlify's free plan covers roughly 15 GB of traffic a month ([pricing](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/credit-based-pricing-plans/)); Vercel's free plan pauses the site past 100 GB ([limits](https://vercel.com/docs/limits)).

Free asset sources and their terms:

| Source | Licence |
| --- | --- |
| Poly Haven (HDRIs, textures, models) | CC0 ([licence](https://polyhaven.com/license)) |
| ambientCG (textures) | CC0 ([licence](https://docs.ambientcg.com/license/)) |
| Kenney (props, sounds) | CC0 ([support](https://kenney.nl/support)) |
| Freesound | Per file |
| Sonniss GDC audio bundles | Free for commercial projects, but not CC0: no redistribution as sounds, no AI training ([licence](https://sonniss.com/gdc-bundle-license/)) |
| Google Fonts | Mostly SIL Open Font License ([repo](https://github.com/google/fonts)) |

Keep a list of every outside asset with its source, licence and date, starting with the first one.

## Suggested install order

When you approve, in this order. Each line is one command from the sections above.

1. `nvm alias default 24` (no download)
2. Blender (done on 2026-12-23)
3. Inkscape (done on 2026-12-23)
4. Krita or GIMP
5. KTX-Software (done on 2026-12-24)
6. resvg (done on 2026-12-23)
7. Then, inside the project at scaffold time: the web packages, Playwright's Chromium, the parallax-threejs `init`. glTF Transform is added later, in Task 6 of [the Phase 1B plan](plans/2026-12-24-real-bottle.md).
8. A Blender server, only after the decision in section 6

# Safrelle Hall — Fine Provisions

A first-person 3D gourmet market that runs in the browser. You open the door, take a trolley, walk the aisles, pick up a product, turn it in your hands, and put it in your cart.

Safrelle Hall is a showcase store. It does not sell real products and does not take payments.

![The inspection stage: an olive oil bottle beside its product panel](e2e/baselines/inspection-standin-early-harvest-desktop.png)

## Status

In development. The store is built in phases, and each phase is finished to production standard before the next one starts.

| Part | State |
| --- | --- |
| Product inspection stage (turn, look closer, switch variant, add to cart, open the cart) | Built and tested, with a stand-in bottle |
| Final bottle model, real labels and the approved look | Next |
| The walkable store: entrance, trolley, aisles, checkout counter | Planned |

## Run it

You need [Node.js](https://nodejs.org/) 24 (see `.nvmrc`).

```bash
npm ci
npm run dev
```

Then open <http://localhost:3000/>.

`npm ci` also installs any local guard hook that is missing (it never replaces one), and committing then needs a private word list (see the [workflow guide](docs/workflow.md#the-local-guard)).

## Check it

| Command | What it does |
| --- | --- |
| `npm test` | Unit tests |
| `npm run typecheck` | Type check |
| `npm run lint` | Lint |
| `npm run format:check` | Checks the formatting (`npm run format` fixes it) |
| `npm run test:e2e` | Browser tests in Chromium, on the real GPU |
| `npm run build` | Production build into `dist/` |
| `npm run budgets` | Checks the build against the size limits in `docs/budgets.json` |

The browser tests need Playwright's Chromium once: `npx playwright install chromium`.

The screenshots in `e2e/baselines/` were made on an Apple Silicon Mac. On another machine the screenshot comparisons can differ slightly; the other browser tests do not depend on them.

## How it is built

- **3D scene:** plain [three.js](https://threejs.org/) on WebGL, with its own render loop.
- **Interface:** React, for the HTML panels and buttons only.
- **State:** small Zustand stores for the cart, the selection and the settings.
- **Tests:** Vitest for units, Playwright for the browser.

| Folder | What is in it |
| --- | --- |
| `src/` | The app: `stage/` (3D scene), `ui/` (interface), `state/`, `engine/`, `device/`, `audio/`, `data/`, `brand/` |
| `e2e/` | Browser tests and their baseline screenshots |
| `docs/` | The project's source of truth: decisions, brand, product catalog, store layout, lighting, research and plans. Start at [docs/README.md](docs/README.md) |
| `tools/` | The budget check, the local guard (`tools/guard/`) and a small helper for the GitHub checks (`tools/ci/`) |
| `lib/`, `scripts/`, `test/visual/` | Visual-check tooling from parallax-threejs, used during development |

## Contributing and workflow

- [Workflow guide](docs/workflow.md): how a change reaches `main` and becomes a release.
- [Security](SECURITY.md): how to report a problem.
- [Changelog](CHANGELOG.md): what changed.

## Licence

Copyright © 2026 Kawsar Ahmed. All rights reserved. The code is public to be read, not reused; see [LICENSE](LICENSE).

Third-party software keeps its own licence; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

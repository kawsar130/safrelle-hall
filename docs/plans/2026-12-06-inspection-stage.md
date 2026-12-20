# Product Inspection Stage Implementation Plan (Phase 1A)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Revised 2026-12-20** to match the decisions approved that day in [decisions.md](../decisions.md). Status: implemented on branch `worktree-inspection-stage-1a`, awaiting the owner's review and merge. What changed from the 2026-12-06 draft:

- The 3D scene is plain three.js with our own loop. React Three Fiber, drei and `@react-three/test-renderer` are gone. React stays for the HTML interface.
- New: sound, a spring-held feel when rotating, a repeatable test mode, budget tests, quality that adapts to the measured frame rate, and handling of a lost WebGL context.
- Browser tests use the real GPU. The old software-rendering flags do not work on Apple Silicon.
- Node 24, `three` pinned to 0.187.0, dev server on port 3000.
- **The realism target is no longer approved in this plan.** This plan (1A) builds the stage with a stand-in bottle and ends with provisional screenshots. Plan 1B, to be written once Blender and the asset tools are installed, replaces the stand-in with the Blender model and real label finishes, picks the tone mapper, and saves the approved targets to `docs/targets/`.

**Goal:** A standalone web page where a visitor inspects Saffron Hall's hero product (Koroneiki olive oil) in 3D: drag to rotate with a held, springy feel, hear it, switch between two variants, read the product details, and add it to a cart.

**Architecture:** A Vite + React + TypeScript app at the repo root. Product data and label artwork are read straight from `docs/` (the catalog and label SVGs are the single source of truth). A plain three.js stage (`src/stage/`, driven by small pure modules in `src/engine/`) renders a procedural, real-scale bottle in a lit "studio" on one canvas. A React overlay holds the product panel, cart badge and mute button. Zustand vanilla stores hold the cart, the selected variant and settings, and both the stage and React read them. The procedural bottle is a stand-in: plan 1B replaces it with a Blender glTF that keeps the same mesh names.

**Tech Stack:** Node 24, TypeScript, Vite 8, three 0.187.0 (`WebGLRenderer`), React 19 (interface only), Zustand 5, GSAP 3 (add-to-cart timeline only), `@fontsource` (Cormorant Garamond, Inter), Web Audio API, Vitest + Testing Library, Playwright.

**Spec:** [docs/README.md](../README.md) and the docs it indexes, mainly [decisions.md](../decisions.md), [brand-bible.md](../brand/brand-bible.md), [catalog.json](../products/catalog.json), [lighting.md](../scene/lighting.md), [targets/README.md](../targets/README.md), pattern 3 of [immersive-web-patterns.md](../research/immersive-web-patterns.md), and sections 1.5 to 1.7 and 1.11 of [2026-12-20-aaa-web-game-quality.md](../research/2026-12-20-aaa-web-game-quality.md). Visual references: [ciao-product-stage.jpg](../references/moodboard/reels/ciao-product-stage.jpg) (composition) and [ambar-buy-panel.jpg](../references/moodboard/reels/ambar-buy-panel.jpg) (buy panel).

## Before Task 1

- Node 24 is the active Node (`node -v` prints `v24.`). It is installed through nvm; the owner switches the default with `nvm alias default 24`.
- This plan needs none of Blender, Inkscape, KTX-Software or resvg.
- Downloads this plan causes: npm packages for the app, Playwright's Chromium (a few hundred MB), and, in Task 12, the npm packages the parallax-threejs scripts fetch through Deno.

## Global Constraints

- Free dependencies only; no paid services. No runtime requests to external hosts: fonts come from `@fontsource`, studio lighting is built in code, no CDN assets.
- No React Three Fiber, drei or other React wrappers for three.js. `three` is installed with `--save-exact` at 0.187.0, and `@types/three` at the matching version.
- Renderer is `THREE.WebGLRenderer`. No `ShaderMaterial`, no `onBeforeCompile`, no custom GLSL: built-in materials only.
- Product data only from `docs/products/catalog.json`; label art only from `docs/brand/assets/labels/`. No product values hard-coded in components.
- Units: 1 three.js unit = 1 metre; sizes are `size_mm / 1000`.
- Colours exactly as the brand bible: Cellar Green `#1F3A2E`, Parchment `#F4EEE2`, Saffron `#E08A1E`, Aged Brass `#B08D57`, Oxblood `#6B1E2A`, Charcoal `#1E1E1C`, Stone `#8A857C`, Olive band `#5B6B2F`.
- Fonts: Cormorant Garamond 500/600 for product names and titles; Inter 400/500/600 for UI, with tabular figures for prices.
- Saffron appears only on the "Add to cart" button and small highlights.
- Inspection lighting per `lighting.md`: warm (3000 K) soft key light upper left, cool-neutral rim strip behind, low fill, soft contact shadow, product at 55–65% of screen height, background a gradient in the product's category colour.
- Only the glass uses `transmission`. The liquid is an opaque physical material in the variant's colour, because three.js does not draw one transmissive object behind another.
- Glass with transmission: `transmission` 1, `ior` 1.5, `roughness` 0.03, `thickness` 0.003. Glass without: `transparent` true, `opacity` 0.3, `roughness` 0.05. Brass: `metalness` 1, `roughness` 0.35. Uncoated label paper: `roughness` 0.85.
- Every mesh, group and material has a `.name`. Mesh names `glass`, `liquid`, `label`, `cap` are a contract with plan 1B.
- Dev server runs on port 3000 with `strictPort` (the parallax-threejs scripts expect 3000).
- Our own scripts live in `tools/`. The top-level folders `lib/` and `scripts/` are left free for the parallax-threejs scaffold.
- GSAP is used only for the add-to-cart timeline. Motion that follows the hand uses the spring in `src/engine/spring.ts`.
- Sound never plays before the first user gesture and never throws.
- Test mode (`?test=1`) renders the same pixels every time: frozen clock, no idle rotation, no add-to-cart animation, pixel ratio 1, fixed quality level. Code in `src/engine/` and `src/stage/` does not call `Math.random` (the noise burst in `src/audio/` may).
- Tests and baseline screenshots are never edited or deleted to make a run pass. If a test and this plan disagree, stop and report it. Baselines in `e2e/baselines/` change only in a step that says the owner approved.
- Credit line in the footer, exactly: `A concept store.`
- Copy voice: short sentences, concrete facts, no "premium"/"best quality".
- Documents stay in this repo.

## Review Focus

1. **Phone portrait (375 × 812):** the bottle is fully visible and the panel never covers it; the page still scrolls when a finger starts on the canvas. Test in Task 12.
2. **Rapid repeated clicks on "Add to cart":** each click adds exactly one item and the badge updates at once, even while the animation is still playing. Tests in Tasks 2 and 10.
3. **WebGL missing, or lost mid-session (iOS under memory pressure):** the visitor sees a one-line note, still sees the product details and can add to cart. Tests in Tasks 11 and 12.
4. **Label image fails to load:** the bottle renders with a plain parchment label, nothing crashes, no unhandled promise rejection. Tests in Tasks 6 and 12.
5. **Sound unavailable or blocked (no Web Audio, autoplay policy, storage blocked in private mode):** the page is silent and works; no error is thrown. Tests in Tasks 2 and 9.

---

## File Structure

| Path | Responsibility |
| --- | --- |
| `package.json`, `vite.config.ts`, `tsconfig*.json`, `index.html`, `.nvmrc`, `.gitignore` | App scaffold, scripts, Vitest config, Node version |
| `src/main.tsx` | Entry: fonts, global CSS, render `<App>` |
| `src/App.tsx`, `src/App.css` | Page layout: stage or fallback, panel, badge, mute button, footer |
| `src/data/catalog.ts` | Catalog types, validation, lookups, price formatting |
| `src/data/labels.ts` | Label file name → URL, via Vite glob over `docs/brand/assets/labels/` |
| `src/state/cart.ts`, `src/state/selection.ts`, `src/state/settings.ts` | Vanilla stores and their React hooks |
| `src/device/deviceTier.ts`, `src/device/webgl.ts`, `src/device/useReducedMotion.ts` | Device tier, WebGL check, reduced-motion hook |
| `src/device/qualityScaler.ts` | Quality levels and the frame-time scaler |
| `src/brand/theme.ts` | Palette constants, category band colours, stage background |
| `src/engine/clock.ts`, `src/engine/loop.ts` | Clock (real or frozen) and the frame loop |
| `src/engine/spring.ts`, `src/engine/rotationModel.ts` | Spring step and drag-rotate behaviour, no DOM, no three.js renderer |
| `src/stage/bottleGeometry.ts`, `src/stage/materials.ts`, `src/stage/oilBottle.ts` | Real-scale part sizes, materials, the bottle group |
| `src/stage/framing.ts`, `src/stage/studio.ts`, `src/stage/testMode.ts` | Camera distance, studio light rig and contact shadow, URL test options |
| `src/stage/createStage.ts`, `src/stage/addToCartAnimation.ts` | Renderer, scene, input, loop wiring; the GSAP timeline |
| `src/stage/StageCanvas.tsx` | React component that mounts the canvas and owns the stage |
| `src/audio/sound.ts` | Web Audio engine with synthesised placeholder sounds |
| `src/ui/ProductPanel.tsx`, `src/ui/CartBadge.tsx`, `src/ui/MuteButton.tsx`, `src/ui/NoWebGLFallback.tsx` | HTML overlay UI |
| `docs/brand/assets/labels/olive-oil-early-harvest.svg`, `olive-oil-late-harvest.svg` | Label artwork |
| `docs/budgets.json` | The numbers the budget checks enforce |
| `tools/check-budgets.mjs` | Fails the build when download size passes the budget |
| `playwright.config.ts`, `e2e/gpu.spec.ts`, `e2e/inspection.spec.ts`, `e2e/visual.spec.ts`, `e2e/baselines/` | Browser tests and regression screenshots |

Unit tests sit next to their files as `*.test.ts(x)`.

---

### Task 1: Scaffold the app and the catalog data layer

**Files:**
- Create: app scaffold at repo root (`package.json`, `vite.config.ts`, `tsconfig*.json`, `index.html`, `src/main.tsx`), `.nvmrc`, `src/test/setup.ts`
- Create: `src/data/catalog.ts`, `src/data/catalog.test.ts`
- Modify: `docs/products/catalog.json` (hero product variants), `docs/products/README.md`

**Interfaces:**
- Produces:
  - `type ShapeTemplate = 'bottle-bordeaux' | 'bottle-champagne' | 'bottle-oil-square' | 'bottle-vinegar' | 'tin-round' | 'jar-round' | 'bar-sleeve' | 'box-gift'`
  - `type Variant = { id: string; name: string; label: string; overrides: Record<string, string>; colors?: { liquid?: string } }`
  - `type Product = { id: string; name: string; category: string; shape: ShapeTemplate; size_mm: Record<string, number>; volume?: string; weight?: string; price_usd: number; origin: string; fact: string; hero: boolean; sizes_verified: boolean; materials: Record<string, string>; variants: Variant[] }`
  - `type Catalog = { brand: string; currency: 'USD'; products: Product[] }`
  - `class CatalogError extends Error`
  - `validateCatalog(raw: unknown): Catalog` — throws `CatalogError` whose message names the product id
  - `getCatalog(): Catalog`, `getProduct(id: string): Product` (throws if unknown), `getHeroProduct(): Product`, `getVariant(product: Product, variantId: string): Variant` (throws if unknown)
  - `formatPrice(usd: number): string`

- [ ] **Step 1: Check Node** — Run: `node -v` — Expected: starts with `v24.`. If not, stop and report.

- [ ] **Step 2: Scaffold without touching `docs/`**

Run (do not use create-vite's overwrite option, it deletes existing files; if it asks to install and start, answer no):
```bash
npm create vite@latest .scaffold -- --template react-ts
rsync -a .scaffold/ ./ && rm -rf .scaffold
npm install --save-exact three@0.187.0
npm install zustand gsap @fontsource/cormorant-garamond @fontsource/inter
npm install -D --save-exact @types/three@0.187.0
npm install -D vitest jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event @playwright/test
```
Keep the TypeScript version the template installed. Write `24` to `.nvmrc`. Add scripts `"test": "vitest run"`, `"test:e2e": "playwright test"`, `"typecheck": "tsc -b"`, `"budgets": "node tools/check-budgets.mjs"`. In `vite.config.ts` add `server: { port: 3000, strictPort: true }` and `test: { environment: 'jsdom', setupFiles: ['src/test/setup.ts'], include: ['src/**/*.test.{ts,tsx}'] }` (so Vitest never picks up the Playwright files in `e2e/`); `setup.ts` imports `@testing-library/jest-dom/vitest`. Delete the template's demo assets and counter code. Add `node_modules`, `dist`, `test-results`, `playwright-report`, `.parallax`, `.claude/worktrees/`, `.superpowers/` to `.gitignore`.

- [ ] **Step 3: Add variant colours to the hero product in `catalog.json`**

Add `"colors": { "liquid": "#8FA02A" }` to `early-harvest` and `"colors": { "liquid": "#C9A227" }` to `late-harvest` in `olive-oil-koroneiki`. Add one line to `docs/products/README.md`'s field table: `variants[].colors` — exact hex colours for 3D materials (optional).

- [ ] **Step 4: Write the failing tests**

```ts
// src/data/catalog.test.ts
it('finds the hero product', () => expect(getHeroProduct().id).toBe('olive-oil-koroneiki'));
it('has unique product ids and at least one variant each', () => {
  const ids = getCatalog().products.map(p => p.id);
  expect(new Set(ids).size).toBe(ids.length);
  getCatalog().products.forEach(p => expect(p.variants.length).toBeGreaterThan(0));
});
it('reads variant colours', () =>
  expect(getVariant(getHeroProduct(), 'late-harvest').colors?.liquid).toBe('#C9A227'));
it('rejects an unknown shape, naming the product', () => {
  const bad = structuredClone(getCatalog()); bad.products[0].shape = 'teapot' as never;
  expect(() => validateCatalog(bad)).toThrow(/saffron-threads.*shape/);
});
it('rejects a colour that is not a hex code', () => {
  const bad = structuredClone(getCatalog());
  bad.products.find(p => p.hero)!.variants[0].colors = { liquid: 'green' };
  expect(() => validateCatalog(bad)).toThrow(/olive-oil-koroneiki.*colou?r/);
});
it('throws on unknown ids', () => {
  expect(() => getProduct('nope')).toThrow();
  expect(() => getVariant(getHeroProduct(), 'nope')).toThrow();
});
it('formats prices in US dollars', () => expect(formatPrice(38)).toBe('$38.00'));
```

- [ ] **Step 5: Run to verify they fail** — Run: `npx vitest run src/data/catalog.test.ts` — Expected: FAIL, module `./catalog` not found.

- [ ] **Step 6: Implement `src/data/catalog.ts`**

Import the JSON directly (`import raw from '../../docs/products/catalog.json'`), validate once at module load, export the lookups. Validation checks: shape is one of the eight templates, every size is a positive number, price ≥ 0, variant ids unique within a product, `colors.*` match `/^#[0-9A-Fa-f]{6}$/`, exactly one `hero: true`. `formatPrice` uses `Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })`.

- [ ] **Step 7: Run tests and typecheck** — Run: `npx vitest run && npm run typecheck` — Expected: all PASS, no type errors.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: scaffold app and load the product catalog from docs"
```

---

### Task 2: Cart, selection and settings stores

**Files:**
- Create: `src/state/cart.ts`, `src/state/cart.test.ts`, `src/state/selection.ts`, `src/state/selection.test.ts`, `src/state/settings.ts`, `src/state/settings.test.ts`

**Interfaces:**
- Consumes: `getProduct`, `getVariant`, `getHeroProduct` (Task 1)
- Produces (stores are made with `createStore` from `zustand/vanilla`; hooks wrap `useStore` from `zustand`):
  - `type CartLine = { productId: string; variantId: string; quantity: number }`
  - `cartStore` with state `{ lines: CartLine[]; addCount: number }` and actions `add(productId: string, variantId: string): void`, `reset(): void`. `addCount` goes up by one on every successful `add`; the stage watches it to play the animation.
  - `selectCount(state): number`, `selectSubtotalUsd(state): number`
  - `selectionStore` with state `{ productId: string; variantId: string }` and action `selectVariant(variantId: string): void` (throws on an unknown variant of the current product)
  - `settingsStore` with state `{ muted: boolean }` and actions `setMuted(muted: boolean): void`, `toggleMuted(): void`. Persists to `localStorage` key `sh-settings`; reading or writing storage never throws.
  - `useCart<T>(selector): T`, `useSelection<T>(selector): T`, `useSettings<T>(selector): T`

- [ ] **Step 1: Write the failing tests**

```ts
// cart.test.ts (beforeEach: cartStore.getState().reset())
it('adds one item per call and merges the same variant', () => {
  const { add } = cartStore.getState();
  add('olive-oil-koroneiki', 'early-harvest'); add('olive-oil-koroneiki', 'early-harvest');
  const s = cartStore.getState();
  expect(s.lines).toEqual([{ productId: 'olive-oil-koroneiki', variantId: 'early-harvest', quantity: 2 }]);
  expect(selectCount(s)).toBe(2);
  expect(s.addCount).toBe(2);
});
it('keeps variants on separate lines and totals the price', () => {
  const { add } = cartStore.getState();
  add('olive-oil-koroneiki', 'early-harvest'); add('olive-oil-koroneiki', 'late-harvest');
  expect(cartStore.getState().lines).toHaveLength(2);
  expect(selectSubtotalUsd(cartStore.getState())).toBe(76);
});
it('rejects unknown products and leaves the cart unchanged', () => {
  expect(() => cartStore.getState().add('nope', 'x')).toThrow();
  expect(cartStore.getState()).toMatchObject({ lines: [], addCount: 0 });
});
// selection.test.ts
it('starts on the hero product, first variant', () =>
  expect(selectionStore.getState()).toMatchObject({ productId: 'olive-oil-koroneiki', variantId: 'early-harvest' }));
it('switches variant and rejects unknown ones', () => {
  selectionStore.getState().selectVariant('late-harvest');
  expect(selectionStore.getState().variantId).toBe('late-harvest');
  expect(() => selectionStore.getState().selectVariant('nope')).toThrow();
});
// settings.test.ts
it('toggles and remembers mute', () => {
  settingsStore.getState().setMuted(true);
  expect(JSON.parse(localStorage.getItem('sh-settings')!)).toEqual({ muted: true });
});
it('still works when storage throws', () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked'); });
  expect(() => settingsStore.getState().toggleMuted()).not.toThrow();
});
```

- [ ] **Step 2: Run to verify they fail** — `npx vitest run src/state` — Expected: FAIL, modules not found.
- [ ] **Step 3: Implement the three stores**; `add` validates through `getProduct`/`getVariant` before changing state.
- [ ] **Step 4: Run tests** — `npx vitest run src/state` — Expected: PASS.
- [ ] **Step 5: Commit** — `git add src/state && git commit -m "feat: add cart, selection and settings stores"`

---

### Task 3: Device tier, WebGL check, reduced motion, quality scaler

**Files:**
- Create: `src/device/deviceTier.ts`, `src/device/webgl.ts`, `src/device/useReducedMotion.ts`, `src/device/qualityScaler.ts`, `src/device/device.test.ts`

**Interfaces:**
- Produces:
  - `type DeviceTier = 'high' | 'low'`
  - `getDeviceTier(env: { width: number; maxTouchPoints: number; hardwareConcurrency: number }): DeviceTier` — `'low'` when (`maxTouchPoints > 0` and `width < 768`) or `hardwareConcurrency <= 4`
  - `readDeviceTier(): DeviceTier` — reads `window`/`navigator` and calls `getDeviceTier`
  - `isWebGLAvailable(): boolean` — true if a canvas returns a `webgl2` context
  - `usePrefersReducedMotion(): boolean` — `matchMedia('(prefers-reduced-motion: reduce)')`, updates on change
  - `type QualityLevel = { pixelRatio: number; transmission: boolean }`
  - `qualityLevels(tier: DeviceTier): QualityLevel[]` — high: `[{2, true}, {1.5, true}, {1.5, false}, {1, false}]`; low: `[{1.5, false}, {1, false}]`
  - `createQualityScaler(levelCount: number, opts?: { slowMs?: number; window?: number; ignoreAboveMs?: number }): { sample(frameMs: number): number; level(): number }` — defaults `slowMs` 22, `window` 90, `ignoreAboveMs` 250. After each full window, if the average frame time is above `slowMs`, the level goes up by one (never past `levelCount - 1`). The level never goes back down. Samples above `ignoreAboveMs` are dropped (the tab was hidden).

- [ ] **Step 1: Write the failing tests**

```ts
it('treats small touch screens and weak CPUs as low tier', () => {
  expect(getDeviceTier({ width: 390, maxTouchPoints: 5, hardwareConcurrency: 8 })).toBe('low');
  expect(getDeviceTier({ width: 1440, maxTouchPoints: 0, hardwareConcurrency: 4 })).toBe('low');
  expect(getDeviceTier({ width: 1440, maxTouchPoints: 0, hardwareConcurrency: 10 })).toBe('high');
  expect(getDeviceTier({ width: 1024, maxTouchPoints: 5, hardwareConcurrency: 8 })).toBe('high');
});
it('reports no WebGL when the context is missing', () => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  expect(isWebGLAvailable()).toBe(false);
});
it('follows the reduced-motion media query', () => {
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduce'), addEventListener() {}, removeEventListener() {} }));
  const { result } = renderHook(() => usePrefersReducedMotion());
  expect(result.current).toBe(true);
});
it('lists quality levels per tier', () => {
  expect(qualityLevels('high')[0]).toEqual({ pixelRatio: 2, transmission: true });
  expect(qualityLevels('low')).toEqual([{ pixelRatio: 1.5, transmission: false }, { pixelRatio: 1, transmission: false }]);
});
it('steps quality down on slow frames and never back up', () => {
  const s = createQualityScaler(4);
  for (let i = 0; i < 90; i++) s.sample(30);
  expect(s.level()).toBe(1);
  for (let i = 0; i < 900; i++) s.sample(8);
  expect(s.level()).toBe(1);
  for (let i = 0; i < 900; i++) s.sample(40);
  expect(s.level()).toBe(3);
});
it('ignores the long frame after a hidden tab', () => {
  const s = createQualityScaler(4);
  for (let i = 0; i < 89; i++) s.sample(10);
  s.sample(5000);
  s.sample(10);
  expect(s.level()).toBe(0);
});
```

- [ ] **Step 2: Run to verify they fail** — `npx vitest run src/device` — Expected: FAIL.
- [ ] **Step 3: Implement the four files.**
- [ ] **Step 4: Run tests** — Expected: PASS.
- [ ] **Step 5: Commit** — `git add src/device && git commit -m "feat: add device checks and frame-time quality scaler"`

---

### Task 4: Olive oil label artwork

**Files:**
- Create: `docs/brand/assets/labels/olive-oil-early-harvest.svg`, `docs/brand/assets/labels/olive-oil-late-harvest.svg`
- Create: `src/data/labels.ts`, `src/data/labels.test.ts`

**Interfaces:**
- Consumes: `getHeroProduct` (Task 1)
- Produces: `labelUrl(fileName: string): string | undefined`

- [ ] **Step 1: Write the failing test**

```ts
it('resolves a label for every hero variant', () =>
  getHeroProduct().variants.forEach(v => expect(labelUrl(v.label)).toBeTruthy()));
it('returns undefined for a missing label', () => expect(labelUrl('missing.svg')).toBeUndefined());
```

- [ ] **Step 2: Run to verify it fails** — `npx vitest run src/data/labels.test.ts` — Expected: FAIL.

- [ ] **Step 3: Draw the two labels**

Size: `viewBox="0 0 540 1190"` with `width="1080" height="2380"` (the label is 54 mm wide and 119 mm tall, from Task 6's dimensions). Parchment `#F4EEE2` paper. Top to bottom: "SAFFRON HALL" in wide-spaced capitals, Aged Brass; product name "Koroneiki" (large) and "Extra Virgin Olive Oil" (smaller), Cormorant Garamond with Georgia fallback, Charcoal; origin "CRETE, GREECE" in small capitals, Stone; variant name ("Early Harvest" / "Late Harvest"); a 24 px category band, Olive `#5B6B2F` for Early Harvest and Aged Brass `#B08D57` for Late Harvest; bottom "500 ml" and "Cold-pressed in October", Inter with Arial fallback. Webfonts do not load inside SVG textures, so text uses the fallbacks here; plan 1B renders the labels with the real fonts and adds foil and paper texture.

- [ ] **Step 4: Implement `labels.ts`** with `import.meta.glob('../../docs/brand/assets/labels/*.svg', { query: '?url', import: 'default', eager: true })`, keyed by file name.

- [ ] **Step 5: Run the test and look at the labels**

Run: `npx vitest run src/data/labels.test.ts` — Expected: PASS.
Run: `qlmanage -t -s 600 -o "$TMPDIR" docs/brand/assets/labels/*.svg` and view the PNGs — Expected: all text inside the label, nothing clipped, band colours as above.

- [ ] **Step 6: Commit** — `git add docs/brand/assets/labels src/data/labels* && git commit -m "feat: add olive oil label artwork"`

---

### Task 5: Engine core (clock, loop, spring, rotation)

Pure logic. No DOM, no renderer. This is where the "held" feel is decided.

**Files:**
- Create: `src/engine/clock.ts`, `src/engine/loop.ts`, `src/engine/spring.ts`, `src/engine/rotationModel.ts`, `src/engine/engine.test.ts`

**Interfaces:**
- Produces:
  - `interface Clock { now(): number }` (seconds), `realClock(): Clock`, `frozenClock(t?: number): Clock` (always returns `t`, default 0)
  - `createLoop(opts: { clock: Clock; update(dt: number): void; render(): void; raf?: (cb: () => void) => number; caf?: (id: number) => void }): { start(): void; stop(): void; tick(): void }` — `tick` computes `dt` since the last tick, clamps it to 0.1 s, calls `update(dt)` then `render()`. `start` schedules `tick` through `raf` (default `requestAnimationFrame`).
  - `type SpringState = { x: number; v: number }`
  - `stepSpring(s: SpringState, target: number, stiffness: number, damping: number, dt: number): SpringState` — semi-implicit Euler in sub-steps of at most 1/120 s
  - `const ROTATE = { radPerPx: 0.008, pitchLimit: 0.2, stiffness: 120, damping: 14, idleDelayS: 3, idleSpeed: 0.15, tickStep: Math.PI / 12, tickMinGapS: 0.04 }`
  - `createRotationModel(opts: { reducedMotion: boolean; idle: boolean }): { pointerDown(x: number, y: number): void; pointerMove(x: number, y: number): void; pointerUp(): void; update(dt: number): { yaw: number; pitch: number; tick: boolean }; dragging(): boolean }`
    - Dragging moves the *target* yaw and pitch by `radPerPx` per pixel; the shown yaw and pitch follow through `stepSpring`.
    - Target pitch is clamped to ±`pitchLimit`. On `pointerUp` the target pitch returns to 0; target yaw stays.
    - Idle: `idleDelayS` after the last pointer event, target yaw grows by `idleSpeed` rad/s. Never when `reducedMotion` is true or `idle` is false.
    - `tick` is true on an update where the shown yaw crossed a multiple of `tickStep`, at most once per `tickMinGapS`, and never during idle rotation.

- [ ] **Step 1: Write the failing tests**

```ts
const run = (m: ReturnType<typeof createRotationModel>, seconds: number) => {
  let out = m.update(0), ticks = 0;
  for (let i = 0; i < seconds * 60; i++) { out = m.update(1 / 60); if (out.tick) ticks++; }
  return { ...out, ticks };
};
it('ticks the loop with a clamped dt', () => {
  let t = 0; const dts: number[] = [];
  const loop = createLoop({ clock: { now: () => t }, update: dt => dts.push(dt), render() {} });
  loop.tick(); t = 0.016; loop.tick(); t = 5; loop.tick();
  expect(dts[1]).toBeCloseTo(0.016, 5);
  expect(dts[2]).toBe(0.1);
});
it('gives dt 0 on a frozen clock', () => {
  const dts: number[] = [];
  const loop = createLoop({ clock: frozenClock(), update: dt => dts.push(dt), render() {} });
  loop.tick(); loop.tick();
  expect(dts).toEqual([0, 0]);
});
it('springs to the target with a small overshoot and settles', () => {
  let s = { x: 0, v: 0 }, peak = 0;
  for (let i = 0; i < 120; i++) { s = stepSpring(s, 1, 120, 14, 1 / 60); peak = Math.max(peak, s.x); }
  expect(peak).toBeGreaterThan(1);
  expect(peak).toBeLessThan(1.15);
  expect(s.x).toBeCloseTo(1, 2);
});
it('stays finite on a huge step and unchanged on a zero step', () => {
  expect(stepSpring({ x: 0, v: 0 }, 1, 120, 14, 0)).toEqual({ x: 0, v: 0 });
  const s = stepSpring({ x: 0, v: 0 }, 1, 120, 14, 1);
  expect(Math.abs(s.x - 1)).toBeLessThan(1);
});
it('follows a drag and holds the yaw after release', () => {
  const m = createRotationModel({ reducedMotion: false, idle: false });
  m.pointerDown(0, 0); m.pointerMove(100, 0); m.pointerUp();
  expect(run(m, 2).yaw).toBeCloseTo(0.8, 2);
});
it('limits pitch while held and returns it to level on release', () => {
  const m = createRotationModel({ reducedMotion: false, idle: false });
  m.pointerDown(0, 0); m.pointerMove(0, 100);
  expect(run(m, 2).pitch).toBeCloseTo(0.2, 2);
  m.pointerUp();
  expect(run(m, 2).pitch).toBeCloseTo(0, 2);
});
it('ticks once per 15 degrees of turn', () => {
  const m = createRotationModel({ reducedMotion: false, idle: false });
  m.pointerDown(0, 0); m.pointerMove(100, 0); m.pointerUp();
  expect(run(m, 2).ticks).toBeGreaterThanOrEqual(3);
  expect(run(m, 2).ticks).toBe(0);
});
it('turns by itself after 3 idle seconds, silently', () => {
  const m = createRotationModel({ reducedMotion: false, idle: true });
  expect(run(m, 2.5).yaw).toBeCloseTo(0, 6);
  const later = run(m, 2);
  expect(later.yaw).toBeGreaterThan(0.1);
  expect(later.ticks).toBe(0);
});
it('never turns by itself with reduced motion', () => {
  const m = createRotationModel({ reducedMotion: true, idle: true });
  expect(run(m, 6).yaw).toBeCloseTo(0, 6);
});
```

- [ ] **Step 2: Run to verify they fail** — `npx vitest run src/engine` — Expected: FAIL.
- [ ] **Step 3: Implement the four files.** The idle timer and the tick gap count time from the `dt` values passed to `update`, not from a wall clock, so the tests above and test mode behave the same.
- [ ] **Step 4: Run tests** — Expected: PASS.
- [ ] **Step 5: Commit** — `git add src/engine && git commit -m "feat: add loop, spring and drag-rotate model"`

---

### Task 6: Procedural olive oil bottle

**Files:**
- Create: `src/brand/theme.ts`, `src/stage/bottleGeometry.ts`, `src/stage/materials.ts`, `src/stage/oilBottle.ts`, `src/stage/bottle.test.ts`

**Interfaces:**
- Consumes: `Product`, `Variant` (Task 1), `QualityLevel` (Task 3), `labelUrl` (Task 4)
- Produces:
  - `PALETTE` (the eight colours in Global Constraints), `categoryBand(category: string): string` (from the brand bible's label system table; unknown category → Cellar Green), `stageBackground(category: string): { inner: string; outer: string }` — `inner` = band colour, `outer` = Charcoal
  - `type BottleDims = { heightM; widthM; depthM; bodyM; shoulderM; neckM; capM; neckRadiusM; glassM; liquidTopM; labelWidthM; labelHeightM; labelCenterYM }` (all `number`, metres, bottle base at y = 0)
  - `bottleDimensions(size: { height: number; width: number; depth: number }): BottleDims` — body 72%, shoulder 8%, neck 12%, cap 8% of height; neck radius 12 mm; glass 3 mm; liquid top 5 mm below the shoulder top; label 4 mm narrower than the face, 60% of body height, centred at 45% of body height
  - `createBottleMaterials(quality: { transmission: boolean }, liquidHex: string): { glass; liquid; label; cap }` (`THREE.MeshPhysicalMaterial`s named `glass`, `liquid`, `label`, `cap`)
  - `type LoadTexture = (url: string) => Promise<THREE.Texture>`
  - `createOilBottle(product: Product, variant: Variant, quality: { transmission: boolean }, loadTexture: LoadTexture): THREE.Group` — a group named `product` holding meshes named exactly `glass`, `liquid`, `label`, `cap`
  - `setBottleVariant(bottle: THREE.Group, variant: Variant, loadTexture: LoadTexture): void` — liquid colour and label; disposes the label texture it replaces
  - `setBottleQuality(bottle: THREE.Group, quality: { transmission: boolean }): void` — swaps the glass material and disposes the old one
  - `disposeBottle(bottle: THREE.Group): void` — disposes every geometry, material and texture

- [ ] **Step 1: Write the failing tests**

```ts
const d = bottleDimensions({ height: 275, width: 58, depth: 58 });
const p = getHeroProduct();
const ok: LoadTexture = async () => new THREE.Texture();
const names = (g: THREE.Group) => ['glass', 'liquid', 'label', 'cap'].map(n => g.getObjectByName(n) instanceof THREE.Mesh);
const mat = (g: THREE.Group, n: string) => (g.getObjectByName(n) as THREE.Mesh).material as THREE.MeshPhysicalMaterial;
it('builds the bottle at real scale', () => {
  expect(d.heightM).toBeCloseTo(0.275, 4);
  expect(d.bodyM + d.shoulderM + d.neckM + d.capM).toBeCloseTo(d.heightM, 6);
  expect(d.labelWidthM).toBeCloseTo(0.054, 4);
  expect(d.liquidTopM).toBeLessThan(d.bodyM + d.shoulderM);
});
it('uses transmission only when the quality level allows it', () => {
  expect(createBottleMaterials({ transmission: true }, '#8FA02A').glass.transmission).toBe(1);
  const low = createBottleMaterials({ transmission: false }, '#8FA02A').glass;
  expect([low.transmission, low.transparent, low.opacity]).toEqual([0, true, 0.3]);
});
it('colours the oil without transmission and makes the cap brass', () => {
  const m = createBottleMaterials({ transmission: true }, '#C9A227');
  expect(['#' + m.liquid.color.getHexString(), m.liquid.transmission]).toEqual(['#c9a227', 0]);
  expect([m.cap.metalness, m.cap.roughness]).toEqual([1, 0.35]);
});
it('maps categories to stage colours', () =>
  expect(stageBackground('Olive oil and vinegar')).toEqual({ inner: '#5B6B2F', outer: '#1E1E1C' }));
it('builds the four named parts', () =>
  expect(names(createOilBottle(p, p.variants[0], { transmission: false }, ok))).toEqual([true, true, true, true]));
it('keeps a plain parchment label when the image fails', async () => {
  const unhandled = vi.fn(); process.on('unhandledRejection', unhandled);
  const g = createOilBottle(p, p.variants[0], { transmission: false }, async () => { throw new Error('404'); });
  await new Promise(r => setTimeout(r, 0));
  expect(mat(g, 'label').map).toBeNull();
  expect('#' + mat(g, 'label').color.getHexString()).toBe('#f4eee2');
  expect(unhandled).not.toHaveBeenCalled();
});
it('switches variant and frees the old label texture', async () => {
  const first = new THREE.Texture(); const spy = vi.spyOn(first, 'dispose');
  const g = createOilBottle(p, p.variants[0], { transmission: false }, async () => first);
  await new Promise(r => setTimeout(r, 0));
  setBottleVariant(g, p.variants[1], ok);
  await new Promise(r => setTimeout(r, 0));
  expect('#' + mat(g, 'liquid').color.getHexString()).toBe('#c9a227');
  expect(spy).toHaveBeenCalled();
});
it('swaps the glass when quality changes', () => {
  const g = createOilBottle(p, p.variants[0], { transmission: true }, ok);
  setBottleQuality(g, { transmission: false });
  expect(mat(g, 'glass').transmission).toBe(0);
});
```

- [ ] **Step 2: Run to verify they fail** — `npx vitest run src/stage/bottle.test.ts` — Expected: FAIL.

- [ ] **Step 3: Implement**

Body: `RoundedBoxGeometry` from `three/addons/geometries/RoundedBoxGeometry.js`, 6 mm corner radius, 4 segments. Shoulder: `CylinderGeometry` with 4 radial segments rotated 45°, from the body's half-diagonal to the neck radius. Neck and cap: cylinders with 32 radial segments; cap 1 mm wider than the neck. Liquid: the same shapes inset by the glass thickness, up to `liquidTopM`. Label: a plane on the front face, 0.5 mm proud of the glass. The `label` mesh starts with a plain Parchment `#F4EEE2` material; when `loadTexture(labelUrl(variant.label))` resolves, set it as `map` with `colorSpace = THREE.SRGBColorSpace`; if the URL is undefined or the promise rejects, keep the plain material and catch the rejection. If a slower earlier load resolves after a later variant switch, ignore and dispose it. Liquid colour: `variant.colors?.liquid`, else Olive `#5B6B2F`; liquid `roughness` 0.15. Glass with transmission also gets `attenuationColor` `#3F5A2C` and `attenuationDistance` 0.05. Materials per Global Constraints.

- [ ] **Step 4: Run tests** — Expected: PASS.
- [ ] **Step 5: Commit** — `git add src/brand src/stage && git commit -m "feat: add real-scale procedural olive oil bottle"`

---

### Task 7: The stage (renderer, studio light, input, test mode)

**Files:**
- Create: `src/stage/framing.ts`, `src/stage/studio.ts`, `src/stage/testMode.ts`, `src/stage/createStage.ts`, `src/stage/StageCanvas.tsx`, `src/stage/stage.test.ts`
- Modify: `src/App.tsx`, `src/App.css` (render the stage full-window; temporary until Task 8)

**Interfaces:**
- Consumes: Tasks 1–6
- Produces:
  - `cameraDistanceForFill(objectHeightM: number, fovDeg: number, fill: number): number` — distance at which the object fills `fill` of the viewport height
  - `buildStudioRig(): THREE.Scene` — a scene named `studio-rig` with three unlit panels named `key` (warm `#FFB46B` × 3, upper left, rectangle), `rim` (cool-neutral `#E8F0FF` × 2, thin strip behind) and `fill` (white × 0.3, front); all `toneMapped: false`
  - `createStudioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture` — `PMREMGenerator.fromScene(buildStudioRig())`, generator disposed after use
  - `createContactShadow(radiusM: number): THREE.Mesh` — a mesh named `contact-shadow`: a flat disc at y = 0.0005 with a radial-gradient `CanvasTexture`, black at 50% opacity in the centre to clear at the edge
  - `type TestMode = { enabled: boolean; variant?: string; tone: 'agx' | 'neutral'; quality?: number }`
  - `parseTestMode(search: string): TestMode` — reads `test=1`, `variant`, `tone`, `quality`; unknown or missing `tone` → `'agx'`
  - `type StageOptions = { product: Product; variant: Variant; tier: DeviceTier; reducedMotion: boolean; test: TestMode; onGrab?(): void; onRelease?(): void; onTick?(): void; onContextLost?(): void }`
  - `type StageStats = { calls: number; triangles: number; frameMs: number; level: number; renderer: string }`
  - `type Stage = { setVariant(v: Variant): void; playAddToCart(): void; resize(): void; stats(): StageStats; dispose(): void }`
  - `createStage(canvas: HTMLCanvasElement, opts: StageOptions): Stage`
  - `<StageCanvas onContextLost={() => void} />` (named export) — mounts a `<canvas data-testid="stage-canvas">`, creates the stage, keeps it in step with `selectionStore` and `cartStore.addCount`, and disposes it on unmount

- [ ] **Step 1: Write the failing tests**

```ts
it('frames a 275 mm bottle at 60% of a 30° view', () =>
  expect(cameraDistanceForFill(0.275, 30, 0.6)).toBeCloseTo(0.855, 3));
it('builds the three studio lights', () => {
  const rig = buildStudioRig();
  expect(['key', 'rim', 'fill'].map(n => !!rig.getObjectByName(n))).toEqual([true, true, true]);
});
it('reads test options from the URL', () => {
  expect(parseTestMode('?test=1&variant=late-harvest&tone=neutral&quality=2'))
    .toEqual({ enabled: true, variant: 'late-harvest', tone: 'neutral', quality: 2 });
  expect(parseTestMode('?tone=sepia')).toEqual({ enabled: false, tone: 'agx' });
});
```

- [ ] **Step 2: Run to verify they fail** — `npx vitest run src/stage/stage.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement `framing.ts`, `studio.ts`, `testMode.ts`** — `cameraDistanceForFill` is `(h / fill) / 2 / tan(fov / 2)`.
- [ ] **Step 4: Run tests** — Expected: PASS.

- [ ] **Step 5: Build `createStage`**

- Renderer: `new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })`; `toneMapping` is `THREE.AgXToneMapping` or `THREE.NeutralToneMapping` from `opts.test.tone`.
- Scene named `inspection`; `scene.environment = createStudioEnvironment(renderer)`. Camera `PerspectiveCamera` with fov 30, at `cameraDistanceForFill(height, 30, 0.6)`, looking at the bottle's mid-height.
- Content: `createOilBottle(...)` with `new THREE.TextureLoader().loadAsync` as the loader; `createContactShadow` sized to the bottle's footprint.
- Input: pointer events on the canvas feed `createRotationModel({ reducedMotion, idle: !test.enabled })`. Call `onGrab` on pointer down, `onRelease` on pointer up, `onTick` when `update` returns `tick: true`. The canvas has CSS `touch-action: pan-y`, so a vertical swipe on a phone scrolls the page and a horizontal one rotates the bottle.
- Loop: `createLoop` with `realClock()`, or `frozenClock()` in test mode. Each update applies yaw and pitch to the `product` group.
- Quality: levels from `qualityLevels(tier)`. Outside test mode, feed each frame time to `createQualityScaler`; on a level change set the pixel ratio to `min(devicePixelRatio, level.pixelRatio)` and call `setBottleQuality`. In test mode the pixel ratio is exactly 1 and the level is `test.quality ?? 0`, never changed.
- `resize()` reads the canvas's client size; a `ResizeObserver` calls it.
- Ready signal: after the first frame drawn once the label load has settled, set `canvas.dataset.rendered = 'true'`.
- `stats()`: `renderer.info.render.calls`, `.triangles`, the average frame time over the last 60 frames, the quality level, and the GPU name from the `WEBGL_debug_renderer_info` extension (`''` if unavailable).
- Context loss: on `webglcontextlost`, call `preventDefault()`, stop the loop and call `onContextLost`.
- Debug globals, only when `import.meta.env.DEV` or `test.enabled`: `window.scene`, `window.__THREE_CAMERA__`, `window.__renderer__`, `window.__stage`.
- `dispose()`: stop the loop, remove listeners and the observer, `disposeBottle`, dispose the environment and shadow textures, `renderer.dispose()`. It must be safe to create a second stage on a new canvas afterwards (React StrictMode mounts twice in development).
- `playAddToCart()` does nothing yet; Task 10 fills it in.

- [ ] **Step 6: Build `StageCanvas`**

Reads the product and variant from `selectionStore`. If `test.variant` names a real variant, it first calls `selectionStore.getState().selectVariant(test.variant)`, so the panel and the bottle agree. Reads the tier from `readDeviceTier()`, reduced motion from `usePrefersReducedMotion()`, and `parseTestMode(location.search)`. Subscribes to `selectionStore` → `stage.setVariant`, and to `cartStore` → `stage.playAddToCart()` when `addCount` goes up. The container's CSS background is `radial-gradient(circle at 50% 45%, inner, outer 75%)` from `stageBackground(product.category)`.

- [ ] **Step 7: Visual check against the reference**

Run: `npm run dev`, open `http://localhost:3000` in the browser pane, screenshot at 1440 × 900.
Expected, compared with `ciao-product-stage.jpg`: bottle centred and about 60% of the height; olive-to-charcoal background; warm highlight on the upper-left glass edges and a thin rim light on the right edge; **green-gold oil clearly visible through the glass**; soft shadow under the base. Dragging rotates with a slight lag and settle; a vertical drag tilts at most a little and returns to level; idle spin starts after 3 s. Then open `http://localhost:3000/?test=1`: no spin, and two screenshots a second apart are identical. Report the screenshots; do not judge the look as approved.

- [ ] **Step 8: Commit** — `git add src && git commit -m "feat: add inspection stage with studio lighting and held rotation"`

---

### Task 8: Product panel and variant switching

**Files:**
- Create: `src/ui/ProductPanel.tsx`, `src/ui/CartBadge.tsx`, `src/ui/MuteButton.tsx`, `src/ui/ui.test.tsx`
- Modify: `src/App.tsx`, `src/App.css`, `src/main.tsx`

**Interfaces:**
- Consumes: `Product`, `formatPrice` (Task 1), stores and hooks (Task 2), `StageCanvas` (Task 7)
- Produces:
  - `<ProductPanel product={Product} variantId={string} onSelectVariant={(id: string) => void} onAddToCart={() => void} />`
  - `<CartBadge count={number} />` — `aria-label="Cart, {n} items"` (`1 item` when n = 1)
  - `<MuteButton muted={boolean} onToggle={() => void} />` — a button with `aria-pressed={muted}` and accessible name `Mute sound`
  - `App` (default export of `src/App.tsx`) layout: stage, panel, badge, mute button, footer with the credit line

- [ ] **Step 1: Write the failing tests**

```tsx
const p = getHeroProduct();
it('shows the product facts from the catalog', () => {
  render(<ProductPanel product={p} variantId="early-harvest" onSelectVariant={vi.fn()} onAddToCart={vi.fn()} />);
  ['Koroneiki Extra Virgin Olive Oil', '$38.00', '500 ml', 'Crete, Greece', 'Cold-pressed in October']
    .forEach(t => expect(screen.getByText(t)).toBeInTheDocument());
});
it('offers variants as a radio group', async () => {
  const onSelect = vi.fn();
  render(<ProductPanel product={p} variantId="early-harvest" onSelectVariant={onSelect} onAddToCart={vi.fn()} />);
  expect(screen.getByRole('radio', { name: 'Early Harvest' })).toBeChecked();
  await userEvent.click(screen.getByRole('radio', { name: 'Late Harvest' }));
  expect(onSelect).toHaveBeenCalledWith('late-harvest');
});
it('calls add once per click', async () => {
  const onAdd = vi.fn();
  render(<ProductPanel product={p} variantId="early-harvest" onSelectVariant={vi.fn()} onAddToCart={onAdd} />);
  const btn = screen.getByRole('button', { name: 'Add to cart' });
  await userEvent.click(btn); await userEvent.click(btn);
  expect(onAdd).toHaveBeenCalledTimes(2);
});
it('labels the cart badge', () => {
  render(<CartBadge count={1} />);
  expect(screen.getByLabelText('Cart, 1 item')).toHaveTextContent('1');
});
it('shows the mute state', async () => {
  const onToggle = vi.fn();
  render(<MuteButton muted={true} onToggle={onToggle} />);
  const b = screen.getByRole('button', { name: 'Mute sound' });
  expect(b).toHaveAttribute('aria-pressed', 'true');
  await userEvent.click(b);
  expect(onToggle).toHaveBeenCalledTimes(1);
});
```

- [ ] **Step 2: Run to verify they fail** — `npx vitest run src/ui` — Expected: FAIL.

- [ ] **Step 3: Implement**

Panel content, following `ambar-buy-panel.jpg`: product name (Cormorant Garamond 600), price (Inter 600, tabular), spec rows Volume / Origin / Note (the `fact`; row labels in Inter small caps, Stone; each value appears once in the panel, so there is no separate origin line under the name), variant radio group, then "Add to cart" (Saffron background, Charcoal text, Inter 600). Panel on Parchment `#F4EEE2` at 92% opacity, 8 px corners. In `main.tsx` import the Latin subsets only, to keep the download small: `@fontsource/cormorant-garamond/latin-500.css`, `/latin-600.css`, `@fontsource/inter/latin-400.css`, `/latin-500.css`, `/latin-600.css`. Desktop (≥ 768 px wide): stage fills the window, panel fixed on the left, 380 px wide, vertically centred; badge top right with the mute button beside it; footer bottom centre with `A concept store.` Wire `onSelectVariant` to `selectVariant`, `onAddToCart` to `cartStore.getState().add(productId, variantId)`, and the mute button to `settingsStore`.

> Changed 2026-12-20: the side-by-side layout is now used only at 1024 px wide and up in landscape, and the panel can scroll. See [decisions.md](../decisions.md) (R13).

- [ ] **Step 4: Run tests** — Expected: PASS.
- [ ] **Step 5: Visual check** — dev server at 1440 × 900: panel matches the buy-panel reference in order and weight; switching to Late Harvest changes the label band to brass and the oil to golden yellow.
- [ ] **Step 6: Commit** — `git add src && git commit -m "feat: add product panel, variant switching, cart badge and mute button"`

---

### Task 9: Sound

Placeholder sounds are made in code, so no audio files are needed yet. Recorded sounds replace them in a later phase behind the same `play` names.

**Files:**
- Create: `src/audio/sound.ts`, `src/audio/sound.test.ts`
- Modify: `src/App.tsx`, `src/stage/StageCanvas.tsx`

**Interfaces:**
- Consumes: `settingsStore` (Task 2), `StageOptions.onGrab/onRelease/onTick` (Task 7)
- Produces:
  - `type SoundName = 'grab' | 'release' | 'tick' | 'add'`
  - `createSound(makeContext?: () => AudioContext): { unlock(): void; play(name: SoundName): void; setMuted(muted: boolean): void; unlocked(): boolean }` — default `makeContext` is `() => new AudioContext()`
  - `sound` — the one shared instance used by the app

- [ ] **Step 1: Write the failing tests**

```ts
const fake = () => {
  const counts = { osc: 0, noise: 0 };
  const node = () => ({ connect: (n: unknown) => n, start() {}, stop() {}, frequency: { value: 0 }, Q: { value: 0 }, type: '',
    gain: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, buffer: null });
  const ctx = { currentTime: 0, sampleRate: 48000, destination: {}, state: 'running', resume: async () => {},
    createOscillator: () => { counts.osc++; return node(); }, createBufferSource: () => { counts.noise++; return node(); },
    createGain: node, createBiquadFilter: node,
    createBuffer: () => ({ getChannelData: () => new Float32Array(600) }) };
  return { ctx: ctx as unknown as AudioContext, counts };
};
it('is silent before the first gesture', () => {
  const f = fake(); const s = createSound(() => f.ctx);
  s.play('grab');
  expect(f.counts.osc).toBe(0);
});
it('plays two glass partials on grab once unlocked', () => {
  const f = fake(); const s = createSound(() => f.ctx);
  s.unlock(); s.play('grab');
  expect(f.counts.osc).toBe(2);
});
it('plays a noise burst for the tick and three tones for add', () => {
  const f = fake(); const s = createSound(() => f.ctx);
  s.unlock(); s.play('tick');
  expect([f.counts.osc, f.counts.noise]).toEqual([0, 1]);
  s.play('add');
  expect(f.counts.osc).toBe(3);
});
it('plays nothing when muted', () => {
  const f = fake(); const s = createSound(() => f.ctx);
  s.unlock(); s.setMuted(true); s.play('add');
  expect(f.counts.osc).toBe(0);
});
it('never throws when Web Audio is missing', () => {
  const s = createSound(() => { throw new Error('no audio'); });
  expect(() => { s.unlock(); s.play('grab'); }).not.toThrow();
  expect(s.unlocked()).toBe(false);
});
```

- [ ] **Step 2: Run to verify they fail** — `npx vitest run src/audio` — Expected: FAIL.

- [ ] **Step 3: Implement `sound.ts`**

`unlock()` creates the context on its first call and calls `resume()`. Every voice goes through one master gain of 0.8 and ends with an exponential ramp to 0.0001. Recipes:

| Name | Voices |
| --- | --- |
| `grab` | Sine 2100 Hz at gain 0.12 and sine 5300 Hz at gain 0.05, both decaying over 0.18 s |
| `release` | Sine 1500 Hz at 0.08 and sine 3900 Hz at 0.03, decaying over 0.14 s |
| `tick` | 12 ms of white noise through a band-pass filter at 3500 Hz, Q 2, gain 0.04 |
| `add` | Sine 110 Hz at 0.2 decaying over 0.25 s; then sine 880 Hz and, 0.12 s later, sine 1320 Hz, each at 0.06 decaying over 0.3 s |

- [ ] **Step 4: Wire it**

In `App`: the first `pointerdown` or `keydown` on the document calls `sound.unlock()`; `settingsStore` changes call `sound.setMuted`, including once at start; `onAddToCart` calls `sound.play('add')` after the cart update. In `StageCanvas`: pass `onGrab`, `onRelease` and `onTick` that call `sound.play('grab' | 'release' | 'tick')`.

- [ ] **Step 5: Run tests** — `npx vitest run` — Expected: all PASS.
- [ ] **Step 6: Listen** — dev server: a glass sound on grab and on release, soft ticks while turning, a low thump and two notes on "Add to cart", silence after pressing the mute button and after a reload with mute on. No sound before the first click.
- [ ] **Step 7: Commit** — `git add src && git commit -m "feat: add placeholder interaction sounds with mute"`

---

### Task 10: Add-to-cart animation

**Files:**
- Create: `src/stage/addToCartAnimation.ts`, `src/app.test.tsx`
- Modify: `src/stage/createStage.ts`, `src/App.css`

**Interfaces:**
- Consumes: the `product` group (Task 6), `Stage.playAddToCart` (Task 7), `cartStore` (Task 2)
- Produces: `createAddToCartAnimation(target: THREE.Object3D, enabled: boolean): { play(): void; kill(): void }`

- [ ] **Step 1: Write the failing tests**

```tsx
// src/app.test.tsx — stub the 3D canvas, jsdom has no WebGL
const webgl = vi.hoisted(() => ({ available: true }));
vi.mock('./stage/StageCanvas', () => ({ StageCanvas: () => <div data-testid="stage" /> }));
vi.mock('./device/webgl', () => ({ isWebGLAvailable: () => webgl.available }));
beforeEach(() => { cartStore.getState().reset(); webgl.available = true; });
it('updates the badge at once on every click', async () => {
  render(<App />);
  const btn = screen.getByRole('button', { name: 'Add to cart' });
  await userEvent.click(btn); await userEvent.click(btn);
  expect(screen.getByLabelText('Cart, 2 items')).toBeInTheDocument();
});
it('does not animate when disabled', () => {
  const spy = vi.spyOn(gsap, 'timeline');
  createAddToCartAnimation(new THREE.Group(), false).play();
  expect(spy).not.toHaveBeenCalled();
});
it('restarts cleanly when played again mid-way', () => {
  const kill = vi.fn();
  const chain = { to: () => chain, kill };
  vi.spyOn(gsap, 'timeline').mockReturnValue(chain as never);
  const a = createAddToCartAnimation(new THREE.Group(), true);
  a.play(); a.play();
  expect(kill).toHaveBeenCalledTimes(1);
});
```

- [ ] **Step 2: Run to verify they fail** — `npx vitest run src/app.test.tsx` — Expected: FAIL.

- [ ] **Step 3: Implement**

`play()` kills any running timeline, resets the target's position and scale, then runs a GSAP timeline on the product group: 0.08 s up by 0.01 m (`power1.out`, the anticipation); 0.35 s down by 0.08 m and scale to 0.9 (`power2.in`); 0.25 s on down out of frame (y −0.45 m); then 0.5 s rise back in from below to rest and scale 1 (`back.out(1.4)`, a slight overshoot). `createStage` builds it with `enabled = !reducedMotion && !test.enabled` and `playAddToCart()` calls `play()`; `dispose()` calls `kill()`. The badge does a 0.3 s scale bump (1 → 1.2 → 1) via a CSS class, skipped under `prefers-reduced-motion`. The cart updates before the animation starts, never after it.

- [ ] **Step 4: Run tests** — Expected: PASS.
- [ ] **Step 5: Visual check** — clicking "Add to cart" lifts the bottle slightly, drops it out of frame and brings it back within about 1.2 s; clicking during the animation restarts it cleanly and adds one more; with the system's reduced-motion setting on, nothing moves and the count still goes up.
- [ ] **Step 6: Commit** — `git add src && git commit -m "feat: animate add to cart"`

---

### Task 11: No-WebGL fallback, lost context and phone layout

**Files:**
- Create: `src/ui/NoWebGLFallback.tsx`
- Modify: `src/App.tsx`, `src/App.css`, `src/app.test.tsx`

**Interfaces:**
- Consumes: `isWebGLAvailable` (Task 3), `ProductPanel` (Task 8), `StageCanvas`'s `onContextLost` (Task 7)
- Produces: `<NoWebGLFallback />` — shows exactly `The 3D view needs WebGL. You can still add this product to your cart.`

- [ ] **Step 1: Write the failing tests**

```tsx
// added to src/app.test.tsx. Change the StageCanvas mock so it exposes the callback:
// StageCanvas: (props: { onContextLost(): void }) => <button data-testid="stage" onClick={props.onContextLost} />
const note = 'The 3D view needs WebGL. You can still add this product to your cart.';
it('keeps the panel working without WebGL', async () => {
  webgl.available = false;
  render(<App />);
  expect(screen.getByText(note)).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Add to cart' }));
  expect(screen.getByLabelText('Cart, 1 item')).toBeInTheDocument();
});
it('falls back when the WebGL context is lost', async () => {
  render(<App />);
  await userEvent.click(screen.getByTestId('stage'));
  expect(screen.getByText(note)).toBeInTheDocument();
  expect(screen.queryByTestId('stage')).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Add to cart' }));
  expect(screen.getByLabelText('Cart, 1 item')).toBeInTheDocument();
});
```

- [ ] **Step 2: Run to verify they fail** — Expected: FAIL.
- [ ] **Step 3: Implement** — `App` checks `isWebGLAvailable()` once and keeps a `lost` state set by `onContextLost`; in either case it renders the fallback (on the category gradient) in place of the stage. Phone layout (< 768 px wide): stage on top at `60svh`, panel below it in normal flow, full width, no overlap; badge and mute button stay top right.
  > Changed 2026-12-20: the stacked layout is used below 1024 px wide and in portrait, not below 768 px. See [decisions.md](../decisions.md) (R13).
- [ ] **Step 4: Run tests** — `npx vitest run` — Expected: all PASS.
- [ ] **Step 5: Commit** — `git add src && git commit -m "feat: add WebGL fallback, lost-context handling and phone layout"`

---

### Task 12: Browser tests, budgets, provisional screenshots

**Files:**
- Create: `playwright.config.ts`, `e2e/gpu.spec.ts`, `e2e/inspection.spec.ts`, `e2e/visual.spec.ts`, `docs/budgets.json`, `tools/check-budgets.mjs`
- Create (after the owner looks): `e2e/baselines/*.png`
- Modify: `docs/targets/README.md`, `docs/decisions.md`, `docs/README.md`

**Interfaces:**
- Consumes: the whole page from Tasks 1–11; `window.__stage.stats()` and `canvas.dataset.rendered` (Task 7)

- [ ] **Step 1: Write the budgets file**

```json
{
  "inspectionStage": {
    "drawCallsMax": 20,
    "trianglesMax": 100000,
    "frameMsMax": 33,
    "initialJsGzipKbMax": 500,
    "distGzipKbMax": 2000,
    "largestFileMbMax": 25
  }
}
```

`tools/check-budgets.mjs` reads this file and `dist/`: it fails (exit code 1, one line per failure) if the gzip size of all `.js` files passes `initialJsGzipKbMax`, the gzip size of everything in `dist/` passes `distGzipKbMax`, or any single file passes `largestFileMbMax`. It prints the three measured numbers on success.

- [ ] **Step 2: Configure Playwright**

`testDir: 'e2e'`. Projects: `desktop` (1440 × 900) and `phone` (375 × 812, `isMobile: true`, `hasTouch: true`, `deviceScaleFactor: 1`). `use: { baseURL: 'http://localhost:3000', channel: 'chromium', launchOptions: { args: ['--enable-gpu'] } }`. `webServer: { command: 'npm run dev', port: 3000, reuseExistingServer: true }`. `snapshotPathTemplate: 'e2e/baselines/{arg}-{projectName}{ext}'`. `expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.001, threshold: 0.1, animations: 'disabled' } }`. `visual.spec.ts` is excluded by default (`grepInvert: /@visual/`). Run `npx playwright install chromium` once.

- [ ] **Step 3: Write the GPU guard** (`e2e/gpu.spec.ts`)

Opens `/?test=1`, waits for `canvas[data-rendered="true"]`, reads `window.__stage.stats().renderer` and expects it to be non-empty and not to match `/swiftshader|llvmpipe|software/i`.

Run: `npx playwright test e2e/gpu.spec.ts` — Expected: PASS on both projects. If it fails, add `headless: false` to `use` and run again. Do not change the test, and do not add software-rendering flags: they do not provide WebGL on Apple Silicon.

- [ ] **Step 4: Write the browser tests** (`e2e/inspection.spec.ts`)

- `switches variant and adds twice`: click radio "Late Harvest" → it is checked; click "Add to cart" twice → `getByLabel('Cart, 2 items')` visible.
- `works with reduced motion`: `page.emulateMedia({ reducedMotion: 'reduce' })`, add once → `Cart, 1 item`.
- `survives a missing label`: `page.route('**/olive-oil-*.svg', r => r.abort())` → canvas reaches `data-rendered="true"`, panel visible, no `pageerror` events.
- `falls back when the context is lost`: on `/?test=1`, run `window.__renderer__.getContext().getExtension('WEBGL_lose_context').loseContext()` → the fallback note is visible; "Add to cart" still gives `Cart, 1 item`.
- `mute is remembered`: click "Mute sound" → `aria-pressed="true"`; reload → still `true`.
- `phone layout does not cover the bottle` (phone project only): the canvas's bounding box bottom ≤ the panel's top; a vertical swipe that starts on the canvas increases `window.scrollY`.
- `shows the credit line`: footer text `A concept store.`
- `test mode is repeatable`: on `/?test=1`, two canvas screenshots 500 ms apart are byte-identical.
- `stays inside the render budgets`: on `/?test=1`, `stats().calls` ≤ `drawCallsMax` and `stats().triangles` ≤ `trianglesMax`, both read from `docs/budgets.json`.
- `keeps a playable frame rate`: on `/` (not test mode), after 3 s, `stats().frameMs` ≤ `frameMsMax`. Attach the measured value to the report with `test.info().annotations`.

- [ ] **Step 5: Run** — `npm run test:e2e` — Expected: all PASS on both projects.

- [ ] **Step 6: Write the regression spec and capture provisional screenshots**

`e2e/visual.spec.ts` (tag `@visual`), on `/?test=1`, for each of `variant=early-harvest` and `variant=late-harvest`: wait for `canvas[data-rendered="true"]`, then `await expect(page).toHaveScreenshot('inspection-standin-<variant>.png')`. A second test, not a comparison, saves `/?test=1&tone=agx` and `/?test=1&tone=neutral` to `test-results/provisional/tone-<tone>-<project>.png` with `page.screenshot`.

Run: `npx playwright test e2e/visual.spec.ts --grep @visual --update-snapshots` once, to create the first baselines. Show the baselines and the four tone images to the project owner. These are provisional: they show the stand-in bottle, and the tone mapper is chosen in plan 1B on the real asset. Commit the baselines only after the owner has looked at them. From then on, never run `--update-snapshots` without the owner's approval; a changed screenshot is reported, not accepted.

- [ ] **Step 7: Check the build budgets** — Run: `npm run build && npm run budgets` — Expected: exit code 0 and three numbers printed, each under its limit.

- [ ] **Step 8: Wire the parallax-threejs scripts** (lead session, not a subagent)

Run the plugin's `init` command in the project. It copies `lib/`, `scripts/` and `test/visual/` into the repo and creates or merges `deno.json`; it copies a `.mcp.json` only if none exists. Report what it copied, skipped and flagged. Then, with the dev server running: `deno task checkpoint -- inspection-standin` — Expected: a `.json` and a `.png` in `.parallax/checkpoints/`, with an object count that includes `glass`, `liquid`, `label`, `cap`, and a draw-call count. If Deno asks to fetch npm packages, that is expected. If the checkpoint fails, report the error and leave the scripts in place; do not edit the plugin's files to force it.

- [ ] **Step 9: Update docs**

- `docs/targets/README.md`: add a short section saying that regression baselines live in `e2e/baselines/` and are compared by `e2e/visual.spec.ts` in test mode on this Mac, and that approved look targets are saved to `docs/targets/` in plan 1B. Keep the inspection row's status as "Reference only, no screenshot yet".
- `docs/decisions.md` (newest first): inspection camera FOV 30° (narrow, product-photo look); procedural bottle is a stand-in, mesh names `glass`, `liquid`, `label`, `cap` are kept by the Blender model; fonts bundled with `@fontsource` (no font CDN); only the glass uses transmission, the liquid is opaque; placeholder sounds are synthesised until recordings replace them; regression screenshots use the real GPU and are valid on this Mac only.
- `docs/README.md`: add an index row for `budgets.json`.

- [ ] **Step 10: Final check and commit**

Run: `npx vitest run && npm run typecheck && npm run test:e2e && npm run build && npm run budgets` — Expected: all PASS, build succeeds, budgets pass. If the owner has not yet looked at the baselines from Step 6, leave `e2e/baselines/` out of this commit and commit it after they have.
```bash
git add -A
git commit -m "test: add browser tests, budgets and provisional baselines for the inspection stage"
```

- [ ] **Step 11: Owner check on a real phone** (optional now, required in plan 1B)

Run `npm run dev -- --host` and open the printed network address on a phone on the same Wi-Fi. Report what the owner sees: frame rate feel, rotation by swipe, scroll past the canvas, sound after the first tap.

---

## Out of Scope (plan 1B and later)

**Plan 1B — hero asset and target approval** (needs Blender, KTX-Software, resvg and Inkscape installed):

- Blender model of `bottle-oil-square`, built by a script run in Blender's background mode, replacing the procedural bottle (same mesh names).
- Labels rendered with the real fonts, with a foil (metalness) mask and a paper normal map.
- The asset pipeline: glTF Transform with Meshopt geometry and KTX2 textures, a size and triangle report per asset.
- Tone mapper chosen by the owner from side-by-side screenshots of the real asset.
- A separate look-critic review against a written rubric (`docs/quality-rubric.md`).
- The real-phone check, including opening the page from inside Instagram.
- Owner approval, and the approved targets saved to `docs/targets/`.

**Later plans:** recorded sounds; other products; the variant ring; product story beats; the store itself; checkout.

# Immersive Web Patterns — Reference for 3D First-Person Gamified E-commerce

As of 2026-12-05

## Overview

For a first-person, gamified 3D store, two of the five patterns studied are core: the free-roam showroom (how players move) and the 3D product carousel (how they inspect and pick products). The other three are scroll-driven. They are best used for short, scripted moments inside the game, such as an intro fly-through or a product's story card.

The five patterns come from five short Facebook reels by three web studios, studied frame by frame in December 2026. Each pattern below covers what the user sees, how it is likely built, and what to take for this project. The build notes are inferred from the visuals. None of the sites' source code was inspected.

| Pattern | Example | Who drives the camera | Use in this project |
| --- | --- | --- | --- |
| 1. Free-roam 3D showroom | ICG Gallery | Player | Core: the store world |
| 2. Scroll-on-rails tour + hotspots | SARAB | Scroll | Intro and guided-tour mode |
| 3. 3D product carousel / configurator | Ciao Energy | Player, inside a fixed stage | Core: product inspection and variants |
| 4. Scroll product story + responsive showcase | Ámbar Serum | Scroll | Product detail story panels |
| 5. Scroll-triggered assembly | Burger Works | Scroll | Reward and unboxing moments |

## Pattern 1 — Free-roam first-person 3D showroom (ICG Gallery)

The visitor walks through a chain of furnished, photoreal rooms from eye height, and the site is the space itself. ICG Ceramic Group uses it to show tiles and stone in real interiors: a wine bar, lounges, a billiards room, a bedroom, a gallery corridor.

**What the user sees**

- A first-person camera at standing height, gliding between rooms with smooth eased moves rather than raw WASD walking.
- Round hotspot markers on the floor and walls. Clicking one moves the camera to that spot, as in a property tour.
- A thin site chrome on top (logo, Galleries, Events, Locations, Contact) and a floor selector bottom-left ("Floors"), so the 3D view and normal navigation live together.
- Baked, gallery-grade lighting: warm spotlights, soft shadows, reflective stone floors.

**How it is likely built**

- Three.js or React Three Fiber, rooms modelled in Blender and exported as glTF with Draco or Meshopt compression and KTX2 textures.
- Lighting baked into lightmaps in Blender. That is how it looks this good while running in a browser.
- Point-to-point navigation: each hotspot is a saved camera position plus look target, and a tween (GSAP or a spring) moves between them. Collision is unnecessary because the camera only goes to set points.
- One floor loaded at a time, with the next floor fetched in the background.

**What to take for this project**

- Use the same art pipeline (Blender, baked light, compressed glTF). It is the biggest single reason these spaces look premium.
- Offer two movement modes: true free walking (WASD or joystick with a capsule collider) for the game feel, and click-to-teleport hotspots for shoppers who want to move fast.
- Keep normal HTML navigation on top of the 3D view. Players must always be able to reach the cart, search and categories without walking there.

## Pattern 2 — Scroll-on-rails cinematic tour with hotspots (SARAB)

Scrolling moves the camera along a fixed path, so the visitor gets a film-like tour without steering. SARAB sells a single Dubai penthouse this way: tower exterior, pool terrace, living room, master suite.

**What the user sees**

1. A hero shot of the tower and cantilevered pool, with the name and one line: "A residence above the Gulf."
2. Each scroll pushes the camera closer: the pool deck, then the terrace, then through the glass into the living room.
3. Short headlines fade in per scene: "Two hundred metres above the shoreline", "The terrace comes to you", "Step inside", "Further in", "Not a mirage".
4. In the rooms, small pill hotspots name a material or feature ("Honed travertine", "Floor-to-ceiling glazing"). Clicking one opens a short detail card.
5. A section indicator (Tower · Living · Suite) and a "Reserve a viewing" button stay fixed on top the whole time.

**How it is likely built**

- Either a real-time 3D scene with the camera on a spline, or a pre-rendered image sequence or video scrubbed by scroll position. The render quality and the soft motion blur point to pre-rendered frames.
- GSAP ScrollTrigger, or Lenis for smooth scroll, maps scroll progress (0 to 1) to the camera position or frame number.
- Hotspots are HTML elements pinned to 3D points (drei's `Html` in R3F), or fixed screen positions for a video.

**What to take for this project**

- Use it for a skippable intro: a short fly-through of the store before the player takes control.
- Offer it as a "guided tour" mode that visits featured products on rails, for visitors who don't want to play.
- Copy the hotspot style: small pills that open a one-line detail card, rather than full product popups.

## Pattern 3 — 3D product carousel / configurator (Ciao Energy)

The product itself is the interface: real 3D cans float in a ring, and picking one turns the whole page into that flavour's story. Ciao Energy is a French energy drink, and its site is the closest match of the five to a 3D store.

**What the user sees**

1. A ring of floating cans, one per flavour, on a dark glossy floor. Arrows or drag rotate the ring; the front can sits on a pedestal with its name ("Double Litchi", "Abricot Framboise").
2. A gradient progress bar at the bottom shows where you are in the range.
3. Choosing a flavour swaps the scene: the background floods with that flavour's colour, and one large can rotates in the centre.
4. Scrolling turns the can while ingredient panels slide in beside it (caffeine from coffee beans, stevia, natural flavours), with matching icon buttons down the right edge.
5. A loud brand beat ("ZERO BULLSHIT" in huge blurred type behind the can), then a 3D-lettered FAQ.

**How it is likely built**

- One can model in glTF, with a different label texture per flavour. Switching flavour swaps a texture, not a model, so it is fast.
- The ring is cans placed on a circle, with the group's rotation tweened to bring the chosen one forward.
- Environment-map reflections and a reflective floor give the glossy studio look.
- Each flavour's colour theme is data (a background gradient and accent colour per product), driving both the 3D scene and the HTML.

**What to take for this project**

- This is the product-inspection mode. When a player picks up or clicks a product in the store, cut to this kind of stage: product centred, drag to rotate, variants in a ring.
- Model products once and switch variants by texture or material. Colours and sizes then cost data, not new models.
- Let each product or brand carry its own colour theme, so the inspection stage takes on the product's look.
- The ring is a natural game mechanic: a carousel or vending machine the player spins in the world.

## Pattern 4 — Scroll product story with desktop + mobile showcase (Ámbar Serum)

One product page tells a five-step story (ingredient, mechanism, benefit, how to use, buy) and ends in a normal product page. Ámbar Serum is a $68 blood-orange vitamin C serum. The reel shows the desktop site on a curved monitor and the phone version in hand, both scrolling in step.

**What the user sees**

1. The amber dropper bottle on a liquid disc against a deep orange background.
2. "The formula — Blood orange, in a dropper": a drop splashes and a blood-orange slice appears.
3. The camera dives into the liquid: rings ripple out, then one glossy bead of serum fills the screen.
4. "Dark spots stay put" then "Spots fade. Tone evens out": the bead lands on close-up skin and a finger spreads it.
5. "Two or three drops. Smooth them in", then a clean product page: photo, price, ingredient rows, "Add to bag", and a three-step routine.

**How it is likely built**

- Mostly video or image sequences scrubbed by scroll, with HTML text layered on top. Liquid and skin macro shots this real are rendered or filmed, not real-time 3D.
- Separate cuts for portrait (phone) and landscape (desktop), not one video cropped two ways.
- A plain, fast HTML product page at the end, so buying is quick and search engines can read it.

**What to take for this project**

- Give each product a short story card (three to five beats) that plays when a player inspects it. Pre-rendered clips are fine here and far cheaper than real-time effects.
- Always end in a plain, fast buy panel: price, options, add to cart. The spectacle sells; the panel closes.
- Design phone and desktop as separate layouts from day one. The phone is where most buying happens.

## Pattern 5 — Scroll-triggered assembly animation (Burger Works)

Scrolling builds the product piece by piece, then lands it as a carousel item. It is the simplest of the five, and the reel looks AI-generated (the on-screen text is garbled), so treat it as an idea rather than a quality bar.

**What the user sees**

1. An editorial hero with a single bun.
2. A patty drops onto a flaming grill, with sparks and smoke.
3. Cheese, tomato, onion rings, lettuce and sauce fly in and stack into a cheeseburger on a red background.
4. The finished burger settles on a plate and becomes the first slide of a product carousel with arrows and dots.

**How it is likely built**

- Each ingredient is a separate layer (a transparent image or a small 3D model) with its own start and end position.
- A scroll timeline (GSAP ScrollTrigger) moves each layer from off-screen into the stack, one after another.

**What to take for this project**

- Use assembly as a reward moment: building a custom product, opening a loot box or mystery box, or unboxing after checkout.
- In a game the trigger is an action (picking options, completing a quest), not scroll. The staggered fly-in-and-stack motion is the part to keep.

## Fit for a first-person gamified store

Build the game around patterns 1 and 3, and use the other three as short scripted moments inside it. Players spend most of their time walking the store and handling products; the scroll patterns become an intro, a story card and a reward.

```mermaid
flowchart LR
    intro["Intro fly-through<br/>Pattern 2 · camera on rails<br/>Skippable"]
    store["Explore the store<br/>Pattern 1 · player drives<br/>Walk, or tap hotspots"]
    inspect["Inspect a product<br/>Pattern 3 · product stage<br/>Rotate, switch variants"]
    story["Product story<br/>Pattern 4 · optional<br/>3 to 5 pre-rendered beats"]
    buy["Buy panel<br/>Plain HTML, fast<br/>Price, options, cart"]
    reward["Reward moment<br/>Pattern 5 · assembly<br/>Unboxing or loot box"]

    intro --> store
    store -- "pick up" --> inspect
    inspect -- "learn more" --> story
    story -- "buy it" --> buy
    buy -- "checkout" --> reward
    reward -- "back to the store" --> store

    classDef core stroke-width:2px,stroke:#2f6fd6,fill:#e6effb;
    class store,inspect core;
```

*Highlighted: the two core patterns. The other three are short scripted moments.*

Players loop from the store to a product and back, and each purchase returns them to the store through a reward moment. A guided tour on rails (pattern 2 again) can replace free walking for visitors who don't want to play.

**Suggested build order**

1. Product inspection stage (pattern 3): one product, drag to rotate, variant switching, buy panel. It works on its own as a 3D product page.
2. One store zone (pattern 1): a baked-light room, free walking plus hotspots, products on shelves that open the inspection stage.
3. Game layer: quests, collectibles or points that lead players through the zone.
4. Reward moment (pattern 5) after checkout or a finished quest.
5. Intro fly-through and guided tour (pattern 2), then story cards (pattern 4) for top products.

## Build notes

A React Three Fiber stack covers all five patterns with one set of tools. The hard limits are load time and phone performance, not features.

| Layer | Suggested choice | Why |
| --- | --- | --- |
| 3D engine | Three.js through React Three Fiber, plus drei | The 3D scene and the shop UI share React state (cart, product data) |
| Physics and movement | Rapier (`@react-three/rapier`) with a capsule character controller | Walls and floors for free walking; not needed for teleport-only |
| Camera moves and timelines | GSAP (ScrollTrigger for scroll sections), or `maath`/springs inside the 3D scene | Tour paths, hotspot jumps, assembly sequences |
| Smooth scroll | Lenis | Only for the scroll-driven pages (patterns 2, 4, 5) |
| Shop UI on top | HTML/React overlay (drei `Html` for in-world labels) | Cart, search and buy panel stay fast and readable |
| Global state | Zustand | Shared by the 3D scene and the UI: cart, current product, game progress |

**Asset pipeline**

- Model and light the store in Blender, bake lighting to lightmaps, export glTF.
- Compress with `gltf-transform`: Draco or Meshopt for geometry, KTX2 (Basis) for textures.
- One base model per product type; variants as texture or material swaps.
- Pre-render anything that must look photoreal but is not interactive (liquid, macro shots, the intro fly-through) as video.

**Performance and phones**

- Load one zone at a time and stream the next. Show a branded loader with real progress.
- Reuse repeated items with instancing (shelves, display stands, plants).
- On phones: lower pixel ratio, no real-time shadows, fewer post effects, touch joystick plus tap-to-move.
- Keep a plain 2D store (product grid, cart, checkout) for slow devices and for search engines. It is also the fallback if WebGL fails.

## Sources

View and reaction counts are as shown on Facebook on 5 December 2026.

| # | Reel | Studio | Site shown | Length | Views · reactions |
| --- | --- | --- | --- | --- | --- |
| 1 | [Websites in 2027 — ICG Gallery](https://www.facebook.com/reel/29330422919960947) | Samana Studio | ICG Gallery (ceramics) | 21 s | 2.9K · 186 |
| 2 | [Websites in 2027 — SARAB](https://www.facebook.com/reel/1163828072917694) | Samana Studio | SARAB (Dubai penthouse) | 14 s | 1.2K · 105 |
| 3 | [Future of web design — Ciao Energy](https://www.facebook.com/reel/1155779976956268) | Samana Studio | Ciao Energy (energy drink) | 12 s | 1.3K · 51 |
| 4 | [Website for a cosmetics brand](https://www.facebook.com/reel/1411782867280705) | Ascenta | Ámbar Serum (skincare) | 17 s | 20K · 387 |
| 5 | [A story with every scroll](https://www.facebook.com/reel/1398161632163578) | Landing Page Works | Burger Works (food) | 10 s | hidden · 50 |

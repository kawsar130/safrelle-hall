# Brand Bible — Safrelle Hall

Status: draft, 2026-12-06. Every value here is a starting point to change; agents should treat the current values as the source of truth until they are edited.

## Name

**Safrelle Hall — Fine Provisions.** "Safrelle" is a coined word. It comes from *safran*, the French for saffron, the world's most precious spice, with a soft ending that suggests something fine and delicate. The name signals rarity and food at once. "Hall" places the store in the tradition of grand food halls: a room you walk into, browse with a trolley and leave with something special.

- Monogram: **SH**.
- No credit or footer line. The store names no maker. It is a showcase store: nothing is really sold and no payment is taken.
- The owner confirmed the name on 2026-12-21.
- Name check: **not done yet.** "Safrelle Hall" has not been checked against trademark databases or for a free domain. Do both before any public launch. The store's materials always pair the name with "Fine Provisions".

## Story (one paragraph)

Safrelle Hall is an evening food hall for rare provisions: a few threads of the finest saffron, single-estate olive oils, aged balsamic, small-lot wines, loose-leaf teas, origin chocolate and raw honey. Every product is chosen, not stocked. The hall feels like a private cellar that happens to be open to you: dark wood, warm golden light, stone underfoot, and labels you want to hold close.

## Personality

| Is | Is not |
| --- | --- |
| Quiet, confident, crafted | Loud, discount, mass-market |
| Warm and evening-lit | Bright, clinical, supermarket fluorescent |
| Precise (origins, vintages, grams) | Vague ("premium", "best quality") |
| Generous with detail when asked | Cluttered with text everywhere |

Voice: short sentences, concrete facts, one sensory word at most. Example product line: *"Cold-pressed in October, Koroneiki olives, Crete. 500 ml."*

## Colour palette

| Role | Name | Hex | Use |
| --- | --- | --- | --- |
| Primary dark | Cellar Green | `#1F3A2E` | Walls, shelf backs, primary labels |
| Light | Parchment | `#F4EEE2` | Label paper, UI panels, text on dark |
| Signature accent | Saffron | `#E08A1E` | Logo rule, key buttons, the saffron product, small highlights |
| Metal accent | Aged Brass | `#B08D57` | Fixtures, foil on labels, prices |
| Secondary accent | Oxblood | `#6B1E2A` | Wine section, wax seals, special tags |
| Ink | Charcoal | `#1E1E1C` | Body text, fine print, outlines |
| Neutral | Stone | `#8A857C` | Secondary text, floor and counter tones |

Rules:
- Dark surfaces dominate the store (about 60%), light labels and panels about 30%, accents under 10%.
- Saffron is the one bright colour. Use it sparingly so it always draws the eye: the logo rule, the "Add to cart" button, the saffron product. Never as a large wall or background colour in the store.
- Brass is a metal, not a flat colour: in 3D it is a metallic material (metalness 1, roughness about 0.35), never yellow paint.
- On screens, body text is Charcoal on Parchment or Parchment on Cellar Green. Check contrast at 4.5:1 or better. Saffron on Cellar Green passes for large text and buttons; do not use it for small body text.

## Typography

Both fonts are free from Google Fonts under the SIL Open Font License.

| Role | Font | Weights | Use |
| --- | --- | --- | --- |
| Display | Cormorant Garamond | 500, 600 | Brand name, product names, section titles |
| Text and UI | Inter | 400, 500, 600 | Prices, buttons, cart, fine print, labels' small text |

Rules:
- Brand name and section titles in capitals with wide letter-spacing (about 0.2em).
- Product names in title case, never all capitals.
- Numbers (prices, grams, vintages) in Inter with tabular figures.

## Logo

- Wordmark: [assets/logo.svg](assets/logo.svg). "SAFRELLE HALL" in Cormorant Garamond, wide-spaced capitals, over a thin saffron rule and the line "FINE PROVISIONS" in brass.
- Monogram: [assets/monogram.svg](assets/monogram.svg). "SH" inside a thin brass ring, for wax seals, lids, the favicon and small spaces.

Rules:
- On dark: Parchment wordmark, saffron rule, brass tagline. On light: Cellar Green wordmark, saffron rule, brass tagline.
- Clear space around the logo at least the height of the letter "S".
- As a foil stamp on packaging, the whole logo or monogram is brass foil.

## Packaging and label system

All products share one label system so the shelves read as one brand.

- Paper: Parchment, slightly textured (uncoated paper look, roughness about 0.8).
- Top: small wordmark "SAFRELLE HALL" (or the SH monogram on small items) in brass foil.
- Middle: product name in Cormorant Garamond, then origin line in Inter small capitals.
- Bottom: weight or volume, and one fact (harvest month, vintage, cocoa %).
- Category colour band: a thin band in the category's colour (table below).
- Finishes used as "luxury signals": brass foil, blind embossing, wax seals stamped with the SH monogram, twine on jars.

| Category | Band colour | Signature finish |
| --- | --- | --- |
| Spices (saffron) | Saffron `#E08A1E` | Small glass jar, brass lid, SH seal over the lid |
| Wine and sparkling | Oxblood `#6B1E2A` | Wax seal, foil capsule |
| Olive oil and vinegar | Olive `#5B6B2F` | Brass foil, numbered bottle |
| Tea and coffee | Cellar Green `#1F3A2E` | Embossed tin lid |
| Chocolate | Cocoa `#4A2C21` | Foil wrap inside a paper sleeve |
| Honey and preserves | Pale Gold `#D6BE7A` | Twine and paper tag |
| Gifts | Aged Brass `#B08D57` | Ribbon and wax seal |

Label artwork is drawn as SVG. Each label has a master with live text in the brand fonts, in `docs/brand/assets/labels/masters/`. The file of the same name in `docs/brand/assets/labels/` is made from the master by `npm run assets:build`, with the text turned into shapes, so it looks the same in every program; do not edit it by hand. The olive oil's front label is 44 × 119 mm and sits on the flat part of the bottle's front face.

## Store interior language

- Materials: dark-stained oak shelving, Cellar Green painted panels, honed limestone floor, brass rails and price-tag holders.
- Light: warm and low, 2700–3000 K, pools of light on products, darker aisles between. See [../scene/lighting.md](../scene/lighting.md).
- Signage: brass letters or painted Parchment text on green; no backlit plastic signs.
- The saffron sits in a small lit glass case on the checkout counter, as precious goods do in real shops.

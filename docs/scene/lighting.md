# Lighting and Look

Status: draft, 2026-12-06. The store is lit like a cellar at evening: warm, low, with pools of light on the products and darker space between. Reference images (local only, see [references/README.md](../references/README.md)): `reels/icg-warm-spotlit-room.jpg` and `reels/icg-wine-bar-shelving.jpg`.

## Store (walking mode)

| Setting | Value | Why |
| --- | --- | --- |
| Colour temperature | 2700–3000 K (warm white) | Evening, intimate, flatters food and wood |
| Main light | Baked into lightmaps in Blender | Real-time lights cannot match this quality on phones |
| Shelf lighting | Warm LED strips under each shelf, baked | Products glow; aisles stay darker |
| Wine wall | Backlit cubbies, baked | Matches the reference image |
| Ceiling | Few, small spotlights, aimed at products | Pools of light, no flat even light |
| Reflections | One interior HDRI from Poly Haven as the environment map | Gives glass and brass believable reflections |
| Shadows | Baked; no real-time shadows in the store | Performance |
| Tone mapping | Inspection stage: Khronos PBR Neutral, chosen by the owner on 2026-12-26 from side-by-side pictures. It kept the brand's colours and the small print; AgX faded them. `?tone=agx` shows AgX for comparison. Store: AgX or ACES Filmic in Three.js | Keeps highlights on glass and brass from blowing out |
| Post effects | Subtle bloom on brass and lights, light vignette | No depth of field while walking |

Contrast target: the brightest product shelf about 4 stops brighter than the darkest aisle floor. The store should never look evenly lit.

## Product inspection stage

The inspection stage is a separate lit "studio", following `reels/ciao-product-stage.jpg`.

| Setting | Value |
| --- | --- |
| Background | Soft gradient in the product's category colour (see the brand bible) |
| Key light | Warm (3000 K) soft area light, upper left: the main directional light. It is the environment panel `key` alone (`#FFB46B` × 12, a soft strip of 0.5 × 4.2 m, 100° from the camera, its lower end faded). There is no direct key light: its mirror spot was a lone white pixel |
| Rim light | Cool-neutral strip light behind, to outline glass edges: the environment panel `rim` (`#E8F0FF` × 4, a soft strip of 0.8 × 4 m behind to the right, 124° from the camera) and the direct `rim-light` × 1 |
| Fill | Low, from the environment map: the panel `fill` (white × 3, 10 × 6 m in front), lit only past 43° to 49° at the sides, above 0.85 to 1.35 m, and along one narrow strip just left of the camera. It is the weakest light per unit of area, but so large that it gives most of the light on the label |
| Floor bounce | The panel `floor` (warm white `#FFF2E0` × 4, 1.9 × 2.4 m, behind and below): a bright line along the heel, so that the thick base reads as glass, and light on the cap's underside, seen through the neck |
| High soft box | The panel `high` (white × 18, 0.4 × 0.4 m, 46° to the right, a little above eye level): a crisp highlight on the shoulder when the bottle is turned, and a little light on the brass foil |
| Exposure | Neutral 1.3. AgX 3.8, for comparison only: it shows the label paper as bright as under Neutral |
| Shadows | Soft contact shadow under the product: a painted round gradient, twice the bottle's footprint |
| Depth of field | Allowed, very light, focused on the product |
| Product size on screen | The bottle is framed in the space beside the panel: 62% of the stage height side by side, 84% stacked (phones and portrait). In the closer view the label fills up to 74% of the stage height (less on phones, see decisions.md) |

Unit tests guard the design (a warm key from the upper left, a cool rim behind, a low fill) with the light estimate in `src/stage/lightBalance.ts`. Of the two points accepted after the 2026-12-20 retune, the pale band on a side face near 160° and 340° is gone, and the front rim, the thin line down the right edge of the front view, is less faint: its brightest pixel, averaged down the body, rose from 131 to 146 of 255.

## Materials that sell "luxury"

| Material | Key settings (Three.js `MeshPhysicalMaterial`) |
| --- | --- |
| Glass | `transmission` 1, `thickness` 2–5 mm, `ior` 1.5, low `roughness` (0.02–0.05; three.js raises anything under 0.045 to 0.045, so the whole range looks about the same), tinted `attenuationColor`. Olive oil bottle: `#3F5A2C` with `attenuationDistance` 0.03 m. Its plain glass, without transmission, is `#4F6E3E` at opacity 0.3, matched to that tint; phones use it, and so does a desktop at quality levels 2 and 3 |
| Liquids (oil, wine, honey) | Separate inner mesh, opaque, in the variant's liquid colour, `roughness` 0.15, with a faint glow of the same colour (`emissiveIntensity` 0.15). Only the glass uses `transmission`: three.js does not draw one transmissive object behind another |
| Brass | `metalness` 1, `roughness` about 0.35, brass base colour |
| Foil on labels | Metal mask in the label texture: metalness map, low roughness |
| Uncoated paper | `roughness` 0.8–0.9, normal map with fine paper grain |
| Wax seal | `roughness` 0.4, slight `clearcoat`, soft normal detail |

Glass with transmission is expensive. On phones, fall back to a cheaper glass (no transmission, environment reflection plus opacity).

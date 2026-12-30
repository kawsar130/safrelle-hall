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
| Key light | Warm (about 3400 K) soft area light, upper left: the main directional light. It is a little cooler than the store's 2700–3000 K; the owner chose it for this stage, see [decisions.md](../decisions.md). It is the environment panel `key` alone (`#FFC184` × 12, a soft strip of 0.5 × 4.2 m, 100° from the camera, its lower end faded). There is no direct key light: its mirror spot was a lone white pixel |
| Label | Drawn after the glass, so that the glass does not show a blurred copy of it: its edge is crisp |
| Rim light | Cool-neutral strip light behind, to outline glass edges: the environment panel `rim` (`#E8F0FF` × 4, a soft strip of 0.8 × 4 m behind to the right, 124° from the camera) and the direct `rim-light` × 1 |
| Fill | Low, from the environment map: the panel `fill` (white × 3.4, 10 × 6 m in front). It is lit past 43° to 49° at the sides, but not at the neck's height there (dark from 0.2 to 0.95 m); high up, from 0.95 to 1.08 m, fading from 1.6 m to 35% at 2.3 m; and along one narrow strip just left of the camera. It is the weakest light per unit of area, but so large that it gives most of the light on the label |
| Floor bounce | The panel `floor` (warm white `#FFF2E0` × 4, 1.9 × 2.4 m, behind and below), with a dark slot down its middle: light on the two ends of the heel and on the cap's underside, seen through the neck. The slot keeps the flat front of the heel from mirroring the panel as a pale line under the whole base |
| High soft box | The panel `high` (white × 18, 0.4 × 0.4 m, 46° to the right, a little above eye level): a crisp highlight on the shoulder when the bottle is turned, and a little light on the brass foil |
| The label's own light | The label mirrors its own copy of the studio: the same panels, and one small patch low in front (`label-fill`, white × 3.5) that only the label sees. It keeps the lower line of the foil frame brass in the closer view; in the scene's own studio that line mirrored the dark floor. A test keeps the patch under 5% of the studio's light. It costs one more environment map (4.0 MiB) and no draw call |
| Environment blur | The studio is baked into the environment map with a blur of 0.05 rad, so that the thin highlight on the shoulder does not break into beads |
| Exposure | Neutral 1.3. AgX 3.8, for comparison only: it shows the label paper as bright as under Neutral |
| Shadows | Soft contact shadow under the product, twice the bottle's footprint, with a darker core under the heel, so that the bottle stands on the floor. A long soft shadow runs from it to the right and a little toward the visitor, and fades out about 20 cm from the bottle, so that the floor reads as a surface. It falls away from the key light: its middle lies 18 mm to the right of the bottle, and it is lighter at the left foot. It is drawn first, with the solid things, so that the clear glass shows it through its base and the plain glass cannot hide it when the bottle is tilted. Once the bottle is on the stage, the real one or the stand-in, a faint glow of the oil's own colour lies on the floor at the foot, on the side away from the key; it follows the variant and is part of the same mesh. A soft pool of the same light lies under the bottle, brightest left of the middle, and shows through the thick base as a bend of light. The label has a soft shadow on the glass, below it and to its right, about 0.9 mm wide (the mesh `label-shadow`). Light also falls across the label itself: it is about 11% darker at its lower right than at its upper left (painted, the map `label-fall`) |
| Depth of field | Allowed, very light, focused on the product |
| Product size on screen | The bottle is framed in the space beside the panel: 62% of the stage height side by side, 84% stacked (phones and portrait). The camera's distance is worked out from the bottle as it is drawn, with its front face nearer than its middle, so the real bottle measures 62.0% and 84.0% and the stand-in 61.9% and 83.8%. In the closer view the label fills up to 74% of the stage height (less on phones, see decisions.md) |

Unit tests guard the design (a warm key from the upper left, a cool rim behind, a low fill) with the light estimate in `src/test/lightBalance.ts`. Of the two points accepted after the 2026-12-20 retune, the pale band on a side face near 160° and 340° is gone, and the front rim, the thin line down the right edge of the front view, is less faint: its brightest pixel, averaged down the body, rose from 131 to 146 of 255 in the look pass, and is 143 since the oil got its darker edges and the framing was corrected.

## Materials that sell "luxury"

| Material | Key settings (Three.js `MeshPhysicalMaterial`) |
| --- | --- |
| Glass | `transmission` 1, `thickness` 2–5 mm, `ior` 1.5, low `roughness` (0.02–0.05; three.js raises anything under 0.045 to 0.045, so the whole range looks about the same), tinted `attenuationColor`. Olive oil bottle: `#3F5A2C` with `attenuationDistance` 0.03 m. Its plain glass, without transmission, is `#2b2b21` at opacity 0.3 with `ior` 1.3, and its reflections are added at full strength, so that the neck, the shoulders and the heel shine and the bottle does not fade into the backdrop; phones use it, and so does a desktop at quality levels 2 and 3. The plain glass writes its nearest depth first (the mesh `glass-depth`), so that its far wall is never drawn over its near one. The main glass keeps `ior` 1.5. On the real bottle a thin skin (the mesh `glass-edge`) darkens the glass where its curved parts turn away from the eye, more on the left than on the right, so that the outline stands off the backdrop |
| Liquids (oil, wine, honey) | Separate inner mesh, opaque, in the variant's liquid colour. Only the glass uses `transmission`: three.js does not draw one transmissive object behind another. On the real olive oil bottle the depth is painted: two generated grey textures (`oil-shade`, `oil-glow`) make the oil darker at its edges and lower corners and draw a soft light where it meets the glass at the fill line, while the flat top of the oil stays calm; the far corners show as faint lines, and from behind the label's shape shows through the oil as a darker patch; it mostly glows in its own colour and has no reflection of its own. The stand-in's oil is plain: `roughness` 0.15 with a faint glow (`emissiveIntensity` 0.15) |
| Brass | `metalness` 1, `roughness` about 0.35, brass base colour. The olive oil bottle's cap is an exception, allowed by the owner on 2026-12-27 (see [the decisions](../decisions.md)): the real bottle's cap has the base colour `#AB966E`, a little paler than Aged Brass, so that under the warm key the cap draws as brass and not near Saffron (the stand-in's cap has `#A69874`); and the real bottle's cap is brushed: a generated map (`cap-brush`) gives the two smooth bands above and below the grip fine streaks of roughness 0.22 to 0.5, while the grip keeps 0.35, and an `anisotropy` of 0.35, turned 54° from the way round the cap, spreads the key's warm reflection from the left edge toward the middle |
| Foil on labels | Metal mask in the label texture: metalness map, low roughness. On the olive oil labels the paper's grain fades out where the finish is metal, and the foil is 15% smoother there (0.30 becomes 0.255), as a stamp presses the paper flat and polishes the leaf. This is a small change to three.js's own shader on the label material (`onBeforeCompile`, cache key `label-foil`): the one exception to "built-in materials only", allowed by the owner on 2026-12-27 (see [the decisions](../decisions.md)). Without it the foil breaks into dark and bright speckles in the closer view |
| Uncoated paper | `roughness` 0.8–0.9, normal map with fine paper grain |
| Wax seal | `roughness` 0.4, slight `clearcoat`, soft normal detail |

Glass with transmission is expensive. On phones, fall back to a cheaper glass (no transmission, environment reflection plus opacity).

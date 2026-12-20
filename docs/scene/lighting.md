# Lighting and Look

Status: draft, 2026-12-06. The store is lit like a cellar at evening: warm, low, with pools of light on the products and darker space between. Reference images: [icg-warm-spotlit-room.jpg](../references/moodboard/reels/icg-warm-spotlit-room.jpg) and [icg-wine-bar-shelving.jpg](../references/moodboard/reels/icg-wine-bar-shelving.jpg).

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
| Tone mapping | (Inspection stage: Neutral, provisional until plan 1B.) AgX or ACES Filmic in Three.js | Keeps highlights on glass and brass from blowing out |
| Post effects | Subtle bloom on brass and lights, light vignette | No depth of field while walking |

Contrast target: the brightest product shelf about 4 stops brighter than the darkest aisle floor. The store should never look evenly lit.

## Product inspection stage

The inspection stage is a separate lit "studio", following [ciao-product-stage.jpg](../references/moodboard/reels/ciao-product-stage.jpg).

| Setting | Value |
| --- | --- |
| Background | Soft gradient in the product's category colour (see the brand bible) |
| Key light | Warm (3000 K) soft area light, upper left |
| Rim light | Cool-neutral strip light behind, to outline glass edges. After the 2026-12-20 retune: the environment panel `rim` is × 2 (it was × 8) and the direct `rim-light` is 2. A pale band on one side face near 160° and 340° and a fainter front rim are accepted until plan 1B |
| Fill | Low, from the environment map |
| Shadows | Soft contact shadow under the product (drei `ContactShadows` or baked) |
| Depth of field | Allowed, very light, focused on the product |
| Product size on screen | The bottle is framed in the space beside the panel: 62% of the stage height side by side, 84% stacked (phones and portrait). In the closer view the label fills up to 74% of the stage height (less on phones, see decisions.md) |

## Materials that sell "luxury"

| Material | Key settings (Three.js `MeshPhysicalMaterial`) |
| --- | --- |
| Glass | `transmission` 1, `thickness` 2–5 mm, `ior` 1.5, low `roughness` (0.02–0.05), tinted `attenuationColor` |
| Liquids (oil, wine, honey) | Separate inner mesh, `transmission`, coloured `attenuationColor` and `attenuationDistance` |
| Brass | `metalness` 1, `roughness` about 0.35, brass base colour |
| Foil on labels | Metal mask in the label texture: metalness map, low roughness |
| Uncoated paper | `roughness` 0.8–0.9, normal map with fine paper grain |
| Wax seal | `roughness` 0.4, slight `clearcoat`, soft normal detail |

Glass with transmission is expensive. On phones, fall back to a cheaper glass (no transmission, environment reflection plus opacity).

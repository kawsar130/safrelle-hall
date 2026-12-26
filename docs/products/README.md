# Products

The catalog for the Safrelle Hall store lives in [catalog.json](catalog.json). It is the single source of truth for what is on the shelves: names, prices, real-world sizes, shapes, materials and variants. The app should read product data from it (or from a copy generated from it), never from hard-coded values.

## How products get their 3D models

Three sources only. **Scanning real objects is not used.**

1. **Shape template + label texture (most products).** A small set of reusable Blender models (below). A product is one template, its size, its materials and a label image.
2. **Hand modelling in Blender.** For hero products that deserve extra detail, and for store fixtures (shelves, cart, checkout counter).
3. **TRELLIS.2 from a single image.** Only for the odd shape no template covers, through its free online demo. Clean the result up in Blender before use.

## Shape templates

All sizes are in millimetres. Templates are modelled at real scale (1 Blender unit = 1 m) so products sit correctly on shelves and in the hand.

| Template | Used for | Size parameters | Material slots |
| --- | --- | --- | --- |
| `bottle-bordeaux` | Still wine | height, diameter | glass, liquid, label, capsule (foil), wax seal (optional) |
| `bottle-champagne` | Sparkling wine | height, diameter | glass, label, foil, wire cage (muselet) |
| `bottle-oil-square` | Olive oil | height, width, depth | glass, liquid, label, cap |
| `bottle-vinegar` | Balsamic, small oils | height, diameter | glass, liquid, label, cork, wax seal |
| `tin-round` | Tea, coffee | height, diameter | tin body, lid, label wrap |
| `jar-round` | Saffron, honey, preserves | height, diameter | glass, contents, lid, label, twine tag (optional) |
| `bar-sleeve` | Chocolate | width, height, depth | paper sleeve, foil wrap |
| `box-gift` | Gift sets | width, height, depth | board, lid, ribbon, wax seal |

## How assets are built

The scripts in `tools/assets/` make the label files, their KTX2 textures and the bottle model from our own sources. Only the hero product, the olive oil, has them so far. `npm run assets:build` builds everything; a word after `--` builds one part:

| Command | What it builds | Tools it needs |
| --- | --- | --- |
| `npm run assets:build` (or `-- all`) | Everything in the two rows below | All of those below |
| `npm run assets:build -- labels` | The label files in `docs/brand/assets/labels/`, from their masters, and the textures in `src/assets/labels/` | Inkscape, resvg, `ktx`, Blender |
| `npm run assets:build -- model` | The bottle model in `src/assets/models/` | Blender, Python |

Each command ends by writing `src/assets/manifest.json`, which holds a hash of every file that an asset was made from, and [the asset report](../assets-report.md). `labels` and `model` keep the manifest's entries for the files they did not build, so a file that is out of date stays reported.

- **Built files are committed**, with the manifest and the report. The GitHub checks run on a Linux computer without Blender, Inkscape, resvg or `ktx`.
- **Only the lead session builds everything or the labels**, because both write into `docs/brand/`, which is protected.
- **The checks enforce it.** `npm run assets:check`, which is also part of `npm run budgets`, fails when a source changed and its asset was not rebuilt, when a built file is not the one the last build wrote, cannot be read or is not in the manifest, when the asset report is out of date, and when an asset passes a limit in the `heroAsset` block of [budgets.json](../budgets.json). It only reads files.
- A new version of a tool does not make an asset out of date. The manifest records the versions for the reader.

## Catalog fields

| Field | Meaning |
| --- | --- |
| `id` | Stable slug, used in file names and URLs |
| `name` | Product name as printed on the label |
| `category` | One of the categories in the brand bible's label system |
| `shape` | A template from the table above |
| `size_mm` | Real-world size; keys match the template's size parameters |
| `volume` / `weight` | As printed on the label |
| `price_usd` | Price in US dollars |
| `origin` | Region and country, printed on the label |
| `fact` | The one fact printed at the bottom of the label |
| `materials` | Material notes per slot (colour, finish), using brand palette values where possible |
| `variants` | Each variant: `id`, `name`, what changes (label file, material overrides) |
| `variants[].colors` | Exact hex colours for 3D materials (optional) |
| `hero` | `true` for the product used to build the inspection stage first |
| `sizes_verified` | `false` until the sizes are checked against a real product of the same kind |

## Notes

- Sizes are typical values for each container type and are approximate. Check them against real products (manufacturer specs or a tape measure) before final modelling, then set `sizes_verified` to `true`.
- Variants should change something visible: label colour, glass colour, liquid colour, wax or lid colour. A variant that only changes text is weak in 3D.
- Label files are SVG. Each label has a master with live text in `docs/brand/assets/labels/masters/`, and a file of the same name in `docs/brand/assets/labels/` with the text turned into shapes. `npm run assets:build -- labels` makes the second from the first. The paths in the catalog are relative to `docs/brand/assets/labels/` and name the built file. Only the two olive oil labels exist so far.

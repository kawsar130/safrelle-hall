# Asset report

The size of each built model and texture under `src/assets/`. The asset build writes this file; do not edit
it by hand. 1 KB is 1,024 bytes.

## Assets

| File | Kind | Size | Triangles | Pixels | Mip levels |
| --- | --- | --- | --- | --- | --- |
| `src/assets/labels/olive-oil-early-harvest.color.ktx2` | texture | 109.1 KB | - | 1024 x 2048 | 12 |
| `src/assets/labels/olive-oil-early-harvest.orm.ktx2` | texture | 10.2 KB | - | 512 x 1024 | 11 |
| `src/assets/labels/olive-oil-late-harvest.color.ktx2` | texture | 106.9 KB | - | 1024 x 2048 | 12 |
| `src/assets/labels/olive-oil-late-harvest.orm.ktx2` | texture | 10.4 KB | - | 512 x 1024 | 11 |
| `src/assets/labels/paper.normal.ktx2` | texture | 60.1 KB | - | 256 x 256 | 9 |
| `src/assets/models/bottle-oil-square.glb` | model | 218.3 KB | 19,970 | - | - |

## Totals against the limits

The limits are the `heroAsset` block of [budgets.json](budgets.json). `npm run budgets` fails when one is passed.

| Measure | Now | Limit |
| --- | --- | --- |
| Triangles of one model, the most | 19,970 | 30,000 |
| Size of one model, the largest | 218.3 KB | 300 KB |
| Size of one texture, the largest | 109.1 KB | 300 KB |
| Longest side of one texture | 2,048 px | 2,048 px |
| Models and textures together | 515.1 KB | 900 KB |

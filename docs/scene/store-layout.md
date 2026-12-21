# Store Layout

Status: draft, 2026-12-06. The store is a 14 m × 10 m room with a 3.6 m ceiling and one double door, shown in [floor-plan.svg](floor-plan.svg).

![Safrelle Hall floor plan](floor-plan.svg)

## Coordinates

- Plan origin (0, 0) is the south-west inside corner. Plan x runs east (0–14 m), plan y runs north (0–10 m).
- In Three.js: plan x → `X`, plan y → `-Z`, up is `+Y`. 1 unit = 1 metre.
- Floor is at `Y = 0`.

## Zones

| Zone | Plan position (m) | Height (m) | Contents |
| --- | --- | --- | --- |
| Entrance | Door on south wall, x 3.0–4.8 | Door 2.4 | Double glass door; the player starts outside it |
| Cart bay | x 0.4–2.4, y 0.4–1.6 | — | A row of small luxury trolleys; player takes one |
| Olive oil & vinegar wall | West wall, y 3.0–9.0, 0.45 deep | 2.2 | `olive-oil-koroneiki`, `balsamic-aged` |
| Wine wall | North wall, x 1.5–12.5, 0.45 deep | 2.6 | `red-wine-reserve`, `sparkling-blanc-de-blancs`; bottles in lit cubbies |
| Tea & coffee wall | East wall, y 3.0–9.0, 0.45 deep | 2.2 | `tea-loose-leaf`, `coffee-single-origin` |
| Chocolate island | x 4.0–6.5, y 4.5–6.5 | 0.9 | `chocolate-origin` |
| Honey & preserves island | x 8.0–10.5, y 4.5–6.5 | 0.9 | `honey-raw` |
| Gift table | x 6.0–8.0, y 1.2–2.2 | 0.9 | `gift-pantry-collection` |
| Checkout counter | x 9.0–12.5, y 1.2–2.0 | 0.95 | Till, card terminal, paper bags; the player checks out here |
| Saffron case | On the checkout counter, west end | Case about 0.35 tall | `saffron-threads` in a small lit glass case, as precious goods sit in real shops |

Product ids refer to [../products/catalog.json](../products/catalog.json).

## Visitor path

```mermaid
flowchart LR
    door["Entrance"] --> cart["Cart bay"]
    cart --> oil["Olive oil & vinegar wall"]
    oil --> wine["Wine wall"]
    wine --> tea["Tea & coffee wall"]
    tea --> islands["Chocolate and honey islands"]
    islands --> gift["Gift table"]
    gift --> checkout["Checkout counter"]
    checkout --> exit["Exit through the entrance"]
```

The path is a suggestion, not a rail: the player can walk anywhere. Free walking and click-to-move hotspots both follow this order in guided mode.

## Human-scale numbers

| Item | Value | Notes |
| --- | --- | --- |
| Player eye height | 1.6 m | Camera height in walking mode |
| Player collider | Capsule, radius 0.3 m | For walls and fixtures |
| Walking speed | 1.4 m/s | Typical calm walking pace; sprint optional at about 2.5 m/s |
| Camera field of view | 60° vertical | Wider than 70° distorts products near the edges |
| Minimum aisle width | 1.5 m | Fits player plus cart |
| Shelf levels (wall units) | 0.3, 0.7, 1.1, 1.5, 1.9 m | Hero products at 1.1–1.5 m (eye level) |
| Trolley | About 0.55 × 0.9 × 1.0 m (W × L × H) | Smaller and more elegant than a supermarket trolley |

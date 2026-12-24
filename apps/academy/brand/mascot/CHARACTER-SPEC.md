# Барсча (Barscha) — Master Character Specification

Official mascot of **Академияи дониш** (Academy of Knowledge), Maorif Portal.
Species: snow leopard cub. Role: friendly knowledge guide for students 6–18.

Master files:
- `barscha-master.svg` — editable vector master (viewBox 0 0 800 900). All future
  poses must be derived from this file's layer structure and palette.
- `barscha-master.png` — 1600×1800 transparent hi-res render.
- `barscha-master.webp` — optimized transparent web version (76 KB).
- `barscha-480.webp` — 480 px display size (26 KB).

## 1. Proportions (locked)

- Canvas: 800 × 900 units. Character fills ~85 % of frame height.
- Head: center (400, 265), ~304 × 292 — slightly wider cheeks at y≈330.
- Head-to-body height ratio ≈ 1 : 1.1 (cub-like but not baby).
- Torso: (282–518, 420–738); belly patch inset, lighter.
- Legs: short, feet ellipses at y≈812 (rx 46, ry 26).
- Tail: thick, emerges behind left torso ~y 640, sweeps down-left, curls
  forward along the ground; dark tip ends beside the left foot. Tail is the
  signature silhouette element — always large and visible.
- Head group tilt: rotate(2°) — subtle life, keep ≤ 4° in all poses.

## 2. Palette (locked)

| Element | Color(s) |
|---|---|
| Fur base | `#f7fafd → #e6ecf4 → #c9d4e4` (radial `furHead`), body `#f4f8fc → #dde5f0 → #bcc9db` (`furBody`) |
| Belly / muzzle | `#ffffff → #eef3f9` (`belly`) |
| Tail | `#e9eff7 → #b4c1d5` (`furTail`), dark tip `#4a5260` |
| Spots | `#5f6a7c` (rosette ring of 6 dots, reusable `<g id="rosette">`) |
| Nose | `#4a3f45`, highlight `#6b5a60` |
| Mouth/philtrum | `#8a7a80` |
| Inner ear | `#e0b8bc → #b28e97` (`earIn`), outer rim stroke `#a8b6ca` |
| Paw pads | `#e9c1c4` |
| Iris | `#f7cf6d → #d9a441 → #5d9e6b → #2f6b4a` (amber center → green rim, `irisL`), pupil `#2a2320` |
| Scarf | `#3b82f6 → #1d4ed8 → #1e40af` (`scarfG`), fringe `#1d4ed8`, creases `#1e40af` |
| Pendant | `goldG` `#fde68a → #f59e0b → #b45309`, face `#fff7e0`, ticks `#b45309`, needles `#1d4ed8`/`#d94848` |
| Whiskers | `#c9d4e4`, stroke 2.2 |
| Ground shadow | `#0f172a` @ 14 %, blurred |

## 3. Face map (locked — head group coords)

- Eyes at (330, 271) and (468, 271): almond outline, iris r 23, pupil r 11,
  glints r 6.5 (upper-left) + r 3 (lower-right). Upper lash stroke `#5f6a7c` w 5.
- Nose at (400, ~340): rounded wedge w 36.
- Smile: philtrum to (400, 364), two curves ending (352, 374) / (448, 374).
- Whiskers: 3 per side from muzzle edge.
- Brow shading arcs above eyes, `#b9c6d8` w 5 @ 50 %.

## 4. Locked spot map (identity-critical)

Forehead rosettes: (356, 196)×0.95, (418, 182)×1.05, (452, 222)×0.8.
Forehead spots: (386, 158)×0.9, (330, 230)×0.85.
Cheeks: (292, 318)×0.8, (276, 290)×0.7, (508, 318)×0.8, (524, 290)×0.7.
Torso: rosette (318, 500)×0.9, rosette (488, 548)×0.85;
spots (492, 470), (300, 580), (316, 640)×0.8, (492, 648)×0.8.
Legs: (335, 700), (462, 710), (470, 670).
Tail bands: two wedge bands on the back segment + solid dark tip.

## 5. Signature accessories (never change/remove)

1. **Deep blue scarf** — neck band with knot on viewer's right + hanging end
   with 4 fringe tips over the belly.
2. **Golden compass pendant** — hangs center chest on a small triangular
   gold bail (the Tajik-crown-inspired detail): ring r 30, pale face r 22,
   4 tick marks, two-color needle.
3. No other accessories on the master. Subject variants add hand-held props
   only; scarf and pendant are never replaced.

## 6. Construction rules for future poses

- Keep layer order: shadow → tail-back → legs → feet → tail-front → torso →
  arms → head group → scarf → pendant.
- Reuse the `<use>`-based `rosette`/`spot` defs so the pattern never drifts.
- New poses change limbs/face-expression only; the head shape, spot map,
  scarf, pendant and palette stay identical.
- Fur tufts on cheeks: 3-stroke zigzag `#dbe4ef` w 10 — keep on all poses.
- Soft-shading rule: every major mass uses a radial/linear gradient + one
  blurred accent; no hard cel shading, no flat fills.

## 7. Render pipeline

SVG master → headless Edge screenshot with transparent background
(`--default-background-color=00000000 --force-device-scale-factor=2`),
then Pillow → WebP (q85–90, method=6). No external dependencies.

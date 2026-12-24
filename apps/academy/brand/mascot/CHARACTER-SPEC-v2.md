# Барсча (Barscha) — Master Character Specification v2 (3D render)

Official mascot of **Академияи дониш** (Academy of Knowledge), Maorif Portal.
Species: snow leopard cub. Style: high-quality 3D animated-film render.

**This document supersedes `CHARACTER-SPEC.md` (v1 vector design, kept as
backup).** The approved visual reference is `barscha-v2-source.jpg`; all
future illustrations/renders must match it.

## Files

| File | Size | Alpha | Use |
|---|---|---|---|
| `barscha-v2-source.jpg` | 935×1024 | no (black bg) | untouched source render |
| `barscha-v2-master.png` | 935×1024 | yes + soft alpha ground shadow | hero / standalone display |
| `barscha-v2-cutout.png` | 935×1024 | yes, no shadow | compositing, badges, UI |
| `barscha-v2-{master,cutout}.webp` | 935×1024 | yes | web delivery (~125–145 KB) |
| `barscha-v2-{master,cutout}-960.webp` | 876×960 | yes | standard display |
| `barscha-v2-{master,cutout}-480.webp` | 438×480 | yes | thumbs, inline feedback |

Background removal: border flood fill (thresh 45) so interior dark spots
survive; ground glow converted to translucent alpha shadow (master) or
removed (cutout). Whisker and fur edges preserved.

## Locked identity — must not change between poses

**Face & fur**
- Cub proportions: oversized head, large upright ears, short muzzle.
- Large amber-green eyes: golden-amber iris center → green rim, dark pupil,
  white specular highlights; thick dark upper lash line, friendly brow.
- Pink/dark-rose small nose; open warm smile (dark mouth, pink tongue hint).
- White muzzle/cheek fluff; whisker spots (small dark dots) on the muzzle,
  thin whiskers.
- Fur: white → cool light grey; denser shading on back/outer surfaces;
  dark rosette + solid spots: dense small spots on forehead/crown, rosettes
  on cheeks/body/limbs, larger dark bands on the tail.
- Ears: large rounded, white-grey outside, soft pink-cream inside.

**Pose (master)**
- Upright on hind legs, body facing viewer, slight 3/4 turn.
- Right paw raised: thumbs-up gesture.
- Left paw holds a stack of 4 colorful books (green, yellow, red, blue;
  blue cover carries a gold atom emblem).
- Thick fluffy tail curls forward on the ground in front of the body,
  banded with dark grey rings.

**Signature accessories (identity anchors — never drop)**
1. **Blue academic cap** (mortarboard) — deep blue `#1d4ed8`-family crown
   with a **golden crown emblem** (Tajik-crown motif + 3 small stars) on
   the front; golden tassel `#f6c43f` hanging over the left ear.
2. **Blue scarf** — deep blue, wrapped once; front panel carries
   **white/gold mountain-peak embroidery** and a **golden Tajik-style
   geometric ornament band**; long fringe tassels at the end.
3. **Golden compass pendant** — round gold-rimmed compass (detailed rose,
   red/blue needle) hanging below the scarf knot on a cord.
4. **Blue-and-gold backpack** — deep blue with gold trim, front pocket with
   gold mountain embroidery; side pocket holds a ruler, red pencil and
   yellow/green pencils.

**Palette (sampled / representative)**
- Blues: `#1d4ed8` scarf/cap mid, `#123a9e` shadows, `#3b82f6` highlights.
- Golds: `#f6c43f` tassel/emblem light, `#f59e0b` mid, `#b45309` shade.
- Fur: `#ffffff` highlights, `#d4cad3`–`#efe9ec` base, `#9b939e` shade.
- Spots: `#2b2a33`–`#4a4650`.
- Iris: amber `#e8a33d` → green `#4d9e6e`, pupil `#211d1a`.

## Consistency rules for future poses

- Same spot pattern density (forehead dots, cheek rosettes, tail rings).
- Cap, scarf, pendant are always present; backpack/books may swap per
  subject theme but color scheme stays blue+gold.
- Same iris gradient and eye shape; expressions change via brow/lid/mouth
  only.
- Render style: soft studio key light upper-left, subsurface fur shading,
  ambient occlusion in fur folds; never flat fills or cel outlines.

## Pipeline

Source render → Pillow: border flood-fill bg removal → luminance/saturation
windowed shadow handling → alpha feather (MinFilter+Gaussian) → WebP
(q85–88, method 6) at 480/960/full. No external services.

# Barscha — Expression Assets

Approved expression set for **Барсча (Barscha)**, mascot of Академияи дониш.
Identity locked by `../barscha-v2-source.jpg` (approved master) and documented
in `../CHARACTER-SPEC-v2.md`.

> **Status: temporary small-size assets.** These were extracted from a 6-panel
> reference sheet (`../expressions-sheet.jpg`), so each native PNG is ~230–320 px
> wide. They are crisp at display sizes ≤480 px. The `-960` files are upscaled
> (~3×) and are **not** native high-resolution masters — regenerate from
> single-pose renders using `../EXPRESSION-PROMPTS.md` when production-size
> art is needed, then re-run `../tools/cutout.py`.

## Expressions and usage

| Expression | File base | Intended usage |
|---|---|---|
| Happy | `barscha-happy` | Correct answer, positive feedback |
| Thinking | `barscha-thinking` | Hints, hard questions, loading reasoning |
| Encouraging | `barscha-encouraging` | Wrong answer, retry prompts, support |
| Victory | `barscha-victory` | Level/module completion, celebration |
| Reward | `barscha-reward` | Achievements, medals, streaks |
| Resting | `barscha-resting` | Quiet hours, empty states, break reminders |

## Files (all in `apps/academy/brand/mascot/expressions/`)

For each expression `barscha-{name}`:

| File | Content | Notes |
|---|---|---|
| `barscha-{name}-cutout.png` | Transparent PNG, **native resolution** | Source of truth |
| `barscha-{name}-cutout.webp` | Transparent WebP, native res | Web-optimized (q88) |
| `barscha-{name}-cutout-480.webp` | Height 480 | Web-optimized display size |
| `barscha-{name}-cutout-960.webp` | Height 960 | Upscaled — not native res |

### Native dimensions

| Expression | PNG / WebP | `-480` | `-960` |
|---|---|---|---|
| happy | 257×296 | 417×480 | 834×960 |
| thinking | 224×296 | 363×480 | 726×960 |
| encouraging | 288×296 | 467×480 | 934×960 |
| victory | 255×296 | 414×480 | 827×960 |
| reward | 257×296 | 417×480 | 834×960 |
| resting | 321×258 | 597×480 | 1194×960 |

All files: RGBA, transparent background, no text/captions/frames.
Character integrity preserved: cap + crown emblem + tassel, ornamented
scarf, compass pendant, backpack, spot pattern, eye color.

## Processing history

- Extracted per-cell from `../expressions-sheet.jpg` by
  `../tools/extract_expressions.py` (flood-fill background removal,
  largest-component keep → captions, `zzz` letters, spark marks, and the
  thought-bubble removed; held props kept).
- 2025-… fix: transparent pixels in `thinking` (1,678 px) and `victory`
  (383 px) carried residual pale RGB from removed overlay graphics —
  visible as faint streaks in some viewers/resampling. RGB of all
  alpha=0 pixels zeroed; visible pixels untouched; WebP derivatives
  regenerated from corrected PNGs.
- `_preview.png` — contact sheet of all six.

## Known limitations

- **Resolution**: native ~230–320 px wide. Use `-480` for typical UI;
  `-960` only where a soft upscale is acceptable. True masters need
  single-pose regeneration (see `../EXPRESSION-PROMPTS.md`).
- **Tight crop**: feet sit flush at the bottom edge (happy, thinking,
  encouraging); resting's tail reaches the left edge. Character parts
  appear complete — no visible truncation — but there is no transparent
  padding; leave a few px of CSS spacing around the art.
- **Sheet-derived palette/lighting**: minor per-panel lighting variance
  from the source sheet; fine for placeholder use.

## Replacement workflow

1. Generate single-pose ~900–1200 px renders (prompts in
   `../EXPRESSION-PROMPTS.md`, reference `../barscha-v2-source.jpg`).
2. Save as `raw-{name}.jpg` in `apps/academy/brand/mascot/`.
3. Run `venv\Scripts\python.exe apps\academy\brand\mascot\tools\cutout.py
   apps\academy\brand\mascot\raw-{name}.jpg {name}` (PowerShell: run per file).
4. Move resulting `barscha-{name}-*` files into this directory.

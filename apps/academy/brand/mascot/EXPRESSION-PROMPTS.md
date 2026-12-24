# Barscha — Six Individual Expression Generation Prompts

**Workflow:** generate each pose as ONE standalone render, ~900–1200 px,
using `barscha-v2-source.jpg` as the character/image reference
(img2img or character-consistency mode, strength ~0.35–0.5 — enough to
change the pose, not the identity).

**Background:** request transparent/alpha if your tool supports it;
otherwise ask for a plain solid BLACK background — `tools/cutout.py`
removes it automatically. JPEG artifacts are handled by the pipeline.

**Naming on save:** drop each accepted render into
`apps/academy/brand/mascot/` as `raw-<name>.jpg`, then run
`tools/cutout.py` (see bottom) to produce transparent PNG + WebP set.

Negative prompt (use with every prompt):
> different character, different colors, missing cap, missing scarf,
> missing compass, missing backpack, extra limbs, deformed paws, other
> animals or characters, photorealistic photo, flat vector, 2D cartoon,
> text, captions, letters, watermark, logo, frame, border, multiple poses

---

## 1. happy — barscha-happy

> The same friendly snow leopard cub mascot "Barscha" from the reference
> image — identical face, eyes, fur and accessories: high-quality 3D
> animated-film render, white and light-grey fluffy fur with natural dark
> rosette spots, large amber-green eyes (golden iris center, green rim),
> pink nose, large rounded ears, thick fluffy tail; he wears his deep blue
> academic cap with golden crown emblem and tassel, deep blue scarf with
> white mountain embroidery and golden ornament band, golden compass
> pendant, and blue-and-gold backpack with school supplies.
>
> POSE: mid-hop joyful leap slightly off the ground, both front paws
> raised cheerfully, eyes crinkled into happy crescents, wide open-mouth
> grin, tail swinging up behind him, stack of colorful books held safely
> under one arm.
>
> One single complete character, full body visible including the tail,
> 3/4 view, fills ~85% of frame height, soft studio lighting upper-left,
> transparent background, no text, no watermark, ~1000px tall.

## 2. thinking — barscha-thinking

> The same friendly snow leopard cub mascot "Barscha" from the reference
> image — identical face, eyes, fur and accessories: high-quality 3D
> animated-film render, white and light-grey fluffy fur with natural dark
> rosette spots, large amber-green eyes (golden iris center, green rim),
> pink nose, large rounded ears, thick fluffy tail; he wears his deep blue
> academic cap with golden crown emblem and tassel, deep blue scarf with
> white mountain embroidery and golden ornament band, golden compass
> pendant, and blue-and-gold backpack with school supplies.
>
> POSE: sitting thoughtfully on the ground, one paw resting on his chin,
> brow gently furrowed, eyes looking up and to the side in concentration,
> tail wrapped around his legs — a calm "let me think" expression, no
> thought bubble, no icons.
>
> One single complete character, full body visible including the tail,
> 3/4 view, fills ~85% of frame height, soft studio lighting upper-left,
> transparent background, no text, no watermark, ~1000px tall.

## 3. encouraging — barscha-encouraging

> The same friendly snow leopard cub mascot "Barscha" from the reference
> image — identical face, eyes, fur and accessories: high-quality 3D
> animated-film render, white and light-grey fluffy fur with natural dark
> rosette spots, large amber-green eyes (golden iris center, green rim),
> pink nose, large rounded ears, thick fluffy tail; he wears his deep blue
> academic cap with golden crown emblem and tassel, deep blue scarf with
> white mountain embroidery and golden ornament band, golden compass
> pendant, and blue-and-gold backpack with school supplies.
>
> POSE: leaning slightly forward, one paw extended palm-up toward the
> viewer offering help, soft asymmetric warm smile, gentle supportive
> eyes, one ear tilted — a friendly "you can do it, try again" gesture,
> holding one book under the other arm.
>
> One single complete character, full body visible including the tail,
> 3/4 view, fills ~85% of frame height, soft studio lighting upper-left,
> transparent background, no text, no watermark, ~1000px tall.

## 4. victory — barscha-victory

> The same friendly snow leopard cub mascot "Barscha" from the reference
> image — identical face, eyes, fur and accessories: high-quality 3D
> animated-film render, white and light-grey fluffy fur with natural dark
> rosette spots, large amber-green eyes (golden iris center, green rim),
> pink nose, large rounded ears, thick fluffy tail; he wears his deep blue
> academic cap with golden crown emblem and tassel, deep blue scarf with
> white mountain embroidery and golden ornament band, golden compass
> pendant, and blue-and-gold backpack with school supplies.
>
> POSE: triumphant celebration — both paws thrust upward in a V, chest
> out, tail raised high like a flag, biggest possible grin, eyes bright
> and wide, one foot slightly forward — level-complete victory energy,
> no confetti, no graphics around him.
>
> One single complete character, full body visible including the tail,
> 3/4 view, fills ~85% of frame height, soft studio lighting upper-left,
> transparent background, no text, no watermark, ~1000px tall.

## 5. reward — barscha-reward

> The same friendly snow leopard cub mascot "Barscha" from the reference
> image — identical face, eyes, fur and accessories: high-quality 3D
> animated-film render, white and light-grey fluffy fur with natural dark
> rosette spots, large amber-green eyes (golden iris center, green rim),
> pink nose, large rounded ears, thick fluffy tail; he wears his deep blue
> academic cap with golden crown emblem and tassel, deep blue scarf with
> white mountain embroidery and golden ornament band, golden compass
> pendant, and blue-and-gold backpack with school supplies.
>
> POSE: proudly holding up a large golden medal on a ribbon toward the
> viewer with both paws, slight proud bow of the head, warm gentle smile,
> medal catching the light — presenting an achievement award.
>
> One single complete character, full body visible including the tail,
> 3/4 view, fills ~85% of frame height, soft studio lighting upper-left,
> transparent background, no text, no watermark, ~1000px tall.

## 6. resting — barscha-resting

> The same friendly snow leopard cub mascot "Barscha" from the reference
> image — identical face, eyes, fur and accessories: high-quality 3D
> animated-film render, white and light-grey fluffy fur with natural dark
> rosette spots, large amber-green eyes (golden iris center, green rim),
> pink nose, large rounded ears, thick fluffy tail; he wears his deep blue
> academic cap with golden crown emblem and tassel, deep blue scarf with
> white mountain embroidery and golden ornament band, golden compass
> pendant, and blue-and-gold backpack with school supplies.
>
> POSE: curled up peacefully asleep, tail wrapped over his nose like a
> blanket, eyes gently closed, content relaxed expression, academic cap
> slightly slipped over one ear, head resting on a small stack of his
> colorful books used as a pillow.
>
> One single complete character, full body visible including the tail,
> 3/4 view, fills ~85% of frame height, soft studio lighting upper-left,
> transparent background, no text, no watermark, ~1000px tall.

---

## After generation

```
venv\Scripts\python.exe apps\academy\brand\mascot\tools\cutout.py apps\academy\brand\mascot\raw-happy.jpg happy
```

Produces `barscha-happy-master.{png,webp}` (with soft ground shadow) +
`barscha-happy-cutout.{png,webp}` + `-480/-960` sizes into the same folder.
Move accepted outputs to `apps/academy/brand/mascot/expressions/`.

## Acceptance checklist per render

- [ ] Same iris colors (amber → green rim), same eye shape and face
- [ ] Cap: blue, gold crown emblem, tassel — present
- [ ] Scarf: mountain embroidery + gold ornament band + fringe — present
- [ ] Compass pendant — present
- [ ] Backpack — present (may rest beside him in `resting`)
- [ ] Spot pattern: snow-leopard rosettes, not dalmatian dots
- [ ] Single character, full body incl. tail, no text/graphics/watermark

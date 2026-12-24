#!/usr/bin/env python
"""Extract 6 Barscha expressions from a 3x2 pose sheet.

Grid cells -> flood-fill bg -> keep largest connected component (drops
captions, floating letters/marks) -> tight crop -> PNG/WebP asset set.

Sheet-derived assets are limited by panel resolution (~330 px source);
fine for <=480px display, upscaled 960 delivered for convenience.
"""
import os
from collections import deque

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SHEET = 'apps/academy/brand/mascot/expressions-sheet.jpg'
OUT = 'apps/academy/brand/mascot/expressions'
MARK = (255, 0, 255)
NAMES = ['happy', 'thinking', 'encouraging', 'victory', 'reward', 'resting']
# caption band = bottom ~13% of each 341px row
CAPTION_FRAC = 0.13


def bg_mask(im):
    work = im.copy()
    w, h = work.size
    for x in range(w):
        for y in (0, h - 1):
            p = work.getpixel((x, y))
            if p != MARK and max(p) < 60:
                ImageDraw.floodfill(work, (x, y), MARK, thresh=45)
    for y in range(h):
        for x in (0, w - 1):
            p = work.getpixel((x, y))
            if p != MARK and max(p) < 60:
                ImageDraw.floodfill(work, (x, y), MARK, thresh=45)
    return np.all(np.asarray(work) == MARK, axis=2)


def largest_component(fg):
    """Keep only the biggest connected blob of non-bg pixels."""
    h, w = fg.shape
    seen = np.zeros_like(fg, bool)
    best = None
    for sy, sx in zip(*np.nonzero(fg & ~seen)):
        if seen[sy, sx]:
            continue
        comp = []
        dq = deque([(sy, sx)])
        seen[sy, sx] = True
        while dq:
            y, x = dq.popleft()
            comp.append((y, x))
            for ny, nx in ((y-1,x),(y+1,x),(y,x-1),(y,x+1)):
                if 0 <= ny < h and 0 <= nx < w and fg[ny, nx] and not seen[ny, nx]:
                    seen[ny, nx] = True
                    dq.append((ny, nx))
        if best is None or len(comp) > len(best):
            best = comp
    keep = np.zeros_like(fg, bool)
    for y, x in best:
        keep[y, x] = True
    return keep


def process(cell_im, name):
    w, h = cell_im.size
    bg = bg_mask(cell_im)
    fg = largest_component(~bg)
    alpha = np.where(fg, 255, 0).astype(np.uint8)
    am = Image.fromarray(alpha)
    am = am.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.2))
    out = cell_im.convert('RGBA')
    out.putalpha(am)
    ys, xs = np.nonzero(np.asarray(am) > 40)
    pad = 6
    x0, x1 = max(0, xs.min()-pad), min(w, xs.max()+pad)
    y0, y1 = max(0, ys.min()-pad), min(h, ys.max()+pad)
    out = out.crop((x0, y0, x1, y1))
    base = os.path.join(OUT, f'barscha-{name}')
    out.save(base + '-cutout.png')
    out.save(base + '-cutout.webp', 'WEBP', quality=88, method=6)
    for t in (480, 960):
        r = out.resize((round(out.size[0]*t/out.size[1]), t), Image.LANCZOS)
        r.save(f'{base}-cutout-{t}.webp', 'WEBP', quality=85, method=6)
    return out


def main():
    os.makedirs(OUT, exist_ok=True)
    sheet = Image.open(SHEET).convert('RGB')
    W, H = sheet.size
    cw, rh = W // 3, H // 2
    previews = []
    for i, name in enumerate(NAMES):
        col, row = i % 3, i // 3
        cell_h = int(rh * (1 - CAPTION_FRAC))
        cell = sheet.crop((col*cw, row*rh, (col+1)*cw, row*rh + cell_h))
        out = process(cell, name)
        previews.append((name, out))
        print(name, '->', out.size)
    # contact sheet on checker
    cw2 = max(p.size[0] for _, p in previews)
    ch2 = max(p.size[1] for _, p in previews)
    gap = 24
    comp = Image.new('RGBA', (cw2*3 + gap*4, ch2*2 + gap*3), (40, 40, 40, 255))
    for i, (name, img) in enumerate(previews):
        x = gap + (i % 3) * (cw2 + gap)
        y = gap + (i // 3) * (ch2 + gap)
        comp.alpha_composite(img, (x, y))
    comp.convert('RGB').save(os.path.join(OUT, '_preview.png'))
    print('preview saved')


if __name__ == '__main__':
    main()

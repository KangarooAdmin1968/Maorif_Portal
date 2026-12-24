#!/usr/bin/env python
"""Barscha background-removal pipeline.

Turns a rendered mascot image (solid dark/light background) into the full
Academy asset set: transparent PNG + WebP at 480/960/full size.

Usage:
    python tools/cutout.py <source.jpg|png> <name> [--shadow|--cutout]

    <name>      e.g. happy  -> barscha-<name>-master/-cutout.*
    --shadow    keep ground glow as translucent shadow (default: master+cutout)

Run from the mascot/ directory or pass absolute paths.
Output goes next to the source file's directory unless --out is given.
"""
import sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

MARK = (255, 0, 255)


def flood_bg(im, thresh=45, seed_max=60):
    """Border-connected background removal: only dark/light-uniform pixels
    reachable from the image edge become transparent — interior dark spots
    on the character are never touched."""
    work = im.convert('RGB').copy()
    w, h = work.size
    seeds = [(x, y) for x in range(w) for y in (0, h - 1)] + \
            [(x, y) for y in range(h) for x in (0, w - 1)]
    for x, y in seeds:
        p = work.getpixel((x, y))
        if p != MARK and max(p) < seed_max:
            ImageDraw.floodfill(work, (x, y), MARK, thresh=thresh)
    bg = np.all(np.asarray(work) == MARK, axis=2)
    return np.where(bg, 0, 255).astype(float)


def shadow_zone(im, lum, sat):
    """Ellipse under the feet that holds the baked ground glow."""
    h, w = lum.shape
    yy, xx = np.mgrid[0:h, 0:w]
    cx, rx = w * 0.476, w * 0.46
    cy, ry = h * 0.936, h * 0.078
    ell = (((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2) <= 1.0
    floor = np.where(xx < w * 0.267, 35, 15)  # protect tail tip (left side)
    return ell & (yy > h * 0.906) & (sat < 80) & (lum <= 205) & (lum >= floor)


def finish(im, alpha, out_base):
    am = Image.fromarray(alpha.astype(np.uint8))
    am = am.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.2))
    out = im.convert('RGBA')
    out.putalpha(am)
    out.save(out_base + '.png')
    out.save(out_base + '.webp', 'WEBP', quality=88, method=6)
    w, h = out.size
    for target in (480, 960):
        s = round(h * target / h)
        r = out.resize((round(w * target / h), target), Image.LANCZOS)
        r.save(f'{out_base}-{target}.webp', 'WEBP', quality=85, method=6)
    print('wrote', out_base + '.{png,webp}')


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    if len(args) < 2:
        print(__doc__); return
    src, name = args[0], args[1]
    im = Image.open(src).convert('RGB')
    a = np.asarray(im).astype(float)
    lum = a.mean(2)
    sat = a.max(2) - a.min(2)
    alpha = flood_bg(im)
    win = shadow_zone(im, lum, sat)

    keep = '--shadow' in sys.argv
    if keep or '--cutout' not in sys.argv:
        alA = alpha.copy()
        alA[win] = np.minimum(alA[win], np.clip((195 - lum[win]) / 195 * 140, 0, 255))
        finish(im, alA, os.path.splitext(src)[0].rsplit('/', 1)[0] + f'/barscha-{name}-master'
               if '/' in src else os.path.join(os.path.dirname(src), f'barscha-{name}-master'))
    if '--cutout' in sys.argv or not keep:
        alB = alpha.copy()
        alB[win] = 0
        finish(im, alB, os.path.join(os.path.dirname(src), f'barscha-{name}-cutout'))


if __name__ == '__main__':
    main()

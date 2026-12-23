#!/usr/bin/env python3
"""Packs cut-out portraits (512 px, clear background, <look>.png) for the game: 256 px, 255 colours.
Pictures with see-through parts (lightning, smoke) keep full colour. design/art_replacement_google.md in the Project.
Run: python3 tools/portraits/pack.py <folder of cutouts> game/portraits_gai/<race>
"""
import glob
import os
import sys

import numpy as np
from PIL import Image

src, out = sys.argv[1:3]
os.makedirs(out, exist_ok=True)
total = 0
for f in sorted(glob.glob(os.path.join(src, '*.png'))):
    big = Image.open(f).convert('RGBA')
    alpha = np.array(big)[..., 3]
    im = big.convert('RGBa').resize((256, 256), Image.LANCZOS).convert('RGBA')
    p = os.path.join(out, os.path.basename(f))
    if ((alpha > 0) & (alpha < 255)).mean() > .001:
        im.save(p, optimize=True)
    else:
        a = np.array(im)
        on = a[..., 3] >= 128
        rgb = a[..., :3].copy()
        rgb[~on] = rgb[on].mean(0)
        q = Image.fromarray(rgb).quantize(255, method=Image.MEDIANCUT, kmeans=3, dither=0)
        ix = np.array(q)
        ix[~on] = 255
        o = Image.fromarray(ix, 'P')
        o.putpalette((q.getpalette() + [0] * 768)[:765] + [0, 0, 0])
        o.save(p, transparency=255, optimize=True)
    total += os.path.getsize(p)
print(len(glob.glob(os.path.join(out, '*.png'))), 'portraits,', total // 1024, 'KB')

#!/usr/bin/env python3
"""Cuts Google's portraits off their magenta (#FF00FF) ground, or a green one (#00FF00: violet skin and purple clothes), into 512 px cutouts for pack.py.
A list file has one line per picture: <picture> <id> for one creature filling the picture, or
<picture> <id> <id> <id> <id> for a 2x2 (top left, top right, bottom left, bottom right); '-' skips a quarter, an id ending in '<' is mirrored.
Run: python3 tools/portraits/cut_magenta.py <list file> <folder for the cutouts>
"""
import os
import sys

import cv2
import numpy as np
from PIL import Image, ImageOps

lst, out = sys.argv[1:3]
os.makedirs(out, exist_ok=True)
# the quarters of a 2048 px 2x2: Google cuts every bust off at the same lines
QUARTERS = [(48, 48), (1072, 48), (48, 1072), (1072, 1072)]
SIDE = 928


def cut(im):
    a = np.asarray(im).astype(np.float32)
    green = a[4, 4, 1] > 200 and a[4, 4, 0] < 80
    m = a[..., 1] - np.maximum(a[..., 0], a[..., 2]) if green else np.minimum(a[..., 0], a[..., 2]) - a[..., 1]        # how much of the ground is in a pixel
    ground = (m > 170).astype(np.uint8)
    near = cv2.dilate(ground, np.ones((13, 13), np.uint8)) > 0
    low = np.where(near, 12., 70.)                          # a blend with the ground only at its edge; reds and violets inside stay
    clear = np.clip((m - low) / (235. - low), 0, 1)
    solid = 1 - clear
    f = (a - clear[..., None] * np.array([0., 255., 0.] if green else [255., 0., 255.])) / np.maximum(solid, .12)[..., None]
    f = np.clip(f, 0, 255)
    if green:
        f[..., 1] -= np.clip(f[..., 1] - np.maximum(f[..., 0], f[..., 2]), 0, None) * near
    else:
        spill = np.clip(np.minimum(f[..., 0], f[..., 2]) - f[..., 1], 0, None) * near
        f[..., 0] -= spill * .8
        f[..., 2] -= spill
    pre = np.dstack([f * solid[..., None], solid * 255]).astype(np.float32)
    small = cv2.resize(pre, (512, 512), interpolation=cv2.INTER_AREA)
    al = small[..., 3:] / 255
    rgb = np.clip(small[..., :3] / np.maximum(al, .01), 0, 255)
    on = al[..., 0] >= .5
    return Image.fromarray(np.dstack([rgb, on * 255.]).astype(np.uint8), 'RGBA')


n = 0
for line in open(lst):
    p = line.split()
    if not p or p[0].startswith('#'):
        continue
    im = ImageOps.exif_transpose(Image.open(p[0])).convert('RGB')
    if im.size != (2048, 2048):
        im = im.resize((2048, 2048), Image.LANCZOS)
    parts = [(p[1], im)] if len(p) == 2 else [(k, im.crop((x, y, x + SIDE, y + SIDE))) for k, (x, y) in zip(p[1:], QUARTERS)]
    for k, part in parts:
        if k == '-':
            continue
        c = cut(part)
        if k.endswith('<'):
            k, c = k[:-1], ImageOps.mirror(c)
        c.save(os.path.join(out, k + '.png'))
        n += 1
print(n, 'cutouts')

#!/usr/bin/env python3
"""Hand-made status loop: Blinded (an eye struck through in red, that keeps trying to open and squeezing shut again).
Same style as make_fear.py: a dark outline and a few flat tones. Writes tools/fx/custom/blinded.png (8 columns, 30x26 cells, 16 frames).
Usage: python3 -I tools/fx/make_blind.py"""
import os
from PIL import Image
W, H, N = 30, 26, 16
OUT, SKIN, SKIN2 = (14, 10, 26, 255), (150, 138, 178, 255), (104, 92, 138, 255)
WHITE, SHADE, IRIS, IRIS2, PUP = (246, 244, 255, 255), (190, 186, 220, 255), (150, 104, 226, 255), (98, 62, 170, 255), (14, 10, 26, 255)
RED, RED2 = (244, 84, 76, 255), (176, 38, 48, 255)
OPEN = [1, 1, 1, 1, 1, .55, .2, 0, 0, 0, 0, 0, .3, .6, .3, .7]   # how far the lids are apart
CX, CY, RX, RY = 14.5, 13, 11, 6.5

def frame(t):
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); p = im.load(); o = OPEN[t]; m = {}
    look = [-1, -1, 1, 1, 0][t] if t < 5 else 0                    # it looks about and finds nothing
    for y in range(H):
        for x in range(W):
            dx, dy = (x + .5 - CX - .5) / RX, y + .5 - CY
            if abs(dx) >= 1: continue
            half = RY * (1 - dx * dx)                              # the almond
            if abs(dy) > half: continue
            if abs(dy) <= half * o and o:
                ix, iy = x + .5 - CX - .5 - look * 2, dy
                r = ix * ix + iy * iy
                c = PUP if r < 3.4 else (IRIS if iy > -1 else IRIS2) if r < 17 else SHADE if dy < -half * o + 1.5 else WHITE
            else: c = SKIN if dy < half * .3 else SKIN2            # lids
            m[(x, y)] = c
    for q, c in m.items(): p[q] = c
    for (x, y) in m:
        for ox, oy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            q = (x + ox, y + oy)
            if q not in m: p[q] = OUT
    for x in range(W):                                             # the edge of the upper lid, drooping as it shuts
        dx = (x + .5 - CX - .5) / RX
        if abs(dx) < 1:
            half = RY * (1 - dx * dx); y = int(CY + (-half * o if o else half * .45))
            if 0 <= y < H: p[x, y] = OUT
    if o < .3:                                                     # lashes when it is shut
        for x, y in ((10, 19), (14, 20), (18, 19)):
            p[x, y] = OUT; p[x, y + 1] = OUT
    line = [(4 + i, 2 + round(i * .98)) for i in range(22)]        # the stroke through it
    for w, c in ((4, OUT), (2.1, RED2), (1.1, RED)):
        for (x, y) in line:
            for ox in range(-2, 3):
                for oy in range(-2, 3):
                    q = (x + ox, y + oy)
                    if (abs(ox) + abs(oy) < w if c != RED else (ox, oy) in ((0, 0), (1, 0))) and 0 <= q[0] < W and 0 <= q[1] < H: p[q] = c
    return im

here = os.path.dirname(os.path.abspath(__file__)); sheet = Image.new('RGBA', (8 * W, ((N + 7) // 8) * H))
for t in range(N): sheet.paste(frame(t), ((t % 8) * W, (t // 8) * H))
sheet.save(os.path.join(here, 'custom', 'blinded.png'), optimize=True)
print('blinded.png', sheet.size)

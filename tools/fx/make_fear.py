#!/usr/bin/env python3
"""Hand-made status loop: Fear (a wailing ghost that bobs over the head, with shiver ticks).
Drawn in the pack's style: a near-black outline, a four-tone ramp lit from the top left, and a glow.
Writes tools/fx/custom/fear.png (8 columns, 40x44 cells, 12 frames). Usage: python3 -I tools/fx/make_fear.py"""
import math, os
from PIL import Image

W, H, N = 40, 44, 12
OUT = (10, 10, 26, 255)
RAMP = [(38, 46, 104), (78, 102, 182), (140, 172, 236), (226, 240, 255)]   # dark, mid, light, highlight
GLOW = (120, 150, 255)

def frame(t):
    ph = 2 * math.pi * t / N
    bob = round(math.sin(ph) * 1.5)
    shriek = 1 if t in (5, 6, 7) else 0                 # the mouth gapes and the ghost swells for a beat
    cx, cy = 20, 15 + bob
    rx, ry = 8 + shriek, 8 + shriek
    m = {}
    for y in range(H):
        for x in range(W):
            dx, dy = (x + .5 - cx) / rx, (y + .5 - cy) / ry
            inside = dx * dx + dy * dy <= 1
            if not inside and y + .5 > cy:              # the tail: narrows and waves below the head
                k = (y + .5 - cy) / 16
                if k < 1:
                    off = math.sin(ph * 1 + k * 5) * 2.5 * k
                    half = rx * (1 - k) ** 1.2
                    inside = abs(x + .5 - cx - off) <= half
            if inside: m[(x, y)] = 1
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); p = im.load()
    for (x, y) in m:                                     # shade: light from the top left, banded
        dx, dy = (x + .5 - cx) / rx, (y + .5 - cy) / ry
        v = .55 - .35 * dx - .45 * dy - .08 * max(0, y - cy - ry) 
        v += .06 * ((x + y) % 2) * (abs(v - .5) < .1)    # a little dither on the mid band
        i = 3 if v > .95 else 2 if v > .62 else 1 if v > .28 else 0
        p[x, y] = RAMP[i] + (235,)
    for (x, y) in m:                                     # 1-pixel dark outline
        for ox, oy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            q = (x + ox, y + oy)
            if q not in m and 0 <= q[0] < W and 0 <= q[1] < H: p[q] = OUT
    def blob(x0, y0, w, h, c):
        for y in range(y0, y0 + h):
            for x in range(x0, x0 + w):
                if (w < 3 or h < 3) or not ((x in (x0, x0 + w - 1)) and (y in (y0, y0 + h - 1))): p[x, y] = c
    ey = cy - 2
    blob(cx - 5, ey - 1, 3, 4, OUT); blob(cx + 2, ey - 1, 3, 4, OUT)                 # hollow eyes
    p[cx - 4, ey] = (255, 255, 255, 255); p[cx + 3, ey] = (255, 255, 255, 255)        # pinprick pupils
    mh = 4 + 2 * shriek
    blob(cx - 2, cy + 2, 4, mh, OUT)                                                  # the wail
    p[cx - 1, cy + 2 + mh - 2] = RAMP[0] + (255,)
    for s in (-1, 1):                                    # shiver ticks, flickering on alternate beats
        if (t // 2 + (s > 0)) % 2: continue
        bx = cx + s * (rx + 4)
        for j, (ox, oy) in enumerate(((0, -3), (s, -2), (0, -1), (s, 0), (0, 1))):
            p[bx + ox, cy - 2 + oy + j % 1] = RAMP[2] + (255,)
        p[bx + s * 2, cy + 3] = RAMP[3] + (200,)
    g = Image.new('RGBA', (W, H), (0, 0, 0, 0)); gp = g.load()   # soft glow under everything
    for y in range(H):
        for x in range(W):
            d = math.hypot((x + .5 - cx) / (rx + 6), (y + .5 - cy - 3) / (ry + 9))
            a = max(0, 1 - d) ** 2 * (70 + 30 * shriek)
            if a > 4: gp[x, y] = GLOW + (int(a),)
    g.alpha_composite(im)
    return g

here = os.path.dirname(os.path.abspath(__file__))
sheet = Image.new('RGBA', (8 * W, ((N + 7) // 8) * H))
for t in range(N): sheet.paste(frame(t), ((t % 8) * W, (t // 8) * H))
sheet.save(os.path.join(here, 'custom', 'fear.png'), optimize=True)
print('fear.png', sheet.size)

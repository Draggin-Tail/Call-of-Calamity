# Paints game/props/elk.png: three frames, side on, facing left. 0 a cow grazing, 1 a cow with her head up (a torn ear), 2 a bull.
# Drawn from outlines, not cut from a picture. Run from the repo's root: python3 tools/props/elk.py

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
S, W, H = 4, 300, 290   # supersampling, frame size

def curve(P, n=14):   # a closed Catmull-Rom curve through P
    out = []
    for i in range(len(P)):
        a, b, c, d = (np.array(P[(i + k) % len(P)], float) for k in (-1, 0, 1, 2))
        for j in range(n):
            t = j / n
            out.append(tuple(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)))
    return out

def mask(P, smooth=True, blur=0):
    m = Image.new('L', (W * S, H * S)); ImageDraw.Draw(m).polygon([(x * S, y * S) for x, y in (curve(P) if smooth else P)], fill=255)
    return m.filter(ImageFilter.GaussianBlur(blur * S)) if blur else m

rs = np.random.RandomState(7)
fur = Image.fromarray((rs.rand(H * 2, W // 2) * 255).astype('uint8')).resize((W * S, H * S), Image.BICUBIC).filter(ImageFilter.GaussianBlur(S * .5))
fur = np.asarray(fur, float) / 255 - .5

def paint(img, P, top, low, smooth=True, edge=True, rough=26):   # an outline filled from top to low, lit from the upper left, with fur
    m = mask(P, smooth); ys = [p[1] for p in P]; y0, y1 = min(ys) * S, max(ys) * S
    t = np.clip((np.arange(H * S) - y0) / max(1, y1 - y0), 0, 1)[:, None, None]
    c = np.array(top, float) * (1 - t) + np.array(low, float) * t; c = np.repeat(c, W * S, 1) + fur[:, :, None] * rough
    a = np.asarray(m, float) / 255; b = np.asarray(m.filter(ImageFilter.GaussianBlur(5 * S)), float) / 255
    lit = np.roll(np.roll(b, 5 * S, 0), 4 * S, 1); dark = np.roll(np.roll(b, -5 * S, 0), -4 * S, 1)
    c += ((dark - lit) * 62)[:, :, None]
    if edge:
        r = Image.new('L', m.size); ImageDraw.Draw(r).line([(x * S, y * S) for x, y in (curve(P) if smooth else P)] + [tuple(v * S for v in (curve(P) if smooth else P)[0])], fill=255, width=int(3.2 * S))
        k = np.asarray(r, float) / 255 * a * .62; c = c * (1 - k[:, :, None]) + np.array([34, 22, 18]) * k[:, :, None]
    img.alpha_composite(Image.fromarray(np.dstack([np.clip(c, 0, 255), a * 255]).astype('uint8')))

def soft(img, P, col, alpha, blur, clip):   # a soft patch of color inside the body
    m = np.asarray(mask(P, True, blur), float) / 255 * np.asarray(mask(clip), float) / 255 * alpha
    img.alpha_composite(Image.fromarray(np.dstack([np.full((H * S, W * S, 3), col), m * 255]).astype('uint8')))

COAT, BELLY, LEG, HOOF, NECK, HEAD, PALE = (190, 146, 98), (122, 84, 54), (92, 62, 44), (38, 28, 26), (98, 64, 44), (112, 76, 52), (226, 204, 164)

def leg(img, x, y, far, front, step=0):
    k = .72 if far else 1; c = lambda v: tuple(int(q * k) for q in v); b = 284 if not far else 277
    if front: P = [(x - 13, y), (x + 13, y), (x + 8, y + 44), (x + 7 + step * .5, y + 60), (x + 5 + step, b - 10), (x + 6 + step, b), (x - 7 + step, b), (x - 3 + step, b - 12), (x - 6 + step * .5, y + 62), (x - 9, y + 44)]
    else: P = [(x - 20, y - 6), (x + 18, y - 10), (x + 18, y + 30), (x + 17, y + 52), (x + 10 + step, b - 30), (x + 7 + step, b - 8), (x + 7 + step, b), (x - 6 + step, b), (x - 1 + step, b - 14), (x + 3 + step, y + 62), (x - 4, y + 42)]
    paint(img, P, c(BELLY if front else COAT), c(LEG), rough=16)
    paint(img, [(x - 7 + step, b - 9), (x + 6 + step, b - 9), (x + 8 + step, b + 1), (x - 10 + step, b + 1)], c(HOOF), c(HOOF), False, False, 6)

def beast(kind):
    img = Image.new('RGBA', (W * S, H * S)); bull = kind == 2
    leg(img, 122, 178, True, True, 6); leg(img, 226, 176, True, False, -8)
    body = [(92, 128), (112, 104), (150, 102), (190, 106), (226, 100), (252, 112), (260, 140), (250, 172), (222, 186), (184, 196), (144, 200), (110, 190), (92, 164)]
    neck = {0: [(124, 106), (96, 126), (70, 168), (50, 208), (64, 224), (84, 214), (104, 196), (126, 184)],
            1: [(130, 106), (112, 86), (98, 56), (84, 46), (70, 62), (74, 92), (80, 130), (88, 164), (112, 180), (134, 160)]}[0 if kind == 0 else 1]
    leg(img, 108, 180, False, True, -4); leg(img, 240, 168, False, False, 2)
    paint(img, body, COAT, BELLY)
    soft(img, [(238, 104), (262, 116), (264, 150), (250, 160), (240, 134)], PALE, .95, 3, body)
    paint(img, [(252, 112), (262, 118), (263, 134), (256, 132)], PALE, (190, 160, 120), rough=10)
    paint(img, neck, NECK, tuple(int(v * .8) for v in NECK), rough=44)
    soft(img, [(124, 112), (150, 112), (146, 176), (118, 176)], NECK, .75, 9, body)
    if kind == 0:
        ear = [(62, 196), (80, 186), (88, 190), (76, 204)]; paint(img, ear, NECK, BELLY, rough=8)
        paint(img, [(68, 196), (50, 204), (34, 228), (22, 252), (24, 264), (36, 266), (50, 250), (68, 232), (78, 214)], HEAD, (74, 50, 38), rough=16)
        paint(img, [(22, 252), (24, 264), (35, 266), (38, 256), (30, 250)], (52, 38, 34), (30, 22, 22), rough=6); eye = (52, 222)
    else:
        if bull:
            horn = lambda L, w, c: [ImageDraw.Draw(img).line([(x * S, y * S) for x, y in L], fill=c, width=int(w * S), joint='curve')] + [ImageDraw.Draw(img).ellipse([(x - w / 2) * S, (y - w / 2) * S, (x + w / 2) * S, (y + w / 2) * S], fill=c) for x, y in L]
            for dx, c in ((12, (112, 92, 66, 255)), (0, (178, 152, 110, 255))):
                beam = curve([(80 + dx, 48), (96 + dx, 34), (118 + dx, 22), (142 + dx, 6), (142 + dx, 6), (118 + dx, 22), (96 + dx, 34)], 8)[:26]
                horn(beam, 6, c); horn([(84 + dx, 44), (64 + dx, 34), (54 + dx, 18)], 4.5, c); horn([(96 + dx, 34), (86 + dx, 18), (84 + dx, 6)], 4.5, c); horn([(118 + dx, 22), (110 + dx, 8), (112 + dx, 2)], 4, c); horn([(130 + dx, 15), (148 + dx, 18)], 3.6, c)
        paint(img, [(92, 52), (108, 40), (118, 42), (112, 54), (98, 62)], NECK, BELLY, rough=8)   # the far ear
        paint(img, [(96, 50), (84, 40), (70, 42), (54, 56), (34, 72), (24, 80), (24, 90), (36, 94), (54, 90), (74, 84), (92, 74)], HEAD, (80, 54, 40), rough=16)
        paint(img, [(33, 72), (24, 80), (24, 90), (35, 94), (40, 84)], (52, 38, 34), (30, 22, 22), rough=6)
        near = [(82, 45), (91, 33), (110, 25), (101, 34), (109, 36), (99, 42), (100, 48), (92, 53)] if kind == 1 else [(82, 46), (92, 34), (108, 28), (106, 40), (92, 52)]
        paint(img, near, HEAD, BELLY, kind != 1, True, 8); eye = (66, 60)
    d = ImageDraw.Draw(img); x, y = eye; d.ellipse([(x - 3.4) * S, (y - 3) * S, (x + 3.4) * S, (y + 3) * S], fill=(18, 12, 12, 255)); d.ellipse([(x - 2) * S, (y - 2) * S, (x - .4) * S, (y - .4) * S], fill=(240, 230, 210, 255))
    return img.resize((W, H), Image.LANCZOS)

strip = Image.new('RGBA', (W * 3, H))
for i in range(3): strip.paste(beast(i), (W * i, 0))
strip.quantize(256, method=Image.Quantize.FASTOCTREE).save('game/props/elk.png', optimize=True)

# Makes three props for the orc and goblin lands' first-visit scenes. Run from the repo's root: python3 tools/props/fens.py
# chest.png: the mimic's own chest, shut, without feet or teeth. sprout.png: the seedling that is the Burnt Fields' turnip. sack.png: a tied sack with somebody in it.
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
m = Image.open('game/sprites/key/mon/mimic.png').convert('RGBA'); w = m.width // 4; m = m.crop((0, 0, w, w)); x0, y0, x1, y1 = m.getbbox(); m = m.crop((x0, y0, x1, y1)); W, H = m.size
lid = m.crop((int(W * .06), 0, int(W * .97), int(H * .245))); base = m.crop((int(W * .06), int(H * .60), int(W * .97), int(H * .86)))
c = Image.new('RGBA', (int(W * .91), lid.height + base.height)); c.alpha_composite(base, (0, lid.height - 6)); c.alpha_composite(lid, (0, 0)); d = ImageDraw.Draw(c)
[c.alpha_composite(c.crop((119, 82, 150, 104)), (x, 54)) for x in (30, 52, 120)]; ImageDraw.Draw(c).line([(26, 54), (172, 57)], fill=(34, 20, 13, 255), width=5)   # planks over the tongue and the drool
k = Image.new('L', c.size); ImageDraw.Draw(k).polygon([(10, 48), (24, 14), (60, 0), (205, 0), (232, 26), (234, 56), (214, 58), (214, 104), (170, 110), (26, 110), (26, 60), (10, 56)], fill=255)
a = np.asarray(c).copy(); a[..., 3] = np.minimum(a[..., 3], np.asarray(k)); c = Image.fromarray(a); D = ImageDraw.Draw(c); D.line([(26, 109), (168, 109), (213, 103)], fill=(30, 18, 12, 255), width=3); D.line([(26, 62), (26, 109)], fill=(30, 18, 12, 255), width=3); D.line([(213, 58), (213, 103)], fill=(30, 18, 12, 255), width=3)
c.crop(c.getbbox()).save('game/props/chest.png')
s = Image.open('game/props/sk_seedling.png').convert('RGBA'); f = s.width // 4; s.crop((f, 0, f * 2, s.height)).save('game/props/sprout.png')
S, PW, PH = 4, 200, 190; rs = np.random.RandomState(3)
def curve(P, n=14):
    out = []
    for i in range(len(P)):
        a, b, p, q = (np.array(P[(i + k) % len(P)], float) for k in (-1, 0, 1, 2))
        for j in range(n):
            t = j / n; out.append(tuple(.5 * (2 * b + (p - a) * t + (2 * a - 5 * b + 4 * p - q) * t * t + (3 * b - a - 3 * p + q) * t ** 3)))
    return out
def blob(img, P, top, low):
    k = Image.new('L', (PW * S, PH * S)); ImageDraw.Draw(k).polygon([(x * S, y * S) for x, y in curve(P)], fill=255); a = np.asarray(k, float) / 255
    b = np.asarray(k.filter(ImageFilter.GaussianBlur(7 * S)), float) / 255; lit = np.roll(np.roll(b, 7 * S, 0), 6 * S, 1); dark = np.roll(np.roll(b, -7 * S, 0), -6 * S, 1)
    t = np.linspace(0, 1, PH * S)[:, None, None]; col = np.array(top, float) * (1 - t) + np.array(low, float) * t; col = np.repeat(col, PW * S, 1) + (dark - lit)[:, :, None] * 80
    yy, xx = np.mgrid[0:PH * S, 0:PW * S]; col += (((xx // 5 + yy // 5) % 2) * 9 - 4)[:, :, None]   # sacking
    img.alpha_composite(Image.fromarray(np.dstack([np.clip(col, 0, 255), a * 255]).astype('uint8'))); r = ImageDraw.Draw(img); L = [(x * S, y * S) for x, y in curve(P)]; r.line(L + [L[0]], fill=(44, 32, 22, 230), width=3 * S)
g = Image.new('RGBA', (PW * S, PH * S))
blob(g, [(92, 34), (80, 14), (96, 20), (106, 8), (112, 22), (128, 16), (116, 36)], (196, 166, 116), (150, 118, 78))
blob(g, [(90, 42), (118, 42), (140, 62), (168, 96), (176, 140), (160, 178), (100, 184), (40, 178), (24, 142), (30, 100), (62, 62)], (198, 168, 118), (120, 92, 60))
D = ImageDraw.Draw(g); D.line([(86 * S, 40 * S), (104 * S, 45 * S), (122 * S, 40 * S)], fill=(92, 62, 36, 255), width=7 * S)
for a, b, e in (((94, 50), (78, 84), (70, 118)), ((112, 50), (124, 90), (120, 130)), ((60, 110), (66, 140), (60, 166)), ((140, 104), (146, 136), (138, 164))): D.line([tuple(v * S for v in p) for p in (a, b, e)], fill=(104, 78, 50, 150), width=2 * S)
D.ellipse([(118 * S, 84 * S), (134 * S, 94 * S)], fill=(28, 20, 16, 255)); D.ellipse([(124 * S, 86 * S), (130 * S, 92 * S)], fill=(238, 226, 190, 255)); D.ellipse([(126 * S, 88 * S), (129 * S, 91 * S)], fill=(20, 16, 14, 255))   # the eyehole
g.resize((PW, PH), Image.LANCZOS).save('game/props/sack.png')

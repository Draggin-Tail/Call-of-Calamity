# Makes the goose of Crown Keep's petition queue. Run from the repo's root: python3 tools/props/goose.py
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
S, W, H = 4, 190, 190
def curve(P, n=16):
    out = []
    for i in range(len(P)):
        a, b, p, q = (np.array(P[(i + k) % len(P)], float) for k in (-1, 0, 1, 2))
        for j in range(n):
            t = j / n; out.append(tuple(S * .5 * (2 * b + (p - a) * t + (2 * a - 5 * b + 4 * p - q) * t * t + (3 * b - a - 3 * p + q) * t ** 3)))
    return out
g = Image.new('RGBA', (W * S, H * S)); ink = (44, 40, 46, 255)
def blob(P, top, low, line=3):
    L = curve(P); k = Image.new('L', g.size); ImageDraw.Draw(k).polygon(L, fill=255); a = np.asarray(k, float) / 255
    b = np.asarray(k.filter(ImageFilter.GaussianBlur(7 * S)), float) / 255; lit = np.roll(b, 7 * S, 0); dark = np.roll(b, -7 * S, 0); t = np.linspace(0, 1, H * S)[:, None, None]
    col = np.repeat(np.array(top, float) * (1 - t) + np.array(low, float) * t, W * S, 1) + (dark - lit)[:, :, None] * 60
    g.alpha_composite(Image.fromarray(np.dstack([np.clip(col, 0, 255), a * 255]).astype('uint8'))); ImageDraw.Draw(g).line(L + [L[0]], fill=ink, width=line * S)
D = ImageDraw.Draw(g)
for x in (92, 114): D.line([(x * S, 146 * S), (x * S, 176 * S)], fill=(214, 120, 40, 255), width=6 * S); D.polygon([(x * S, 170 * S), ((x - 20) * S, 181 * S), ((x + 5) * S, 181 * S)], fill=(214, 120, 40, 255), outline=ink)
blob([(44, 24), (60, 12), (76, 20), (80, 44), (78, 72), (96, 90), (134, 86), (176, 74), (168, 108), (144, 142), (104, 154), (68, 140), (52, 108), (54, 70), (52, 46)], (250, 249, 244), (176, 178, 190))
blob([(90, 100), (122, 94), (160, 90), (146, 122), (116, 134), (94, 122)], (232, 232, 232), (150, 154, 168), 2)
D.polygon([(48 * S, 26 * S), (18 * S, 38 * S), (48 * S, 44 * S)], fill=(232, 138, 44, 255), outline=ink); D.line([(20 * S, 38 * S), (47 * S, 36 * S)], fill=ink, width=S)
D.ellipse([(56 * S, 24 * S), (63 * S, 31 * S)], fill=(24, 22, 26, 255)); D.line([(50 * S, 18 * S), (64 * S, 23 * S)], fill=ink, width=3 * S)   # it is not a friendly goose
g.resize((W, H), Image.LANCZOS).save('game/props/goose.png')

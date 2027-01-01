# Makes two props for the first-visit scenes from art already in the game. Run from the repo's root: python3 tools/props/frozen.py
# game/props/frozen.png: four people sitting in the snow (key sprites from the waist up, paled, in a drift). game/props/brazier_cold.png: the big brazier with its fire gone.
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
SRC, FW, FH = 'game/sprites/key/human/ally/', 200, 210
WHO = ['acolyte', 'cleric_f', 'squire', 'druid']

def front(name):   # the standing, near-facing figure: the first cell of a 4x4 sheet
    im = Image.open(SRC + name + '.png').convert('RGBA'); w, h = im.size
    c = im.crop((0, 0, w // 4, h // 4)); return c.crop(c.getbbox())

rs = np.random.RandomState(5); out = Image.new('RGBA', (FW * 4, FH))
for i, n in enumerate(WHO):
    f = front(n); f = f.crop((0, 0, f.width, int(f.height * .66))); k = 150 / f.height; f = f.resize((int(f.width * k), 150), Image.LANCZOS)
    a = np.asarray(f, float).copy(); L = a[..., :3].mean(2, keepdims=True); a[..., :3] = a[..., :3] * .34 + L * .26 + np.array([150, 172, 200]) * .40   # cold
    A = a[..., 3] / 255; up = np.roll(A, 7, 0); up[:7] = 0; cap = np.clip(A - up, 0, 1)   # snow lying on whatever faces up
    a[..., :3] = a[..., :3] * (1 - cap[..., None] * .9) + np.array([240, 246, 252]) * cap[..., None] * .9
    cell = Image.new('RGBA', (FW, FH)); cell.alpha_composite(Image.fromarray(np.clip(a, 0, 255).astype('uint8')), ((FW - f.width) // 2, FH - 30 - 150 + 6))
    d = Image.new('L', (FW * 4, FH * 4)); D = ImageDraw.Draw(d); xs = np.linspace(0, 1, 40); wob = rs.rand(6) * 3
    top = [(FW * 4 * (.1 + .8 * x), 4 * (FH - 8 - 44 * np.sin(np.pi * x) ** .7 - 3 * np.sin(9 * x + wob[0]))) for x in xs]; D.polygon(top + [(FW * 3.6, FH * 4 - 8), (FW * .4, FH * 4 - 8)], fill=255)
    m = np.asarray(d.resize((FW, FH), Image.LANCZOS), float); sh = np.linspace(0, 1, FH)[:, None]; col = np.array([244, 249, 253]) * (1 - sh[..., None] ** 6 * .28) * np.ones((FH, FW, 1)); col[..., 2] = np.clip(col[..., 2] + 8, 0, 255)
    edge = np.clip(m / 255 - np.asarray(d.resize((FW, FH), Image.LANCZOS).filter(ImageFilter.GaussianBlur(4)), float) / 255, 0, 1); col -= edge[..., None] * 60
    cell.alpha_composite(Image.fromarray(np.dstack([np.clip(col, 0, 255), m]).astype('uint8'))); out.alpha_composite(cell, (FW * i, 0))
out.save('game/props/frozen.png')

b = Image.open('game/props/brazier.png').convert('RGBA'); w = b.width // 4; c = np.asarray(b.crop((w * 2, 0, w * 3, b.height)), float).copy()   # the wide bowl
r, g, bl = c[..., 0], c[..., 1], c[..., 2]; hot = (r > 110) & (r - bl > 45); hot = np.asarray(Image.fromarray((hot * 255).astype('uint8')).filter(ImageFilter.MaxFilter(5))) > 0
rim = np.argmax((((~hot) & (c[..., 3] > 200)).sum(1) > w * .45)); yy = np.arange(c.shape[0])[:, None] * np.ones_like(r)
c[..., 3] = np.where(hot & (yy < rim), 0, c[..., 3]); c[..., 3] = np.where(yy < rim - 2, 0, c[..., 3]); low = hot & (yy >= rim); n = rs.rand(*r.shape) * 14
for ch, v in enumerate((34, 32, 36)): c[..., ch] = np.where(low, v + n, c[..., ch])
im = Image.fromarray(np.clip(c, 0, 255).astype('uint8')); x = np.where(c[rim + 3, :, 3] > 200)[0]; big = Image.new('RGBA', (im.width * 4, im.height * 4)); D = ImageDraw.Draw(big)
box = lambda q: [(x[0] + q) * 4, (rim - 15 + q * .4) * 4, (x[-1] - q) * 4, (rim + 15 - q * .6) * 4]
D.ellipse(box(0), fill=(20, 18, 22, 255)); D.ellipse(box(2), fill=(92, 90, 100, 255)); D.ellipse(box(8), fill=(24, 22, 25, 255))   # the rim, and the dark inside
for q in range(46):   # ash and dead coals
    a, k = rs.rand() * 6.283, rs.rand() ** .5 * .8; u, v, z = (x[0] + x[-1]) / 2 + np.cos(a) * k * (x[-1] - x[0]) * .42, rim + 2 + np.sin(a) * k * 9, 2 + rs.rand() * 4; g = int(48 + rs.rand() * 60); D.ellipse([(u - z) * 4, (v - z * .5) * 4, (u + z) * 4, (v + z * .5) * 4], fill=(g, g - 2, g + 2, 255))
im.alpha_composite(big.resize(im.size, Image.LANCZOS)); im.save('game/props/brazier_cold.png')

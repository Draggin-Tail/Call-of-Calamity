"""Two wall pieces for Crown Keep's throne hall, made from the painted ones (game/props/wall_glass.png, wall_cloth.png):
wall_lattice.png, the painted stone frame drawn out tall round a gold lattice, and wall_sun.png, the painted banner in orange with a gold sun.
Run: python3 tools/props/hall_extra.py"""
import math
import numpy as np
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
D = Path(__file__).resolve().parents[2] / 'game' / 'props'
g = Image.open(D / 'wall_glass.png').convert('RGBA'); W, H = g.width // 4, g.height; f = g.crop((0, 0, W, H))
T = 640; out = Image.new('RGBA', (W, T)); top, bot = 134, 292
out.paste(f.crop((0, 0, W, top)), (0, 0)); band = f.crop((0, top, W, bot)); y = top; end = T - (H - bot)
while y < end: h = min(band.height, end - y); out.paste(band.crop((0, 0, W, h)), (0, y)); y += h
out.paste(f.crop((0, bot, W, H)), (0, end))
S = 4; x0, x1, ay, sy, by = 37, 180, 33, 128, T - 32; mx = (x0 + x1) / 2
P = [(x0, by), (x0, sy)] + [(x0 + (mx - x0) * (1 - math.cos(t)), sy - (sy - ay) * math.sin(t) ** .85) for t in [i / 14 * math.pi / 2 for i in range(1, 15)]]
P += [(2 * mx - x, y) for x, y in P[::-1]][1:]
mask = Image.new('L', (W * S, T * S)); ImageDraw.Draw(mask).polygon([(x * S, y * S) for x, y in P], fill=255)
yy, xx = np.mgrid[0:T * S, 0:W * S] / S; k = np.clip((yy - ay) / (by - ay), 0, 1)[..., None]; c = np.array([255, 236, 160]) * (1 - k) + np.array([226, 150, 58]) * k
c += (np.sin(xx / 9 + yy / 31) * 7)[..., None]; pane = ((np.floor((xx + yy) / 26) * 7 + np.floor((xx - yy) / 26) * 13) % 5)[..., None]; c += (pane - 2) * 7
glass = Image.fromarray(np.clip(c, 0, 255).astype('uint8')).convert('RGBA'); d = ImageDraw.Draw(glass)
for o in range(-W - T, W + T, 26):
    for a, b in (((o, 0), (o + T, T)), ((o + T, 0), (o, T))):
        d.line([(a[0] * S, a[1] * S), (b[0] * S, b[1] * S)], fill='#6e4312', width=int(3.4 * S)); d.line([(a[0] * S - S, a[1] * S), (b[0] * S - S, b[1] * S)], fill='#f3cf74', width=int(1.1 * S))
for x in (mx,): d.line([(x * S, 0), (x * S, T * S)], fill='#5a3510', width=6 * S); d.line([(x * S - S, 0), (x * S - S, T * S)], fill='#e9bf62', width=2 * S)
for y in (sy, 300, 460): d.line([(0, y * S), (W * S, y * S)], fill='#5a3510', width=6 * S); d.line([(0, y * S - S), (W * S, y * S - S)], fill='#e9bf62', width=2 * S)
d.line([(x * S, y * S) for x, y in P + P[:1]], fill='#3a2210', width=7 * S)
glass.putalpha(mask); glass = glass.resize((W, T), Image.LANCZOS); out.alpha_composite(glass); out.save(D / 'wall_lattice.png')
# the banner
b = Image.open(D / 'wall_cloth.png').convert('RGBA'); W, H = b.width // 5, b.height; a = np.array(b.crop((0, 0, W, H))).astype(float)
L, R, y0, y1 = 48, 198, 62, 232 # the crest goes: the clean cloth above it is drawn down over it, folds and all
strip = a[56:61, L:R].mean(0); soft = np.array([strip[max(0, i - 3):i + 4].mean(0) for i in range(R - L)]); xs = np.arange(L, R); cx = 124
for y in range(y0, y1):
    e = min(1, (y - y0) / 14, (y1 - y) / 14); half = 62 if y < 200 else 48; w = (np.clip((half - abs(xs - cx)) / 8, 0, 1) * e)[:, None]; a[y, L:R] = a[y, L:R] * (1 - w) + soft * w
r, gg, bl = a[..., 0], a[..., 1], a[..., 2]; red = (r > gg * 1.9) & (r > 60); lum = r[red] / 170; a[red, 0] = np.clip(lum * 206, 0, 255); a[red, 1] = np.clip(lum * 96, 0, 255); a[red, 2] = np.clip(lum * 40, 0, 255)
n = Image.fromarray(a.astype('uint8')); s = Image.new('RGBA', (W * S, H * S)); d = ImageDraw.Draw(s); cy = 146
def ray(t, r0, r1, w, col): q = t + math.pi / 2; d.polygon([((cx + math.cos(t) * r0 + math.cos(q) * w) * S, (cy + math.sin(t) * r0 + math.sin(q) * w) * S), ((cx + math.cos(t) * r1) * S, (cy + math.sin(t) * r1) * S), ((cx + math.cos(t) * r0 - math.cos(q) * w) * S, (cy + math.sin(t) * r0 - math.sin(q) * w) * S)], fill=col)
for i in range(16): t = i * math.pi / 8; l = 57 if i % 2 == 0 else 43; ray(t, 20, l + 4, 8.5, '#5a2c0e'); ray(t, 21, l, 6.2, '#e2b04a'); ray(t + .035, 22, l - 5, 2, '#f7dc8c')
for q, col in ((27, '#5a2c0e'), (24.5, '#c98f34'), (22, '#eec263'), (15, '#f8df95')): d.ellipse([(cx - q) * S, (cy - q) * S, (cx + q) * S, (cy + q) * S], fill=col)
n.alpha_composite(s.resize((W, H), Image.LANCZOS)); n.save(D / 'wall_sun.png')

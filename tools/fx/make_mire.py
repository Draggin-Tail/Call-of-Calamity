"""The bog tile's loop (the Crowned Mire and the Mire Crown): tools/fx/custom/mire.png, 24 frames of 48x40 in 8 columns.
A murky pool with drifting scum, bubbles that swell and burst, and a little marsh gas. Seeded, so a rerun draws the same sheet."""
import math, os, random
from PIL import Image, ImageDraw, ImageFilter

W, H, N, S = 48, 40, 24, 4          # frame, frame count, supersampling
CX, CY = 24, 27                     # the middle of the hex the pool lies on
here = os.path.dirname(os.path.abspath(__file__))
rnd = random.Random(7)
edge = [1 + rnd.uniform(-.09, .09) for _ in range(20)]
scum = [(rnd.uniform(0, math.tau), rnd.uniform(.15, .7), rnd.uniform(2, 4.5)) for _ in range(6)]
bubbles = [(rnd.uniform(-13, 13), rnd.uniform(-6, 6), rnd.uniform(2, 3.8), i * N // 7 + rnd.randrange(3)) for i in range(7)]
gas = [(rnd.uniform(-12, 12), rnd.uniform(-4, 4), rnd.randrange(N)) for _ in range(3)]

def layer():
    im = Image.new('RGBA', (W * S, H * S)); return im, ImageDraw.Draw(im)
def oval(d, x, y, rx, ry, **k):
    d.ellipse([(x - rx) * S, (y - ry) * S, (x + rx) * S, (y + ry) * S], **k)

def frame(f):
    t = f / N
    out, d = layer()
    rim = [((CX + math.cos(i / 20 * math.tau) * 20 * edge[i]) * S, (CY + math.sin(i / 20 * math.tau) * 10 * edge[i]) * S) for i in range(20)]
    d.polygon(rim, fill=(46, 62, 22, 205), outline=(128, 150, 46, 230), width=S)
    top, d = layer()
    for a, r, s in scum:              # scum circling slowly
        a += math.tau * t
        oval(d, CX + math.cos(a) * r * 17, CY + math.sin(a) * r * 8, s, s * .45, fill=(112, 134, 38, 170))
    out.alpha_composite(top.filter(ImageFilter.GaussianBlur(S * .6)))
    top, d = layer()
    for bx, by, size, start in bubbles:
        p = ((f - start) % N) / N
        x, y = CX + bx, CY + by
        if p < .5:                    # swelling, lifting a little
            r = size * (.3 + .7 * p / .5); y -= r * .5
            oval(d, x, y, r, r * .85, fill=(150, 186, 58, 235), outline=(214, 238, 110, 255), width=S // 2 + 1)
            oval(d, x - r * .35, y - r * .35, r * .25, r * .2, fill=(244, 255, 200, 255))
        elif p < .66:                 # burst: a ring and three drops
            q = (p - .5) / .16; r = size * (1 + q)
            oval(d, x, y - 1, r, r * .45, outline=(206, 232, 104, int(255 * (1 - q))), width=S // 2 + 1)
            for k in (-1, 0, 1):
                oval(d, x + k * r * .8, y - 2 - (3.5 - abs(k)) * math.sin(math.pi * q) * 1.6, .8, .9, fill=(196, 226, 90, int(255 * (1 - q * .6))))
    out.alpha_composite(top)
    top, d = layer()
    for gx, gy, start in gas:         # marsh gas drifting up
        p = ((f - start) % N) / N
        oval(d, CX + gx + math.sin(p * math.tau) * 1.5, CY + gy - 3 - p * 17, 1.6 + p * 2.6, 1.3 + p * 2, fill=(178, 208, 96, int(105 * math.sin(math.pi * p))))
    out.alpha_composite(top.filter(ImageFilter.GaussianBlur(S * .7)))
    return out.resize((W, H), Image.LANCZOS)

sheet = Image.new('RGBA', (W * 8, H * (N // 8)))
for f in range(N):
    sheet.paste(frame(f), ((f % 8) * W, (f // 8) * H))
os.makedirs(os.path.join(here, 'custom'), exist_ok=True)
sheet.save(os.path.join(here, 'custom', 'mire.png'), optimize=True)
sheet.save(os.path.join(here, '..', '..', 'game', 'fx', 'derived_ground_mire.png'), optimize=True)

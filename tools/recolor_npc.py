# The four rival officers reuse other characters' art for now, recoloured only (hair and outfit; user, 2026-12-05).
# Each base is someone from a different faction, so the two are rarely or never on screen together:
#   calloway (Crown) <- marsh (Syndicate)      brask (Syndicate) <- osric (Crown)
#   hesketh (Synod)  <- harrow (Crown)         greaves (Broken Banner) <- teodor (Hearthwatch)
# Writes game/portraits/npc/<id>.png and game/sprites/gai/npc/<id>.png from the originals. Run from the repo: python3 tools/recolor_npc.py
import colorsys, os
from PIL import Image, ImageDraw
G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'game')

def hsv(p):
    h, s, v = colorsys.rgb_to_hsv(p[0] / 255, p[1] / 255, p[2] / 255); return h * 360, s, v
def paint(h, s, v):
    r, g, b = colorsys.hsv_to_rgb(h / 360, min(1, s), min(.93, v)); return (round(r * 255), round(g * 255), round(b * 255))
def skin(h, s, v): return 12 < h < 38 and .28 < s < .66 and v > .68

# which pixels are which, by colour alone
dark_hair = lambda h, s, v: .09 < v < .46 and not (55 <= h <= 175 and s > .1)
brown_hair = lambda h, s, v: .09 < v < .62
red_hair = lambda h, s, v: (h <= 34 or h >= 350) and s > .45 and .1 < v < .8
beard = lambda h, s, v: .09 < v < .66 and (h < 60 or s < .2)
green_coat = lambda h, s, v: 55 <= h <= 175 and s > .1 and v > .08
red_coat = lambda h, s, v: (h <= 11 or h >= 340) and s > .5 and v > .1
black_coat = lambda h, s, v: .09 < v < .42 and (s < .34 or h > 200)
ochre_coat = lambda h, s, v: 22 <= h <= 52 and s > .55 and v > .12

# hair: (test, new colour); areas: where the hair is on the portrait; coat: (test, new colour, portrait: from this row down);
# neck: portrait skin the coat test must leave alone; top: sprites, how far down the figure the hair reaches
OFFICERS = {
    'calloway': dict(base='marsh', top=.31,
        hair=(dark_hair, lambda h, s, v: (40, .58, v * 1.9 + .08)),          # fair hair, Crown blue
        areas=[[(16,22),(34,18),(62,17),(75,22),(70,26),(66,27),(58,34),(54,40),(52,56),(48,62),(30,66),(18,52)], [(88,40),(102,40),(102,66),(90,66)]],
        coat=[(green_coat, lambda h, s, v: (221, s * 1.5, v * 1.08), 0)]),
    'brask': dict(base='osric', top=.46,
        hair=(red_hair, lambda h, s, v: (250, .12, v * .58)),                # black hair and beard, Syndicate green
        areas=[[(24,0),(104,0),(104,40),(90,56),(88,68),(80,80),(54,78),(40,62),(30,50),(24,44)]],
        face=[[(52,30),(58,20),(72,17),(84,22),(89,32),(89,45),(78,47),(68,45),(60,48),(54,42)], [(40,36),(46,35),(48,44),(45,50),(41,46)], [(64,50),(77,50),(77,55),(64,55)]],
        coat=[(red_coat, lambda h, s, v: (148, s * .85, v * 1.02), 62)]),
    'hesketh': dict(base='harrow', top=.31,
        hair=(brown_hair, lambda h, s, v: (40, .07, v * 1.7 + .16)),         # white hair, Synod violet
        areas=[[(32,0),(99,0),(99,30),(89,17),(80,10),(70,10),(63,17),(59,26),(57,34),(50,33),(42,33),(37,40),(37,52),(40,62),(30,40)]],
        coat=[(black_coat, lambda h, s, v: (270, .46, v * 1.38), 63)]),
    'greaves': dict(base='teodor', top=.36,
        hair=(beard, lambda h, s, v: (225, .1, v * .6)),                     # black beard, Banner red
        areas=[[(47,40),(51,40),(54,46),(58,52),(65,51),(70,46),(76,45),(86,46),(91,52),(90,62),(86,74),(78,80),(68,79),(60,73),(53,66),(47,54)], [(64,26),(74,28),(74,32),(64,31)], [(80,30),(88,31),(88,35),(80,34)]],
        neck=[(34,22),(98,22),(98,46),(92,52),(78,84),(70,93),(62,90),(31,69),(36,60),(36,50)],
        coat=[(ochre_coat, lambda h, s, v: (5, s * .96, v * .84), 46)]),
}

def mask(polys, size):
    m = Image.new('1', size, 0); d = ImageDraw.Draw(m)
    for p in polys: d.polygon(p, fill=1)
    return m.load()

def bust(o):
    im = Image.open(f'{G}/portraits/npc/{o["base"]}.png').convert('RGBA'); px = im.load()
    a = mask(o['areas'], im.size); neck = mask([o['neck']] if 'neck' in o else [], im.size); face = mask(o.get('face', []), im.size)
    test, new = o['hair']
    for y in range(im.height):
        for x in range(im.width):
            p = px[x, y]
            if not p[3]: continue
            c = hsv(p)
            if face[x, y]: continue
            if a[x, y]:
                if test(*c): px[x, y] = paint(*new(*c)) + (p[3],)
                continue
            if neck[x, y]: continue
            for t, n, top in o['coat']:
                if y >= top and t(*c): px[x, y] = paint(*n(*c)) + (p[3],); break
    return im

def sheet(o):
    im = Image.open(f'{G}/sprites/gai/npc/{o["base"]}.png').convert('RGBA'); src = im.copy().load(); px = im.load()
    test, new = o['hair']
    for fy in range(0, im.height, 64):
        for fx in range(0, im.width, 64):
            cell = im.crop((fx, fy, fx + 64, fy + 64)); box = cell.getbbox()
            if not box: continue
            x0, y0, x1, y1 = box; tall = (y1 - y0) >= (x1 - x0) * 1.15
            if tall: head = lambda x, y: y < y0 + (y1 - y0) * o['top']
            else:   # a fallen figure: the head is round the face, the biggest patch of skin
                left = {(x, y) for y in range(y0, y1) for x in range(x0, x1) if cell.getpixel((x, y))[3] and skin(*hsv(cell.getpixel((x, y))))}
                best = []
                while left:
                    q = [left.pop()]; group = []
                    while q:
                        a, b = q.pop(); group.append((a, b))
                        for d in ((1,0),(-1,0),(0,1),(0,-1),(1,1),(-1,-1),(1,-1),(-1,1)):
                            n = (a + d[0], b + d[1])
                            if n in left: left.remove(n); q.append(n)
                    if len(group) > len(best): best = group
                cx = sum(p[0] for p in best) / max(1, len(best)); cy = sum(p[1] for p in best) / max(1, len(best))
                head = lambda x, y: (x - cx) ** 2 + (y - cy) ** 2 < 100
            for y in range(y0, y1):
                for x in range(x0, x1):
                    p = px[fx + x, fy + y]
                    if not p[3]: continue
                    c = hsv(p)
                    if head(x, y):
                        # eyes are the dark pixels ringed by skin: leave them
                        ring = sum(1 for a in (-1, 0, 1) for b in (-1, 0, 1) if 0 <= fx+x+a < im.width and 0 <= fy+y+b < im.height and src[fx+x+a, fy+y+b][3] and skin(*hsv(src[fx+x+a, fy+y+b])))
                        if test(*c) and ring < 3: px[fx + x, fy + y] = paint(*new(*c)) + (p[3],)
                        continue
                    for t, n, _ in o['coat']:
                        if t(*c): px[fx + x, fy + y] = paint(*n(*c)) + (p[3],); break
    # Calloway's cap sits in the head area and is part of the outfit
    if o['base'] == 'marsh':
        for y in range(im.height):
            for x in range(im.width):
                p = px[x, y]
                if p[3] and green_coat(*hsv(p)): px[x, y] = paint(*o['coat'][0][1](*hsv(p))) + (p[3],)
    return im

if __name__ == '__main__':
    for k, o in OFFICERS.items():
        bust(o).quantize(128, method=Image.FASTOCTREE).save(f'{G}/portraits/npc/{k}.png', optimize=True)
        sheet(o).quantize(128, method=Image.FASTOCTREE).save(f'{G}/sprites/gai/npc/{k}.png', optimize=True)
    print('ok')

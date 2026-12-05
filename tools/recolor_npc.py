# The four rival officers reuse other characters' art for now, with new clothes and hair colours (user, 2026-12-05).
# Their portraits also get a new hair shape borrowed from another portrait; the small sprites only change colour.
#   calloway <- corisande, brask <- harrow, hesketh <- aldo, greaves <- hask
# Writes game/portraits/npc/<id>.png and game/sprites/gai/npc/<id>.png from the originals. Run from the repo: python3 tools/recolor_npc.py
import colorsys, os
from PIL import Image, ImageDraw
G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'game')

def hsv(p):
    h, s, v = colorsys.rgb_to_hsv(p[0] / 255, p[1] / 255, p[2] / 255); return h * 360, s, v
def paint(h, s, v):
    r, g, b = colorsys.hsv_to_rgb(h / 360, min(1, s), min(.93, v)); return (round(r * 255), round(g * 255), round(b * 255))

# which pixels are which, by colour alone
blue = lambda h, s, v: 185 <= h <= 240 and s > .15 and v > .1
purple = lambda h, s, v: 245 <= h <= 345 and s > .08 and v > .1
red_hair = lambda h, s, v: (h <= 30 or h >= 350) and s > .45 and .1 < v < .74
dark_hair = lambda h, s, v: .09 < v < .62
black_coat = lambda h, s, v: .09 < v < .42 and (s < .34 or h > 200)
grey_coat = lambda h, s, v: .12 < v < .6 and (s < .27 or 190 < h < 300)
red_shirt = lambda h, s, v: (h <= 14 or h >= 345) and s > .55 and v > .15

OFFICERS = {
    'calloway': dict(tone=(228, 164, 118), base='corisande',
        hair=(red_hair, lambda h, s, v: (232, .28, v * .62)),
        hair_area=[(28,0),(102,0),(104,68),(94,68),(93,40),(87,29),(77,24),(69,32),(61,40),(55,45),(42,45),(42,60),(52,66),(54,70),(56,76),(50,80),(46,95),(24,95),(26,30)],
        cloth=[(blue, lambda h, s, v: (348, s * 1.55, v * .8), 90)]),
    'brask': dict(tone=(224, 166, 120), base='harrow',
        hair=(dark_hair, lambda h, s, v: (13, .72, v * 1.12)),
        hair_area=[(32,0),(99,0),(99,30),(89,17),(80,10),(70,10),(63,17),(59,26),(57,36),(61,50),(55,50),(52,38),(43,36),(39,42),(40,56),(46,60),(40,62),(30,40)],
        cloth=[(black_coat, lambda h, s, v: (150, .55, v * 1.35), 63)]),
    'hesketh': dict(tone=(222, 158, 112), base='aldo',
        hair=(dark_hair, lambda h, s, v: (215, .08, v * 1.25)),
        hair_area=[(33,10),(102,10),(103,33),(95,33),(93,27),(82,25),(66,27),(56,29),(49,31),(40,31),(33,30)],
        cloth=[(purple, lambda h, s, v: (188, s * 1.6, v * .96), 56)]),
    'greaves': dict(base='hask',
        hair=(dark_hair, lambda h, s, v: (40, .56, v * 1.75 + .05)),
        hair_area=[(30,0),(108,0),(108,46),(98,46),(94,34),(90,23),(82,19),(73,23),(69,30),(65,36),(63,48),(56,48),(52,35),(43,35),(40,43),(39,53),(30,46)],
        cloth=[(grey_coat, lambda h, s, v: (96, .42, v * 1.02), 62), (red_shirt, lambda h, s, v: (41, .8, v * 1.25), 80)]),
}

# New hair shapes for the portraits. take: the donor portrait, the outline of its hair, and which pixels inside count;
# shift: how far to move it to sit on this face; skull: where bare skin shows once the old hair is gone (elsewhere it is empty).
STYLES = {
    'calloway': dict(donor='crane', shift=(-4, 4), colour=lambda h, s, v: (232, .28, v * .56 + .01),   # pinned-up coils, no braid or circlet
        take=[(24,0),(104,0),(104,62),(94,62),(92,44),(90,30),(82,18),(72,16),(66,24),(58,30),(54,36),(52,46),(55,58),(52,62),(46,62),(36,64),(24,52)],
        test=lambda h, s, v: s < .34 or v < .46 or h < 10,
        skull=[(42,66),(40,40),(46,24),(60,16),(78,18),(90,28),(94,46),(90,60),(70,66)]),
    'brask': dict(donor='dov', shift=(-2, 4), colour=lambda h, s, v: (13, .72, v * 1.45),   # full, swept back, past the collar
        take=[(30,0),(108,0),(108,32),(98,32),(93,24),(90,15),(80,13),(72,14),(66,18),(64,28),(62,36),(60,34),(54,33),(52,40),(54,52),(58,58),(50,60),(32,50)],
        test=lambda h, s, v: v < .5,
        quill=[(26,12),(34,12),(46,20),(54,30),(52,35),(44,32),(32,24),(26,17)],
        skull=[(38,50),(36,28),(44,14),(60,6),(76,8),(90,18),(93,34),(90,50),(60,60)]),
    'hesketh': dict(donor='tobin', shift=(-4, -1), colour=lambda h, s, v: (215, .08, v * 1.4 + .02),   # loose curls instead of the tonsure
        take=[(20,0),(108,0),(108,56),(98,56),(94,36),(90,28),(80,24),(72,28),(66,32),(58,36),(50,44),(44,45),(38,46),(36,56),(44,62),(46,68),(30,66),(37,40),(20,34)],
        test=lambda h, s, v: v < .52,
        skull=[(38,40),(36,22),(46,10),(60,4),(78,6),(90,16),(94,32),(90,42),(60,46)]),
}

def skinfill(px, x, y, tone):
    # shade the filled skin a little darker towards the back of the head
    k = 1 - max(0, 62 - x) * .008 - max(0, 16 - y) * .006
    px[x, y] = tuple(round(c * k) for c in tone) + (255,)

def fill(px, poly, colour):
    """close any holes left inside an outline"""
    m = Image.new('1', (128, 128), 0); ImageDraw.Draw(m).polygon(poly, fill=1); m = m.load()
    for y in range(128):
        for x in range(128):
            if m[x, y] and not px[x, y][3]: px[x, y] = colour

def edge(px, box):
    """a dark line wherever an edit left bare skin or stubble against empty space"""
    hit = [(x, y) for y in range(max(1, box[1]), min(127, box[3])) for x in range(max(1, box[0]), min(127, box[2]))
           if px[x, y][3] and max(px[x, y][:3]) > 90 and any(not px[x + a, y + b][3] for a, b in ((1,0),(-1,0),(0,1),(0,-1)))]
    for x, y in hit: px[x, y] = (48, 28, 24, 255)

def mainbody(px):
    """drop the crumbs: anything not joined to the figure (old hair edges, stray specks)"""
    left = {(x, y) for y in range(128) for x in range(128) if px[x, y][3]}; best = []
    while left:
        q = [left.pop()]; group = []
        while q:
            a, b = q.pop(); group.append((a, b))
            for n in ((a+1,b),(a-1,b),(a,b+1),(a,b-1)):
                if n in left: left.remove(n); q.append(n)
        if len(group) > len(best): best = group
    keep = set(best)
    for y in range(128):
        for x in range(128):
            if (x, y) not in keep: px[x, y] = (0, 0, 0, 0)

def restyle(im, o, style, then=None):
    px = im.load(); area = Image.new('1', im.size, 0); ImageDraw.Draw(area).polygon(o['hair_area'], fill=1); a = area.load()
    sk = Image.new('1', im.size, 0); ImageDraw.Draw(sk).polygon(style['skull'], fill=1); k = sk.load()
    test = o['hair'][0]; tone = o['tone']
    gone = [(x, y) for y in range(128) for x in range(128) if px[x, y][3] and a[x, y] and test(*hsv(px[x, y]))]
    for x, y in o.get('strip', lambda: [])(): gone.append((x, y))
    for x, y in gone:
        if k[x, y]: skinfill(px, x, y, tone)
        else: px[x, y] = (0, 0, 0, 0)
    for y in range(128):   # and the old hair's dark edge
        for x in range(128):
            if a[x, y] and not k[x, y] and px[x, y][3] and hsv(px[x, y])[2] < .2: px[x, y] = (0, 0, 0, 0)
    mainbody(px)
    if then: then(im)
    d = Image.open(f'{G}/portraits/npc/{style["donor"]}.png').convert('RGBA'); dp = d.load()
    m = Image.new('1', d.size, 0); ImageDraw.Draw(m).polygon(style['take'], fill=1); m = m.load()
    hair = {(x, y): dp[x, y] for y in range(128) for x in range(128) if dp[x, y][3] and m[x, y] and style['test'](*hsv(dp[x, y]))}
    if 'quill' in style:   # the clerk's quill stays with the clerk: grow the hair back where it sat
        q = Image.new('1', d.size, 0); ImageDraw.Draw(q).polygon(style['quill'], fill=1); q = q.load()
        for y in range(128):
            for x in range(128):
                if q[x, y]:
                    hair.pop((x, y), None)
                    if x >= 36 and y >= 13 + (46 - x if x < 46 else 0) // 2:
                        p = dp[min(127, x + 10), max(0, y - 7)]
                        if p[3] and style['test'](*hsv(p)): hair[(x, y)] = p
    for _ in range(2):   # close the pinholes in the borrowed hair
        for y in range(1, 127):
            for x in range(1, 127):
                if (x, y) in hair or not m[x, y]: continue
                n = [hair[x + a, y + b] for a in (-1, 0, 1) for b in (-1, 0, 1) if (x + a, y + b) in hair]
                if len(n) >= 5: hair[(x, y)] = sorted(n, key=sum)[len(n) // 2]
    for (x, y), p in hair.items():
        X, Y = x + style['shift'][0], y + style['shift'][1]
        if 0 <= X < 128 and 0 <= Y < 128: px[X, Y] = paint(*style['colour'](*hsv(p))) + (255,)
    return im

def shave(im, o):
    """Greaves: a cropped scalp in place of the long ragged hair, sandy stubble over it"""
    px = im.load(); area = Image.new('1', im.size, 0); ImageDraw.Draw(area).polygon(o['hair_area'], fill=1); a = area.load()
    test = o['hair'][0]
    d = Image.open(f'{G}/portraits/npc/thorne.png').convert('RGBA'); dp = d.load()
    sc = Image.new('1', d.size, 0); ImageDraw.Draw(sc).polygon([(30,0),(100,0),(100,32),(88,32),(80,30),(72,31),(64,32),(58,33),(52,38),(48,34),(44,32),(38,36),(34,40),(30,40)], fill=1); sc = sc.load()
    face = Image.new('1', im.size, 0); ImageDraw.Draw(face).polygon([(48,30),(60,24),(84,24),(92,34),(88,48),(56,48),(48,42)], fill=1); face = face.load()
    for x, y in [(x, y) for y in range(128) for x in range(128) if a[x, y] and px[x, y][3] and test(*hsv(px[x, y]))]:
        if face[x, y] and y < 38: skinfill(px, x, y, (206, 146, 102))
        elif y < 42: px[x, y] = (0, 0, 0, 0)
        else: px[x, y] = paint(34, .5, hsv(px[x, y])[2] * 1.35 + .08) + (255,)
    for y in range(0, 50):
        for x in range(128):
            if a[x, y] and not face[x, y] and px[x, y][3] and hsv(px[x, y])[2] < .2: px[x, y] = (0, 0, 0, 0)
    mainbody(px)
    dx, dy = 6, 3
    for y in range(128):
        for x in range(128):
            if not (sc[x, y] and dp[x, y][3] and 0 <= x + dx < 128 and y + dy < 128): continue
            p = dp[x, y]
            if 62 <= x <= 77 and 12 <= y <= 32:   # no scar: take the clear skin beside it
                p = dp[x + 15 if x + 15 < 84 else x - 15, y]
            h, s, v = hsv(p)
            if v > .3 and y < 27 - max(0, x - 60) * .25:   # stubble
                n = (((x * 73856093) ^ (y * 19349663)) >> 3) % 5 / 5
                h, s, v = 36, s * .9, v * (.84 + .12 * n)
            px[x + dx, y + dy] = paint(h, s, v) + (p[3],)
    fill(px, [(46,26),(84,24),(90,38),(88,44),(56,46),(46,40)], (206, 146, 102, 255))
    mainbody(px)
    edge(px, (0, 0, 128, 44))
    return im

def bust(k, o):
    im = Image.open(f'{G}/portraits/npc/{o["base"]}.png').convert('RGBA'); px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            p = px[x, y]
            if not p[3]: continue
            c = hsv(p)
            for t, n, top in o['cloth']:
                if y >= top and t(*c): px[x, y] = paint(*n(*c)) + (p[3],); break
    if k == 'greaves': return shave(im, o)
    restyle(im, o, STYLES[k], unbraid if k == 'calloway' else None)
    if k == 'calloway':
        fill(im.load(), [(40,44),(48,44),(50,56),(44,58),(40,52)], (22, 20, 32, 255))
        edge(im.load(), (18, 62, 62, 100))
    mainbody(im.load())
    return im

def unbraid(im):
    """take off the braid over her shoulder and draw the neck and shoulder back in"""
    px = im.load(); d = ImageDraw.Draw(im)
    cut = Image.new('1', im.size, 0); ImageDraw.Draw(cut).polygon([(18,48),(44,48),(47,60),(50,64),(51,76),(50,84),(46,90),(38,96),(24,95),(18,90)], fill=1); c = cut.load()
    for y in range(128):
        for x in range(128):
            if c[x, y]: px[x, y] = (0, 0, 0, 0)
    skin = [(54,58),(50,66),(50,76),(47,83),(40,88),(31,91),(24,96),(30,99),(46,96),(56,88),(58,70)]
    d.polygon(skin, fill=(193, 128, 92, 255))
    d.polygon([(54,60),(50,68),(50,77),(46,84),(38,89),(30,93),(40,93),(50,88),(54,76)], fill=(165, 103, 76, 255))
    d.line(skin[:7], fill=(52, 30, 26, 255), width=1)

def sheet(o):
    im = Image.open(f'{G}/sprites/gai/npc/{o["base"]}.png').convert('RGBA'); px = im.load()
    test, new = o['hair']
    for fy in range(0, im.height, 64):
        for fx in range(0, im.width, 64):
            cell = im.crop((fx, fy, fx + 64, fy + 64)); box = cell.getbbox()
            if not box: continue
            x0, y0, x1, y1 = box; tall = (y1 - y0) >= (x1 - x0) * 1.15
            if tall: head = lambda x, y: y < y0 + (y1 - y0) * .31
            else:   # a fallen figure: the head is round the face, the biggest patch of skin
                skin = {(x, y) for y in range(y0, y1) for x in range(x0, x1) if cell.getpixel((x, y))[3] and (lambda h, s, v: 12 < h < 38 and .28 < s < .66 and v > .68)(*hsv(cell.getpixel((x, y))))}
                best = []
                while skin:
                    q = [skin.pop()]; group = []
                    while q:
                        a, b = q.pop(); group.append((a, b))
                        for d in ((1,0),(-1,0),(0,1),(0,-1),(1,1),(-1,-1),(1,-1),(-1,1)):
                            n = (a + d[0], b + d[1])
                            if n in skin: skin.remove(n); q.append(n)
                    if len(group) > len(best): best = group
                cx = sum(p[0] for p in best) / max(1, len(best)); cy = sum(p[1] for p in best) / max(1, len(best))
                head = lambda x, y: (x - cx) ** 2 + (y - cy) ** 2 < 90
            for y in range(y0, y1):
                for x in range(x0, x1):
                    p = px[fx + x, fy + y]
                    if not p[3]: continue
                    c = hsv(p)
                    # long red hair is a colour nothing else on that figure has, so it is found anywhere above the hem
                    isHair = test(*c) and (head(x, y) if test is not red_hair else (head(x, y) or not tall or y < y0 + (y1 - y0) * .72))
                    if isHair: px[fx + x, fy + y] = paint(*new(*c)) + (p[3],); continue
                    for t, n, _ in o['cloth']:
                        if t(*c) and not (tall and y < y0 + (y1 - y0) * .22): px[fx + x, fy + y] = paint(*n(*c)) + (p[3],); break
    return im

if __name__ == '__main__':
    for k, o in OFFICERS.items():
        bust(k, o).quantize(128, method=Image.FASTOCTREE).save(f'{G}/portraits/npc/{k}.png', optimize=True)
        sheet(o).quantize(128, method=Image.FASTOCTREE).save(f'{G}/sprites/gai/npc/{k}.png', optimize=True)
    print('ok')

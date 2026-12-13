#!/usr/bin/env python3
"""Builds the monster sheets in game/sprites/mon/ from downloaded packs (design/lpc_sprites.md, "Monsters").

  python3 -I tools/lpc/monsters.py <folder>        # needs Pillow and numpy

<folder> holds the unpacked downloads, which are not in the repo:
  bear/Bear/            Bear Enemy by Twizzydoesntcode (attack/, death/, idle/ with frames/)
  sampler/<pack>/       free-pixel-monsters-sampler-20
  spiders/LPC_Spiders/  [LPC] Spider
  lpcmon/{bat,big_worm,man_eater_flower,slime}.png   LPC Monsters
  imp/{walk,attack}.png  [LPC] Imp, with pitchfork
  mino/earth.png        Minotaur by Redshrike
  wolf/wolf.png         [LPC] Wolf Animation by Redshrike and William.Thompsonj, one colour
  dragon/{west,east,down,up}.png   Red Dragon: reddragonfly3, reddragonfly_2, reddragonfly2, reddragonfly4

Sheets are 4 columns x 20 rows (idle, walk, attack, hit, death; down, left, right, up) of square cells with the
feet 8 px above the bottom. Prints the table game/sprites.js needs (cell size, drawn size, anchors)."""
import glob, os, sys
import numpy as np
from PIL import Image, ImageDraw

SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'game', 'sprites', 'mon')
GAME = os.path.dirname(os.path.dirname(OUT))
NONE = (0, 0, 0, 0)


def load(path):
    return Image.open(os.path.join(SRC, path)).convert('RGBA')


def hard(im, at=100):
    a = np.array(im)
    a[..., 3] = np.where(a[..., 3] > at, 255, 0)
    a[a[..., 3] == 0] = 0
    return Image.fromarray(a)


def defringe(im):
    """The sampler leaves magenta specks round its figures: clear edge pixels of that hue."""
    a = np.array(im).astype(int)
    for _ in range(2):
        solid = np.pad(a[..., 3] > 0, 1)
        edge = solid[1:-1, 1:-1] & ~(solid[:-2, 1:-1] & solid[2:, 1:-1] & solid[1:-1, :-2] & solid[1:-1, 2:])
        r, g, b = a[..., 0], a[..., 1], a[..., 2]
        a[edge & (r > 50) & (b > 30) & (g < r * .6) & (g < b * .75)] = 0
    return Image.fromarray(a.astype(np.uint8))


def ramp(im, cols):
    a = np.array(im).astype(float)
    lum, m = a[..., :3] @ [.3, .59, .11], a[..., 3] > 0
    lo, hi = np.percentile(lum[m], 2), np.percentile(lum[m], 98)
    t = np.clip((lum - lo) / (hi - lo), 0, 1) * (len(cols) - 1)
    a[..., :3] = np.stack([np.interp(t, range(len(cols)), [c[k] for c in cols]) for k in range(3)], -1)
    return hard(Image.fromarray(a.astype(np.uint8)))


STORM = [(18, 10, 40), (58, 40, 120), (110, 92, 200), (176, 176, 246), (255, 246, 170)]
WHELP = [(10, 24, 12), (24, 66, 34), (46, 112, 52), (90, 160, 70), (210, 226, 120)]


def place(cell, im, dx=0, dy=0):
    """A figure centred in a cell with its feet 8 px above the bottom, then moved by dx, dy."""
    out = Image.new('RGBA', (cell, cell))
    out.paste(im, ((cell - im.width) // 2 + dx, cell - 8 - im.height + dy), im)
    return out


def under(cell, fig, width):
    """Adds the ground shadow. Its alpha stays at 40 so the game's feet measurement ignores it."""
    out = Image.new('RGBA', (cell, cell))
    ImageDraw.Draw(out).ellipse((cell / 2 - width / 2, cell - 13, cell / 2 + width / 2, cell - 4), fill=(0, 0, 0, 40))
    out.alpha_composite(fig)
    return out


def fade(im, shade, alpha=1.0):
    a = np.array(im).astype(float)
    a[..., :3] *= shade
    a[..., 3] *= alpha
    return Image.fromarray(a.astype(np.uint8))


def topple(im, step, sign):
    """A still figure falling over: tilt, then slump flat."""
    angle, squash = [(8, 1), (30, .9), (62, .75), (90, .8)][step]
    r = im.rotate(angle * sign, Image.NEAREST, expand=True)
    r = r.crop(r.getbbox())
    if squash < 1:
        r = r.resize((r.width, max(1, round(r.height * squash))), Image.NEAREST)
    return fade(r, [1, .92, .8, .65][step])


def write(name, cell, rows):
    """rows[anim][direction] is four cells."""
    out = Image.new('RGBA', (cell * 4, cell * 20))
    for a, anim in enumerate(('idle', 'walk', 'attack', 'hit', 'death')):
        for d, frames in enumerate(rows[anim]):
            for x, im in enumerate(frames):
                out.paste(im, (x * cell, (a * 4 + d) * cell))
    out.save(os.path.join(OUT, name + '.png'))


def report(name, cell, scale):
    a = np.array(Image.open(os.path.join(OUT, name + '.png')).convert('RGBA'))
    tops, mids = [], []
    for d in range(4):
        ys = np.where((a[d * cell:(d + 1) * cell, :cell, 3] > 40).any(axis=1))[0]
        tops.append(ys[0]); mids.append((ys[0] + ys[-1]) / 2)
    print(f"    {name}: {{ f: {cell}, k: {2.7 * cell / 128 * scale:.3f}, foot: {(cell - 8) / cell:.3f}, "
          f"mid: {np.mean(mids) / cell:.3f}, head: {min(tops) / cell:.3f} }},")


SNOW = [(20, 24, 34), (96, 108, 130), (160, 176, 196), (214, 228, 240), (250, 253, 255)]
ICE = [(14, 28, 56), (48, 92, 140), (96, 160, 204), (170, 218, 240), (244, 253, 255)]
BOG = [(14, 18, 8), (50, 58, 22), (92, 100, 36), (138, 140, 56), (204, 206, 120)]


def recolour(base, name, cols, scale):
    """A variant of a built sheet in new colours. The ground shadow (alpha 40) is left alone."""
    im = Image.open(os.path.join(OUT, base + '.png')).convert('RGBA')
    a = np.array(im)
    m = a[..., 3] > 60
    lum = a[..., :3] @ [.3, .59, .11]
    lo, hi = np.percentile(lum[m], 1), np.percentile(lum[m], 99)
    t = np.clip((lum - lo) / (hi - lo), 0, 1) * (len(cols) - 1)
    new = np.stack([np.interp(t, range(len(cols)), [c[k] for c in cols]) for k in range(3)], -1).astype(np.uint8)
    a[..., :3][m] = new[m]
    Image.fromarray(a).save(os.path.join(OUT, name + '.png'))
    report(name, im.width // 4, scale)


def tint(base, name, cols, hues, scale):
    """Recolour only the pixels whose hue falls in `hues` (degrees), so eyes, teeth and crowns keep their colour."""
    im = Image.open(os.path.join(OUT, base + '.png')).convert('RGBA')
    a = np.array(im)
    hsv = np.array(im.convert('RGB').convert('HSV')).astype(float)
    hue, sat = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255
    lo_h, hi_h = hues
    inside = (hue >= lo_h) & (hue <= hi_h) if lo_h <= hi_h else (hue >= lo_h) | (hue <= hi_h)
    m = (a[..., 3] > 60) & inside & (sat > .25)
    lum = a[..., :3] @ [.3, .59, .11]
    lo, hi = np.percentile(lum[m], 1), np.percentile(lum[m], 99)
    t = np.clip((lum - lo) / (hi - lo), 0, 1) * (len(cols) - 1)
    new = np.stack([np.interp(t, range(len(cols)), [c[k] for c in cols]) for k in range(3)], -1).astype(np.uint8)
    a[..., :3][m] = new[m]
    Image.fromarray(a).save(os.path.join(OUT, name + '.png'))
    report(name, im.width // 4, scale)


PALETTES = {
    'dark': [(8, 4, 16), (36, 20, 62), (76, 46, 118), (138, 100, 184), (222, 200, 250)],
    'holy': [(52, 34, 10), (146, 110, 44), (222, 188, 96), (250, 232, 164), (255, 253, 232)],
    'nature': [(10, 20, 6), (38, 66, 24), (78, 118, 40), (146, 168, 68), (226, 232, 160)],
    'poison': [(22, 14, 26), (74, 62, 44), (128, 140, 22), (184, 208, 40), (240, 255, 150)],
    'arcane': [(24, 6, 30), (92, 22, 100), (170, 48, 160), (232, 122, 214), (255, 222, 250)],
    'iron': [(14, 16, 20), (50, 56, 66), (96, 106, 120), (150, 160, 176), (226, 234, 242)],
    'blood': [(18, 2, 6), (80, 8, 22), (150, 18, 34), (214, 60, 62), (255, 184, 170)],
    'storm': [(44, 34, 10), (176, 136, 16), (240, 204, 40), (254, 238, 118), (255, 253, 226)]}


def recolour_file(src, dst, cols):
    """A new colouring of a whole picture, by brightness. Small vivid accents of another hue (eyes, mostly) are kept."""
    im = Image.open(src).convert('RGBA')
    a = np.array(im)
    m = a[..., 3] > 60
    hsv = np.array(im.convert('RGB').convert('HSV')).astype(float)
    hue, sat, val = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255, hsv[..., 2] / 255
    vivid = m & (sat > .35)
    main = np.angle(np.exp(1j * np.radians(hue[vivid])).sum(), deg=True) % 360 if vivid.any() else 0
    far = np.abs((hue - main + 180) % 360 - 180) > 75
    accent = m & (sat > .6) & (val > .6) & far
    if accent.sum() > .05 * m.sum():
        accent[:] = False
    paint = m & ~accent
    lum = a[..., :3] @ [.3, .59, .11]
    lo, hi = np.percentile(lum[paint], 1), np.percentile(lum[paint], 99)
    t = np.clip((lum - lo) / (hi - lo), 0, 1) * (len(cols) - 1)
    new = np.stack([np.interp(t, range(len(cols)), [c[k] for c in cols]) for k in range(3)], -1).astype(np.uint8)
    a[..., :3][paint] = new[paint]
    Image.fromarray(a).save(dst)


def shade(base, name, pal):
    recolour_file(os.path.join(OUT, base + '.png'), os.path.join(OUT, name + '.png'), PALETTES[pal])


def portraits(ids):
    """128 px cards for the new units: their standing figure, facing down or side, on a dark ground."""
    for name, row in ids:
        sheet = Image.open(os.path.join(OUT, name + '.png')).convert('RGBA')
        c = sheet.width // 4
        fig = sheet.crop((0, row * c, c, (row + 1) * c))
        a = np.array(fig)
        a[a[..., 3] <= 60] = 0
        fig = Image.fromarray(a)
        fig = fig.crop(fig.getbbox())
        z = min(118 / fig.width, 112 / fig.height)
        fig = fig.resize((round(fig.width * z), round(fig.height * z)), Image.NEAREST)
        out = Image.new('RGBA', (128, 128), (26, 34, 46, 255))
        out.alpha_composite(fig, ((128 - fig.width) // 2, 122 - fig.height))
        out.convert('RGB').save(os.path.join(OUT, '..', '..', 'portraits_gai', name + '.png'))


def still(name, sprite, scale, cell):
    """Animates one still picture (facing left): breathe, hop, lunge, flinch, fall. Down uses it as is, right and up mirrored."""
    sprite = sprite.crop(sprite.getbbox())
    width = sprite.width * .8
    rows = {k: [] for k in ('idle', 'walk', 'attack', 'hit', 'death')}
    lunge = [(-3, 0), (5, -1), (8, 0), (2, 0)]
    for face, aim in (('l', (-1, .3)), ('l', (-1, 0)), ('r', (1, 0)), ('r', (1, -.3))):
        im = sprite if face == 'l' else sprite.transpose(Image.FLIP_LEFT_RIGHT)
        tall = im.resize((im.width, im.height + 1), Image.NEAREST)
        at = lambda fig, dx=0, dy=0: under(cell, place(cell, fig, dx, dy), width)
        rows['idle'].append([at(im), at(im), at(tall), at(tall)])
        rows['walk'].append([at(im), at(im, 0, -3), at(im), at(tall, 0, -2)])
        rows['attack'].append([at(im, round(aim[0] * d), round(aim[1] * d) + y) for d, y in lunge])
        rows['hit'].append([at(fade(im, 1), round(-aim[0] * d), 0) for d in (4, 6, 3, 1)])
        fall = [at(topple(im, i, 1 if face == 'r' else -1)) for i in range(4)]
        rows['death'].append(fall)
    write(name, cell, rows)
    report(name, cell, scale)


def bear():
    def frame(a, i):
        im = load(f'bear/Bear/{a}/frames/bear-{a}-{i:02d}.png')     # drawn large: a quarter of it is game size
        return hard(im.resize((im.width // 4, im.height // 4), Image.BOX))
    ref = frame('idle', 1).getbbox()                                 # one window for every frame keeps the motion
    cx, foot, cell = (ref[0] + ref[2]) // 2, ref[3], 96

    def at(a, i, flip=False, dx=0, dy=0):
        out = Image.new('RGBA', (cell, cell))
        im = frame(a, i)
        out.paste(im, (cell // 2 - cx + dx, cell - 8 - foot + dy), im)
        if flip:
            out = out.transpose(Image.FLIP_LEFT_RIGHT)
        return under(cell, out, (ref[2] - ref[0]) * .85)
    rows = {k: [] for k in ('idle', 'walk', 'attack', 'hit', 'death')}
    for flip in (False, False, True, True):
        rows['idle'].append([at('idle', i, flip) for i in (1, 3, 6, 8)])
        rows['walk'].append([at('idle', 1, flip), at('idle', 3, flip, 0, -2), at('idle', 6, flip), at('idle', 8, flip, 0, -2)])
        rows['attack'].append([at('attack', i, flip) for i in (2, 4, 5, 7)])
        rows['hit'].append([at('idle', 1, flip, d) for d in (3, 5, 2, 1)])
        rows['death'].append([at('death', i, flip) for i in (2, 4, 6, 8)])
    write('cave_bear', cell, rows)
    report('cave_bear', cell, 1.0)


def spider(name='giant_spider', colour=3):
    sheet, cell = load(f'spiders/LPC_Spiders/spider{colour:02d}.png'), 80
    order = (2, 1, 3, 0)                                             # game down, left, right, up -> LPC row

    def at(c, r, shade=1, alpha=1.0):
        im = sheet.crop((c * 64, r * 64, c * 64 + 64, r * 64 + 64))
        feet = sheet.crop((4 * 64, (r % 4) * 64, 5 * 64, (r % 4) * 64 + 64)).getbbox()[3]   # where it stands when still
        out = Image.new('RGBA', (cell, cell))
        out.paste(im, (8, cell - 8 - (feet if r < 4 else 52)), im)
        return under(cell, fade(out, shade, alpha), 40)
    rows = {k: [] for k in ('idle', 'walk', 'attack', 'hit', 'death')}
    for r in order:
        rows['idle'].append([at(4, r), at(4, r), at(9, r), at(9, r)])
        rows['walk'].append([at(c, r) for c in (4, 5, 7, 8)])
        rows['attack'].append([at(c, r) for c in (0, 1, 2, 3)])
        rows['hit'].append([at(c, r) for c in (3, 3, 0, 4)])
        rows['death'].append([at(c, 4) for c in (0, 1, 2, 3)])
    write(name, cell, rows)
    report(name, cell, 1.25)


def wolf():
    sheet = load('wolf/wolf.png')                                    # magenta behind, one-pixel grid lines
    a = np.array(sheet)
    a[(a[..., 0] > 240) & (a[..., 1] < 20) & (a[..., 2] > 240)] = 0
    sheet, cell = Image.fromarray(a), 80
    tops = (2, 35, 100, 133, 166, 199, 232, 297, 330, 363)           # rows of the side views: die, howl, walk, run, bite

    def front(c, r):                                                 # down is columns 0-4, up is 5-9
        return sheet.crop((c * 33 + 1, r * 65 + 1, c * 33 + 33, r * 65 + 65))

    def side(c, r):                                                  # rows 0-4 face right, 5-9 left
        y = tops[r]
        return sheet.crop((c * 65 + 332, y, c * 65 + 396, y + (64 if r in (1, 6) else 32)))

    rows = {k: [] for k in ('idle', 'walk', 'attack', 'hit', 'death')}
    for face, aim in (('down', (0, 1)), ('left', (-1, 0)), ('right', (1, 0)), ('up', (0, -1))):
        if face in ('down', 'up'):
            col = 0 if face == 'down' else 5
            get, stand = front, (col, 0 if face == 'down' else 2)
            idle = [(col + i, 0) for i in ((0, 1, 2, 3) if face == 'down' else (0, 0, 0, 0))]
            walk = [(col + i, 2) for i in range(4)]
            bite = [(col + i, 4) for i in (0, 1, 2, 3)]
            die = [(col + i, 1) for i in range(4)]
        else:
            base = 0 if face == 'right' else 5
            get, stand = side, (0, base + 2)
            idle = [(0, base + 2)] * 4
            walk = [(i, base + 2) for i in (1, 2, 3, 4)]
            bite = [(i, base + 4) for i in (1, 2, 3, 4)]
            die = [(i, base) for i in range(4)]
        ref = get(*stand).getbbox()                                  # one window per direction keeps the motion

        def at(f, dx=0, dy=0, shade=1):
            out = Image.new('RGBA', (cell, cell))
            im = fade(get(*f), shade)
            out.paste(im, (cell // 2 - (ref[0] + ref[2]) // 2 + dx, cell - 8 - ref[3] + dy), im)
            return under(cell, out, max(24, (ref[2] - ref[0]) * .85))
        still_tail = [at(f, 0, -1 if face == 'up' and i > 1 else 0) for i, f in enumerate(idle)]
        rows['idle'].append(still_tail)
        rows['walk'].append([at(f) for f in walk])
        rows['attack'].append([at(f, aim[0] * d, aim[1] * d) for f, d in zip(bite, (-2, 4, 7, 2))])
        rows['hit'].append([at(stand, -aim[0] * d, -aim[1] * d) for d in (4, 6, 3, 1)])
        rows['death'].append([at(f, shade=s) for f, s in zip(die, (1, .9, .8, .7))])
    write('dire_wolf', cell, rows)
    report('dire_wolf', cell, 1.0)


def lpc4(name, sheet, n, cell, frames, scale, shadow):
    """One of the LPC Monsters sheets (rows up, left, down, right; n px frames). frames: column numbers per animation.
    The ground is the bottom of column 0 in each row, so a flyer hovers. A death frame also fades and may slump."""
    im = load(f'lpcmon/{sheet}.png')
    rows = {k: [] for k in ('idle', 'walk', 'attack', 'hit', 'death')}
    for row, aim in ((2, (0, 1)), (1, (-1, 0)), (3, (1, 0)), (0, (0, -1))):
        def cut(c):
            return im.crop((c * n, row * n, (c + 1) * n, (row + 1) * n))
        ground = cut(0).getbbox()[3]

        def at(c, dx=0, dy=0, shade=1, squash=1):
            fig = cut(c)
            if squash < 1:
                low = fig.crop((0, 0, n, ground)).resize((n, max(1, round(ground * squash))), Image.NEAREST)
                fig = Image.new('RGBA', (n, n))
                fig.paste(low, (0, ground - low.height))
            out = Image.new('RGBA', (cell, cell))
            out.paste(fade(fig, shade), ((cell - n) // 2 + dx, cell - 8 - ground + dy), fade(fig, shade))
            return under(cell, out, shadow) if shadow else out
        rows['idle'].append([at(c) for c in frames['idle']])
        rows['walk'].append([at(c) for c in frames['walk']])
        rows['attack'].append([at(c, aim[0] * d, aim[1] * d) for c, d in zip(frames['attack'], (-2, 4, 7, 2))])
        rows['hit'].append([at(frames['hit'], -aim[0] * d, -aim[1] * d) for d in (4, 6, 3, 1)])
        rows['death'].append([at(c, 0, 0, s, q) for c, s, q in frames['death']])
    write(name, cell, rows)
    report(name, cell, scale)


def imp():
    """LPC imp: 64 px frames, four columns, rows down, up, right, left; walking and attacking sheets."""
    walk, hit, cell = load('imp/walk.png'), load('imp/attack.png'), 80
    rows = {k: [] for k in ('idle', 'walk', 'attack', 'hit', 'death')}
    for row, aim in ((0, (0, 1)), (3, (-1, 0)), (2, (1, 0)), (1, (0, -1))):
        def cut(im, c):
            return im.crop((c * 64, row * 64, (c + 1) * 64, (row + 1) * 64))
        ref = cut(walk, 0).getbbox()

        def at(fig, dx=0, dy=0, shade=1, squash=1):
            if squash < 1:
                low = fig.crop((0, 0, 64, ref[3])).resize((64, max(1, round(ref[3] * squash))), Image.NEAREST)
                fig = Image.new('RGBA', (64, 64))
                fig.paste(low, (0, ref[3] - low.height))
            out = Image.new('RGBA', (cell, cell))
            im = fade(fig, shade)
            out.paste(im, (cell // 2 - 32 + dx, cell - 8 - ref[3] + dy), im)
            return under(cell, out, 30)
        rows['idle'].append([at(cut(walk, c)) for c in (0, 1, 0, 3)])
        rows['walk'].append([at(cut(walk, c)) for c in (0, 1, 2, 3)])
        rows['attack'].append([at(cut(hit, c), aim[0] * d, aim[1] * d) for c, d in zip((0, 1, 2, 3), (-2, 4, 7, 2))])
        rows['hit'].append([at(cut(walk, 0), -aim[0] * d, -aim[1] * d) for d in (4, 6, 3, 1)])
        rows['death'].append([at(cut(walk, 0), 0, 0, s, q) for s, q in ((1, .9), (.9, .75), (.8, .55), (.65, .4))])
    write('imp', cell, rows)
    report('imp', cell, 1.0)


def minotaur(name='minotaur', file='earth'):
    """Redshrike's side-view minotaur: 96 px frames, rows idle (2), walk (4), attack (5), facing right."""
    sheet, cell = load(f'mino/{file}.png'), 112

    def frame(c, r):
        return sheet.crop((c * 96, r * 96, (c + 1) * 96, (r + 1) * 96))
    ref = frame(0, 0).getbbox()
    rows = {k: [] for k in ('idle', 'walk', 'attack', 'hit', 'death')}
    for mirror, aim in ((False, (0, 1)), (True, (-1, 0)), (False, (1, 0)), (True, (0, -1))):
        def at(fig, dx=0, dy=0, shade=1, squash=1):
            if squash < 1:
                low = fig.crop((0, 0, 96, ref[3])).resize((96, max(1, round(ref[3] * squash))), Image.NEAREST)
                fig = Image.new('RGBA', (96, 96))
                fig.paste(low, (0, ref[3] - low.height))
            out = Image.new('RGBA', (cell, cell))
            im = fade(fig, shade)
            out.paste(im, (cell // 2 - (ref[0] + ref[2]) // 2, cell - 8 - ref[3]), im)
            if mirror:
                out = out.transpose(Image.FLIP_LEFT_RIGHT)
            moved = Image.new('RGBA', (cell, cell))
            moved.paste(out, (dx, dy), out)
            return under(cell, moved, 44)
        rows['idle'].append([at(frame(c, 0)) for c in (0, 0, 1, 1)])
        rows['walk'].append([at(frame(c, 1)) for c in (0, 1, 2, 3)])
        rows['attack'].append([at(frame(c, 2), aim[0] * d, aim[1] * d) for c, d in zip((1, 2, 3, 4), (-2, 4, 7, 2))])
        rows['hit'].append([at(frame(0, 0), -aim[0] * d, -aim[1] * d) for d in (4, 6, 3, 1)])
        rows['death'].append([at(frame(0, 0), 0, 0, s, q) for s, q in ((1, .9), (.9, .75), (.8, .55), (.65, .4))])
    write(name, cell, rows)
    report(name, cell, 1.45)


def drake(name, size, cell, recolour=None):
    sheets = [load(f'dragon/{d}.png') for d in ('down', 'west', 'east', 'up')]

    def cut(sheet, i):
        im = sheet.crop((i % 4 * 205, i // 4 * 161, i % 4 * 205 + 205, i // 4 * 161 + 161))
        im = hard(im.resize((round(205 * size), round(161 * size)), Image.LANCZOS))
        return ramp(im, recolour) if recolour else im

    def at(im, dx=0, dy=0):
        out = Image.new('RGBA', (cell, cell))
        out.paste(im, ((cell - im.width) // 2 + dx, cell - im.height - 4 + dy), im)
        return under(cell, out, im.width * .4)
    rows = {k: [] for k in ('idle', 'walk', 'attack', 'hit', 'death')}
    for sheet, aim in zip(sheets, ((0, 1), (-1, 0), (1, 0), (0, -1))):
        rows['idle'].append([at(cut(sheet, i), 0, y) for i, y in ((0, 0), (2, 0), (4, -2), (6, -1))])
        rows['walk'].append([at(cut(sheet, i), 0, y) for i, y in ((1, 0), (3, -1), (5, -3), (7, -1))])
        rows['attack'].append([at(cut(sheet, i), aim[0] * d, aim[1] * d) for i, d in ((9, -3), (11, 4), (12, 9), (14, 3))])
        rows['hit'].append([at(cut(sheet, 5), -aim[0] * d, -aim[1] * d) for d in (4, 6, 3, 1)])
        fall = []
        for i, (frame, squash, shade) in enumerate(((3, 1, 1), (4, .85, .9), (5, .65, .8), (5, .5, .65))):
            im = cut(sheet, frame)
            im = im.crop(im.getbbox())
            fall.append(at(fade(im.resize((im.width, max(1, round(im.height * squash))), Image.NEAREST), shade)))
        rows['death'].append(fall)
    write(name, cell, rows)
    report(name, cell, 1.0)


def main():
    os.makedirs(OUT, exist_ok=True)
    pack = os.path.relpath(glob.glob(os.path.join(SRC, 'sampler', '*'))[0], SRC)

    def mon(path, folder='sprites_64px'):
        return defringe(load(f'{pack}/{folder}/{path}.png'))
    bear()
    spider()
    wolf()
    still('stone_golem', mon('constructs/stone_golem'), 1.3, 80)
    still('bone_golem', mon('bosses/boss_bone_colossus', 'sprites_96px'), .95, 112)
    still('fire_elemental', mon('elementals/fire_elemental'), 1.15, 80)
    still('storm_elemental', ramp(mon('elementals/water_elemental'), STORM), 1.15, 80)
    drake('drake_whelp', .36, 96, WHELP)
    drake('elder_drake', .52, 128)
    # variants and new creatures (2026-12-12)
    spider('frost_spider', 6)
    spider('venom_spider', 11)
    still('water_elemental', mon('elementals/water_elemental'), 1.15, 80)
    still('bog_ooze', ramp(mon('slimes/acid_ooze'), BOG), 1.15, 80)
    recolour('dire_wolf', 'snow_wolf', SNOW, 1.0)
    recolour('cave_bear', 'frost_bear', SNOW, 1.0)
    recolour('stone_golem', 'ice_golem', ICE, 1.3)
    # common creatures (2026-12-12): four from the LPC Monsters pack, two still pictures from the sampler
    lpc4('giant_bat', 'bat', 64, 80, {'idle': (1, 2, 3, 4), 'walk': (1, 2, 3, 4), 'attack': (1, 5, 5, 2), 'hit': 6,
         'death': ((6, 1, 1), (6, .9, .8), (0, .8, 1), (0, .65, 1))}, 1.0, 30)
    sink = ((2, 1, .9), (3, .9, .75), (3, .8, .5), (3, .65, .35))
    lpc4('cave_worm', 'big_worm', 64, 80, {'idle': (0, 1, 2, 1), 'walk': (0, 1, 2, 3), 'attack': (3, 4, 5, 0), 'hit': 2, 'death': sink}, 1.0, 0)
    lpc4('man_eater', 'man_eater_flower', 128, 128, {'idle': (0, 1, 2, 1), 'walk': (0, 1, 2, 3), 'attack': (3, 4, 5, 0), 'hit': 4, 'death': sink}, 1.0, 44)
    lpc4('acid_ooze', 'slime', 64, 80, {'idle': (0, 1, 2, 1), 'walk': (0, 1, 4, 3), 'attack': (3, 4, 1, 0), 'hit': 3, 'death': sink}, 1.25, 30)
    still('scorpion', mon('insects/scorpion'), 1.15, 80)
    still('marsh_crab', mon('aquatic/giant_crab'), 1.15, 80)
    # rarer creatures and bosses (2026-12-12)
    imp()
    minotaur()
    lpc4('watching_eye', 'eyeball', 64, 80, {'idle': (0, 1, 2, 3), 'walk': (0, 1, 2, 3), 'attack': (0, 4, 4, 5), 'hit': 3,
         'death': ((3, 1, 1), (3, .9, .8), (3, .8, .55), (3, .65, .4))}, 1.0, 0)
    still('mimic', mon('constructs/chest_mimic'), 1.15, 80)
    still('crowned_slime', mon('slimes/crowned_slime'), 1.35, 112)
    portraits([('imp', 0), ('watching_eye', 0), ('mimic', 0), ('minotaur', 0), ('crowned_slime', 0)])
    # two variants of each rarer creature (2026-12-12)
    blue = [(8, 20, 50), (30, 78, 150), (70, 140, 214), (150, 204, 244), (236, 250, 255)]
    green = [(8, 24, 10), (30, 86, 34), (70, 146, 50), (140, 198, 80), (226, 246, 180)]
    yellow = [(30, 22, 6), (110, 86, 14), (200, 168, 30), (244, 222, 90), (255, 250, 214)]
    orange = [(30, 8, 4), (120, 30, 8), (206, 74, 14), (250, 140, 30), (255, 226, 130)]
    iron = [(14, 16, 20), (50, 56, 66), (96, 106, 120), (150, 160, 176), (222, 230, 240)]
    gold = [(40, 22, 2), (132, 88, 6), (212, 158, 18), (250, 210, 66), (255, 248, 190)]
    tint('imp', 'venom_imp', green, (340, 18), 1.0)
    tint('watching_eye', 'storm_eye', yellow, (330, 45), 1.0)
    tint('mimic', 'iron_mimic', iron, (15, 58), 1.15)
    tint('mimic', 'gilded_mimic', gold, (15, 58), 1.15)
    minotaur('lava_minotaur', 'lava')
    minotaur('storm_minotaur', 'lightning')
    tint('crowned_slime', 'ember_crowned_slime', orange, (225, 340), 1.35)
    portraits([(i, 0) for i in ('venom_imp', 'storm_eye', 'iron_mimic', 'gilded_mimic', 'lava_minotaur', 'storm_minotaur', 'ember_crowned_slime')])
    # three versions of every race (2026-12-12): the rest are recolours of their first version
    for name, base, pal in [('shadow_wolf', 'dire_wolf', 'dark'), ('ironhide_bear', 'cave_bear', 'iron'), ('vampire_bat', 'giant_bat', 'blood'), ('echo_bat', 'giant_bat', 'arcane'), ('vine_scorpion', 'scorpion', 'nature'), ('sun_scorpion', 'scorpion', 'holy'), ('crystal_crab', 'marsh_crab', 'arcane'), ('pearl_crab', 'marsh_crab', 'holy'), ('nightshade', 'man_eater', 'poison'), ('blood_lily', 'man_eater', 'blood'), ('grave_worm', 'cave_worm', 'dark'), ('ironjaw_worm', 'cave_worm', 'iron'), ('moss_golem', 'stone_golem', 'nature'), ('moss_jelly', 'bog_ooze', 'nature'), ('venom_whelp', 'drake_whelp', 'poison'), ('shadow_whelp', 'drake_whelp', 'dark'), ('void_drake', 'elder_drake', 'dark'), ('radiant_drake', 'elder_drake', 'holy'), ('storm_imp', 'imp', 'storm'), ('radiant_eye', 'watching_eye', 'holy'), ('radiant_crowned_slime', 'crowned_slime', 'holy')]:
        shade(base, name, pal)
    portraits([(name, 0) for name, _, _ in [('shadow_wolf', 'dire_wolf', 'dark'), ('ironhide_bear', 'cave_bear', 'iron'), ('vampire_bat', 'giant_bat', 'blood'), ('echo_bat', 'giant_bat', 'arcane'), ('vine_scorpion', 'scorpion', 'nature'), ('sun_scorpion', 'scorpion', 'holy'), ('crystal_crab', 'marsh_crab', 'arcane'), ('pearl_crab', 'marsh_crab', 'holy'), ('nightshade', 'man_eater', 'poison'), ('blood_lily', 'man_eater', 'blood'), ('grave_worm', 'cave_worm', 'dark'), ('ironjaw_worm', 'cave_worm', 'iron'), ('moss_golem', 'stone_golem', 'nature'), ('moss_jelly', 'bog_ooze', 'nature'), ('venom_whelp', 'drake_whelp', 'poison'), ('shadow_whelp', 'drake_whelp', 'dark'), ('void_drake', 'elder_drake', 'dark'), ('radiant_drake', 'elder_drake', 'holy'), ('storm_imp', 'imp', 'storm'), ('radiant_eye', 'watching_eye', 'holy'), ('radiant_crowned_slime', 'crowned_slime', 'holy')]])
    for name, base, pal in [('plague_ghoul', 'ghoul', 'poison'), ('fallen_zealot', 'ghoul', 'holy'), ('mad_wisp', 'banshee', 'arcane'), ('mourning_dryad', 'banshee', 'nature'), ('venom_archer', 'bone_archer', 'poison'), ('spellbone_archer', 'bone_archer', 'arcane'), ('mire_basilisk', 'basilisk', 'poison'), ('jade_basilisk', 'basilisk', 'nature'), ('void_maw', 'maw_horror', 'dark'), ('fungal_maw', 'maw_horror', 'nature')]:  # these races only have the older 64 px sheets and cards
        for src, dst in (('sprites/gai/mon', 'sprites/gai/mon'), ('portraits_gai', 'portraits_gai')):
            recolour_file(os.path.join(GAME, src, base + '.png'), os.path.join(GAME, dst, name + '.png'), PALETTES[pal])
    portraits([('giant_bat', 0), ('scorpion', 1), ('marsh_crab', 0), ('man_eater', 0), ('acid_ooze', 0), ('cave_worm', 0)])
    portraits([('snow_wolf', 1), ('frost_bear', 1), ('frost_spider', 0), ('venom_spider', 0), ('ice_golem', 0), ('water_elemental', 0), ('bog_ooze', 0)])


if __name__ == '__main__':
    main()

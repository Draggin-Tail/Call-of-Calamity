#!/usr/bin/env python3
"""Builds the LPC board sprites (design/lpc_sprites.md) from looks.json.

  git clone --depth 1 https://github.com/liberatedpixelcup/Universal-LPC-Spritesheet-Character-Generator /tmp/lpc
  python3 tools/lpc/build.py /tmp/lpc            # needs Pillow and numpy; slow (about 20 minutes on two cores)
  python3 tools/lpc/build.py /tmp/lpc orc        # just one race's sheets (class names after it: just those)

Writes game/sprites/lpc/{ally,enemy,npc}/<key>.png, the same for each race under <race>/{ally,enemy}/, and CREDITS.csv. Sheets are 4 columns x 20 rows of 128 px cells
(idle, walk, attack, hit, death; down, left, right, up), with the 64 px LPC frame in the middle of each cell.
looks.json: a look is a list of layers [z, folder, material, colour]. '*' in a folder stands for the body type,
'$team' for the team colour ([ally, enemy] where the two differ some other way), and z "PELT" for an animal head worn on top of the hair. Weapons show only while attacking."""
import csv, json, os, sys
from functools import lru_cache
from multiprocessing import Pool
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'game', 'sprites', 'lpc')
SRC = os.path.join(sys.argv[1], '')
ART = SRC + 'spritesheets/'
BASE = {'cloth': 'white', 'metal': 'steel', 'hair': 'orange', 'body': 'light', 'plume': 'brown', 'wolf': 'fur_brown'}
FILE = {'plume': 'cloth', 'wolf': 'body'}                     # materials that borrow another palette file
METAL_FROM_CLOTH = {'blood': 'maroon', 'black': 'black'}      # metal colours LPC lacks
BASE_F = ('enchanter', 'songweaver', 'druid')                 # classes whose unsuffixed sheet is the woman (portraits.js)
DIRS = (2, 1, 3, 0)                                           # game order down, left, right, up -> LPC row
PALETTES, CACHE, USED = {}, {}, set()
RAMPS = {}                                                    # skin tones LPC lacks, dark to light (looks.json)
GREEN_HEADS = ('head/heads/orc', 'head/heads/goblin')         # drawn in the green skin, not the light one


def palette(material, name):
    if material == 'body' and name in RAMPS:                   # spread the ramp over the light skin's shades
        lum = [.3 * r + .59 * g + .11 * b for r, g, b in palette('body', 'light')]
        ramp, lo, hi = RAMPS[name], min(lum), max(lum)

        def at(t):
            i = min(int(t * (len(ramp) - 1)), len(ramp) - 2)
            f = t * (len(ramp) - 1) - i
            return tuple(round(ramp[i][k] * (1 - f) + ramp[i + 1][k] * f) for k in range(3))
        return [at((v - lo) / (hi - lo)) for v in lum]
    if material == 'metal' and name in METAL_FROM_CLOTH:
        material, name = 'cloth', METAL_FROM_CLOTH[name]
    f = FILE.get(material, material)
    if f not in PALETTES:
        PALETTES[f] = json.load(open(f'{SRC}palette_definitions/{f}/{f}_ulpc.json'))
    return [tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) for h in PALETTES[f][name]]


def load(path, material=None, colour=None):
    key = (path, material, colour)
    if key not in CACHE:
        a = np.array(Image.open(ART + path).convert('RGBA'))
        base = 'green' if material == 'body' and path.startswith(GREEN_HEADS) else BASE.get(material)
        if material and colour != base:
            src = a.copy()
            for old, new in zip(palette(material, base), palette(material, colour)):
                m = (src[:, :, 0] == old[0]) & (src[:, :, 1] == old[1]) & (src[:, :, 2] == old[2]) & (src[:, :, 3] > 0)
                a[m, :3] = new
        CACHE[key] = Image.fromarray(a)
    USED.add(path)
    return CACHE[key]


def layer(sex, folder, anim, material, colour):
    """The picture for one layer in one animation, or None if LPC has none."""
    opts = [folder] if '*' not in folder else [folder.replace('*', o) for o in (('male', 'adult') if sex == 'm' else ('female', 'thin', 'adult'))]
    d = ([o for o in opts if os.path.isdir(ART + o)] or opts)[0]
    variant, p = f'{d}/{anim}/{colour}.png', f'{d}/{anim}.png'   # some parts ship one file per colour
    if colour and os.path.exists(ART + variant):
        im = load(variant)
    elif os.path.exists(ART + p):
        im = load(p, material, colour) if colour and material else load(p)
    else:
        return None
    if 'leather_cap' in folder and colour == 'forest':             # Hester Marsh's cap: no red feather
        a = np.array(im)
        a[a[:, :, 0].astype(int) - a[:, :, 1] > 30, 3] = 0
        im = Image.fromarray(a)
    return im


def half(im):                                                  # a mask covers the lower face only
    a = np.array(im)
    for y in range(0, a.shape[0], 64):
        for x in range(0, a.shape[1], 64):
            cell = a[y:y + 64, x:x + 64]
            ys = np.where(cell[:, :, 3].any(axis=1))[0]
            if len(ys):
                cell[:ys[0] + int((ys[-1] - ys[0]) * 0.55), :, 3] = 0
    return Image.fromarray(a)


def pelt(im):                                                  # the top of an animal's head, set above the wearer's
    out = Image.new('RGBA', im.size)
    for y in range(0, im.height, 64):
        for x in range(0, im.width, 64):
            c = im.crop((x, y, x + 64, y + 64))
            b = c.getbbox()
            if b:
                out.alpha_composite(c.crop((0, 0, 64, b[1] + int((b[3] - b[1]) * .55))), (x, max(0, y - 7)))
    return out


def open_face(im, sex, anim):
    """Cuts the visor out of a closed helmet: clears it wherever an open bascinet would let the face show."""
    head = layer(sex, f'head/heads/human/{"male" if sex == "m" else "female"}', anim, None, None)
    hole = layer(sex, 'hat/helmet/bascinet/adult', anim, 'metal', 'steel')
    a = np.array(im)
    a[(np.array(head)[:, :, 3] > 0) & (np.array(hole)[:, :, 3] == 0), 3] = 0
    return Image.fromarray(a)


def hair_layers(style, colour):
    if style == 'bald':
        return []
    d = f'hair/{style}/adult'
    if os.path.isdir(ART + d + '/fg'):
        return [[120, d + '/fg', 'hair', colour], [9, d + '/bg', 'hair', colour]]
    return [[120, d, 'hair', colour]]


def race_look(look, race, sex, cls):
    """A class look as a member of a race wears it (the "races" table in looks.json)."""
    style = race.get('styles', {}).get(sex, {}).get(cls)       # a hair style of the race's own for this class
    if style:
        colour = race.get('hair') or next((c for _, f, m, c in look if m == 'hair'), 'dark_brown')
        look = [l for l in look if not l[1].startswith('hair/')] + hair_layers(style, colour)
    if not race.get('helmets', True):                          # helmets, and the horns and plumes on them
        look = [l for l in look if not l[1].startswith(('hat/helmet', 'hat/accessory'))]
    out = []
    for z, folder, material, colour in look:
        if folder.startswith('hat/helmet/'):                   # an open-faced helmet in place of a closed one
            kind = folder.split('/')[2]
            if kind in race.get('open', {}):
                folder = f'hat/helmet/{race["open"][kind]}/*'
        if folder.startswith('hat/'):
            z = [z, 'hat']                                     # remembered so that a race can seat hats higher
        if material == 'body':
            colour = race['skin'].get(colour, race['skin'].get('*', colour))
        if material == 'hair' and not folder.startswith('beards') and 'hair' in race:
            colour = race['hair']
        if material == 'cloth' and isinstance(colour, str):
            colour = race.get('cloth', {}).get(colour, colour)
        if folder.startswith('beards') and not race.get('beards', True):
            continue
        if 'head' in race:
            if folder.startswith('head/faces'):
                continue
            if folder.startswith('head/heads/human'):
                folder, colour = race['head'][sex], race['skin']['*']
        out.append([z, folder, material, colour])
    heads = [c for _, f, _, c in out if f.startswith('head/heads')]
    if race.get('ears') and heads:                             # no ears on a skull
        out.append([121, race['ears'], 'body', heads[0]])
    if sex == 'm' and race.get('beard') and not any(f.startswith('beards') for _, f, _, _ in out):
        hair = [c for _, f, m, c in out if m == 'hair']
        out += [[[z, 'beard'], f, 'hair', hair[0] if hair else 'redhead'] for z, f in race['beard']]
    return out


def reshape(cell, body, race):
    """Shortens and widens one 128 px frame. Rows come out of the body only (neck to feet), so heads keep their shape, and a
    crouching or fallen body loses fewer. Returns the new frame and how far the hands moved down."""
    box = body.getbbox()
    a = np.array(cell)
    dy = 0
    if race.get('cuts') and box:
        top, h = box[1], box[3] - box[1]
        n = min(len(race['cuts']), round(len(race['cuts']) * h / 29))
        cuts = sorted({top + round(f * h) for f in np.array(race['cuts'])[np.linspace(0, len(race['cuts']) - 1, n).round().astype(int)]})
        a = np.concatenate([np.zeros((len(cuts), 128, 4), np.uint8), np.delete(a, cuts, axis=0)])
        dy = sum(c > top + h * .55 for c in cuts)
    if race.get('widen'):                                      # double the named columns, keeping the figure centred
        cols = sorted(list(range(128)) + race['widen'])
        a = a[:, cols[len(race['widen']) // 2:][:128]]
    return Image.fromarray(a), dy


def sheet(sex, look, weapon, team, race=None, cls=None):
    attack = weapon['anim']
    race = race or {}
    if race:
        look = race_look(look, race, sex, cls)
    anims = {}
    for a in ('walk', attack, 'hurt'):
        parts = []
        for z, folder, material, colour in look:
            z, tag = z if isinstance(z, list) else (z, '')     # race_look marks hats and the beards it adds
            im = layer(sex, folder, a, material, team if colour == '$team' else colour[team == 'red'] if isinstance(colour, list) else colour)
            if not im:
                continue
            if folder.split('/')[:2] == ['hat', 'helmet'] and folder.split('/')[2] in race.get('cut', ()):
                im = open_face(im, sex, a)
            if z == 'PELT':
                z, im = 135, pelt(im)
            elif 'masks' in folder:
                im = half(im)
            kind = 'shadow' if folder.startswith('shadow') else 'body' if folder.startswith('body/bodies') else tag
            parts.append((z, im, 64, kind))
        if a == attack:
            parts += [(z, load(p), size, 'weapon') for z, p, size in weapon['layers'] if os.path.exists(ART + p)]
        anims[a] = sorted(parts, key=lambda t: t[0])

    def frame(a, i, row, wanted):
        c = Image.new('RGBA', (192, 192))                      # room for oversize weapons
        for z, im, s, kind in anims[a]:
            r = row if im.height >= s * 4 else 0               # 'hurt' has one row
            if (i + 1) * s > im.width or not wanted(z, kind):
                continue
            c.alpha_composite(im.crop((i * s, r * s, (i + 1) * s, (r + 1) * s)), ((192 - s) // 2,) * 2)
        return c.crop((32, 32, 160, 160))

    @lru_cache(maxsize=None)                                   # idle and hit frames repeat
    def cell(a, i, row):
        if not (race.get('cuts') or race.get('widen')):
            return frame(a, i, row, lambda z, k: True)
        # The figure is reshaped; the weapon is not, and follows the hands down. A shadow stays put, except under a fallen
        # figure, where it must keep the figure's shape; an added beard is left off there (it would stick out under the head).
        fallen = a == 'hurt' and i >= 4
        apart = ('weapon', 'beard') if fallen else ('weapon', 'shadow')
        figure, dy = reshape(frame(a, i, row, lambda z, k: k not in apart), frame(a, i, row, lambda z, k: k == 'body'), race)
        out = frame(a, i, row, lambda z, k: k == 'shadow' and not fallen)
        behind = frame(a, i, row, lambda z, k: k == 'weapon' and z < 10)
        front = frame(a, i, row, lambda z, k: k == 'weapon' and z >= 10)
        out.alpha_composite(behind, (0, dy))
        out.alpha_composite(figure)
        out.alpha_composite(front, (0, dy))
        return out

    blocks = (('walk', (0, 0, 0, 0)), ('walk', (1, 3, 5, 7)), (attack, weapon['frames']), ('hurt', (0, 1, 0, 1)), ('hurt', (2, 3, 4, 5)))
    out = Image.new('RGBA', (512, 2560))
    for y, (a, idx, d) in enumerate((a, idx, d) for a, idx in blocks for d in DIRS):
        for x, i in enumerate(idx):
            out.paste(cell(a, i, d), (x * 128, y * 128))
    return out


def save(im, path):
    """Saved with a palette where that loses nothing (much smaller)."""
    a = np.array(im)
    a[a[:, :, 3] == 0] = 0
    colours, index = np.unique(a.reshape(-1, 4), axis=0, return_inverse=True)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    if len(colours) <= 256:
        p = Image.fromarray(index.reshape(a.shape[:2]).astype(np.uint8), 'P')
        p.putpalette(colours.astype(np.uint8).tobytes(), 'RGBA')
        p.save(path)
    else:
        Image.fromarray(a).save(path)


def credits():
    """CREDITS.csv for exactly the files used, from the generator's own list. A colour file is credited as its base."""
    rows = {r['filename']: r for r in csv.DictReader(open(SRC + 'CREDITS.csv', newline=''), skipinitialspace=True)}
    loose = []
    with open(os.path.join(OUT, 'CREDITS.csv'), 'w', newline='') as fh:
        w = csv.writer(fh, lineterminator='\n')
        w.writerow(['file', 'authors', 'licenses', 'urls'])
        for p in sorted(USED):
            parts = p[:-4].split('/')
            tries = [p, '/'.join(parts[:-1]) + '.png'] + ['/'.join(parts[:n]) + '/' for n in range(len(parts) - 1, 0, -1)]
            r = None
            for i, t in enumerate(tries):
                near = [t] if t in rows else sorted(k for k in rows if t.endswith('/') and k.startswith(t))
                if near:
                    same = [k for k in near if k.rsplit('/', 1)[-1] == p.rsplit('/', 1)[-1]]
                    r = rows[(same or near)[0]]
                    if i > 1:
                        loose.append((p, (same or near)[0]))
                    break
            w.writerow([p, r['authors'], r['licenses'], r['urls']] if r else [p, 'see the generator repository', '', ''])
    return loose


def classes(job):
    """Every class sheet of one race (None: human), both sexes and both teams. Returns the source files used."""
    race_id, looks = job
    race = looks['races'].get(race_id)
    for name, c in looks['classes'].items():
        if looks.get('only') and name not in looks['only']:
            continue
        for sex in 'mf':
            key = name if (sex == 'f') == (name in BASE_F) else f'{name}_{sex}'
            for folder, team in (('ally', 'blue'), ('enemy', 'red')):
                save(sheet(sex, c[sex], looks['weapons'][c['weapon']], team, race, name), os.path.join(OUT, race_id or '', folder, key + '.png'))
    return USED


def main():
    looks = json.load(open(os.path.join(HERE, 'looks.json')))
    RAMPS.update(looks['ramps'])
    only = [a for a in sys.argv[2:] if a in looks['races']]        # naming races rebuilds just their sheets
    looks['only'] = [a for a in sys.argv[2:] if a in looks['classes']]   # naming classes too rebuilds just those
    jobs = [(r, looks) for r in only] if only else [(None, looks)] + [(r, looks) for r in looks['races']]
    with Pool(initializer=RAMPS.update, initargs=(looks['ramps'],)) as pool:
        for used in pool.map(classes, jobs, chunksize=1):
            USED.update(used)
    weapons = looks['weapons']
    some = only or looks['only']
    if some:                                                   # keep the credits of everything not rebuilt
        with open(os.path.join(OUT, 'CREDITS.csv'), newline='') as fh:
            USED.update(r['file'] for r in csv.DictReader(fh))
    else:
        for name, c in looks['npcs'].items():
            save(sheet(c['sex'], c['layers'], weapons[c['weapon']], 'blue'), os.path.join(OUT, 'npc', name + '.png'))
    loose = credits()
    if some:
        return
    print(len(looks['classes']) * 4 * len(jobs), 'class sheets,', len(looks['npcs']), 'character sheets,', len(USED), 'source files,', len(loose), 'credited by folder')
    if '-v' in sys.argv:
        for p, k in loose:
            print(' ', p, '<-', k)


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""Builds the LPC board sprites (design/lpc_sprites.md) from looks.json.

  git clone --depth 1 https://github.com/liberatedpixelcup/Universal-LPC-Spritesheet-Character-Generator /tmp/lpc
  python3 tools/lpc/build.py /tmp/lpc            # needs Pillow and numpy

Writes game/sprites/lpc/{ally,enemy,npc}/<key>.png and CREDITS.csv. Sheets are 4 columns x 20 rows of 128 px cells
(idle, walk, attack, hit, death; down, left, right, up), with the 64 px LPC frame in the middle of each cell.
looks.json: a look is a list of layers [z, folder, material, colour]. '*' in a folder stands for the body type,
'$team' for the team colour ([ally, enemy] where the two differ some other way), and z "PELT" for an animal head worn on top of the hair. Weapons show only while attacking."""
import csv, json, os, sys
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


def palette(material, name):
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
        if material and colour != BASE[material]:
            src = a.copy()
            for old, new in zip(palette(material, BASE[material]), palette(material, colour)):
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


def sheet(sex, look, weapon, team):
    attack = weapon['anim']
    anims = {}
    for a in ('walk', attack, 'hurt'):
        parts = []
        for z, folder, material, colour in look:
            im = layer(sex, folder, a, material, team if colour == '$team' else colour[team == 'red'] if isinstance(colour, list) else colour)
            if im:
                if z == 'PELT':
                    parts.append((135, pelt(im), 64))
                else:
                    parts.append((z, half(im) if 'masks' in folder else im, 64))
        if a == attack:
            parts += [(z, load(p), size) for z, p, size in weapon['layers'] if os.path.exists(ART + p)]
        anims[a] = sorted(parts, key=lambda t: t[0])

    def frame(a, i, row):
        c = Image.new('RGBA', (192, 192))                      # room for oversize weapons
        for _, im, s in anims[a]:
            r = row if im.height >= s * 4 else 0               # 'hurt' has one row
            if (i + 1) * s > im.width:
                continue
            c.alpha_composite(im.crop((i * s, r * s, (i + 1) * s, (r + 1) * s)), ((192 - s) // 2,) * 2)
        return c.crop((32, 32, 160, 160))

    blocks = (('walk', (0, 0, 0, 0)), ('walk', (1, 3, 5, 7)), (attack, weapon['frames']), ('hurt', (0, 1, 0, 1)), ('hurt', (2, 3, 4, 5)))
    out = Image.new('RGBA', (512, 2560))
    for y, (a, idx, d) in enumerate((a, idx, d) for a, idx in blocks for d in DIRS):
        for x, i in enumerate(idx):
            out.paste(frame(a, i, d), (x * 128, y * 128))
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


def main():
    looks = json.load(open(os.path.join(HERE, 'looks.json')))
    weapons = looks['weapons']
    for name, c in looks['classes'].items():
        for sex in 'mf':
            key = name if (sex == 'f') == (name in BASE_F) else f'{name}_{sex}'
            for folder, team in (('ally', 'blue'), ('enemy', 'red')):
                save(sheet(sex, c[sex], weapons[c['weapon']], team), os.path.join(OUT, folder, key + '.png'))
    for name, c in looks['npcs'].items():
        save(sheet(c['sex'], c['layers'], weapons[c['weapon']], 'blue'), os.path.join(OUT, 'npc', name + '.png'))
    loose = credits()
    print(len(looks['classes']) * 4, 'class sheets,', len(looks['npcs']), 'character sheets,', len(USED), 'source files,', len(loose), 'credited by folder')
    if '-v' in sys.argv:
        for p, k in loose:
            print(' ', p, '<-', k)


if __name__ == '__main__':
    main()

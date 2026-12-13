"""Builds the Frost Colossus sheet and portrait from the [LPC] Golem (credits in game/sprites/mon/CREDITS.txt), recoloured to ice.
Sheet: 7 columns x 20 rows of 96px frames; row = animation block (idle, walk, attack, hit, death) + facing (down, left, right, up).
Run from the repo root: python3 tools/lpc/colossus.py"""
from PIL import Image, ImageOps
SRC, FF, BASE = 'tools/lpc/colossus_src/', 96, 90  # BASE: the line the feet stand on in every frame
def ice(im):
    g = ImageOps.grayscale(im.convert('RGB'))
    c = ImageOps.colorize(g, black=(10, 24, 54), mid=(84, 156, 210), white=(240, 252, 255), midpoint=88).convert('RGBA')
    c.putalpha(im.getchannel('A'))
    return c
def rows(name, h):
    im = ice(Image.open(SRC + name).convert('RGBA'))
    out = []
    for r in range(im.height // h):
        fr = [im.crop((c * 64, r * h, c * 64 + 64, r * h + h)) for c in range(7)]
        dy = BASE - fr[0].getbbox()[3]  # one shift per row, so the crouch and the fall keep their motion
        cells = []
        for f in fr:
            cell = Image.new('RGBA', (FF, FF)); cell.paste(f, ((FF - 64) // 2, dy), f); cells.append(cell)
        out.append(cells)
    return out
walk, atk, die = rows('golem-walk.png', 64), rows('golem-atk.png', 96), rows('golem-die.png', 64)
# The walk sheet's first frame stands off centre facing down, so standing and that step come from the other frames.
for r in range(4):
    walk[r][0] = walk[r][1]
def breathe(f):  # the chest and head settle by a pixel
    out = f.copy(); top = f.crop((0, 0, FF, 66)); out.paste((0, 0, 0, 0), (0, 0, FF, 66)); out.alpha_composite(top, (0, 1)); return out
sheet = Image.new('RGBA', (7 * FF, 20 * FF))
for d, r in enumerate([2, 1, 3, 0]):  # our down, left, right, up from LPC's up, left, down, right
    idle = atk[r][0]
    blocks = [[idle, idle, breathe(idle), breathe(idle)], walk[r], atk[r], [breathe(breathe(idle)), idle], die[1]]
    for b, frames in enumerate(blocks):
        for c, f in enumerate(frames):
            sheet.alpha_composite(f, (c * FF, (b * 4 + d) * FF))
sheet.save('game/sprites/mon/frost_colossus.png')
bust = atk[2][0].crop((25, 26, 71, 72)).resize((128, 128), Image.NEAREST)
bg = Image.open('game/portraits_gai/ice_golem.png').convert('RGB').getpixel((2, 2))
p = Image.new('RGBA', (128, 128), bg + (255,)); p.alpha_composite(bust); p.convert('RGB').save('game/portraits_gai/frost_colossus.png')
b = atk[2][0].getbbox(); print('idle figure', b, 'height', b[3] - b[1])

#!/usr/bin/env python3
"""Board sprites from Google (Gemini) pose sheets: design/art_replacement_google.md in the Project.

A source picture is a 4x4 grid on magenta (#FF00FF). Rows 1-2 are the front (facing bottom left), rows 3-4 the back (facing top right):
  stand, step, passing, other step / wind-up, strike, hit, down.
Out: game/sprites/key/<race>/{ally,enemy}/<look>.png, the same 4x4 grid in 300 px cells. The point between the feet of every pose
sits at ANCHOR in its cell; sprites.js puts that point on the hex centre. The enemy sheet turns the grey-blue cloth red.
Run: python3 tools/key_sprites/build.py
"""
import os
import cv2
import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'game', 'sprites', 'key')
CELL, ANCHOR, TALL = 300, (150, 252), 240          # TALL: height of the standing front figure in the cell
LOOKS = {
    ('wood_elf', 'warrior_f'): {'src': 'wood_elf_warrior_f.jpg', 'swap': {(1, 0): 'wood_elf_warrior_f_windup.png'}},
    ('human', 'squire'): {'src': 'human_squire.jpg', 'mirror': 'short'},
    ('human', 'squire_f'): {'src': 'human_squire_f.jpg', 'mirror': 'long', 'sat': 34},
    ('human', 'scout'): {'src': 'human_scout.jpg', 'mirror': 'short', 'green': True},
    ('human', 'scout_f'): {'src': 'human_scout_f.jpg', 'mirror': 'long', 'green': True},
    ('human', 'warrior'): {'src': 'human_warrior.jpg'},
    ('human', 'warrior_f'): {'src': 'human_warrior_f.jpg'},
    ('human', 'acolyte'): {'src': 'human_acolyte.jpg'},
    ('human', 'acolyte_f'): {'src': 'human_acolyte_f.jpg', 'sat': 12, 'deep': True},
    ('human', 'sentinel'): {'src': 'human_sentinel.jpg'},
    ('human', 'sentinel_f'): {'src': 'human_sentinel_f.jpg'},
    ('human', 'cleric'): {'src': 'human_cleric.jpg', 'bit': 25},
    ('human', 'cleric_f'): {'src': 'human_cleric_f.jpg', 'cloth': 'grey'},
    ('human', 'rogue'): {'src': 'human_rogue.jpg'},
    ('human', 'rogue_f'): {'src': 'human_rogue_f.jpg', 'tall': 250, 'cloth': 'brown'},
    ('human', 'monk'): {'src': 'human_monk.jpg'},
    ('human', 'monk_f'): {'src': 'human_monk_f.jpg'},
    ('human', 'wizard'): {'src': 'human_wizard.jpg', 'tall': 250},
    ('human', 'wizard_f'): {'src': 'human_wizard_f.jpg', 'tall': 250, 'cloth': 'grey'},
    ('human', 'bard'): {'src': 'human_bard.jpg', 'tall': 247, 'bit': 60},
    ('human', 'bard_f'): {'src': 'human_bard_f.jpg', 'tall': 248, 'bit': 60, 'feather': {(2, 0): 60, (2, 1): 60, (2, 2): 60, (2, 3): 84, (3, 0): 80}},
    ('human', 'berserker'): {'src': 'human_berserker.jpg', 'cloth': 'brown'},
    ('human', 'berserker_f'): {'src': 'human_berserker_f.jpg', 'cloth': 'brown'},
    ('human', 'druid_m'): {'src': 'human_druid_m.jpg', 'green': True},
    ('human', 'druid'): {'src': 'human_druid.jpg', 'green': True, 'tall': 244, 'swap': {(1, 0): 'human_druid_windup.png'}},
    ('human', 'bulwark'): {'src': 'human_bulwark.jpg'},
    ('human', 'bulwark_f'): {'src': 'human_bulwark_f.jpg', 'cloth': 'steel'},
    ('human', 'marksman'): {'src': 'human_marksman.jpg'},
    ('human', 'marksman_f'): {'src': 'human_marksman_f.jpg'},
    ('human', 'tracker'): {'src': 'human_tracker.jpg'},
    ('human', 'tracker_f'): {'src': 'human_tracker_f.jpg', 'cloth': 'olive'},
    ('human', 'paladin'): {'src': 'human_paladin.jpg', 'steel_boots': True, 'bit': 60},
    ('human', 'paladin_f'): {'src': 'human_paladin_f.jpg', 'bit': 60},
    ('human', 'ranger'): {'src': 'human_ranger.jpg', 'cloth': 'moss', 'both': True, 'bit': 60},
    ('human', 'ranger_f'): {'src': 'human_ranger_f.jpg', 'cloth': 'hide', 'both': True, 'bit': 60},
    ('human', 'assassin'): {'src': 'human_assassin.jpg', 'bit': 60},
    ('human', 'assassin_f'): {'src': 'human_assassin_f.jpg', 'bit': 60},
    ('human', 'blood_knight'): {'src': 'human_blood_knight.jpg', 'bit': 60},
    ('human', 'blood_knight_f'): {'src': 'human_blood_knight_f.jpg', 'bit': 60},
    ('human', 'warlord'): {'src': 'human_warlord.jpg', 'tall': 250, 'bit': 60},
    ('human', 'warlord_f'): {'src': 'human_warlord_f.jpg', 'bit': 60},
    ('human', 'warden'): {'src': 'human_warden.jpg', 'tall': 235, 'beard': .335, 'cloth': 'hide', 'both': True, 'bit': 60},
    ('human', 'warden_f'): {'src': 'human_warden_f.jpg', 'cloth': 'hide', 'both': True, 'bit': 60, 'swap': {(1, 3): 'human_warden_f_down.png', (3, 2): 'human_warden_f_hit.png'}},
    ('human', 'shadowknight'): {'src': 'human_shadowknight.jpg', 'tall': 244, 'sat': 20, 'bit': 60},
    ('human', 'shadowknight_f'): {'src': 'human_shadowknight_f.jpg', 'sat': 38, 'bit': 60, 'swap': {(3, 2): 'human_shadowknight_f_hit.png'}},
    ('human', 'shadowmage'): {'src': 'human_shadowmage.jpg', 'smoke': True, 'bit': 60, 'swap': {(3, 2): 'human_shadowmage_hit.png'}},
    ('human', 'shadowmage_f'): {'src': 'human_shadowmage_f.jpg', 'smoke': True, 'bit': 60},
    ('human', 'songweaver_m'): {'src': 'human_songweaver_m.jpg', 'cloth': 'grey', 'both': True, 'bit': 60},
    ('human', 'songweaver'): {'src': 'human_songweaver.jpg', 'cloth': 'grey', 'both': True, 'bit': 60},
    ('human', 'spellbow'): {'src': 'human_spellbow.jpg', 'glow': 'flame', 'cloth': 'leather', 'both': True, 'bit': 60, 'sat': 8},
    ('human', 'spellbow_f'): {'src': 'human_spellbow_f.jpg', 'glow': 'flame', 'cloth': 'leather', 'both': True, 'bit': 60, 'sat': 8},
    ('human', 'inquisitor'): {'src': 'human_inquisitor.jpg', 'tall': 246, 'cloth': 'coat', 'both': True, 'bit': 60},
    ('human', 'inquisitor_f'): {'src': 'human_inquisitor_f.jpg', 'tall': 246, 'cloth': 'coat', 'both': True, 'bit': 60},
    ('human', 'stormcaller'): {'src': 'human_stormcaller.jpg', 'glow': 'sparks', 'cloth': 'leather', 'both': True, 'bit': 60, 'sat': 8},
    ('human', 'stormcaller_f'): {'src': 'human_stormcaller_f.jpg', 'glow': 'sparks', 'cloth': 'leather', 'both': True, 'bit': 60, 'sat': 8,
                                 'swap': {(1, 3): 'human_stormcaller_f_down.png', (3, 2): 'human_stormcaller_f_hit.png'}},
    ('human', 'ascetic'): {'src': 'human_ascetic.jpg', 'tall': 238, 'cloth': 'greysash'},
    ('human', 'ascetic_f'): {'src': 'human_ascetic_f.jpg', 'tall': 246, 'cloth': 'greysash'},
    ('human', 'zen_archer'): {'src': 'human_zen_archer.jpg', 'tall': 246, 'cloth': 'sash'},
    ('human', 'zen_archer_f'): {'src': 'human_zen_archer_f.jpg', 'cloth': 'sash'},
    ('human', 'necro'): {'src': 'human_necro.jpg', 'cloth': 'coat', 'both': True, 'bit': 60},
    ('human', 'necro_f'): {'src': 'human_necro_f.jpg', 'sat': 38, 'bit': 60},
    ('human', 'enchanter_m'): {'src': 'human_enchanter_m.jpg', 'cloth': 'loden', 'both': True, 'bit': 60},
    ('human', 'enchanter'): {'src': 'human_enchanter.jpg', 'cloth': 'loden', 'both': True, 'bit': 60},
    ('human', 'beastlord'): {'src': 'human_beastlord.jpg', 'tall': 247, 'cloth': 'hide', 'both': True, 'bit': 60},
    ('human', 'beastlord_f'): {'src': 'human_beastlord_f.jpg', 'tall': 247, 'cloth': 'hide', 'both': True, 'bit': 60},
    ('human', 'siegebreaker'): {'src': 'human_siegebreaker.jpg', 'bit': 60},
    ('human', 'siegebreaker_f'): {'src': 'human_siegebreaker_f.jpg', 'bit': 60},
    ('human', 'apprentice'): {'src': 'human_apprentice.jpg', 'bit': 60},
    ('human', 'apprentice_f'): {'src': 'human_apprentice_f.jpg', 'cloth': 'hoodie', 'bit': 60},
    ('human', 'archer'): {'src': 'human_archer.jpg', 'cloth': 'green'},
    ('human', 'archer_f'): {'src': 'human_archer_f.jpg', 'cloth': 'green'},
    ('npc', 'voss'): {'src': 'npc_voss.jpg'},
    ('npc', 'harte'): {'src': 'npc_harte.jpg'},
    ('npc', 'corley'): {'src': 'npc_corley.jpg'},
    ('npc', 'corisande'): {'src': 'npc_corisande.jpg'},
    ('npc', 'osric'): {'src': 'npc_osric.jpg', 'swap': {(2, 0): 'npc_osric_20.png', (2, 1): 'npc_osric_21.png', (2, 2): 'npc_osric_22.png', (2, 3): 'npc_osric_23.png', (3, 0): 'npc_osric_30.png', (3, 1): 'npc_osric_31.png', (3, 2): 'npc_osric_32.png', (3, 3): 'npc_osric_33.png'}},
    ('npc', 'old_standard'): {'src': 'npc_old_standard.jpg'},
    ('npc', 'rook'): {'src': 'npc_rook.jpg'},
    ('npc', 'wil'): {'src': 'npc_wil.jpg'},
    ('npc', 'crane'): {'src': 'npc_crane.jpg'},
    ('npc', 'dov'): {'src': 'npc_dov.jpg'},
    ('npc', 'marsh'): {'src': 'npc_marsh.jpg', 'tall': 244},
    ('npc', 'harrow'): {'src': 'npc_harrow.jpg'},
    ('npc', 'agathe'): {'src': 'npc_agathe.jpg', 'swap': {(2, 1): 'npc_agathe_21.png', (2, 2): 'npc_agathe_22.png', (2, 3): 'npc_agathe_23.png', (3, 2): 'npc_agathe_32.png'}},
    ('npc', 'hask'): {'src': 'npc_hask.jpg'},
    ('npc', 'kit'): {'src': 'npc_kit.jpg'},
    ('npc', 'nell'): {'src': 'npc_nell.jpg'},
    ('npc', 'tobb'): {'src': 'npc_tobb.jpg'},
    ('npc', 'tobin'): {'src': 'npc_tobin.jpg'},
    ('npc', 'brielle'): {'src': 'npc_brielle.jpg'},
    ('npc', 'teodor'): {'src': 'npc_teodor.jpg'},
    ('npc', 'vell'): {'src': 'npc_vell.jpg'},
    ('npc', 'aldric'): {'src': 'npc_aldric.jpg'},
    ('npc', 'ysolde'): {'src': 'npc_ysolde.jpg'},
    ('npc', 'wen'): {'src': 'npc_wen.jpg', 'tall': 245},
    ('npc', 'aldo'): {'src': 'npc_aldo.jpg'},
    ('npc', 'ilvane'): {'src': 'npc_ilvane.jpg'},
    ('npc', 'maren'): {'src': 'npc_maren.jpg'},
    ('npc', 'thorne'): {'src': 'npc_thorne.jpg'},
    ('human', 'shaman'): {'src': 'human_shaman.jpg', 'cloth': 'hide', 'tall': 245},
    ('human', 'shaman_f'): {'src': 'human_shaman_f.jpg', 'cloth': 'hide'},
}


def cut_one(rgb):
    """the one figure of a picture and where it is"""
    r, xy = figures(rgb)
    k = max(r, key=lambda i: r[i].shape[0] * r[i].shape[1])
    return r[k], xy[k]


def cut(path):
    """{(row, col): RGBA figure}"""
    out, _ = figures(np.array(Image.open(path).convert('RGB')))
    assert len(out) == 16, f'{path}: {len(out)} figures'
    return out


def smoke(path):
    """the Shadowmages' wisps, purple on the magenta background: cut again as see-through smoke at the shoulders. {(row, col): RGBA figure}"""
    a = np.array(Image.open(path).convert('RGB'))
    figs, at = figures(a)
    k = np.minimum(a[..., 0], a[..., 2]).astype(int) - a[..., 1]
    dark = ((k >= 22) & (a[..., 0] < 218)).astype(np.uint8)                  # background seen through smoke, and the thin tint round the figure
    thick = cv2.morphologyEx(dark, cv2.MORPH_OPEN, np.ones((8, 8), np.uint8))
    wisp = (cv2.dilate(thick, np.ones((5, 5), np.uint8)) > 0) & (dark > 0)
    out = {}
    for key, f in figs.items():
        if key[1] == 3 and key[0] % 2:
            out[key] = f
            continue
        h, w = f.shape[:2]
        x, y = at[key]
        pad = 40
        g = np.zeros((h, w + 2 * pad, 4), np.uint8)
        g[:, pad:pad + w] = f
        z = np.zeros((h, w + 2 * pad), bool)
        z[int(h * .08):int(h * .36)] = wisp[y + int(h * .08):y + int(h * .36), x - pad:x + w + pad]
        r = a[y:y + h, x - pad:x + w + pad, 0].astype(np.float32)
        g[z] = np.dstack([np.full((h, w + 2 * pad), v, np.float32) for v in (66, 50, 104)] + [np.clip((240 - r) / 165, 0, .85) * 255])[z]
        cols = np.where((g[..., 3] > 0).any(0))[0]
        out[key] = g[:, cols[0]:cols[-1] + 1]
    return out


def glow(path, kind):
    """a Spellbow's flame and a Stormcaller's sparks: small bright bits beside the figure, which the plain cut drops. {(row, col): RGBA figure}"""
    a = np.array(Image.open(path).convert('RGB'))
    figs, at = figures(a)
    out = {}
    for key, f in figs.items():
        h, w = f.shape[:2]
        x, y = at[key]
        px, py = 40, 24
        x0, y0 = max(0, x - px), max(0, y - py)
        px, py = x - x0, y - y0
        big = a[y0:y + h, x0:x + w + 40]
        g = np.zeros(big.shape[:2] + (4,), np.uint8)
        g[py:py + h, px:px + w] = f
        c = big.astype(np.float32)
        lit = np.clip((c[..., 1] - 45) / 100, 0, 1)                          # the background has no green in it
        z = (g[..., 3] == 0) & (lit > .12)
        z[int(h * .5) + py:] = False
        m = np.maximum(lit, .35)[..., None]
        own = np.clip((c - (1 - m) * (255, 0, 255)) / m, 0, 255)             # its own colour, without the background's share
        if kind == 'sparks':                                                 # too thin to have kept their colour
            own[:] = (176, 228, 242)
        g[z] = np.dstack([own, lit * 255])[z]
        ys, xs = np.where(g[..., 3] > 0)
        out[key] = g[ys.min():, xs.min():xs.max() + 1]
    return out


def figures(rgb):
    a = rgb.astype(np.float32)
    H, W = a.shape[:2]
    green = a[4, 4, 1] > 200 and a[4, 4, 0] < 80                          # purple clothes come on a green background
    k = a[..., 1] - np.maximum(a[..., 0], a[..., 2]) if green else np.minimum(a[..., 0], a[..., 2]) - a[..., 1]   # how much background
    m = (k < 70).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(m, connectivity=8)
    out, at = {}, {}
    for i in range(1, n):
        x, y, w, h, area = [int(v) for v in st[i]]
        if area < W * H / 2700:
            continue
        M = (lab == i)[y:y + h, x:x + w]
        p, q = a[y:y + h, x:x + w].copy(), k[y:y + h, x:x + w]
        er = lambda s: cv2.erode(M.astype(np.uint8), np.ones((s, s), np.uint8), borderValue=0) > 0
        e = np.clip(q - 6, 0, None) * (M & ~er(3))                         # take the background's tint off the edge
        if green:
            p[..., 1] -= e
        else:
            p[..., 0] -= e
            p[..., 2] -= e
            warm = M & ~er(9) & (p[..., 0] > p[..., 1] + 25)
            p[..., 2] = np.where(warm, np.minimum(p[..., 2], p[..., 1] * .78), p[..., 2])
        key = (int((y + h / 2) // (H / 4)), int((x + w / 2) // (W / 4)))
        at[key] = (x, y)
        out[key] = np.dstack([np.clip(p, 0, 255), M * 255.]).astype(np.uint8)
    return out, at


# Gemini keeps raising the wrong fist in the front wind-up (row 2, figure 1), always in the same pose. 'mirror' turns the body around
# the neck, so the sword arm goes up, and keeps the head, which looks at the target. Points are for a 2048 px picture.
NECK = 251
SET = (6, 7)          # the head is set down this much (right, down) on the turned body
NAPE = [(236, 690), (262, 688), (276, 700), (290, 709), (304, 717), (304, 745), (290, 760), (236, 740)]
HEAD_L = [(260, 712), (252, 720), (230, 721), (210, 718), (196, 708), (180, 690), (170, 650), (175, 600), (290, 600)]
HEAD = {'long': HEAD_L + [(290, 646), (304, 662), (302, 684), (290, 699), (270, 704)],          # a bun, or hair over the ears
        'short': HEAD_L + [(290, 650), (285, 672), (279, 686), (270, 694), (262, 702)]}


def mirror_windup(path, hair):
    a = np.array(Image.open(path).convert('RGB').resize((2048, 2048), Image.LANCZOS))
    box = (0, 512, 512, 1024)
    cell = a[box[1]:box[3], box[0]:box[2]]
    sheet = np.full((2048, 2048, 3), (255, 0, 255), np.uint8)
    sheet[box[1]:box[3], box[0]:box[2]] = cell
    f, (fx, fy) = cut_one(sheet)
    full = np.zeros((512, 700, 4), np.uint8)                                # room to turn; x is shifted by 100
    full[fy - 512:fy - 512 + f.shape[0], fx + 100:fx + 100 + f.shape[1]] = f
    m = Image.new('L', (700, 512))
    ImageDraw.Draw(m).polygon([(x + 100, y - 512) for x, y in HEAD[hair]], fill=255)
    m = (np.array(m) > 0) & (full[..., 3] > 0)
    c = NECK + 100
    idx = 2 * c - np.arange(700)
    ok = (idx >= 0) & (idx < 700)
    body = np.zeros_like(full)
    body[:, ok] = full[:, idx[ok]]
    mm = np.zeros_like(m)
    mm[:, ok] = m[:, idx[ok]]
    gone = cv2.dilate(mm.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
    body[gone, 3] = 0
    # The far shoulder was hidden behind the chin. Rebuild it: cloth from the shoulder up to the nape, with a dark edge, and the head set down on it.
    m, head = np.roll(m, SET, (1, 0)), np.roll(full, SET, (1, 0))
    slope = Image.new('L', (700, 512))
    ImageDraw.Draw(slope).polygon([(x + 100, y - 512) for x, y in NAPE], fill=255)
    hole = (np.array(slope) > 0) & (body[..., 3] == 0)
    good = cv2.erode((body[..., 3] > 0).astype(np.uint8), np.ones((9, 9), np.uint8)) > 0     # not from the outline
    good[:, :c - 20] = False
    d, lab = cv2.distanceTransformWithLabels((~good).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    ys, xs = np.where(good)
    mp = np.zeros((lab.max() + 1, 2), int)
    mp[lab[ys, xs]] = np.c_[ys, xs]
    q = mp[lab]
    seam = hole | (gone & (body[..., 3] > 0)) | (cv2.dilate(hole.astype(np.uint8), np.ones((9, 9), np.uint8)) > 0) & (body[..., 3] > 0) & ~good & (np.arange(512)[:, None] > 170)
    fillc = cv2.GaussianBlur(body[..., :3][q[..., 0], q[..., 1]], (0, 0), 2.2)
    body[seam, :3] = fillc[seam]
    body[hole, 3] = 255
    solid = body[..., 3] > 0
    edge = seam & ~(cv2.erode(solid.astype(np.uint8), np.ones((7, 7), np.uint8)) > 0)
    body[edge, :3] = (body[edge, :3] * .38).astype(np.uint8)
    body[m] = head[m]
    n, lab, st, _ = cv2.connectedComponentsWithStats((body[..., 3] > 0).astype(np.uint8), connectivity=4)
    body[lab != 1 + st[1:, 4].argmax()] = 0
    ys, xs = np.where(body[..., 3] > 0)
    return body[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


def stands_at(f, lying):
    """the point of the figure that belongs on the hex centre"""
    al = f[..., 3] > 0
    H, W = al.shape
    if lying:
        return W / 2, H * .62
    band = al.copy()
    band[:int(H * .90)] = False                                            # the boots: one or two blobs
    n, _, st, _ = cv2.connectedComponentsWithStats(band.astype(np.uint8))
    b = [s for s in st[1:] if s[4] > 60]
    x = (min(s[0] for s in b) + max(s[0] + s[2] for s in b)) / 2
    y = np.mean([s[1] + s[3] for s in b]) - H * .02
    return x, y


def red_cloth(f, green, sat=24, deep=False, cloth=None, bit=250, both=False, beard=0):
    """the enemy's copy: grey-blue cloth turns red, or the green cloak where there is one"""
    o, a = f.copy(), f[..., 3:].astype(np.float32) / 255
    rgb = np.ascontiguousarray(f[..., :3])
    soft = (cv2.GaussianBlur(rgb * a, (0, 0), 2.5) / np.maximum(cv2.GaussianBlur(a, (0, 0), 2.5)[..., None], .01)).clip(0, 255).astype(np.uint8)
    area = cv2.cvtColor(soft, cv2.COLOR_RGB2HSV).astype(np.float32)          # judged on a blurred copy, so cloth turns in whole areas
    px = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV).astype(np.float32)
    lo, hi, sat = (36, 80, 46) if green else (90, 125, sat)                   # a green cloak turns instead of the tunic; steel is greyer than cloth
    w = np.clip((area[..., 1] - sat) / 8, 0, 1) * ((area[..., 0] > lo) & (area[..., 0] < hi))
    n, lab, st, _ = cv2.connectedComponentsWithStats((w > 0).astype(np.uint8))
    w[np.isin(lab, [k for k in range(1, n) if st[k, 4] < bit])] = 0          # not green eyes
    near = cv2.dilate(w, np.ones((11, 11), np.uint8))                        # its seams and edges, pixel by pixel
    w = np.maximum(w, near * ((px[..., 1] > sat - 4) & (px[..., 0] > lo - 4) & (px[..., 0] < hi + 6)))
    L = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV).astype(np.float32)
    if deep:                                                                 # and its greyest folds turn with the rest (most of her cross too)
        shut = cv2.morphologyEx(w.astype(np.float32), cv2.MORPH_CLOSE, np.ones((25, 25), np.uint8))
        w = np.maximum(w, shut * ((px[..., 1] < 60) & (px[..., 2] < 190) & (px[..., 2] > 60)))
    blue = w * ~((px[..., 0] < 22) & (px[..., 1] > 60))
    if cloth:                                                                # no blue in it: picked by its own colour, pixel by pixel
        H, S, V = px[..., 0], px[..., 1], px[..., 2]
        m = {'grey': lambda: (S < 72) & (V > 52) & (V < 172),
             'steel': lambda: (S < 75) & (V > 72) & (V < 238) & ((H > 85) | (S < 30)),          # with dark hair beside it
             'brown': lambda: ((H < 27) | (H > 172)) & (S > 62) & (V > 34) & (V < 130),
             'hide': lambda: (((H < 27) | (H > 172)) & (S > 62) & (V > 34) & (V < 125)) | ((H >= 12) & (H < 24) & (S > 98) & (V > 72) & (V < 212)),   # leather and tan cloth; not skin (redder) or fur (paler)
             'leather': lambda: (((H < 27) | (H > 172)) & (S > 76) & (V > 34) & (V < 125)) | ((H >= 7) & (H < 27) & (S > 80) & (V > 72) & (V < 172)),
             'sash': lambda: (H > 84) & (H < 135) & (S > 14) & (V > 58) & (V < 200),              # grey-blue, over skin and pale cloth
             'greysash': lambda: ((S < 58) | ((H > 84) & (H < 140) & (S < 110))) & (V > 44) & (V < 172),   # the same, but plainer grey
             'coat': lambda: (S < 125) & (V > 36) & (V < 118),               # a dark brown or black coat
             'loden': lambda: (H >= 11) & (H < 40) & (S > 60) & (S < 152) & (V > 40) & (V < 150),     # olive brown; belts and boots are redder
             'green': lambda: (H > 34) & (H < 100) & (S > 38) & (V > 26),
             'hoodie': lambda: (((H > 84) & (H < 135)) | (S < 60)) & (V > 34) & (V < 175),
             'moss': lambda: (H >= 15) & (H < 40) & (S > 60) & (V > 45) & (V < 185),
             'olive': lambda: (H >= 9) & (H < 40) & (S > 30) & (S < 97) & (V > 50) & (V < 185)}[cloth]()
        if cloth in ('hide', 'leather', 'coat'):                                                  # her skin is close to the tan, so the head is left out: on top, or at the left when lying
            h, wd = m.shape
            if wd > 1.8 * h:
                m[:, :int(wd * .27)] = False
            elif cloth != 'hide':                                            # only the head's own columns, so a raised sleeve turns too
                on = np.r_[False, (f[int(h * .04):int(h * .2), :, 3] > 0).any(0), False].astype(int)
                run = np.c_[np.where(np.diff(on) == 1)[0], np.where(np.diff(on) == -1)[0]]
                x0, x1 = run[(run[:, 1] - run[:, 0]).argmax()]
                m[:int(h * .27), max(0, x0 - 6):x1 + 6] = False
            else:
                m[:int(h * .27)] = False
            if beard and wd > 1.8 * h:                                       # a long beard hangs below that line
                m[:, :int(wd * .345)] = False
            elif beard:
                hd = np.where((f[int(h * .1):int(h * .2), :, 3] > 0).sum(0) > h * .03)[0]
                m[:int(h * beard), max(0, hd[0] - 4):hd[-1] + 5] = False
        m = (m & (f[..., 3] > 0)).astype(np.uint8)
        n, lab, st, _ = cv2.connectedComponentsWithStats(m)
        w = np.where(np.isin(lab, [k for k in range(1, n) if st[k, 4] >= 60]), 1., 0.).astype(np.float32)
        if both:                                                             # the blue cloth as well
            w = np.maximum(w, blue).astype(np.float32)
    s = L[..., 1].copy()
    skin = (L[..., 0] < 22) & (s > 60)                                       # skin and leather stay
    w = w if cloth else np.where(skin, 0, w)
    L[..., 0], L[..., 1] = 177, np.clip(s * .9 + 78, 0, 200)
    L[..., 2] *= .95
    if cloth:
        L[..., 1], L[..., 2] = np.clip(s * .5 + 105, 0, 185), L[..., 2] * {'brown': 1.2, 'hide': .9, 'hoodie': 1, 'loden': 1.05, 'coat': 1.05, 'sash': .85, 'greysash': .85}.get(cloth, .92)
    if cloth in ('sash', 'greysash') or cloth == 'grey' and both:                                             # a grey-blue coat, all of it
        L[..., 1] = np.clip(L[..., 1] + 45, 0, 190)
    if deep:                                                                 # pale cloth would turn pink
        L[..., 1], L[..., 2] = np.clip(L[..., 1] + 45, 0, 200), L[..., 2] * .8
    r = cv2.cvtColor(np.clip(L, 0, 255).astype(np.uint8), cv2.COLOR_HSV2RGB)
    o[..., :3] = (rgb * (1 - w[..., None]) + r * w[..., None]).astype(np.uint8)
    return o


def cream(f, right):
    """the Bard woman's feather, red in some of her back poses, in the cream of the others; right: where it ends"""
    o = f.copy()
    box = np.ascontiguousarray(o[:38, :right, :3])
    h = cv2.cvtColor(box, cv2.COLOR_RGB2HSV).astype(np.float32)
    red = ((h[..., 0] < 12) | (h[..., 0] > 168)) & (h[..., 1] > 70)
    h[..., 0], h[..., 1], h[..., 2] = 13, h[..., 1] * .33, np.clip(h[..., 2] * 1.0 + 8, 0, 225)
    o[:38, :right, :3] = np.where(red[..., None], cv2.cvtColor(h.astype(np.uint8), cv2.COLOR_HSV2RGB), box)
    return o


def steel_boots(f, lying):
    """the Paladin man's back poses had brown boots; the front ones are steel"""
    o = f.copy()
    h, wd = o.shape[:2]
    part = (slice(None), slice(int(wd * .66), None)) if lying else (slice(int(h * .69), None), slice(None))
    box = np.ascontiguousarray(o[part][..., :3])
    c = cv2.cvtColor(box, cv2.COLOR_RGB2HSV).astype(np.float32)
    brown = ((c[..., 0] < 24) | (c[..., 0] > 168)) & (c[..., 1] > 50)
    v = np.clip(c[..., 2] * 1.5 - 18, 0, 225)
    c[..., 0], c[..., 1], c[..., 2] = 120, 14, v
    o[part][..., :3] = np.where(brown[..., None], cv2.cvtColor(c.astype(np.uint8), cv2.COLOR_HSV2RGB), box)
    return o


def build(race, look, d):
    src = os.path.join(HERE, 'src', d['src'])
    figs = smoke(src) if d.get('smoke') else glow(src, d['glow']) if d.get('glow') else cut(src)
    for k, p in d.get('swap', {}).items():
        figs[k] = np.array(Image.open(os.path.join(HERE, 'src', p)).convert('RGBA'))
    if d.get('mirror'):
        figs[(1, 0)] = mirror_windup(os.path.join(HERE, 'src', d['src']), d['mirror'])
    for k, x in d.get('feather', {}).items():
        figs[k] = cream(figs[k], x)
    if d.get('steel_boots'):
        for k in figs:
            if k[0] > 1:
                figs[k] = steel_boots(figs[k], k == (3, 3))
    s = d.get('tall', TALL) / figs[(0, 0)].shape[0]                          # 'tall': with a hat or hood, so the body stays as big as the others'
    sheets = {t: Image.new('RGBA', (CELL * 4, CELL * 4)) for t in (('npc',) if race == 'npc' else ('ally', 'enemy'))}   # a named character has one sheet for both sides
    for (r, c), f in figs.items():
        ax, ay = stands_at(f, c == 3 and r % 2)
        for t, sh in sheets.items():
            g = red_cloth(f, d.get('green'), d.get('sat', 24), d.get('deep'), d.get('cloth'), d.get('bit', 250), d.get('both'), d.get('beard', 0)) if t == 'enemy' else f
            if t == 'enemy' and d.get('glow'):                               # flames and sparks stay blue
                h = cv2.cvtColor(np.ascontiguousarray(f[..., :3]), cv2.COLOR_RGB2HSV)
                keep = (h[..., 2] > 165) & (h[..., 0] > 82) & (h[..., 0] < 125)
                g[keep] = f[keep]
            im = Image.fromarray(g).convert('RGBa').resize((round(g.shape[1] * s), round(g.shape[0] * s)), Image.LANCZOS).convert('RGBA')
            x, y = round(ANCHOR[0] - ax * s), round(ANCHOR[1] - ay * s)
            assert x >= 1 and y >= 1 and x + im.width < CELL and y + im.height < CELL, (look, r, c, x, y, im.size)
            sh.paste(im, (c * CELL + x, r * CELL + y))
    for t, sh in sheets.items():
        p = os.path.join(OUT, race, look + '.png') if race == 'npc' else os.path.join(OUT, race, t, look + '.png')
        os.makedirs(os.path.dirname(p), exist_ok=True)
        sh.quantize(256, method=Image.FASTOCTREE, dither=0).save(p, optimize=True)
        print(os.path.relpath(p), os.path.getsize(p) // 1024, 'KB')


WEAPONS = {
    'axe': ['....................ooooo',
            '...................owwwwwo',
            '...................owmmmmwo',
            'ooooooooooooooooooooommmmwo',
            'obBbBbBbbbbbbbbbbbbbodmmmwo',
            'oBbBbBbBBBBBBBBBBBBBodmmmwo',
            'oooooooooooooooooooooddmmwo',
            '....................oddmmwo',
            '.....................oddmwo',
            '......................oodwo',
            '........................oo',
            '',
            ''],
    'halberd': ['..................................ooo',
                '.................................owwwo',
                '.................................owmmwo',
                '................................oowmmmwo',
                'oooooooooooooooooooooooooooooooooogmmmmoooooo',
                'obbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbgwwwwwwwwwwoo',
                'oBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBGddddddddddoo',
                'ooooooooooooooooooooooooooooooooooGmmdoooooo',
                '................................ooommo',
                '..................................omo',
                '...................................o',
                ''],
    'claws': ['......ooooooooo',
              '....ooowwwwwwwwoo',
              '..oobBommmmmmmooo',
              '..obBbooooooooo',
              '..obBbooooooooooo',
              '..obBbowwwwwwwwwwoo',
              '..obBbommmmmmmmmooo',
              '..obBbooooooooooo',
              '..obBbooooooooo',
              '..oobBowwwwwwwooo',
              '....ooommmmmmmmoo',
              '......ooooooooo'],
    'sword': ['.........oo',
              '.........ogo',
              '.........ogooooooooooooooooooooooo',
              'ooooooooooGowwwwwwwwwwwwwwwwwwwwwwoo',
              'ogobBbBbBogommmmmmmmmmmmmmmmmmmmmmmmoo',
              'oGobBbBbBoGoddddddddddddddddddddddoo',
              'ooooooooooGooooooooooooooooooooooo',
              '.........oGo',
              '.........oo'],
    'mace': ['....................ooooooo',
             '...................owwowwowo',
             '...................owmowmomo',
             'oooooooooooooooooooowmommomoo',
             'ogobBbBbBogbbbbbbbbowmommomdmo',
             'oGobBbBbBoGBBBBBBBBommodmodddo',
             'oooooooooooooooooooomdoddodoo',
             '...................omdoddodo',
             '....................ooooooo'],
    'dagger': ['',
               '.........oo',
               '.........ogo',
               'oooooooooogooooooooooo',
               'ogobBbBbBogwwwwwwwwwwwoo',
               'oGobBbBbBoGmmdddddddddoo',
               'ooooooooooGooooooooooo',
               '.........oGo',
               '.........oo'],
    'greatsword': ['...........oo',
                   '...........ogo',
                   '...........ogooooooooooooooooooooooooooooooo',
                   'ooooooooooooGwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwoo',
                   'ogobBbBbBbBogmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmoo',
                   'oGobBbBbBbBoGddddddddddddddddddddddddddddddoo',
                   'ooooooooooooGooooooooooooooooooooooooooooooo',
                   '...........oGo',
                   '...........oo'],
    'staff': ['.....................................oooooo',
              '....................................obbooobo',
              '....................................obocccobo',
              'oooooooooooooooooooooooooooooooooooobocwwcobo',
              'obbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbocwccobo',
              'oBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBoccccobo',
              'oooooooooooooooooooooooooooooooooooobocccobo',
              '....................................obbooobo',
              '.....................................oooooo'],
    'lute': ['...........................ooooooo',
             '.........................oobbbbbbboo',
             '........................obbbbbbbbbbbo',
             'ooo....................obbbbbbbbbbbbbo',
             'oGoooooooooooooooooooooobbbbooobbbbBbo',
             'ogoBBBBBBBBBBBBBBBBBBBBgggbokkkobgBbBo',
             'oGowwwwwwwwwwwwwwwwwwwwwwwwokkkowgBbBo',
             'ogoBBBBBBBBBBBBBBBBBBBBgggbokkkobgBbBo',
             'oGoooooooooooooooooooooobbbbooobbbbBbo',
             'ooo....................obbbbbbbbbbbbBo',
             '........................oBbbbbbbbbbBo',
             '.........................ooBBBBBBBoo',
             '...........................ooooooo'],
    'wand': ['......................oooo',
            '.....................ollllo',
            'ooooooooooooooooooooolwwllo',
            'obBbBbBbbbbbbbbbbbbbolwlllo',
            'oBbBbBbBBBBBBBBBBBBBollllLo',
            'oooooooooooooooooooooolllLo',
            '.....................ollLLo',
            '......................oooo'],
    'crossbow': ['',
                '...................omdo',
                '...................womdo',
                '...................w.omdo',
                '..................w...omdo',
                '..................w...omdo',
                '.................w.....omdo',
                '.................w......omdo',
                '................w.......omdo',
                '...............w.........omdo',
                '...............w.........omdo',
                '..............w..........omdo',
                '..............w...........omdo',
                'ooooooooooooooooooooooooooooooo',
                'obbbbbbbbbbbbbbbbbbbbbbbbbbbbbo',
                'obbbbbbbbbmmmmmmmmmmmmmmmmmmmmo',
                'oBBBBBBBBBBBBBBBBBBBBBBBBBBBBBo',
                'ooooooooooooooooooooooooooooooo',
                '..............w...........omdo',
                '..............w..........omdo',
                '...............w.........omdo',
                '...............w.........omdo',
                '................w.......omdo',
                '.................w......omdo',
                '.................w.....omdo',
                '..................w...omdo',
                '..................w...omdo',
                '...................w.omdo',
                '...................womdo',
                '...................omdo',
                ''],
    'bow': ['.obBo',
           '..obBo',
           '.obBo',
           '.wobBo',
           '.w.obBo',
           '.w.obBo',
           '.w..obBo',
           '.w..obBo',
           '.w...obBo',
           '.w...obBo',
           '.w....obBo',
           '.w....obBo',
           '.w.....obBo',
           '.w.....obBo',
           '.w.....obBo',
           '.w.....obBo',
           '.w......obBo',
           '.w......obBo',
           '.w......oGGo',
           '.w......oGGo',
           '.w......oGGo',
           '.w......oGGo',
           '.w......oGGo',
           '.w......oGGo',
           '.w......oGGo',
           '.w......obBo',
           '.w......obBo',
           '.w.....obBo',
           '.w.....obBo',
           '.w.....obBo',
           '.w.....obBo',
           '.w....obBo',
           '.w....obBo',
           '.w...obBo',
           '.w...obBo',
           '.w..obBo',
           '.w..obBo',
           '.w.obBo',
           '.w.obBo',
           '.wobBo',
           '.obBo',
           '..obBo',
           '.obBo'],
}


def weapons():
    """game/sprites/key/weapon/<name>.png: points right; the grip's middle is 16 px in (a bow: 30), halfway down"""
    z = 3
    C = dict(o=(38, 26, 28), w=(226, 226, 220), m=(168, 170, 172), d=(108, 110, 118), g=(206, 160, 78), G=(140, 96, 44), b=(110, 66, 40), B=(74, 42, 28),
             c=(96, 190, 214), k=(24, 16, 18),
             l=(126, 190, 84), L=(74, 130, 56))
    for name, art in WEAPONS.items():
        W, H = max(40, *map(len, art)), len(art)
        im = Image.new('RGBA', (W, H))
        for y, r in enumerate(art):
            for x, ch in enumerate(r):
                if ch != '.':
                    im.putpixel((x, y), C[ch] + (255,))
        p = os.path.join(OUT, 'weapon', name + '.png')
        os.makedirs(os.path.dirname(p), exist_ok=True)
        im.resize((W * z, H * z), 0).save(p)


if __name__ == '__main__':
    weapons()
    for (race, look), d in LOOKS.items():
        build(race, look, d)

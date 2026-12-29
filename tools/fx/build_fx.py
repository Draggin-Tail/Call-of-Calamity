#!/usr/bin/env python3
"""Build the battle VFX assets from the PVFX Foundry pack (design/battle_vfx.md).
Copies the lit/grid sheet of every effect named in fx_map.json into game/fx/ and writes game/fx_index.js
(window.FX_INDEX: id -> size, pivot, frames, ms, impact, loop, src; window.FX_MAP: the element map).
Effects without impact_ms get the frame with the most visible pixels as their impact.
Fields: w, h (cell), px, py (pivot), n (frames), ms (per frame), impact (ms to the hit), loop, ground (pivot on the ground),
dir (faces right; flip toward the target), hold (frames that loop while a charge waits).
_extra lists sheets only the layered recipes use (game/fx_recipes.js).
The _derive section bakes new sheets, keyed derived/<name>, from a pack effect ("from") or a hand-made sheet in
tools/fx/custom/ ("file", with w, h, n, ms, px, py): frames [a, b] (inclusive), pingpong (a..b..a, for a smooth loop),
tint [r, g, b] (recolour, keeping the shading) or hue (degrees) / sat / val (multipliers), alpha, scale (nearest), ms, loop.
Usage: python3 -I tools/fx/build_fx.py <unzipped pack dir> game
Without the pack: python3 -I tools/fx/build_fx.py - game   keeps every sheet already built, bakes only the new _derive entries (from sheets
in game/fx/) and writes the maps again. Any other change to the art needs the pack."""
import json, os, shutil, sys
import numpy as np
from PIL import Image

here = os.path.dirname(os.path.abspath(__file__))
pack, game = sys.argv[1], sys.argv[2]
OLD = {}
if pack == '-':
    OLD = json.loads(next(l for l in open(os.path.join(game, 'fx_index.js')) if l.startswith('window.FX_INDEX'))[len('window.FX_INDEX = '):].rstrip().rstrip(';'))
    E = {}
else:
    E = {e['id']: e for e in json.load(open(os.path.join(pack, 'pack.json')))['effects']}
M = json.load(open(os.path.join(here, 'fx_map.json')))
D = M.get('_derive', {})
ids = sorted(({v.split('#')[0] for k, roles in M.items() if not k.startswith('_') for v in roles.values()} |   # 'key#rrggbb' is a sheet recoloured in the game
              {v for roles in M.get('_ability', {}).values() for v in roles.values()} | set(M.get('_extra', []))) - {'derived/' + k for k in D})

os.makedirs(os.path.join(game, 'fx'), exist_ok=True)
index, missing = {}, []
for key in ids:
    if key in OLD: index[key] = OLD[key]; continue
    eid, _, var = key.partition(':')
    e = E.get(eid)
    if not e or (var and var not in (e.get('variants') or {})):
        missing.append(key); continue
    art = (e['variants'][var]['artifacts'] if var else e['artifacts'])['lit']['grid']
    src = os.path.join(pack, art['sheet'])
    name = key.replace('/', '_').replace(':', '_') + '.png'
    shutil.copyfile(src, os.path.join(game, 'fx', name))
    w, h = e['size']; n = e['frames']; ms = e['frame_ms']
    px, py = e['pivot']
    if px == 0: px = w // 2            # a few effects ship with no pivot: centre them
    if py == 0: py = h // 2
    imp = e.get('impact_ms')
    if imp is None:  # busiest frame = the peak
        im = Image.open(src).convert('RGBA'); best, bi = -1, 0
        for i in range(n):
            a = im.crop(((i % 8) * w, (i // 8) * h, (i % 8) * w + w, (i // 8) * h + h)).getchannel('A')
            c = w * h - a.histogram()[0]
            if c > best: best, bi = c, i
        imp = bi * ms
    index[key] = {'w': w, 'h': h, 'px': px, 'py': py, 'n': n, 'ms': ms,
                  'impact': imp, 'loop': bool(e.get('loop')), 'src': 'fx/' + name,
                  'ground': py > 0.7 * h}                    # pivot on the ground (else at the body)
    if abs(px - w / 2) > 0.2 * w: index[key]['dir'] = 1   # drawn facing right: flip toward the target
    if eid in M.get('_hold', {}): index[key]['hold'] = M['_hold'][eid]

def busiest(im, w, h, n):
    best, bi = -1, 0
    for i in range(n):
        c = w * h - im.crop(((i % 8) * w, (i // 8) * h, (i % 8) * w + w, (i // 8) * h + h)).getchannel('A').histogram()[0]
        if c > best: best, bi = c, i
    return bi

def recolour(fr, d):
    a = np.asarray(fr, dtype=np.float32) / 255
    rgb, al = a[..., :3], a[..., 3:] * d.get('alpha', 1)
    if 'tint' in d:  # keep the light and shade, take the colour of the tint
        lum = (rgb @ np.array([.299, .587, .114], dtype=np.float32))[..., None]
        t = np.array(d['tint'], dtype=np.float32) / 255
        rgb = np.where(lum < .5, 2 * lum * t, 1 - 2 * (1 - lum) * (1 - t))
    elif any(k in d for k in ('hue', 'sat', 'val')):
        hsv = np.asarray(Image.fromarray((rgb * 255).astype(np.uint8)).convert('HSV'), dtype=np.float32)
        hsv[..., 0] = (hsv[..., 0] + d.get('hue', 0) * 256 / 360) % 256
        hsv[..., 1] = np.clip(hsv[..., 1] * d.get('sat', 1), 0, 255)
        hsv[..., 2] = np.clip(hsv[..., 2] * d.get('val', 1), 0, 255)
        rgb = np.asarray(Image.fromarray(hsv.astype(np.uint8), 'HSV').convert('RGB'), dtype=np.float32) / 255
    return Image.fromarray((np.concatenate([rgb, al], -1) * 255 + .5).clip(0, 255).astype(np.uint8), 'RGBA')

for name, d in D.items():
    if 'derived/' + name in OLD: index['derived/' + name] = OLD['derived/' + name]; continue
    if d.get('from') in OLD:
        o = OLD[d['from']]; src = os.path.join(game, o['src']); w, h, n, ms, px, py, loop = (o[k] for k in ('w', 'h', 'n', 'ms', 'px', 'py', 'loop'))
    elif 'file' in d:
        src = os.path.join(here, 'custom', d['file']); w, h, n, ms, px, py = (d[k] for k in ('w', 'h', 'n', 'ms', 'px', 'py'))
        loop = d.get('loop', True)
    else:
        eid, _, var = d['from'].partition(':'); e = E.get(eid)
        if not e or (var and var not in (e.get('variants') or {})):
            missing.append('derived/' + name + ' <- ' + d['from']); continue
        src = os.path.join(pack, (e['variants'][var]['artifacts'] if var else e['artifacts'])['lit']['grid']['sheet'])
        w, h = e['size']; n = e['frames']; ms = e['frame_ms']; px, py = e['pivot']; loop = bool(e.get('loop'))
        if px == 0: px = w // 2
        if py == 0: py = h // 2
    im = Image.open(src).convert('RGBA')
    a, b = d.get('frames', [0, n - 1]); seq = list(range(a, b + 1))
    if d.get('pingpong'): seq += seq[-2:0:-1]
    k = d.get('scale', 1); W, H = max(1, round(w * k)), max(1, round(h * k))
    out = Image.new('RGBA', (8 * W, ((len(seq) + 7) // 8) * H))
    for j, i in enumerate(seq):
        fr = recolour(im.crop(((i % 8) * w, (i // 8) * h, (i % 8) * w + w, (i // 8) * h + h)), d)
        if k != 1: fr = fr.resize((W, H), Image.NEAREST)
        out.paste(fr, ((j % 8) * W, (j // 8) * H))
    fname = 'derived_' + name + '.png'; out.save(os.path.join(game, 'fx', fname), optimize=True)
    ms = d.get('ms', ms); loop = d.get('loop', loop)
    key = 'derived/' + name
    index[key] = {'w': W, 'h': H, 'px': round(px * k), 'py': round(py * k), 'n': len(seq), 'ms': ms,
                  'impact': busiest(out, W, H, len(seq)) * ms, 'loop': loop, 'src': 'fx/' + fname, 'ground': py > 0.7 * h}
    if abs(px - w / 2) > 0.2 * w: index[key]['dir'] = 1
if missing:
    sys.exit('unknown effects in fx_map.json: ' + ', '.join(missing))
for f in os.listdir(os.path.join(game, 'fx')):  # drop sheets no longer mapped
    if not OLD and f.endswith('.png') and 'fx/' + f not in {v['src'] for v in index.values()}: os.remove(os.path.join(game, 'fx', f))
if not OLD: shutil.copyfile(os.path.join(pack, 'LICENSE.txt'), os.path.join(game, 'fx', 'LICENSE.txt'))
with open(os.path.join(game, 'fx_index.js'), 'w') as f:
    f.write('/* Generated by tools/fx/build_fx.py from PVFX Foundry 1.2 (CC0, see fx/LICENSE.txt). Do not edit by hand. */\n')
    f.write('window.FX_INDEX = ' + json.dumps(index, separators=(',', ':')) + ';\n')
    out = {k: v for k, v in M.items() if not k.startswith('_')}; out['byAbility'] = M.get('_ability', {})
    f.write('window.FX_MAP = ' + json.dumps(out, separators=(',', ':')) + ';\n')
tot = sum(os.path.getsize(os.path.join(game, 'fx', f)) for f in os.listdir(os.path.join(game, 'fx')))
print(f'{len(index)} effects, {tot/1e6:.2f} MB')
